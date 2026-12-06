import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ArrowUpRight, MapPin, ScanSearch, Sparkles } from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { ForestMap, MapMarkerOverlay } from '../components/ForestMap';
import { HANSEN_ANNUAL_CHART_DATA, HANSEN_BOSTANLYK_BOUNDARY } from '../data/hansenBostanlykAdapter';
import { formatCoords, getGeometryCentroid } from '../utils/geo';

export const OverviewPage: React.FC = () => {
  const {
    t,
    mode,
    getPeriodAnalysis,
    bostanlykInspectors,
    tasks,
    setPage,
    selectedIncidentId,
    setSelectedIncidentId,
    openAiAdvisor,
  } = useForestGuard();

  const { record, enrichedIncidents } = useMemo(
    () => getPeriodAnalysis('2018_2025'),
    [getPeriodAnalysis]
  );

  const isHansenActive = Boolean(
    mode === 'real' && record.datasetName?.includes('Hansen Global Forest Change')
  );

  const totalLossHa = useMemo(() => {
    if (enrichedIncidents.length === 0) return null;
    const sum = enrichedIncidents.reduce(
      (acc, item) => acc + (item.feature.properties.area_ha ?? 0),
      0
    );
    return isHansenActive ? Number(sum.toFixed(4)) : Number(sum.toFixed(2));
  }, [enrichedIncidents, isHansenActive]);

  const activeTasksCount = useMemo(
    () =>
      tasks.filter((tk) =>
        ['assigned', 'accepted', 'in_progress', 'revision_required'].includes(tk.stage)
      ).length,
    [tasks]
  );

  const inspectionMarkers = useMemo<MapMarkerOverlay[]>(
    () =>
      tasks
        .filter((tk) => tk.regionId === 'bostanlyk')
        .map((tk) => ({
          id: `OV-INS-${tk.id}`,
          coords: tk.coordinates,
          label: `${tk.incidentId} (${tk.inspectorName})`,
          subtitle: t.workflowStages[tk.stage],
          color: '#F97316',
          radius: 6,
          incidentId: tk.incidentId,
        })),
    [tasks, t.workflowStages]
  );

  const selectedPolygon = useMemo(
    () =>
      enrichedIncidents.find((i) => i.feature.properties.id === selectedIncidentId) || null,
    [enrichedIncidents, selectedIncidentId]
  );

  const selectedTask = useMemo(() => {
    const targetId = selectedPolygon?.feature.properties.id ?? selectedIncidentId;
    if (!targetId) return null;
    return tasks.find((tk) => tk.regionId === 'bostanlyk' && tk.incidentId === targetId) || null;
  }, [selectedPolygon, selectedIncidentId, tasks]);

  const annualChartData = useMemo(() => {
    if (isHansenActive) {
      return HANSEN_ANNUAL_CHART_DATA.map((d) => ({
        year: d.yearLabel,
        areaHa: d.lossHa,
      }));
    }
    const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
    return years.map((yr) => {
      const ha = enrichedIncidents
        .filter((i) => i.feature.properties.annual_date_supported && i.feature.properties.loss_year === yr)
        .reduce((acc, i) => acc + (i.feature.properties.area_ha ?? 0), 0);
      return { year: String(yr), areaHa: Number(ha.toFixed(2)) };
    });
  }, [isHansenActive, enrichedIncidents]);

  const recentTasks = useMemo(() => tasks.slice(0, 5), [tasks]);

  const kpis = [
    {
      label: t.overviewUi.mappedLossLabel,
      value:
        totalLossHa !== null
          ? `${isHansenActive ? totalLossHa.toFixed(4) : totalLossHa.toFixed(2)} ${t.common.hectares}`
          : t.notAvailable,
      sub: t.overviewUi.lossSub,
      accent: 'text-[#DC2626] dark:text-red-400',
      onClick: () => setPage('monitoring'),
    },
    {
      label: t.overviewUi.mappedPolygonsLabel,
      value: String(enrichedIncidents.length),
      sub: t.overviewUi.polygonsSub,
      accent: 'text-[#17251D] dark:text-white',
      onClick: () => setPage('monitoring'),
    },
    {
      label: t.overviewUi.assignedInspectorsLabel,
      value: String(bostanlykInspectors.length),
      sub: t.overviewUi.inspectorsSub,
      accent: 'text-[#17251D] dark:text-white',
      onClick: () => setPage('inspectors'),
    },
    {
      label: t.overviewUi.activeInspectionsLabel,
      value: String(activeTasksCount),
      sub: t.overviewUi.activeSub,
      accent: 'text-[#287A4B] dark:text-[#74C69D]',
      onClick: () => setPage('inspections'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Welcome Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{t.pilotBadge}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.overviewUi.welcomeTitle}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#64748B] dark:text-slate-400">
            {t.overviewUi.welcomeSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPage('monitoring')}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#287A4B]"
        >
          <span>{t.overviewUi.openMonitoring}</span>
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      {/* 4 Real KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={k.onClick}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B]/60 dark:border-slate-800 dark:bg-[#121D17] dark:hover:border-[#287A4B]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                {k.label}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <div className={`mt-2.5 font-mono text-2xl font-semibold tabular-nums ${k.accent}`}>
              {k.value}
            </div>
            <div className="mt-1 truncate text-[11px] text-[#64748B] dark:text-slate-400">
              {k.sub}
            </div>
          </button>
        ))}
      </div>

      {/* Interactive District Map + Annual Loss Chart */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17] xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              {t.overviewUi.districtMapTitle}
            </h2>
            <span className="text-xs text-[#64748B] dark:text-slate-400">
              {t.overviewUi.districtMapHint}
            </span>
          </div>
          <ForestMap
            heightClass="h-[340px] sm:h-[380px] lg:h-[420px]"
            pilotBostanlykOnly={true}
            incidentsOverride={enrichedIncidents}
            boundaryOverrideGeoJson={mode === 'real' ? HANSEN_BOSTANLYK_BOUNDARY : null}
            isReferenceOnlyMode={isHansenActive}
            markerOverlays={inspectionMarkers}
            legendVariant="government"
            onIncidentSelect={(id) => setSelectedIncidentId(id)}
          />

          {/* Selected Polygon Action Summary Bar */}
          {selectedPolygon ? (() => {
            const sp = selectedPolygon.feature.properties;
            const centroid = getGeometryCentroid(selectedPolygon.feature.geometry);
            const isH = sp.data_source.includes('Hansen');
            return (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#287A4B]/30 bg-[#F4FAF6] px-3.5 py-2.5 text-xs dark:border-[#287A4B]/40 dark:bg-[#172A20]">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#17251D] dark:text-white">
                      {sp.id}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono font-semibold text-[#DC2626] tabular-nums">
                      {sp.area_ha !== null
                        ? `${sp.area_ha.toFixed(isH ? 4 : 2)} ${t.common.hectares}`
                        : t.notAvailable}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-slate-600 tabular-nums dark:text-slate-300">
                      {sp.loss_year ?? '—'}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                    {formatCoords(centroid[0], centroid[1])} ·{' '}
                    {selectedTask
                      ? `${t.workflowStages[selectedTask.stage]} (${selectedTask.inspectorName})`
                      : t.monitoringUi.notAssignedYet}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPage('monitoring')}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#163D2B] px-3 py-1.5 font-medium text-white hover:bg-[#287A4B]"
                  >
                    <ScanSearch className="h-3.5 w-3.5" />
                    <span>{t.mapUi.openDetailsAction}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAiAdvisor(sp.id)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#287A4B]/40 bg-white px-3 py-1.5 font-medium text-[#163D2B] hover:bg-[#E8F5EC] dark:bg-[#121D17] dark:text-[#9CE0B6]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#287A4B]" />
                    <span>{t.mapUi.openAdvisorAction}</span>
                  </button>
                </div>
              </div>
            );
          })() : selectedTask ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 px-3.5 py-2.5 text-xs dark:border-amber-800/60 dark:bg-amber-950/20">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#17251D] dark:text-white">
                    {selectedTask.incidentId}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono font-semibold text-amber-800 tabular-nums dark:text-amber-300">
                    {selectedTask.areaHa != null
                      ? `${selectedTask.areaHa.toFixed(2)} ${t.common.hectares}`
                      : t.notAvailable}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono text-slate-600 tabular-nums dark:text-slate-300">
                    {selectedTask.lossYear ?? '—'}
                  </span>
                </div>
                <div className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                  {formatCoords(selectedTask.coordinates[0], selectedTask.coordinates[1])} ·{' '}
                  {t.workflowStages[selectedTask.stage]} ({selectedTask.inspectorName})
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPage('inspections')}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#163D2B] px-3 py-1.5 font-medium text-white hover:bg-[#287A4B]"
                >
                  <ScanSearch className="h-3.5 w-3.5" />
                  <span>{t.nav.inspections}</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17] xl:col-span-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              {t.overviewUi.annualChartTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
              {t.overviewUi.annualChartSub}
            </p>
          </div>
          <div className="min-h-[280px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={annualChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} opacity={0.6} />
                <XAxis
                  dataKey="year"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  unit={` ${t.common.hectares}`}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                  contentStyle={{ borderRadius: 10, fontSize: 12, borderColor: '#E2E8F0' }}
                  formatter={(val) => [
                    `${Number(val ?? 0).toFixed(isHansenActive ? 4 : 2)} ${t.common.hectares}`,
                    t.overviewUi.mappedLossLabel,
                  ]}
                />
                <Bar dataKey="areaHa" fill="#287A4B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Inspection Assignments + Inspector Availability */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              {t.overviewUi.recentAssignmentsTitle}
            </h2>
            <button
              type="button"
              onClick={() => setPage('inspections')}
              className="text-xs font-medium text-[#287A4B] hover:underline"
            >
              {t.overviewUi.viewAllWorkflow} →
            </button>
          </div>

          {recentTasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              {t.overviewUi.noAssignments}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {recentTasks.map((tk) => (
                <div key={tk.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#17251D] dark:text-white">
                        {tk.incidentId}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="truncate text-slate-600 dark:text-slate-300">
                        {tk.inspectorName}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      {tk.deadline}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-medium ${
                      tk.stage === 'approved' || tk.stage === 'completed'
                        ? 'text-[#287A4B]'
                        : tk.stage === 'revision_required'
                          ? 'text-[#DC2626]'
                          : tk.stage === 'report_submitted'
                            ? 'text-[#D97706]'
                            : 'text-[#17251D] dark:text-slate-200'
                    }`}
                  >
                    {t.workflowStages[tk.stage]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              {t.overviewUi.inspectorAvailabilityTitle}
            </h2>
            <button
              type="button"
              onClick={() => setPage('inspectors')}
              className="text-xs font-medium text-[#287A4B] hover:underline"
            >
              {t.overviewUi.viewAllInspectors} →
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {bostanlykInspectors.map((insp) => {
              const statusTextClass =
                insp.availability === 'available'
                  ? 'text-[#287A4B] dark:text-[#74C69D]'
                  : insp.availability === 'field_duty'
                    ? 'text-sky-700 dark:text-sky-300'
                    : insp.availability === 'busy'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-slate-500';

              const activeWorkload = tasks.filter(
                (tk) =>
                  tk.inspectorId === insp.id &&
                  ['assigned', 'accepted', 'in_progress', 'revision_required'].includes(tk.stage)
              ).length;

              return (
                <div key={insp.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold text-[#17251D] dark:text-white">
                        {insp.name}
                      </span>
                      {insp.isDemo && (
                        <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">
                          {t.common.demoData}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-500">
                      {insp.roleTitle}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {activeWorkload} {t.inspectorsUi.activeAssignments.toLowerCase()}
                    </span>
                    <span className={`font-semibold ${statusTextClass}`}>
                      {t.availability[insp.availability]}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
