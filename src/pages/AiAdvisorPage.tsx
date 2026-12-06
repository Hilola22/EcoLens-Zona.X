import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Clock, Layers, MapPin } from 'lucide-react';
import { EnrichedIncident, useForestGuard } from '../context/ForestGuardContext';
import {
  HANSEN_BOSTANLYK_BOUNDARY,
  HANSEN_INCIDENT_FEATURES,
} from '../data/hansenBostanlykAdapter';
import { WATER_BODIES_GEOJSON } from '../data/uzbekistanDemoData';
import {
  AI_ADVISOR_CONFIG,
  DEFAULT_EDITABLE_UNIT_PRICES,
  FUTURE_AI_MODULES_REGISTRY,
} from '../services/ai/aiConfig';
import {
  buildAdvisorTargetOptions,
  buildDeterministicAdvisorBundle,
  resolveTargetFeatures,
} from '../services/ai/advisorCalculations';
import { aiAdvisorService } from '../services/ai/aiAdvisorService';
import { GeoJsonPolygonGeometry } from '../types/forest';
import { getGeometryCentroid } from '../utils/geo';
import {
  AdvisorAnalysisEnvelope,
  AdvisorChatMessage,
  EditableUnitPrices,
  PlantingSpacingPreset,
} from '../types/aiAdvisor';
import { ForestMap, MapMarkerOverlay } from '../components/ForestMap';
import { AdvisorAreaSelector } from '../components/advisor/AdvisorAreaSelector';
import { AdvisorHonestyPanel } from '../components/advisor/AdvisorHonestyPanel';
import { AdvisorRecommendationsView } from '../components/advisor/AdvisorRecommendationsView';
import { AdvisorBudgetCalculator } from '../components/advisor/AdvisorBudgetCalculator';
import { AdvisorChatPanel } from '../components/advisor/AdvisorChatPanel';

function getWaterMarkerCoords(geometry: GeoJSON.Geometry): [number, number] | null {
  if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') {
    return getGeometryCentroid(geometry as GeoJsonPolygonGeometry);
  }
  if (geometry.type === 'LineString' && geometry.coordinates.length > 0) {
    const mid = geometry.coordinates[Math.floor(geometry.coordinates.length / 2)];
    return [mid[1], mid[0]];
  }
  if (geometry.type === 'Point') {
    return [geometry.coordinates[1], geometry.coordinates[0]];
  }
  return null;
}

export const AiAdvisorPage: React.FC = () => {
  const {
    mode,
    language,
    t,
    getPeriodAnalysis,
    selectedIncidentId,
    setSelectedIncidentId,
    tasks,
    validationMetrics,
  } = useForestGuard();

  const { enrichedIncidents } = useMemo(() => getPeriodAnalysis('2018_2025'), [getPeriodAnalysis]);

  const bostanlykFeatures = useMemo(() => {
    const base =
      enrichedIncidents.length > 0
        ? enrichedIncidents
            .map((i) => i.feature)
            .filter((f) => f.properties.region_id === 'bostanlyk')
        : HANSEN_INCIDENT_FEATURES;
    return base.length > 0 ? base : HANSEN_INCIDENT_FEATURES;
  }, [enrichedIncidents]);

  const targetOptions = useMemo(
    () => buildAdvisorTargetOptions(bostanlykFeatures, language),
    [bostanlykFeatures, language]
  );

  const [selectedTargetId, setSelectedTargetId] = useState<string>(() => {
    if (selectedIncidentId) return selectedIncidentId;
    const largest = [...bostanlykFeatures].sort(
      (a, b) => (b.properties.area_ha ?? 0) - (a.properties.area_ha ?? 0)
    )[0];
    return largest?.properties.id || 'HANSEN-000016';
  });

  // Sync if user navigated from Forest Monitoring with a selected polygon
  useEffect(() => {
    if (selectedIncidentId && selectedIncidentId !== selectedTargetId) {
      setSelectedTargetId(selectedIncidentId);
    }
  }, [selectedIncidentId]);

  const [spacingPreset, setSpacingPreset] = useState<PlantingSpacingPreset>(
    AI_ADVISOR_CONFIG.defaultSpacingPreset
  );
  const [effectiveAreaSharePct, setEffectiveAreaSharePct] = useState<number>(
    AI_ADVISOR_CONFIG.defaultEffectiveAreaSharePct
  );
  const [mortalityBufferPct, setMortalityBufferPct] = useState<number>(
    AI_ADVISOR_CONFIG.defaultMortalityBufferPct
  );
  const [unitPrices, setUnitPrices] = useState<EditableUnitPrices>(DEFAULT_EDITABLE_UNIT_PRICES);

  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [analysisByTarget, setAnalysisByTarget] = useState<
    Record<string, AdvisorAnalysisEnvelope>
  >({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [chatByTarget, setChatByTarget] = useState<Record<string, AdvisorChatMessage[]>>({});
  const [isChatSending, setIsChatSending] = useState(false);

  useEffect(() => {
    let active = true;
    aiAdvisorService.checkHealth().then((status) => {
      if (active) setGeminiConfigured(status.geminiConfigured);
    });
    return () => {
      active = false;
    };
  }, []);

  const bundle = useMemo(
    () =>
      buildDeterministicAdvisorBundle({
        targetId: selectedTargetId,
        bostanlykFeatures,
        tasks,
        validationMetrics,
        spacingPreset,
        mortalityBufferPct,
        effectiveAreaSharePct,
        unitPrices,
        language,
      }),
    [
      selectedTargetId,
      bostanlykFeatures,
      tasks,
      validationMetrics,
      spacingPreset,
      mortalityBufferPct,
      effectiveAreaSharePct,
      unitPrices,
      language,
    ]
  );

  const activeAnalysis = analysisByTarget[selectedTargetId] || null;
  const activeMessages = chatByTarget[selectedTargetId] || [];

  const resolvedTarget = useMemo(
    () => resolveTargetFeatures(selectedTargetId, bostanlykFeatures),
    [selectedTargetId, bostanlykFeatures]
  );

  const selectedOption = useMemo(
    () => targetOptions.find((opt) => opt.id === selectedTargetId) || null,
    [targetOptions, selectedTargetId]
  );

  const advisorMapIncidents = useMemo<EnrichedIncident[]>(() => {
    const bostanlykMatched = enrichedIncidents.filter(
      (i) => i.feature.properties.region_id === 'bostanlyk'
    );
    if (bostanlykMatched.length > 0) return bostanlykMatched;
    return bostanlykFeatures.map((feature) => ({
      feature,
      priority: {
        score: null,
        category: 'incomplete' as const,
        isIncomplete: true,
        availableWeightSum: 0,
        factors: [],
        topContributors: [],
        missingInputs: [],
        recommendedAction: '',
      },
    }));
  }, [enrichedIncidents, bostanlykFeatures]);

  const advisorMarkers = useMemo<MapMarkerOverlay[]>(() => {
    const targetIds = new Set(resolvedTarget.features.map((f) => f.properties.id));
    const waterMarkers: MapMarkerOverlay[] = WATER_BODIES_GEOJSON.features
      .filter((wf) => wf.properties?.region_id === 'bostanlyk')
      .map((wf) => {
        const coords = getWaterMarkerCoords(wf.geometry);
        if (!coords) return null;
        return {
          id: `WATER-${String(wf.properties?.id || 'ref')}`,
          coords,
          label: String(wf.properties?.name || 'Water body'),
          subtitle: t.mapUi.waterReferenceLabel,
          color: '#0064C8',
          radius: 6,
        } satisfies MapMarkerOverlay;
      })
      .filter((m): m is NonNullable<typeof m> => m !== null);
    const inspectionPins: MapMarkerOverlay[] = tasks
      .filter((tk) => targetIds.has(tk.incidentId))
      .map((tk) => ({
        id: `INSP-${tk.id}`,
        coords: tk.coordinates,
        label: `${tk.incidentId} (${tk.inspectorName})`,
        subtitle: t.workflowStages[tk.stage],
        color: '#F97316',
        radius: 6,
        incidentId: tk.incidentId,
      }));
    return [...waterMarkers, ...inspectionPins];
  }, [resolvedTarget.features, tasks, t.mapUi.waterReferenceLabel, t.workflowStages]);

  const handleSelectTarget = (id: string) => {
    setSelectedTargetId(id);
    if (!id.startsWith('CLUSTER-')) {
      setSelectedIncidentId(id);
    }
  };

  const handleGenerateRecommendations = async () => {
    setIsAnalyzing(true);
    try {
      const result = await aiAdvisorService.generateRecommendations(bundle);
      setAnalysisByTarget((prev) => ({
        ...prev,
        [selectedTargetId]: result,
      }));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendChat = async (text: string) => {
    const nowTime = new Date().toISOString().slice(11, 16);
    const userMsg: AdvisorChatMessage = {
      id: `USR-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: nowTime,
    };

    const updatedHistory = [...activeMessages, userMsg];
    setChatByTarget((prev) => ({
      ...prev,
      [selectedTargetId]: updatedHistory,
    }));
    setIsChatSending(true);

    try {
      const res = await aiAdvisorService.sendChatMessage({
        message: text,
        history: updatedHistory,
        bundle,
      });
      const assistantMsg: AdvisorChatMessage = {
        id: `AI-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        provider: res.provider,
        timestamp: new Date().toISOString().slice(11, 16),
      };
      setChatByTarget((prev) => ({
        ...prev,
        [selectedTargetId]: [...(prev[selectedTargetId] || updatedHistory), assistantMsg],
      }));
    } finally {
      setIsChatSending(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span>{t.pilotBadge}</span>
          <span aria-hidden="true">·</span>
          <span>{mode === 'real' ? t.realModeBadge : t.common.demoData}</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
          {t.aiAdvisorUi.pageTitle}
        </h1>
        <p className="mt-0.5 max-w-3xl text-sm text-[#64748B] dark:text-slate-400">
          {t.aiAdvisorUi.pageSubtitle}
        </p>
      </div>

      {/* Area Selector + Primary AI CTA */}
      <AdvisorAreaSelector
        options={targetOptions}
        selectedTargetId={selectedTargetId}
        onSelectTarget={handleSelectTarget}
        onGenerate={handleGenerateRecommendations}
        isLoading={isAnalyzing}
        hasGenerated={Boolean(activeAnalysis)}
        geminiConfigured={geminiConfigured}
      />

      {/* Unified Area Context Map */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#17251D] dark:text-white">
            <MapPin className="h-4 w-4 text-[#287A4B]" />
            <span>{selectedOption?.label || selectedTargetId}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums text-[#64748B] dark:text-slate-400">
            <span>
              {bundle.verifiedFacts.areaHa.toFixed(4)} {t.common.hectares}
            </span>
            <span>·</span>
            <span>{bundle.verifiedFacts.coordinatesFormatted}</span>
            {bundle.waterAndLand.nearestWaterSources[0] && (
              <>
                <span>·</span>
                <span className="text-[#0064C8] dark:text-sky-400">
                  {bundle.waterAndLand.nearestWaterSources[0].name}:{' '}
                  {bundle.waterAndLand.nearestWaterSources[0].distanceKm.toFixed(2)} km
                </span>
              </>
            )}
          </div>
        </div>
        <ForestMap
          heightClass="h-[340px] sm:h-[390px]"
          pilotBostanlykOnly={true}
          boundaryOverrideGeoJson={HANSEN_BOSTANLYK_BOUNDARY}
          incidentsOverride={advisorMapIncidents}
          focusIncidentId={resolvedTarget.isCluster ? null : selectedTargetId}
          onIncidentSelect={(id) => {
            if (id && !id.startsWith('CLUSTER-')) handleSelectTarget(id);
          }}
          markerOverlays={advisorMarkers}
          legendVariant="advisor"
          compactDefault={true}
          showFullControls={true}
        />
      </section>

      {/* 4-Pillar Honest AI Matrix */}
      <AdvisorHonestyPanel bundle={bundle} analysis={activeAnalysis} />

      {/* Main Content Split: Left Recommendations & Budget (lg:col-span-8) / Right Interactive AI Assistant (lg:col-span-4) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <AdvisorRecommendationsView
            bundle={bundle}
            analysis={activeAnalysis}
            isLoading={isAnalyzing}
            spacingPreset={spacingPreset}
            onChangeSpacingPreset={setSpacingPreset}
            effectiveAreaSharePct={effectiveAreaSharePct}
            onChangeEffectiveAreaSharePct={setEffectiveAreaSharePct}
            mortalityBufferPct={mortalityBufferPct}
            onChangeMortalityBufferPct={setMortalityBufferPct}
            onGenerate={handleGenerateRecommendations}
          />

          <AdvisorBudgetCalculator
            unitPrices={unitPrices}
            onChangeUnitPrices={setUnitPrices}
            onResetUnitPrices={() => setUnitPrices(DEFAULT_EDITABLE_UNIT_PRICES)}
            budget={bundle.budget}
          />

          {/* Future AI Expansion Architecture (Coming Soon - Expandable Technical Details) */}
          <details className="group rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[#17251D] dark:text-white">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#287A4B]" />
                <span>{t.aiAdvisorUi.futureModulesTitle}</span>
                <span className="text-xs font-normal text-[#64748B] dark:text-slate-400">
                  · {t.common.technicalDetails}
                </span>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>

            <div className="border-t border-slate-100 px-5 pb-4 pt-2 dark:border-slate-800">
              <p className="mb-2 text-xs text-[#64748B] dark:text-slate-400">
                {t.aiAdvisorUi.futureModulesSub}
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {FUTURE_AI_MODULES_REGISTRY.map((mod) => {
                  const copy = t.aiAdvisorUi.futureModules[mod.id];
                  return (
                    <div
                      key={mod.id}
                      className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#17251D] dark:text-white">
                          {copy.title}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                          {copy.desc}
                        </div>
                      </div>
                      <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 whitespace-nowrap">
                        <Clock className="h-3 w-3" />
                        <span>{t.aiAdvisorUi.comingSoonLabel}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </details>
        </div>

        {/* Interactive AI Assistant Sidebar */}
        <div className="lg:col-span-4">
          <AdvisorChatPanel
            targetId={selectedTargetId}
            messages={activeMessages}
            isSending={isChatSending}
            onSendMessage={handleSendChat}
          />
        </div>
      </div>
    </div>
  );
};
