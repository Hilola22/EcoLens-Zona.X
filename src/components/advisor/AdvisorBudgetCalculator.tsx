import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CostEstimationResult,
  EditableUnitPrices,
} from '../../types/aiAdvisor';
import { useForestGuard } from '../../context/ForestGuardContext';

interface AdvisorBudgetCalculatorProps {
  unitPrices: EditableUnitPrices;
  onChangeUnitPrices: (next: EditableUnitPrices) => void;
  onResetUnitPrices: () => void;
  budget: CostEstimationResult;
}

export const AdvisorBudgetCalculator: React.FC<AdvisorBudgetCalculatorProps> = ({
  unitPrices,
  onChangeUnitPrices,
  onResetUnitPrices,
  budget,
}) => {
  const { t } = useForestGuard();

  const updateNum = (field: keyof EditableUnitPrices, raw: string) => {
    const parsed = Number(raw);
    const val = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    onChangeUnitPrices({
      ...unitPrices,
      [field]: field === 'maintenanceYears' ? Math.max(1, Math.min(5, Math.round(val || 1))) : val,
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-[#17251D] dark:text-white">
            {t.aiAdvisorUi.budgetTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.budgetSub}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetUnitPrices}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#17251D] transition-colors hover:border-[#287A4B] dark:border-slate-700 dark:text-white whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#287A4B]" />
          <span>{t.aiAdvisorUi.resetPricesBtn}</span>
        </button>
      </div>

      {/* Editable Unit Prices Grid */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs">
          <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.unitPriceLabels.seedling}
          </span>
          <input
            type="number"
            min={0}
            step={500}
            value={unitPrices.seedlingUnitPriceUzs}
            onChange={(e) => updateNum('seedlingUnitPriceUzs', e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </label>

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.unitPriceLabels.planting}
          </span>
          <input
            type="number"
            min={0}
            step={500}
            value={unitPrices.plantingPerSeedlingUzs}
            onChange={(e) => updateNum('plantingPerSeedlingUzs', e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </label>

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.unitPriceLabels.irrigation}
          </span>
          <input
            type="number"
            min={0}
            step={100000}
            value={unitPrices.irrigationPerHaYearUzs}
            onChange={(e) => updateNum('irrigationPerHaYearUzs', e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </label>

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.unitPriceLabels.transport}
          </span>
          <input
            type="number"
            min={0}
            step={10000}
            value={unitPrices.transportPerKmHaUzs}
            onChange={(e) => updateNum('transportPerKmHaUzs', e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </label>

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.unitPriceLabels.maintenance}
          </span>
          <input
            type="number"
            min={0}
            step={100000}
            value={unitPrices.maintenancePerHaYearUzs}
            onChange={(e) => updateNum('maintenancePerHaYearUzs', e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </label>

        <label className="block text-xs">
          <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.unitPriceLabels.years}
          </span>
          <input
            type="number"
            min={1}
            max={5}
            step={1}
            value={unitPrices.maintenanceYears}
            onChange={(e) => updateNum('maintenanceYears', e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </label>

        <label className="block text-xs sm:col-span-2">
          <span className="mb-1 block font-medium text-[#64748B] dark:text-slate-400">
            {t.aiAdvisorUi.unitPriceLabels.survey}
          </span>
          <input
            type="number"
            min={0}
            step={100000}
            value={unitPrices.ecologicalSurveyFlatUzs}
            onChange={(e) => updateNum('ecologicalSurveyFlatUzs', e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 font-mono text-xs tabular-nums text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </label>
      </div>

      {/* Itemized Budget Table */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[#64748B] dark:border-slate-800 dark:text-slate-400">
              <th className="py-2.5 pr-4 font-medium">{t.aiAdvisorUi.expenseItemCol}</th>
              <th className="py-2.5 pr-4 font-medium">{t.aiAdvisorUi.formulaCol}</th>
              <th className="py-2.5 text-right font-medium">{t.aiAdvisorUi.subtotalCol}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {budget.lineItems.map((item) => (
              <tr key={item.id} className="hover:bg-[#F7F8F7]/70 dark:hover:bg-[#192820]/50">
                <td className="py-2.5 pr-4 font-medium text-[#17251D] dark:text-white">
                  {item.label}
                </td>
                <td className="py-2.5 pr-4 font-mono text-[11px] tabular-nums text-[#64748B] dark:text-slate-400">
                  {item.formula}
                </td>
                <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                  {item.subtotalUzs.toLocaleString()} UZS
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 dark:border-slate-700">
              <td className="pt-3 pr-4 text-sm font-bold text-[#163D2B] dark:text-[#9CE0B6]">
                {t.aiAdvisorUi.totalBudgetLabel}
              </td>
              <td className="pt-3 pr-4 font-mono text-xs tabular-nums text-[#64748B] dark:text-slate-400">
                {t.aiAdvisorUi.costPerHaLabel}: {budget.costPerHectareUzs.toLocaleString()} UZS/ga
              </td>
              <td className="pt-3 text-right font-mono text-base font-bold tabular-nums text-[#163D2B] dark:text-[#9CE0B6]">
                {budget.totalBudgetUzs.toLocaleString()} UZS
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-3 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-[#64748B] dark:border-slate-800 dark:text-slate-400">
        {budget.disclaimer}
      </p>
    </section>
  );
};
