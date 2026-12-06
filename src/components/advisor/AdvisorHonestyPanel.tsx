import React from 'react';
import { AlertCircle, Calculator, CheckCircle2, HelpCircle, Sparkles } from 'lucide-react';
import {
  AdvisorAnalysisEnvelope,
  DeterministicAdvisorBundle,
} from '../../types/aiAdvisor';
import { useForestGuard } from '../../context/ForestGuardContext';

interface AdvisorHonestyPanelProps {
  bundle: DeterministicAdvisorBundle;
  analysis: AdvisorAnalysisEnvelope | null;
}

export const AdvisorHonestyPanel: React.FC<AdvisorHonestyPanelProps> = ({
  bundle,
  analysis,
}) => {
  const { t } = useForestGuard();
  const { verifiedFacts: vf, waterAndLand: wl, planting, budget, missingData } = bundle;
  const closestWater = wl.nearestWaterSources[0];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
      <div className="mb-4 flex flex-col gap-1 border-b border-slate-100 pb-3.5 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
          {t.aiAdvisorUi.honestyBannerTitle}
        </h2>
        <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
          {t.aiAdvisorUi.honestyBannerBody}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {/* 1. Verified Facts */}
        <div className="space-y-2.5 border-b border-slate-100 pb-4 md:border-b-0 md:border-r md:pr-4 md:pb-0 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#287A4B]" />
            <span>{t.aiAdvisorUi.verifiedFactsTitle}</span>
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[#64748B] dark:text-slate-400">{t.monitoringUi.areaLabel}</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                {vf.areaHa.toFixed(4)} {t.common.hectares}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[#64748B] dark:text-slate-400">{t.monitoringUi.observationYear}</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                {vf.lossYears.length > 0 ? vf.lossYears.join(', ') : t.notAvailable}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[#64748B] dark:text-slate-400">{t.monitoringUi.coordinatesLabel}</dt>
              <dd className="font-mono text-[11px] tabular-nums text-[#17251D] dark:text-white">
                {vf.coordinatesFormatted}
              </dd>
            </div>
            <div className="pt-1 text-[11px] leading-snug text-[#64748B] dark:text-slate-400">
              <span>{vf.dataSource}</span>
              <span aria-hidden="true"> · </span>
              <span>{vf.inspectionStatusLabel}</span>
            </div>
            {vf.smartAnalysis && (
              <div className="text-[11px] font-medium text-[#287A4B] dark:text-[#74C69D]">
                {t.monitoringUi.smartAnalysisTitle}: {vf.smartAnalysis.completenessPct}% ({vf.smartAnalysis.counts.passed}/{vf.smartAnalysis.counts.total})
              </div>
            )}
          </dl>
        </div>

        {/* 2. Calculated Estimates */}
        <div className="space-y-2.5 border-b border-slate-100 pb-4 md:border-b-0 md:pb-0 xl:border-r xl:pr-4 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17251D] dark:text-white">
            <Calculator className="h-4 w-4 shrink-0 text-[#287A4B]" />
            <span>{t.aiAdvisorUi.calculatedEstimatesTitle}</span>
          </div>
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[#64748B] dark:text-slate-400">{t.aiAdvisorUi.totalSeedlingsLabel}</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                {planting.totalSeedlings.toLocaleString()}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[#64748B] dark:text-slate-400">{t.aiAdvisorUi.distanceCol}</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                {closestWater ? `${closestWater.distanceKm.toFixed(2)} km` : t.notAvailable}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[#64748B] dark:text-slate-400">{t.aiAdvisorUi.totalBudgetLabel}</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#163D2B] dark:text-[#9CE0B6]">
                {budget.totalBudgetUzs.toLocaleString()} UZS
              </dd>
            </div>
            <div className="pt-1 text-[11px] leading-snug text-[#64748B] dark:text-slate-400">
              {planting.formulaDescription}
            </div>
          </dl>
        </div>

        {/* 3. AI Recommendations */}
        <div className="space-y-2.5 border-b border-slate-100 pb-4 md:border-b-0 md:border-r md:pr-4 md:pb-0 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17251D] dark:text-white">
            <Sparkles className="h-4 w-4 shrink-0 text-[#287A4B]" />
            <span>{t.aiAdvisorUi.aiRecommendationsTitle}</span>
          </div>
          {analysis ? (
            <div className="space-y-1.5 text-xs">
              <div className="text-[11px] font-medium text-[#287A4B] dark:text-[#74C69D]">
                {analysis.provider === 'gemini'
                  ? t.aiAdvisorUi.geminiActiveBadge
                  : t.aiAdvisorUi.fallbackBadge}
                <span aria-hidden="true"> · </span>
                <span className="font-mono">{analysis.generatedAt.slice(0, 16).replace('T', ' ')}</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {analysis.recommendation.executiveSummary}
              </p>
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.notGeneratedHint}
            </p>
          )}
        </div>

        {/* 4. Missing / Unavailable Data */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
            <HelpCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{t.aiAdvisorUi.missingDataTitle}</span>
          </div>
          <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            {missingData.slice(0, 4).map((item) => (
              <li key={item.key} className="flex items-start gap-1.5">
                <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  <span className="font-medium text-[#17251D] dark:text-white">{item.label}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {item.status === 'coming_soon'
                      ? t.monitoringUi.statusComingSoon
                      : t.monitoringUi.statusUnavailable}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
