import React from 'react';
import {
  AlertTriangle,
  Droplets,
  Leaf,
  ShieldAlert,
  Sparkles,
  Sprout,
  Trees,
  UserPlus,
} from 'lucide-react';
import {
  AdvisorAnalysisEnvelope,
  DeterministicAdvisorBundle,
  PlantingSpacingPreset,
} from '../../types/aiAdvisor';
import { SPACING_PRESETS } from '../../services/ai/aiConfig';
import { useForestGuard } from '../../context/ForestGuardContext';

interface AdvisorRecommendationsViewProps {
  bundle: DeterministicAdvisorBundle;
  analysis: AdvisorAnalysisEnvelope | null;
  isLoading: boolean;
  spacingPreset: PlantingSpacingPreset;
  onChangeSpacingPreset: (preset: PlantingSpacingPreset) => void;
  effectiveAreaSharePct: number;
  onChangeEffectiveAreaSharePct: (pct: number) => void;
  mortalityBufferPct: number;
  onChangeMortalityBufferPct: (pct: number) => void;
  onGenerate: () => void;
}

export const AdvisorRecommendationsView: React.FC<AdvisorRecommendationsViewProps> = ({
  bundle,
  analysis,
  isLoading,
  spacingPreset,
  onChangeSpacingPreset,
  effectiveAreaSharePct,
  onChangeEffectiveAreaSharePct,
  mortalityBufferPct,
  onChangeMortalityBufferPct,
  onGenerate,
}) => {
  const { t, openAssignModal } = useForestGuard();
  const { verifiedFacts: vf, waterAndLand: wl, planting } = bundle;
  const rec = analysis?.recommendation || null;

  const irrigationTierText =
    wl.irrigationDemandTier === 'low_proximity'
      ? t.aiAdvisorUi.tierLow
      : wl.irrigationDemandTier === 'moderate_haulage'
        ? t.aiAdvisorUi.tierModerate
        : t.aiAdvisorUi.tierHigh;

  return (
    <div className="space-y-5">
      {/* 1. Forest Restoration & Programmatic Seedling Calculator */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Trees className="h-4 w-4 text-[#287A4B]" />
            <h2 className="text-base font-semibold text-[#17251D] dark:text-white">
              {t.aiAdvisorUi.restorationTitle}
            </h2>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#64748B] dark:text-slate-400">
            {planting.effectiveAreaHa.toFixed(4)} {t.common.hectares} · {planting.spacingMetersLabel}
          </span>
        </div>

        {/* Programmatic Spacing & Density Controls */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-xs">
            <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.spacingLabel}
            </span>
            <select
              value={spacingPreset}
              onChange={(e) => onChangeSpacingPreset(e.target.value as PlantingSpacingPreset)}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 text-xs font-medium text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
            >
              {(Object.keys(SPACING_PRESETS) as PlantingSpacingPreset[]).map((key) => (
                <option key={key} value={key}>
                  {SPACING_PRESETS[key].label} ({SPACING_PRESETS[key].densityPerHa}/ha)
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.effectiveAreaShareLabel}
            </span>
            <input
              type="number"
              min={10}
              max={100}
              step={5}
              value={effectiveAreaSharePct}
              onChange={(e) => onChangeEffectiveAreaSharePct(Number(e.target.value) || 100)}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.mortalityBufferLabel}
            </span>
            <input
              type="number"
              min={0}
              max={50}
              step={5}
              value={mortalityBufferPct}
              onChange={(e) => onChangeMortalityBufferPct(Number(e.target.value) || 0)}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
            />
          </label>
        </div>

        {/* Calculated Seedling Totals Strip */}
        <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-100 py-3 dark:divide-slate-800 dark:border-slate-800">
          <div className="pr-3">
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.baseSeedlingsLabel}
            </div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#17251D] dark:text-white">
              {planting.baseSeedlings.toLocaleString()}
            </div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.bufferSeedlingsLabel}
            </div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#17251D] dark:text-white">
              +{planting.bufferSeedlings.toLocaleString()}
            </div>
          </div>
          <div className="pl-3">
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.totalSeedlingsLabel}
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#163D2B] dark:text-[#9CE0B6]">
              {planting.totalSeedlings.toLocaleString()}
            </div>
          </div>
        </div>

        {/* AI Suitability Gate, Native Species, Season & Maintenance */}
        {isLoading ? (
          <div className="mt-4 space-y-2.5 py-2">
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : rec ? (
          <div className="mt-4 space-y-5">
            {/* Suitability Gate */}
            <div className="rounded-xl bg-amber-50/70 p-3.5 dark:bg-amber-950/30">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{t.aiAdvisorUi.suitabilityTitle}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-amber-950/90 dark:text-amber-100/90">
                {rec.suitabilityAssessment.rationale}
              </p>
              <div className="mt-2.5 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                {t.aiAdvisorUi.suitabilityPrerequisites}
              </div>
              <ul className="mt-1 space-y-1 text-xs text-amber-950/85 dark:text-amber-100/85">
                {rec.suitabilityAssessment.ecologicalPrerequisites.map((req, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Strategy */}
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {rec.forestRestoration.strategy}
            </p>

            {/* Native Tree Species */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#17251D] dark:text-white">
                <Sprout className="h-4 w-4 text-[#287A4B]" />
                <span>{t.aiAdvisorUi.speciesTitle}</span>
              </div>
              <div className="divide-y divide-slate-100 border-y border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {rec.forestRestoration.speciesRecommendations.map((sp, idx) => (
                  <div key={idx} className="py-2.5 text-xs">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                        {sp.localName}
                      </span>
                      <span className="font-mono text-[11px] italic text-[#64748B] dark:text-slate-400">
                        {sp.latinName}
                      </span>
                    </div>
                    <div className="mt-1 text-slate-700 dark:text-slate-300">
                      {sp.roleInEcosystem}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                      {sp.suitabilityNote}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Season & Maintenance */}
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold text-[#17251D] dark:text-white">
                  {t.aiAdvisorUi.seasonAndMaintenanceTitle}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {rec.forestRestoration.plantingSeasonAdvice}
                </p>
              </div>
              <div className="sm:pt-5">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {rec.forestRestoration.maintenanceGuidance}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl bg-[#F7F8F7] p-4 sm:flex-row sm:items-center dark:bg-[#192820]">
            <div>
              <div className="text-xs font-semibold text-[#17251D] dark:text-white">
                {t.aiAdvisorUi.notGeneratedYet}
              </div>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                {t.aiAdvisorUi.notGeneratedHint}
              </p>
            </div>
            <button
              type="button"
              onClick={onGenerate}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#287A4B] whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.aiAdvisorUi.analyzeBtn}</span>
            </button>
          </div>
        )}
      </section>

      {/* 2. Water Resources & Land Analysis */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-[#287A4B]" />
            <h2 className="text-base font-semibold text-[#17251D] dark:text-white">
              {t.aiAdvisorUi.waterLandTitle}
            </h2>
          </div>
          <span className="text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
            {irrigationTierText}
          </span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">{t.aiAdvisorUi.waterFeatureCol}</th>
                <th className="py-2 pr-4 font-medium">{t.aiAdvisorUi.distanceCol}</th>
                <th className="py-2 font-medium">{t.aiAdvisorUi.referenceTypeCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {wl.nearestWaterSources.map((ws) => (
                <tr key={ws.id}>
                  <td className="py-2.5 pr-4 font-medium text-[#17251D] dark:text-white">
                    {ws.name}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                    {ws.distanceMeters.toLocaleString()} m ({ws.distanceKm.toFixed(2)} km)
                  </td>
                  <td className="py-2.5 text-[11px] text-[#64748B] dark:text-slate-400">
                    {ws.sourceNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2 dark:border-slate-800">
          <div>
            <span className="text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.nearestRoadLabel}:{' '}
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
              {wl.nearestRoad
                ? `${wl.nearestRoad.name} (${wl.nearestRoad.distanceKm.toFixed(2)} km)`
                : t.notAvailable}
            </span>
          </div>
          <div>
            <span className="text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.soilAndSlopeLabel}:{' '}
            </span>
            <span className="font-medium text-amber-800 dark:text-amber-300">
              {wl.slopeDeg !== null ? `${wl.slopeDeg.toFixed(1)}°` : t.monitoringUi.statusUnavailable}
            </span>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[#64748B] dark:text-slate-400">
          {wl.waterCaveat}
        </p>

        {rec && (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
            <p>{rec.waterAndLandGuidance.waterAccessInterpretation}</p>
            <p>{rec.waterAndLandGuidance.irrigationStrategy}</p>
            <p className="font-medium text-[#17251D] dark:text-white">
              {rec.waterAndLandGuidance.terrainAndSoilCaution}
            </p>
          </div>
        )}
      </section>

      {/* 3. Deforestation Prevention & Targeted Monitoring */}
      {rec && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#287A4B]" />
              <h2 className="text-base font-semibold text-[#17251D] dark:text-white">
                {t.aiAdvisorUi.preventionTitle}
              </h2>
            </div>
            {vf.targetType === 'polygon' && (
              <button
                type="button"
                onClick={() => openAssignModal(vf.targetId)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#17251D] transition-colors hover:border-[#287A4B] dark:border-slate-700 dark:text-white whitespace-nowrap shrink-0"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#287A4B]" />
                <span>{t.aiAdvisorUi.assignInspectorCta}</span>
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <h3 className="text-xs font-semibold text-[#17251D] dark:text-white">
                {t.aiAdvisorUi.monitoringCol}
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {rec.deforestationPrevention.monitoringRecommendations.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#287A4B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#17251D] dark:text-white">
                {t.aiAdvisorUi.measuresCol}
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {rec.deforestationPrevention.preventiveMeasures.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#287A4B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#17251D] dark:text-white">
                {t.aiAdvisorUi.verificationCol}
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {rec.deforestationPrevention.verificationPriorities.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* 4. Environmental Development & Prioritized Action Plan */}
      {rec && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <Leaf className="h-4 w-4 text-[#287A4B]" />
            <h2 className="text-base font-semibold text-[#17251D] dark:text-white">
              {t.aiAdvisorUi.envDevTitle}
            </h2>
          </div>

          <p className="mt-3.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {rec.environmentalDevelopment.expansionOpportunity}
          </p>

          <div className="mt-4">
            <h3 className="text-xs font-semibold text-[#17251D] dark:text-white">
              {t.aiAdvisorUi.benefitsTitle}
            </h3>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {rec.environmentalDevelopment.expectedBenefits.map((b, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#287A4B]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="mb-3 text-xs font-semibold text-[#17251D] dark:text-white">
              {t.aiAdvisorUi.actionPlanTitle}
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-[#E8F5EC]/60 p-3.5 dark:bg-[#1E3B2B]/40">
                <div className="text-xs font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                  {t.aiAdvisorUi.shortTermLabel}
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {rec.environmentalDevelopment.actionPlan.shortTerm.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
                <div className="text-xs font-semibold text-[#17251D] dark:text-white">
                  {t.aiAdvisorUi.mediumTermLabel}
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {rec.environmentalDevelopment.actionPlan.mediumTerm.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
                <div className="text-xs font-semibold text-[#17251D] dark:text-white">
                  {t.aiAdvisorUi.longTermLabel}
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {rec.environmentalDevelopment.actionPlan.longTerm.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {rec.honestyCaveats.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                {t.aiAdvisorUi.caveatsTitle}
              </div>
              <ul className="mt-1 space-y-1 text-[11px] text-[#64748B] dark:text-slate-400">
                {rec.honestyCaveats.map((cav, idx) => (
                  <li key={idx}>• {cav}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
