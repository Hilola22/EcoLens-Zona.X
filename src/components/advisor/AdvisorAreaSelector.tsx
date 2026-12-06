import React, { useMemo, useState } from 'react';
import { MapPin, RefreshCw, Search, Sparkles } from 'lucide-react';
import { AdvisorTargetOption } from '../../types/aiAdvisor';
import { useForestGuard } from '../../context/ForestGuardContext';

interface AdvisorAreaSelectorProps {
  options: AdvisorTargetOption[];
  selectedTargetId: string;
  onSelectTarget: (id: string) => void;
  onGenerate: () => void;
  isLoading: boolean;
  hasGenerated: boolean;
  geminiConfigured: boolean | null;
}

export const AdvisorAreaSelector: React.FC<AdvisorAreaSelectorProps> = ({
  options,
  selectedTargetId,
  onSelectTarget,
  onGenerate,
  isLoading,
  hasGenerated,
  geminiConfigured,
}) => {
  const { t } = useForestGuard();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOptions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.id.toLowerCase().includes(q) ||
        opt.label.toLowerCase().includes(q) ||
        opt.sublabel.toLowerCase().includes(q) ||
        (opt.lossYear !== null && String(opt.lossYear).includes(q))
    );
  }, [options, searchTerm]);

  const polygonOptions = useMemo(
    () => filteredOptions.filter((o) => o.type === 'polygon'),
    [filteredOptions]
  );
  const clusterOptions = useMemo(
    () => filteredOptions.filter((o) => o.type === 'cluster'),
    [filteredOptions]
  );

  const selectedOption =
    options.find((o) => o.id === selectedTargetId) || options[0] || null;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label
              htmlFor="advisor-search-input"
              className="mb-1.5 block text-xs font-medium text-[#64748B] dark:text-slate-400"
            >
              {t.common.searchPlaceholder}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="advisor-search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.aiAdvisorUi.searchAreaPlaceholder}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] pr-3 pl-9 text-xs text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              />
            </div>
          </div>

          <div className="sm:col-span-7">
            <label
              htmlFor="advisor-area-select"
              className="mb-1.5 block text-xs font-medium text-[#64748B] dark:text-slate-400"
            >
              {t.aiAdvisorUi.areaSelectorLabel}
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#287A4B]" />
              <select
                id="advisor-area-select"
                value={selectedTargetId}
                onChange={(e) => onSelectTarget(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] pr-3 pl-9 text-xs font-medium text-[#17251D] focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              >
                {clusterOptions.length > 0 && (
                  <optgroup label={t.aiAdvisorUi.clustersGroupLabel}>
                    {clusterOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({opt.areaHa.toFixed(4)} {t.common.hectares})
                      </option>
                    ))}
                  </optgroup>
                )}
                {polygonOptions.length > 0 && (
                  <optgroup label={t.aiAdvisorUi.polygonsGroupLabel}>
                    {polygonOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} — {opt.areaHa.toFixed(4)} {t.common.hectares}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center lg:shrink-0">
          <button
            type="button"
            onClick={onGenerate}
            disabled={isLoading || !selectedOption}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#163D2B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#287A4B] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : hasGenerated ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {isLoading
                ? t.aiAdvisorUi.analyzingBtn
                : hasGenerated
                  ? t.aiAdvisorUi.refreshBtn
                  : t.aiAdvisorUi.analyzeBtn}
            </span>
          </button>
        </div>
      </div>

      {selectedOption && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-[#64748B] dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold text-[#17251D] dark:text-white">
              {selectedOption.id}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {selectedOption.areaHa.toFixed(4)} {t.common.hectares}
            </span>
            <span aria-hidden="true">·</span>
            <span>{selectedOption.sublabel}</span>
          </div>
          {geminiConfigured !== null && (
            <span className="text-[11px] font-medium text-[#287A4B] dark:text-[#74C69D]">
              {geminiConfigured ? t.aiAdvisorUi.geminiActiveBadge : t.aiAdvisorUi.fallbackBadge}
            </span>
          )}
        </div>
      )}
    </section>
  );
};
