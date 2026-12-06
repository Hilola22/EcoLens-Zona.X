import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Sliders, RotateCcw, AlertTriangle, UserCheck, Info } from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { ForestMap } from '../components/ForestMap';
import { DEFAULT_PRIORITY_WEIGHTS, NORMALIZATION_RULES_DOC } from '../services/scoringEngine';

export const PrioritiesPage: React.FC = () => {
  const {
    filteredIncidents,
    priorityWeights,
    setPriorityWeights,
    missingPolicy,
    setMissingPolicy,
    openAssignModal,
    setDetailIncidentId,
    setPage,
    t,
  } = useForestGuard();

  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);

  const ranked = useMemo(() => {
    return [...filteredIncidents].sort((a, b) => {
      const sa = a.priority.score ?? -1;
      const sb = b.priority.score ?? -1;
      return sb - sa;
    });
  }, [filteredIncidents]);

  const activeIncident =
    ranked.find((r) => r.feature.properties.id === focusedId) || ranked[0] || null;

  const weightTotal =
    priorityWeights.area +
    priorityWeights.protectedArea +
    priorityWeights.slope +
    priorityWeights.waterProximity +
    priorityWeights.recency;

  const breakdownChartData = activeIncident
    ? activeIncident.priority.factors.map((f) => ({
        factor: f.label.replace(' Overlap', '').replace(' Proximity', ''),
        points: f.weightedContribution ?? 0,
        normalized: f.normalizedScore ?? 0,
      }))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.nav.priorities}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Explainable multi-criteria inspection ranking (0–100) — transforming detections into
            actionable field queues
          </p>
        </div>
        <button
          onClick={() => setShowRules(!showRules)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-[#121D17]"
        >
          <Info className="h-3.5 w-3.5 text-[#287A4B]" />
          {showRules ? 'Hide Normalization Rules' : 'View Normalization Rules'}
        </button>
      </div>

      {/* Scientific Caveat Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <strong>Decision-Support Heuristic Notice:</strong> This priority index ranks where
          forestry inspectors should investigate first based on patch size, reserve overlap, terrain
          slope, water proximity, and recency. It is <strong>not</strong> a calibrated AI
          probability of illegal logging or a scientifically validated landslide prediction model.
        </div>
      </div>

      {showRules && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#121D17]">
          <div className="mb-2 font-semibold text-[#17251D] dark:text-white">
            Scoring Equation &amp; Normalization Rules
          </div>
          <p className="mb-3 font-mono text-[11px] text-[#287A4B]">
            Priority = 0.25 × AreaScore + 0.25 × ProtectedAreaScore + 0.20 × SlopeScore + 0.15 ×
            WaterProximityScore + 0.15 × RecencyScore
          </p>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {NORMALIZATION_RULES_DOC.map((r) => (
              <div key={r.factor} className="rounded-lg bg-[#F5F7F6] p-2.5 dark:bg-[#192820]">
                <div className="font-semibold text-[#17251D] dark:text-white">{r.factor}</div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">{r.rule}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Configurable Weights & Priority Map */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Editable Weights Panel */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17] xl:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#17251D] dark:text-white">
              <Sliders className="h-4 w-4 text-[#287A4B]" />
              Scoring Weights
            </div>
            <button
              onClick={() => setPriorityWeights(DEFAULT_PRIORITY_WEIGHTS)}
              className="inline-flex items-center gap-1 text-xs text-[#287A4B] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset defaults
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {(
              [
                { key: 'area', label: 'Affected Area' },
                { key: 'protectedArea', label: 'Protected-Area Overlap' },
                { key: 'slope', label: 'Terrain Slope' },
                { key: 'waterProximity', label: 'Water Proximity' },
                { key: 'recency', label: 'Event Recency' },
              ] as const
            ).map((item) => (
              <div key={item.key}>
                <div className="flex justify-between font-medium">
                  <span>{item.label}</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(priorityWeights[item.key] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.6}
                  step={0.05}
                  value={priorityWeights[item.key]}
                  onChange={(e) =>
                    setPriorityWeights({
                      ...priorityWeights,
                      [item.key]: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full accent-[#287A4B]"
                />
              </div>
            ))}

            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
              <span className="text-slate-500">Total weight sum (auto-normalized):</span>
              <span className="font-mono font-semibold tabular-nums">
                {Math.round(weightTotal * 100)}%
              </span>
            </div>

            <div className="rounded-lg bg-[#F5F7F6] p-3 dark:bg-[#192820]">
              <div className="mb-1.5 font-semibold text-[#17251D] dark:text-white">
                Missing Input Policy
              </div>
              <div className="space-y-1.5">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="missingPolicy"
                    checked={missingPolicy === 'mark_incomplete'}
                    onChange={() => setMissingPolicy('mark_incomplete')}
                    className="accent-[#287A4B]"
                  />
                  <span>Mark score as Incomplete (strict)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="missingPolicy"
                    checked={missingPolicy === 'reweight_available'}
                    onChange={() => setMissingPolicy('reweight_available')}
                    className="accent-[#287A4B]"
                  />
                  <span>Explicitly recalculate using available weights</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Priority Map */}
        <div className="xl:col-span-8">
          <ForestMap
            heightClass="h-[370px]"
            focusIncidentId={activeIncident?.feature.properties.id || null}
            onIncidentSelect={(id) => setFocusedId(id)}
          />
        </div>
      </div>

      {/* Ranked Table + Score Breakdown Explanation */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121D17] lg:col-span-7">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold dark:border-slate-800">
            Ranked Inspection Priority Queue ({ranked.length})
          </div>
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F5F7F6] text-[#64748B] dark:border-slate-800 dark:bg-[#192820] dark:text-slate-300">
              <tr>
                <th className="px-3 py-2.5 font-medium">Rank</th>
                <th className="px-3 py-2.5 font-medium">Incident</th>
                <th className="px-3 py-2.5 text-right font-medium">Area</th>
                <th className="px-3 py-2.5 text-right font-medium">Score</th>
                <th className="px-3 py-2.5 font-medium">Evidence</th>
                <th className="px-3 py-2.5 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ranked.map(({ feature, priority }, idx) => {
                const p = feature.properties;
                const isActive = activeIncident?.feature.properties.id === p.id;
                return (
                  <tr
                    key={p.id}
                    onClick={() => setFocusedId(p.id)}
                    className={`cursor-pointer ${
                      isActive
                        ? 'bg-[#E8F5EC] dark:bg-[#1E3B2B]/60'
                        : 'hover:bg-[#F5F7F6] dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3 py-2.5 font-mono tabular-nums text-slate-500">
                      #{idx + 1}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-mono font-semibold text-[#17251D] dark:text-white">
                        {p.id}
                      </div>
                      <div className="text-[11px] text-slate-500">{p.district}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {p.area_ha ?? 'N/A'} ha
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums">
                      <span
                        className={
                          priority.category === 'high'
                            ? 'text-[#DC2626]'
                            : priority.category === 'medium'
                              ? 'text-[#D97706]'
                              : priority.category === 'low'
                                ? 'text-[#287A4B]'
                                : 'text-slate-500'
                        }
                      >
                        {priority.score !== null ? `${priority.score}/100` : 'Incomplete'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 capitalize">{p.evidence_quality}</td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openAssignModal(p.id);
                        }}
                        className="inline-flex items-center gap-1 rounded bg-[#163D2B] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#287A4B]"
                      >
                        <UserCheck className="h-3 w-3" />
                        Assign
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Selected Score Breakdown Chart & Explanation */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17] lg:col-span-5">
          {!activeIncident ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Select an incident from the table to view its score breakdown.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs text-[#64748B]">Explainable Priority Breakdown</div>
                  <h3 className="font-mono text-base font-bold text-[#17251D] dark:text-white">
                    {activeIncident.feature.properties.id}
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setDetailIncidentId(activeIncident.feature.properties.id);
                    setPage('incidents');
                  }}
                  className="text-xs font-medium text-[#287A4B] hover:underline"
                >
                  Open details →
                </button>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={breakdownChartData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" domain={[0, 35]} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="factor" width={95} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => [`+${val ?? 0} pts`, 'Weighted Contribution']} />
                    <Bar dataKey="points" fill="#287A4B" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-[#17251D] dark:text-white">
                    Top Contributing Factors:{' '}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {activeIncident.priority.topContributors.join(' · ') || 'None'}
                  </span>
                </div>
                {activeIncident.priority.missingInputs.length > 0 && (
                  <div className="rounded-lg bg-amber-50 p-2.5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                    <strong>Missing Inputs:</strong>{' '}
                    {activeIncident.priority.missingInputs.join(', ')}
                  </div>
                )}
                <div className="rounded-lg bg-[#E8F5EC] p-2.5 text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                  <strong>Recommended Action:</strong> {activeIncident.priority.recommendedAction}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
