import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Clock,
  Columns2,
  Copy,
  Info,
  MapPin,
  MinusCircle,
  PanelRightClose,
  PanelRightOpen,
  ScanSearch,
  Search,
  Sparkles,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { ForestMap, MapMarkerOverlay } from '../components/ForestMap';
import {
  HANSEN_ANNUAL_CHART_DATA,
  HANSEN_BOSTANLYK_BOUNDARY,
  HANSEN_YEARS,
} from '../data/hansenBostanlykAdapter';
import {
  AnalysisCheckStatus,
  runSmartForestAnalysis,
} from '../services/smartForestAnalysis';
import { formatCoords, getGeometryCentroid } from '../utils/geo';

interface CircularGaugeProps {
  percentage: number | null;
  centerText: string;
  label: string;
  subtitle: string;
  activeStroke?: string;
}

const CircularGauge: React.FC<CircularGaugeProps> = ({
  percentage,
  centerText,
  label,
  subtitle,
  activeStroke = '#287A4B',
}) => {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const clamped = percentage !== null ? Math.max(0, Math.min(100, percentage)) : 0;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200/80 bg-[#F7F8F7] p-3 text-center dark:border-slate-800 dark:bg-[#192820]">
      <div className="relative flex h-18 w-18 items-center justify-center">
        <svg className="h-18 w-18 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            className="text-slate-200 dark:text-slate-700"
          />
          {percentage !== null && (
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke={activeStroke}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className={`font-mono font-bold tabular-nums ${
              percentage !== null
                ? 'text-sm text-[#163D2B] dark:text-[#9CE0B6]'
                : 'text-sm text-slate-400 dark:text-slate-500'
            }`}
          >
            {centerText}
          </span>
        </div>
      </div>
      <div className="mt-1.5 text-xs font-semibold text-[#17251D] dark:text-white">{label}</div>
      <div className="mt-0.5 text-[10px] leading-snug text-[#64748B] dark:text-slate-400">
        {subtitle}
      </div>
    </div>
  );
};

export const MonitoringPage: React.FC = () => {
  const {
    mode,
    language,
    getPeriodAnalysis,
    selectedIncidentId,
    setSelectedIncidentId,
    openBeforeAfter,
    openAssignModal,
    openAiAdvisor,
    tasks,
    validationMetrics,
    t,
  } = useForestGuard();

  const [selectedLossYear, setSelectedLossYear] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [analyzedPolygonId, setAnalyzedPolygonId] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') return window.innerWidth >= 1024;
    return true;
  });

  const sidePanelRef = useRef<HTMLElement | null>(null);

  const { record, enrichedIncidents } = useMemo(
    () => getPeriodAnalysis('2018_2025'),
    [getPeriodAnalysis]
  );

  const isHansenReferenceActive = Boolean(
    mode === 'real' && record.datasetName?.includes('Hansen Global Forest Change')
  );

  const visibleIncidents = useMemo(() => {
    if (selectedLossYear === null) return enrichedIncidents;
    return enrichedIncidents.filter((i) => i.feature.properties.loss_year === selectedLossYear);
  }, [enrichedIncidents, selectedLossYear]);

  const panelFilteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visibleIncidents;
    return visibleIncidents.filter(({ feature }) => {
      const idMatch = feature.properties.id.toLowerCase().includes(q);
      const yrMatch = String(feature.properties.loss_year ?? '').includes(q);
      return idMatch || yrMatch;
    });
  }, [visibleIncidents, searchQuery]);

  const selectedPolygon = useMemo(
    () =>
      visibleIncidents.find((i) => i.feature.properties.id === selectedIncidentId) || null,
    [visibleIncidents, selectedIncidentId]
  );

  const totalLossHa = useMemo(() => {
    if (enrichedIncidents.length === 0 && mode === 'real') return null;
    const sum = visibleIncidents.reduce(
      (acc, item) => acc + (item.feature.properties.area_ha ?? 0),
      0
    );
    return isHansenReferenceActive ? Number(sum.toFixed(4)) : Number(sum.toFixed(2));
  }, [enrichedIncidents.length, visibleIncidents, mode, isHansenReferenceActive]);

  const annualChartRows = useMemo(() => {
    if (isHansenReferenceActive) return HANSEN_ANNUAL_CHART_DATA;
    return HANSEN_YEARS.map((yr) => {
      const matching = enrichedIncidents.filter(
        (i) => i.feature.properties.annual_date_supported && i.feature.properties.loss_year === yr
      );
      const lossHa = matching.reduce((acc, i) => acc + (i.feature.properties.area_ha ?? 0), 0);
      return {
        year: yr,
        yearLabel: String(yr),
        lossHa: Number(lossHa.toFixed(2)),
        polygonCount: matching.length,
      };
    });
  }, [isHansenReferenceActive, enrichedIncidents]);

  const handleYearSelect = (yr: number | null) => {
    setSelectedLossYear(yr);
    if (
      yr !== null &&
      selectedIncidentId &&
      !enrichedIncidents.some(
        (i) => i.feature.properties.id === selectedIncidentId && i.feature.properties.loss_year === yr
      )
    ) {
      setSelectedIncidentId(null);
      setAnalyzedPolygonId(null);
    }
  };

  const handleSelectPolygon = (id: string) => {
    setSelectedIncidentId(id);
    setDetailsOpen(true);
    if (analyzedPolygonId && analyzedPolygonId !== id) {
      setAnalyzedPolygonId(null);
    }
  };

  const handleCopyCoords = (id: string, lat: number, lng: number) => {
    navigator.clipboard?.writeText(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const selectedTask = useMemo(() => {
    if (!selectedPolygon) return null;
    return tasks.find((tk) => tk.incidentId === selectedPolygon.feature.properties.id) || null;
  }, [selectedPolygon, tasks]);

  const inspectionMarkers = useMemo<MapMarkerOverlay[]>(() => {
    const visibleIds = new Set(visibleIncidents.map((i) => i.feature.properties.id));
    return tasks
      .filter(
        (tk) =>
          tk.regionId === 'bostanlyk' && (selectedLossYear === null || visibleIds.has(tk.incidentId))
      )
      .map((tk) => ({
        id: `INSP-${tk.id}`,
        coords: tk.coordinates,
        label: `${tk.incidentId} (${tk.inspectorName})`,
        subtitle: t.workflowStages[tk.stage],
        color: '#F97316',
        radius: 5.5,
        incidentId: tk.incidentId,
      }));
  }, [tasks, visibleIncidents, selectedLossYear, t.workflowStages]);

  const smartAnalysis = useMemo(() => {
    if (!selectedPolygon || analyzedPolygonId !== selectedPolygon.feature.properties.id) {
      return null;
    }
    return runSmartForestAnalysis({
      feature: selectedPolygon.feature,
      allFeatures: enrichedIncidents.map((i) => i.feature),
      boundary: HANSEN_BOSTANLYK_BOUNDARY,
      tasks,
      validationMetrics,
      language,
    });
  }, [
    selectedPolygon,
    analyzedPolygonId,
    enrichedIncidents,
    tasks,
    validationMetrics,
    language,
  ]);

  const handleAnalyzeClick = (polygonId: string) => {
    setAnalyzedPolygonId(polygonId);
    setDetailsOpen(true);
    requestAnimationFrame(() => {
      sidePanelRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const getCheckBadge = (status: AnalysisCheckStatus) => {
    switch (status) {
      case 'passed':
        return {
          label: t.monitoringUi.statusPassed,
          icon: CheckCircle2,
          cls: 'bg-[#E8F5EC] text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]',
          iconCls: 'text-[#287A4B] dark:text-[#74C69D]',
        };
      case 'failed':
        return {
          label: t.monitoringUi.statusFailed,
          icon: XCircle,
          cls: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
          iconCls: 'text-[#DC2626] dark:text-red-400',
        };
      case 'unavailable':
        return {
          label: t.monitoringUi.statusUnavailable,
          icon: MinusCircle,
          cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
          iconCls: 'text-slate-500 dark:text-slate-400',
        };
      case 'coming_soon':
        return {
          label: t.monitoringUi.statusComingSoon,
          icon: Clock,
          cls: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
          iconCls: 'text-amber-600 dark:text-amber-400',
        };
    }
  };

  return (
    <div className="space-y-3">
      {/* Compact Map-First Header Strip (replaces bulky KPI cards & duplicate strips) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h1 className="font-display text-xl font-bold tracking-tight text-[#17251D] dark:text-white sm:text-2xl">
              {t.monitoringUi.title}
            </h1>
            <span className="hidden text-slate-300 sm:inline dark:text-slate-700">·</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>{t.pilotBadge}</span>
            </span>
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#64748B] dark:text-slate-400">
            <span className="font-mono font-semibold tabular-nums text-[#DC2626] dark:text-red-400">
              {totalLossHa !== null
                ? `${isHansenReferenceActive ? totalLossHa.toFixed(4) : totalLossHa.toFixed(2)} ${t.common.hectares}`
                : t.notAvailable}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
              {visibleIncidents.length} {t.mapUi.polygonsCount}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isHansenReferenceActive ? 'Hansen GFC v1.13 (~30 m)' : record.datasetName || t.notAvailable}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{selectedLossYear ?? '2018–2025'}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDetailsOpen((prev) => !prev)}
          aria-expanded={detailsOpen}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-[#17251D] shadow-2xs transition-colors hover:border-[#287A4B] dark:border-slate-700 dark:bg-[#121D17] dark:text-white whitespace-nowrap"
        >
          {detailsOpen ? (
            <>
              <PanelRightClose className="h-4 w-4 text-[#287A4B]" />
              <span>{t.mapUi.hideDetailsPanel}</span>
            </>
          ) : (
            <>
              <PanelRightOpen className="h-4 w-4 text-[#287A4B]" />
              <span>
                {selectedPolygon ? selectedPolygon.feature.properties.id : t.mapUi.showDetailsPanel}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Primary GIS Canvas + Collapsible Incident Details Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={detailsOpen ? 'lg:col-span-8' : 'lg:col-span-12'}>
          <ForestMap
            heightClass="h-[430px] sm:h-[500px] lg:h-[calc(100vh-11.5rem)] lg:min-h-[560px] lg:max-h-[760px]"
            pilotBostanlykOnly={true}
            incidentsOverride={visibleIncidents}
            onIncidentSelect={handleSelectPolygon}
            boundaryOverrideGeoJson={mode === 'real' ? HANSEN_BOSTANLYK_BOUNDARY : null}
            isReferenceOnlyMode={isHansenReferenceActive}
            markerOverlays={inspectionMarkers}
            legendVariant="government"
            exportFilename={`ecolens_bostanlyk${selectedLossYear ? `_${selectedLossYear}` : ''}.geojson`}
            timelineFilter={{
              years: HANSEN_YEARS,
              selectedYear: selectedLossYear,
              onSelectYear: handleYearSelect,
              yearStats: annualChartRows,
            }}
          />
        </div>

        {detailsOpen && (
          <aside
            ref={sidePanelRef}
            aria-label={
              smartAnalysis
                ? t.monitoringUi.smartAnalysisTitle
                : selectedPolygon
                  ? t.monitoringUi.selectedPolygonTitle
                  : t.mapUi.detailsPanelTitle
            }
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17] lg:col-span-4 lg:h-[calc(100vh-11.5rem)] lg:min-h-[560px] lg:max-h-[760px]"
          >
            {selectedPolygon ? (
              (() => {
                const p = selectedPolygon.feature.properties;
                const centroid = getGeometryCentroid(selectedPolygon.feature.geometry);
                const isHansenPoly = p.data_source.includes('Hansen');

                return (
                  <div className="flex flex-1 flex-col overflow-y-auto p-4">
                    {/* Selected Polygon Header */}
                    <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (smartAnalysis) {
                                setAnalyzedPolygonId(null);
                              } else {
                                setSelectedIncidentId(null);
                              }
                            }}
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#17251D] dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                            title={t.common.backToList}
                            aria-label={t.common.backToList}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <div className="min-w-0">
                            <div className="text-[10px] font-medium uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                              {smartAnalysis
                                ? t.monitoringUi.smartAnalysisTitle
                                : t.monitoringUi.selectedPolygonTitle}
                            </div>
                            <h2 className="truncate font-mono text-base font-bold text-[#17251D] dark:text-white">
                              {p.id}
                            </h2>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {isHansenPoly && (
                            <span className="font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                              Hansen v1.13
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailsOpen(false)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                            title={t.mapUi.hideDetailsPanel}
                            aria-label={t.mapUi.hideDetailsPanel}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {!smartAnalysis && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleAnalyzeClick(p.id)}
                            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#287A4B]"
                          >
                            <ScanSearch className="h-3.5 w-3.5" />
                            <span>{t.monitoringUi.analyzeBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAssignModal(p.id)}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#17251D] transition-colors hover:border-[#287A4B] dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          >
                            <UserPlus className="h-3.5 w-3.5 text-[#287A4B]" />
                            <span>{t.monitoringUi.assignInspectorBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAiAdvisor(p.id)}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#287A4B]/35 bg-[#E8F5EC] px-3 py-1.5 text-xs font-semibold text-[#163D2B] transition-colors hover:bg-[#d7efe0] dark:border-[#287A4B]/50 dark:bg-[#1E3B2B] dark:text-[#9CE0B6]"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[#287A4B] dark:text-[#74C69D]" />
                            <span>{t.monitoringUi.aiAdvisorBtn}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {smartAnalysis ? (
                      /* Smart Forest Analysis View */
                      <div className="mt-3.5 space-y-3.5">
                        <div className="grid grid-cols-2 gap-2.5">
                          <CircularGauge
                            percentage={smartAnalysis.completenessPct}
                            centerText={`${smartAnalysis.completenessPct}%`}
                            label={t.monitoringUi.evidenceCompletenessLabel}
                            subtitle={`${smartAnalysis.completenessFormula} · ${t.monitoringUi.notDetectionAccuracyNote}`}
                            activeStroke="#287A4B"
                          />
                          <CircularGauge
                            percentage={
                              smartAnalysis.scientificMetrics.validated
                                ? smartAnalysis.scientificMetrics.accuracyPct
                                : null
                            }
                            centerText={
                              smartAnalysis.scientificMetrics.validated &&
                              smartAnalysis.scientificMetrics.accuracyPct !== null
                                ? `${smartAnalysis.scientificMetrics.accuracyPct}%`
                                : '—'
                            }
                            label={t.monitoringUi.scientificAccuracyLabel}
                            subtitle={
                              smartAnalysis.scientificMetrics.validated
                                ? smartAnalysis.scientificMetrics.note
                                : t.monitoringUi.awaitingValidationBadge
                            }
                            activeStroke="#163D2B"
                          />
                        </div>

                        {smartAnalysis.scientificMetrics.validated ? (
                          <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#287A4B]/25 bg-[#E8F5EC]/60 p-2.5 text-center dark:border-[#287A4B]/40 dark:bg-[#1E3B2B]/40">
                            <div>
                              <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                {t.monitoringUi.accuracyMetricLabel}
                              </div>
                              <div className="font-mono text-xs font-bold tabular-nums text-[#17251D] dark:text-white">
                                {smartAnalysis.scientificMetrics.accuracyPct ?? t.notAvailable}%
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                {t.monitoringUi.precisionMetricLabel}
                              </div>
                              <div className="font-mono text-xs font-bold tabular-nums text-[#17251D] dark:text-white">
                                {smartAnalysis.scientificMetrics.precisionPct ?? t.notAvailable}%
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                {t.monitoringUi.recallMetricLabel}
                              </div>
                              <div className="font-mono text-xs font-bold tabular-nums text-[#17251D] dark:text-white">
                                {smartAnalysis.scientificMetrics.recallPct ?? t.notAvailable}%
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                {t.monitoringUi.f1MetricLabel}
                              </div>
                              <div className="font-mono text-xs font-bold tabular-nums text-[#17251D] dark:text-white">
                                {smartAnalysis.scientificMetrics.f1Pct ?? t.notAvailable}%
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#F7F8F7] px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-[#192820]">
                            <span className="text-slate-600 dark:text-slate-300">
                              {smartAnalysis.scientificMetrics.note}
                            </span>
                            <span className="shrink-0 font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                              {t.monitoringUi.awaitingValidationBadge}
                            </span>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-xl border border-slate-200/80 px-3 py-2 dark:border-slate-800">
                            <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.areaLabel}
                            </div>
                            <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#DC2626] dark:text-red-400">
                              {smartAnalysis.areaDisplay}
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 px-3 py-2 dark:border-slate-800">
                            <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.observationYear}
                            </div>
                            <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                              {smartAnalysis.yearDisplay}
                            </div>
                          </div>
                          <div className="col-span-2 flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3 py-2 dark:border-slate-800">
                            <div>
                              <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                {t.monitoringUi.coordinatesLabel}
                              </div>
                              <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                                {smartAnalysis.coordinatesDisplay}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyCoords(p.id, centroid[0], centroid[1])}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                              title={t.common.copyCoordinates}
                              aria-label={t.common.copyCoordinates}
                            >
                              {copiedId === p.id ? (
                                <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <div className="col-span-2 rounded-xl border border-slate-200/80 px-3 py-2 dark:border-slate-800">
                            <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.inspectionStatusLabel}
                            </div>
                            <div className="mt-0.5 font-medium text-[#17251D] dark:text-white">
                              {smartAnalysis.inspectionHistoryDisplay}
                            </div>
                          </div>
                        </div>

                        <div
                          className={`rounded-xl border p-3 ${
                            smartAnalysis.recommendation === 'field_inspection_recommended'
                              ? 'border-[#287A4B]/35 bg-[#E8F5EC]/65 dark:border-[#287A4B]/50 dark:bg-[#1E3B2B]/45'
                              : smartAnalysis.recommendation === 'no_duplicate_inspection'
                                ? 'border-slate-200 bg-[#F7F8F7] dark:border-slate-700 dark:bg-[#192820]'
                                : smartAnalysis.recommendation === 'insufficient_evidence'
                                  ? 'border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/30'
                                  : 'border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30'
                          }`}
                        >
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                            {t.monitoringUi.recommendationSectionTitle}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs font-bold text-[#17251D] dark:text-white">
                            {smartAnalysis.recommendation === 'insufficient_evidence' ? (
                              <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                            ) : smartAnalysis.recommendation === 'field_inspection_recommended' ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#287A4B]" />
                            ) : (
                              <Info className="h-4 w-4 shrink-0 text-[#287A4B]" />
                            )}
                            <span>{smartAnalysis.recommendationTitle}</span>
                          </div>

                          <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                            {smartAnalysis.recommendationReasons.map((reason, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {smartAnalysis.shouldShowAssignButton && (
                              <button
                                type="button"
                                onClick={() => openAssignModal(smartAnalysis.polygonId)}
                                className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#287A4B]"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                <span>{t.monitoringUi.assignInspectorBtn}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openAiAdvisor(smartAnalysis.polygonId)}
                              className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#287A4B]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#163D2B] transition-colors hover:bg-[#E8F5EC] dark:border-[#287A4B]/50 dark:bg-[#121D17] dark:text-[#9CE0B6]"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-[#287A4B] dark:text-[#74C69D]" />
                              <span>{t.monitoringUi.aiAdvisorBtn}</span>
                            </button>
                          </div>
                        </div>

                        <details className="group rounded-xl border border-slate-200/80 bg-[#F7F8F7]/60 dark:border-slate-800 dark:bg-[#192820]/50">
                          <summary className="flex min-h-[38px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-[#17251D] dark:text-white">
                            <span className="flex items-center gap-2">
                              <span>{t.monitoringUi.checksSectionTitle}</span>
                              <span className="font-mono text-[11px] text-[#287A4B] tabular-nums">
                                {smartAnalysis.counts.passed}/{smartAnalysis.counts.total}
                              </span>
                            </span>
                            <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
                          </summary>
                          <div className="space-y-2 border-t border-slate-200/80 p-2.5 dark:border-slate-800">
                            {smartAnalysis.checks.map((chk) => {
                              const badge = getCheckBadge(chk.status);
                              const StatusIcon = badge.icon;
                              return (
                                <div
                                  key={chk.id}
                                  className="rounded-xl border border-slate-200/80 bg-white p-2.5 dark:border-slate-800 dark:bg-[#121D17]"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <StatusIcon
                                        className={`h-3.5 w-3.5 shrink-0 ${badge.iconCls}`}
                                      />
                                      <span className="text-xs font-semibold text-[#17251D] dark:text-white">
                                        {chk.label}
                                      </span>
                                    </div>
                                    <span
                                      className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${badge.cls}`}
                                    >
                                      {badge.label}
                                    </span>
                                  </div>
                                  <div className="mt-1 space-y-0.5 pl-5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                                    <div>
                                      <span className="font-medium text-slate-500 dark:text-slate-400">
                                        {t.monitoringUi.verifiedLabel}:{' '}
                                      </span>
                                      <span>{chk.verifiedWhat}</span>
                                    </div>
                                    <div>
                                      <span className="font-medium text-slate-500 dark:text-slate-400">
                                        {t.monitoringUi.resultLabel}:{' '}
                                      </span>
                                      <span className="font-medium text-[#17251D] dark:text-slate-100">
                                        {chk.actualResult}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="font-medium text-slate-500 dark:text-slate-400">
                                        {t.monitoringUi.sourceShortLabel}:{' '}
                                      </span>
                                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                        {chk.dataSource}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </details>

                        <details className="group rounded-xl border border-slate-200/80 bg-[#F7F8F7] dark:border-slate-800 dark:bg-[#192820]">
                          <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-[11px] font-semibold text-[#17251D] dark:text-white">
                            <span className="flex items-center gap-1.5">
                              <Info className="h-3.5 w-3.5 text-[#287A4B]" />
                              <span>{t.common.technicalDetails}</span>
                            </span>
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform group-open:rotate-180" />
                          </summary>
                          <div className="border-t border-slate-200/80 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                            {smartAnalysis.historicalCaveat}
                          </div>
                        </details>
                      </div>
                    ) : (
                      /* Selected Polygon Facts View */
                      <div className="mt-3.5 flex flex-1 flex-col justify-between space-y-4">
                        <dl className="space-y-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.observationYear}
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                              {p.loss_year ?? t.notAvailable}
                            </dd>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.areaLabel}
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-[#DC2626] dark:text-red-400">
                              {p.area_ha !== null
                                ? `${p.area_ha.toFixed(isHansenPoly ? 4 : 2)} ${t.common.hectares}`
                                : t.notAvailable}
                            </dd>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.coordinatesLabel}
                            </dt>
                            <dd className="flex items-center gap-1.5 font-mono tabular-nums text-[#17251D] dark:text-white">
                              <span>{formatCoords(centroid[0], centroid[1])}</span>
                              <button
                                type="button"
                                onClick={() => handleCopyCoords(p.id, centroid[0], centroid[1])}
                                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                                title={t.common.copyCoordinates}
                                aria-label={t.common.copyCoordinates}
                              >
                                {copiedId === p.id ? (
                                  <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </dd>
                          </div>

                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.sourceLabel}
                            </dt>
                            <dd className="mt-0.5 font-medium text-[#17251D] dark:text-white">
                              {p.data_source}
                            </dd>
                          </div>

                          <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800">
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {t.monitoringUi.inspectionStatusLabel}
                            </dt>
                            <dd className="mt-1 font-medium text-[#17251D] dark:text-white">
                              {selectedTask ? (
                                <span className="text-[#287A4B] dark:text-[#74C69D]">
                                  {t.workflowStages[selectedTask.stage]} ·{' '}
                                  {selectedTask.inspectorName}
                                </span>
                              ) : (
                                <span className="text-slate-500">
                                  {t.monitoringUi.notAssignedYet}
                                </span>
                              )}
                            </dd>
                          </div>
                        </dl>

                        <div className="space-y-2.5">
                          {isHansenPoly && (
                            <details className="group rounded-xl bg-[#F7F8F7] text-[11px] text-slate-600 dark:bg-[#192820] dark:text-slate-300">
                              <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-semibold text-[#17251D] dark:text-white">
                                <span className="flex items-center gap-1.5">
                                  <Info className="h-3.5 w-3.5 text-[#287A4B]" />
                                  <span>{t.monitoringUi.historicalNoticeTitle}</span>
                                </span>
                                <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform group-open:rotate-180" />
                              </summary>
                              <p className="border-t border-slate-200/70 px-3 py-2 leading-relaxed dark:border-slate-700">
                                {t.monitoringUi.historicalNoticeBody}
                              </p>
                            </details>
                          )}

                          {!isHansenPoly && (
                            <button
                              type="button"
                              onClick={() => openBeforeAfter(p.id)}
                              className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-[#17251D] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
                            >
                              <Columns2 className="h-4 w-4 text-[#287A4B]" />
                              <span>{t.common.viewBeforeAfter}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              /* Polygon Browser & Search List inside Collapsible Panel */
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div>
                    <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                      {t.monitoringUi.polygonsListTitle} ({visibleIncidents.length})
                    </h2>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                      {t.monitoringUi.selectPolygonSub}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailsOpen(false)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    title={t.mapUi.hideDetailsPanel}
                    aria-label={t.mapUi.hideDetailsPanel}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.mapUi.searchPolygonsPlaceholder}
                      className="min-h-[34px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] pr-3 pl-8 text-xs text-[#17251D] placeholder:text-slate-400 focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
                  {panelFilteredIncidents.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      {t.monitoringUi.noPolygonsForYear}
                    </div>
                  ) : (
                    panelFilteredIncidents.map(({ feature }) => {
                      const fp = feature.properties;
                      const isH = fp.data_source.includes('Hansen');
                      const linkedTask = tasks.find((tk) => tk.incidentId === fp.id);
                      return (
                        <button
                          key={fp.id}
                          type="button"
                          onClick={() => handleSelectPolygon(fp.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/75 bg-[#F7F8F7]/65 px-3 py-2 text-left text-xs transition-colors hover:border-[#287A4B] hover:bg-[#E8F5EC]/50 dark:border-slate-800 dark:bg-[#192820]/65 dark:hover:border-[#287A4B]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#DC2626]" />
                              <span className="truncate font-mono font-semibold text-[#17251D] dark:text-white">
                                {fp.id}
                              </span>
                            </div>
                            <div className="mt-0.5 pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                              {fp.loss_year ?? '—'}
                              {linkedTask && ` · ${t.workflowStages[linkedTask.stage]}`}
                            </div>
                          </div>

                          <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#DC2626] dark:text-red-400">
                            {fp.area_ha !== null
                              ? `${fp.area_ha.toFixed(isH ? 4 : 2)} ${t.common.hectares}`
                              : t.notAvailable}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-slate-100 p-3 dark:border-slate-800">
                  <details className="group rounded-xl bg-[#F7F8F7] text-[11px] text-slate-600 dark:bg-[#192820] dark:text-slate-300">
                    <summary className="flex min-h-[34px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-1.5 font-semibold text-[#17251D] dark:text-white">
                      <span className="flex items-center gap-1.5">
                        <Info className="h-3.5 w-3.5 text-[#287A4B]" />
                        <span>{t.monitoringUi.historicalNoticeTitle}</span>
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="border-t border-slate-200/70 px-3 py-2 leading-relaxed dark:border-slate-700">
                      {t.monitoringUi.historicalNoticeBody}
                    </p>
                  </details>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
