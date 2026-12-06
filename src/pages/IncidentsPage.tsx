import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Table as TableIcon,
  LayoutGrid,
  ArrowLeft,
  Columns2,
  Download,
  Printer,
  AlertTriangle,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { ForestMap } from '../components/ForestMap';
import { analyzeProbableCause } from '../services/scoringEngine';
import { exportIncidentsAsGeoJson, formatCoords, getGeometryCentroid } from '../utils/geo';
import { InspectionStatus, ProbableCause } from '../types/forest';

export const IncidentsPage: React.FC = () => {
  const {
    allIncidents,
    filteredIncidents,
    detailIncidentId,
    setDetailIncidentId,
    openBeforeAfter,
    pageFilterPreset,
    updateIncidentInspection,
    t,
  } = useForestGuard();

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [minArea, setMinArea] = useState<string>('');
  const [causeFilter, setCauseFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    if (pageFilterPreset?.priority) setPriorityFilter(pageFilterPreset.priority);
    if (pageFilterPreset?.status) setStatusFilter(pageFilterPreset.status);
  }, [pageFilterPreset]);

  const displayed = useMemo(() => {
    return filteredIncidents.filter(({ feature, priority }) => {
      const p = feature.properties;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.id} ${p.district} ${t.causes[p.presumed_cause]} ${p.protected_area_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (yearFilter !== 'all') {
        if (yearFilter === 'unknown') {
          if (p.loss_year !== null) return false;
        } else if (String(p.loss_year) !== yearFilter) {
          return false;
        }
      }
      if (districtFilter !== 'all' && p.region_id !== districtFilter) return false;
      if (minArea && (p.area_ha === null || p.area_ha < Number(minArea))) return false;
      if (causeFilter !== 'all' && p.presumed_cause !== (causeFilter as ProbableCause)) return false;
      if (priorityFilter !== 'all' && priority.category !== priorityFilter) return false;
      if (statusFilter !== 'all' && p.inspection_status !== (statusFilter as InspectionStatus))
        return false;
      return true;
    });
  }, [
    filteredIncidents,
    search,
    yearFilter,
    districtFilter,
    minArea,
    causeFilter,
    priorityFilter,
    statusFilter,
    t.causes,
  ]);

  const detailItem = useMemo(
    () => allIncidents.find((i) => i.feature.properties.id === detailIncidentId) || null,
    [allIncidents, detailIncidentId]
  );

  if (detailItem) {
    const p = detailItem.feature.properties;
    const prio = detailItem.priority;
    const centroid = getGeometryCentroid(detailItem.feature.geometry);
    const causeAnalysis = analyzeProbableCause(p);

    return (
      <div className="space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setDetailIncidentId(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#17251D] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.common.backToList}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => openBeforeAfter(p.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#163D2B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#287A4B]"
            >
              <Columns2 className="h-3.5 w-3.5" />
              {t.common.viewBeforeAfter}
            </button>
            <button
              onClick={() => exportIncidentsAsGeoJson([detailItem.feature], `${p.id}.geojson`)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-[#121D17]"
            >
              <Download className="h-3.5 w-3.5" />
              GeoJSON
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-[#121D17]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Incident Report
            </button>
          </div>
        </div>

        {/* Header Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs text-[#64748B] dark:text-slate-400">
                {p.district} · {p.data_source}
              </div>
              <h1 className="mt-1 font-mono text-2xl font-bold text-[#17251D] dark:text-white">
                {p.id}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
                <span className="flex items-center gap-1 font-mono tabular-nums">
                  <MapPin className="h-3.5 w-3.5 text-[#287A4B]" />
                  {formatCoords(centroid[0], centroid[1])}
                </span>
                <span>·</span>
                <span className="font-mono tabular-nums">
                  {p.area_ha !== null ? `${p.area_ha.toFixed(2)} ha` : t.notAvailable}
                </span>
                <span>·</span>
                <span>
                  {p.detection_start} to {p.detection_end}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-[#64748B] dark:text-slate-400">
                Inspection Priority Score
              </div>
              <div
                className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                  prio.category === 'high'
                    ? 'text-[#DC2626]'
                    : prio.category === 'medium'
                      ? 'text-[#D97706]'
                      : 'text-[#287A4B]'
                }`}
              >
                {prio.score !== null ? `${prio.score} / 100` : 'Incomplete'}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Evidence Quality: <span className="capitalize">{p.evidence_quality}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Map */}
          <div className="lg:col-span-7">
            <ForestMap
              heightClass="h-[380px]"
              incidentsOverride={[detailItem]}
              focusIncidentId={p.id}
              showFullControls={false}
            />
          </div>

          {/* Spectral & Cause Explanation */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]">
              <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                Spectral &amp; Multi-Sensor Indicators
              </h2>
              <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-lg bg-[#F5F7F6] p-2.5 dark:bg-[#192820]">
                  <div className="text-[11px] text-slate-500">NDVI Before</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">
                    {p.ndvi_before !== null ? p.ndvi_before.toFixed(3) : 'N/A'}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F5F7F6] p-2.5 dark:bg-[#192820]">
                  <div className="text-[11px] text-slate-500">NDVI After</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">
                    {p.ndvi_after !== null ? p.ndvi_after.toFixed(3) : 'N/A'}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F5F7F6] p-2.5 dark:bg-[#192820]">
                  <div className="text-[11px] text-slate-500">NDVI Change</div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-[#DC2626]">
                    {p.ndvi_change !== null ? p.ndvi_change.toFixed(3) : 'N/A'}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F5F7F6] p-2.5 dark:bg-[#192820]">
                  <div className="text-[11px] text-slate-500">dNBR</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">
                    {p.dnbr !== null && p.dnbr !== undefined ? p.dnbr.toFixed(2) : 'N/A'}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F5F7F6] p-2.5 dark:bg-[#192820]">
                  <div className="text-[11px] text-slate-500">NDBI Δ</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">
                    {p.ndbi_change !== null && p.ndbi_change !== undefined
                      ? p.ndbi_change.toFixed(2)
                      : 'N/A'}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F5F7F6] p-2.5 dark:bg-[#192820]">
                  <div className="text-[11px] text-slate-500">FIRMS Fires</div>
                  <div className="font-mono text-sm font-semibold tabular-nums">
                    {p.firms_match_count !== null && p.firms_match_count !== undefined
                      ? p.firms_match_count
                      : 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]">
              <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                Probable Cause Analysis: {t.causes[causeAnalysis.cause]}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {causeAnalysis.explanation}
              </p>
              <div className="mt-3 space-y-1 text-xs">
                {causeAnalysis.supportingEvidence.map((ev, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#287A4B]" />
                    <span>{ev}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>{causeAnalysis.caveat}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Priority Breakdown & Inspector Notes */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              Inspection Priority Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
              {prio.recommendedAction}
            </p>
            <div className="mt-4 space-y-2.5 text-xs">
              {prio.factors.map((f) => (
                <div key={f.key} className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <div>
                    <div className="font-medium text-[#17251D] dark:text-white">
                      {f.label} ({Math.round(f.weight * 100)}%)
                    </div>
                    <div className="text-[11px] text-slate-500">{f.rawValueDisplay}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    {f.isMissing ? (
                      <span className="text-amber-600">Missing</span>
                    ) : (
                      <span>
                        {f.normalizedScore}/100 → <strong>+{f.weightedContribution}</strong>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              Inspector Notes &amp; Field Log
            </h2>
            <div className="no-print mt-3 flex gap-2">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Add field verification or desk note..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              />
              <button
                onClick={() => {
                  if (!noteDraft.trim()) return;
                  updateIncidentInspection(p.id, { noteText: noteDraft });
                  setNoteDraft('');
                }}
                className="rounded-lg bg-[#163D2B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#287A4B]"
              >
                Save Note
              </button>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              {(!p.inspector_notes || p.inspector_notes.length === 0) ? (
                <p className="py-4 text-center text-slate-500">No inspector notes recorded yet.</p>
              ) : (
                p.inspector_notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-slate-100 bg-[#F5F7F6] p-2.5 dark:border-slate-800 dark:bg-[#192820]"
                  >
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span className="font-medium text-[#17251D] dark:text-white">{n.author}</span>
                      <span className="font-mono">{n.timestamp}</span>
                    </div>
                    <p className="mt-1 text-slate-700 dark:text-slate-300">{n.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.nav.incidents}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Search, filter, and inspect detected candidate forest loss patches ({displayed.length})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-[#121D17]">
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'table'
                  ? 'bg-[#163D2B] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              {t.common.tableView}
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'cards'
                  ? 'bg-[#163D2B] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {t.common.cardView}
            </button>
          </div>
          <button
            onClick={() =>
              exportIncidentsAsGeoJson(
                displayed.map((i) => i.feature),
                'ecolens_filtered_incidents.geojson'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121D17]"
          >
            <Download className="h-3.5 w-3.5" />
            {t.common.exportGeoJson}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-7 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="relative lg:col-span-2">
          <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="w-full rounded-lg border border-slate-200 bg-[#F5F7F6] py-1.5 pr-3 pl-8 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          />
        </div>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          aria-label="Filter by year"
          className="rounded-lg border border-slate-200 bg-[#F5F7F6] px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
        >
          <option value="all">All Years</option>
          {[2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018].map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
          <option value="unknown">Period-only (no year)</option>
        </select>
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          aria-label="Filter by district"
          className="rounded-lg border border-slate-200 bg-[#F5F7F6] px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
        >
          <option value="all">All Districts</option>
          <option value="bostanlyk">Bostanlyk District</option>
          <option value="zaamin">Zaamin District</option>
        </select>
        <input
          type="number"
          step="0.5"
          min="0"
          placeholder="Min area (ha)"
          value={minArea}
          onChange={(e) => setMinArea(e.target.value)}
          className="rounded-lg border border-slate-200 bg-[#F5F7F6] px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
        />
        <select
          value={causeFilter}
          onChange={(e) => setCauseFilter(e.target.value)}
          aria-label="Filter by probable cause"
          className="rounded-lg border border-slate-200 bg-[#F5F7F6] px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
        >
          <option value="all">All Causes</option>
          <option value="possible_logging">{t.causes.possible_logging}</option>
          <option value="possible_wildfire">{t.causes.possible_wildfire}</option>
          <option value="possible_construction">{t.causes.possible_construction}</option>
          <option value="possible_natural_degradation">
            {t.causes.possible_natural_degradation}
          </option>
          <option value="unknown">{t.causes.unknown}</option>
        </select>
        <div className="flex gap-1.5">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-[#F5F7F6] px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          >
            <option value="all">All Priorities</option>
            <option value="high">High (75–100)</option>
            <option value="medium">Medium (50–74)</option>
            <option value="low">Low (0–49)</option>
            <option value="incomplete">Incomplete</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-[#F5F7F6] px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          >
            <option value="all">All Status</option>
            <option value="pending">{t.statuses.pending}</option>
            <option value="assigned">{t.statuses.assigned}</option>
            <option value="in_progress">{t.statuses.in_progress}</option>
            <option value="verified_forest_loss">{t.statuses.verified_forest_loss}</option>
            <option value="false_alert">{t.statuses.false_alert}</option>
            <option value="completed">{t.statuses.completed}</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {displayed.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
          No incidents match the active filters.
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121D17]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F5F7F6] text-[#64748B] dark:border-slate-800 dark:bg-[#192820] dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">Incident ID</th>
                <th className="px-4 py-3 font-medium">Region</th>
                <th className="px-4 py-3 font-medium">Coordinates</th>
                <th className="px-4 py-3 text-right font-medium">Area (ha)</th>
                <th className="px-4 py-3 font-medium">Period / Year</th>
                <th className="px-4 py-3 font-medium">Probable Cause</th>
                <th className="px-4 py-3 font-medium">Evidence</th>
                <th className="px-4 py-3 text-right font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayed.map(({ feature, priority }) => {
                const p = feature.properties;
                const c = getGeometryCentroid(feature.geometry);
                return (
                  <tr
                    key={p.id}
                    onClick={() => setDetailIncidentId(p.id)}
                    className="cursor-pointer hover:bg-[#F5F7F6] dark:hover:bg-slate-800/50"
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-[#17251D] dark:text-white">
                      {p.id}
                    </td>
                    <td className="px-4 py-3">{p.district}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-500">
                      {formatCoords(c[0], c[1])}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium tabular-nums">
                      {p.area_ha !== null ? p.area_ha.toFixed(2) : 'N/A'}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {p.loss_year ?? `${p.detection_start.slice(0, 4)}–${p.detection_end.slice(0, 4)}`}
                    </td>
                    <td className="px-4 py-3">{t.causes[p.presumed_cause]}</td>
                    <td className="px-4 py-3 capitalize">{p.evidence_quality}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                      <span
                        className={
                          priority.category === 'high'
                            ? 'text-[#DC2626]'
                            : priority.category === 'medium'
                              ? 'text-[#D97706]'
                              : priority.category === 'low'
                                ? 'text-[#287A4B]'
                                : 'text-slate-400'
                        }
                      >
                        {priority.score !== null ? `${priority.score}` : 'Incomplete'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#287A4B] dark:text-[#74C69D]">
                      {t.statuses[p.inspection_status]}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayed.map(({ feature, priority }) => {
            const p = feature.properties;
            const c = getGeometryCentroid(feature.geometry);
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => setDetailIncidentId(p.id)}
                      className="font-mono text-sm font-bold text-[#17251D] hover:text-[#287A4B] dark:text-white"
                    >
                      {p.id}
                    </button>
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        priority.category === 'high'
                          ? 'text-[#DC2626]'
                          : priority.category === 'medium'
                            ? 'text-[#D97706]'
                            : 'text-[#287A4B]'
                      }`}
                    >
                      {priority.score !== null ? `${priority.score}/100` : 'Incomplete'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                    {p.district} · {formatCoords(c[0], c[1])}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-[#F5F7F6] p-2.5 text-center text-xs dark:bg-[#192820]">
                    <div>
                      <div className="text-[10px] text-slate-500">Area</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {p.area_ha ?? 'N/A'} ha
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Year</div>
                      <div className="font-mono font-semibold">{p.loss_year ?? 'Period'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">NDVI Δ</div>
                      <div className="font-mono font-semibold text-red-600 tabular-nums">
                        {p.ndvi_change ?? 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-slate-700 dark:text-slate-300">
                    <strong>Cause:</strong> {t.causes[p.presumed_cause]} ·{' '}
                    <span className="capitalize">{p.evidence_quality}</span> evidence
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <span className="font-medium text-[#287A4B]">{t.statuses[p.inspection_status]}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openBeforeAfter(p.id)}
                      className="rounded border border-slate-200 px-2.5 py-1 hover:bg-slate-50 dark:border-slate-700"
                    >
                      Before/After
                    </button>
                    <button
                      onClick={() => setDetailIncidentId(p.id)}
                      className="rounded bg-[#163D2B] px-2.5 py-1 text-white hover:bg-[#287A4B]"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
