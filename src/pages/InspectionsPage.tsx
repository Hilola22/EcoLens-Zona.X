import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Camera,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Columns2,
  HardDrive,
  ClipboardList,
  FileCheck2,
  UserPlus,
  Sparkles,
  AlertTriangle,
  RotateCcw,
  Info,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { isTaskOverdue, recommendInspectors } from '../data/inspectorDemoData';
import { POINT_RULE_VALUES } from '../services/gamificationService';
import { resolveTerritoryIdForPoint } from '../services/territoryService';
import { formatCoords, getGeometryCentroid } from '../utils/geo';
import {
  InspectionStatus,
  PriorityCategory,
  ProbableCause,
  WorkflowStage,
} from '../types/forest';

type GovTab = 'monitoring' | 'assign' | 'reports' | 'field_log';

const ALL_STATUSES: InspectionStatus[] = [
  'pending',
  'assigned',
  'in_progress',
  'verified_forest_loss',
  'false_alert',
  'completed',
];

const WORKFLOW_FILTER_STAGES: WorkflowStage[] = [
  'assigned',
  'accepted',
  'in_progress',
  'report_submitted',
  'approved',
  'revision_required',
];

function getCauseLabel(
  cause: ProbableCause | undefined,
  ui: ReturnType<typeof useForestGuard>['t']['workflowUi']
): string {
  switch (cause) {
    case 'possible_logging':
      return ui.causeLogging;
    case 'possible_wildfire':
      return ui.causeFire;
    case 'possible_construction':
      return ui.causeConstruction;
    case 'possible_natural_degradation':
      return ui.causeNatural;
    default:
      return ui.causeUnknown;
  }
}

export const InspectionsPage: React.FC = () => {
  const {
    filteredIncidents,
    workflowIncidents,
    bostanlykInspectors,
    updateIncidentInspection,
    openBeforeAfter,
    pageFilterPreset,
    tasks,
    assignInspectionTask,
    reviewTaskReport,
    openAssignModal,
    t,
  } = useForestGuard();

  const [tab, setTab] = useState<GovTab>('monitoring');
  const [stageFilter, setStageFilter] = useState<string>('all');

  const bostanlykPolygons = useMemo(
    () =>
      workflowIncidents.filter(
        (i) => i.feature.properties.region_id === 'bostanlyk'
      ),
    [workflowIncidents]
  );

  // Assign tab state
  const [assignIncidentId, setAssignIncidentId] = useState<string>(
    bostanlykPolygons[0]?.feature.properties.id || ''
  );
  const [assignInspectorId, setAssignInspectorId] = useState<string>('');
  const [assignPriority, setAssignPriority] = useState<PriorityCategory>('medium');
  const [assignDeadline, setAssignDeadline] = useState<string>('2026-12-12');
  const [assignInstructions, setAssignInstructions] = useState<string>('');
  const [assignConfirmMsg, setAssignConfirmMsg] = useState<string | null>(null);

  // Report review state
  const [reviewCommentMap, setReviewCommentMap] = useState<Record<string, string>>({});
  const [taskRewardsMap, setTaskRewardsMap] = useState<
    Record<
      string,
      {
        grantQualityEvidence: boolean;
        acceptRecommendation: boolean;
        grantVerifiedPrevention: boolean;
      }
    >
  >({});

  // Direct Field Log tab state
  const [statusFilter, setStatusFilter] = useState<string>(pageFilterPreset?.status || 'all');
  const [activeId, setActiveId] = useState<string | null>(
    filteredIncidents[0]?.feature.properties.id || null
  );
  const [inspectorName, setInspectorName] = useState(bostanlykInspectors[0]?.name || 'A. Karimov');
  const [noteInput, setNoteInput] = useState('');
  const [copied, setCopied] = useState(false);

  const taskStats = useMemo(() => {
    const active = tasks.filter((tk) =>
      ['assigned', 'accepted', 'in_progress'].includes(tk.stage)
    ).length;
    const submitted = tasks.filter((tk) => tk.stage === 'report_submitted').length;
    const approved = tasks.filter((tk) =>
      ['approved', 'completed'].includes(tk.stage)
    ).length;
    const revision = tasks.filter((tk) => tk.stage === 'revision_required').length;
    const overdue = tasks.filter((tk) => isTaskOverdue(tk)).length;
    return { active, submitted, approved, revision, overdue };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((tk) => {
      if (stageFilter === 'overdue') return isTaskOverdue(tk);
      if (stageFilter === 'approved') {
        return tk.stage === 'approved' || tk.stage === 'completed';
      }
      if (stageFilter !== 'all' && tk.stage !== stageFilter) return false;
      return true;
    });
  }, [tasks, stageFilter]);

  const selectedIncidentForAssign = useMemo(
    () =>
      bostanlykPolygons.find((i) => i.feature.properties.id === assignIncidentId) ||
      bostanlykPolygons[0] ||
      null,
    [bostanlykPolygons, assignIncidentId]
  );

  useEffect(() => {
    if (!selectedIncidentForAssign) return;
    const cat = selectedIncidentForAssign.priority.category;
    setAssignPriority(cat === 'incomplete' ? 'medium' : cat);
  }, [selectedIncidentForAssign]);

  const smartRecs = useMemo(() => {
    const territoryId = selectedIncidentForAssign
      ? resolveTerritoryIdForPoint(
          getGeometryCentroid(selectedIncidentForAssign.feature.geometry),
          selectedIncidentForAssign.feature.properties.region_id
        )
      : undefined;
    return recommendInspectors(bostanlykInspectors, tasks, 'bostanlyk', territoryId);
  }, [bostanlykInspectors, tasks, selectedIncidentForAssign]);

  const submittedOrReviewedTasks = useMemo(
    () =>
      tasks.filter((tk) =>
        ['report_submitted', 'approved', 'revision_required', 'completed'].includes(tk.stage)
      ),
    [tasks]
  );

  const list = useMemo(() => {
    return filteredIncidents.filter(({ feature }) => {
      if (statusFilter !== 'all' && feature.properties.inspection_status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [filteredIncidents, statusFilter]);

  const activeItem = list.find((i) => i.feature.properties.id === activeId) || list[0] || null;

  const handlePhotoUpload = (incidentId: string, file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateIncidentInspection(incidentId, {
        assignedInspector: inspectorName,
        photo: {
          id: `PH-${Date.now()}`,
          name: file.name,
          dataUrl: String(reader.result || ''),
          capturedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        },
        noteText: `Uploaded field photograph (${file.name}).`,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDispatchFromTab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncidentForAssign) return;
    const inspId = assignInspectorId || smartRecs[0]?.inspector.id;
    if (!inspId) return;
    const created = assignInspectionTask({
      incidentId: selectedIncidentForAssign.feature.properties.id,
      inspectorId: inspId,
      deadline: assignDeadline,
      instructions:
        assignInstructions.trim() ||
        'Verify coordinates on site, record observed land-cover condition, and upload field photographs.',
      priorityCategory: assignPriority,
    });
    if (created) {
      setAssignConfirmMsg(`${created.id} (${created.incidentId}) → ${created.inspectorName}`);
      setInstructionsCleared();
      setTimeout(() => setAssignConfirmMsg(null), 4000);
    }
  };

  const setInstructionsCleared = () => setAssignInstructions('');

  const ui = t.workflowUi;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{t.pilotBadge}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.nav.inspections}
          </h1>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
            {t.workflowStages.assigned} → {t.workflowStages.accepted} → {t.workflowStages.in_progress} →{' '}
            {t.workflowStages.report_submitted} → {t.workflowStages.approved}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#121D17] dark:text-slate-300">
          <HardDrive className="h-3.5 w-3.5 shrink-0 text-[#287A4B]" />
          <span>{ui.sharedLocalBanner}</span>
        </div>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-[11px] text-[#64748B]">{ui.activeTasksMetric}</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums">{taskStats.active}</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-[11px] text-[#64748B]">{t.workflowStages.report_submitted}</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#D97706]">
            {taskStats.submitted}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-[11px] text-[#64748B]">{t.workflowStages.approved}</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#287A4B]">
            {taskStats.approved}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-[11px] text-[#64748B]">{t.workflowStages.revision_required}</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#D97706]">
            {taskStats.revision}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-[11px] text-[#64748B]">{t.common.overdue}</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#DC2626]">
            {taskStats.overdue}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 dark:border-slate-800 dark:bg-[#121D17]">
        {[
          { id: 'monitoring' as const, label: ui.taskMonitoringTab, icon: ClipboardList },
          { id: 'assign' as const, label: ui.assignInspectorTab, icon: UserPlus },
          {
            id: 'reports' as const,
            label: `${ui.submittedReportsTab} (${submittedOrReviewedTasks.length})`,
            icon: FileCheck2,
          },
          { id: 'field_log' as const, label: ui.fieldLogTab, icon: HardDrive },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === id
                ? 'bg-[#163D2B] text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: TASK MONITORING */}
      {tab === 'monitoring' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { id: 'all', label: `${t.common.all} (${tasks.length})` },
                { id: 'overdue', label: `${t.common.overdue} (${taskStats.overdue})` },
                ...WORKFLOW_FILTER_STAGES.map((s) => ({
                  id: s,
                  label: t.workflowStages[s],
                })),
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStageFilter(opt.id)}
                  className={`min-h-[32px] rounded-xl px-3 py-1 font-medium transition-colors ${
                    stageFilter === opt.id
                      ? 'bg-[#287A4B] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-[#121D17] dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTab('assign')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#287A4B]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {ui.assignInspectorTab}
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F7F8F7] text-[#64748B] dark:border-slate-800 dark:bg-[#192820] dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3 font-medium">{ui.selectPolygonLabel.replace(/^1\.\s*/, '')}</th>
                  <th className="px-4 py-3 font-medium">{ui.inspectorCol}</th>
                  <th className="px-4 py-3 font-medium">
                    {ui.areaLabel} / {ui.yearLabel}
                  </th>
                  <th className="px-4 py-3 font-medium">{ui.coordinatesLabel}</th>
                  <th className="px-4 py-3 font-medium">{ui.priorityLabel}</th>
                  <th className="px-4 py-3 font-medium">{ui.deadlineLabel}</th>
                  <th className="px-4 py-3 font-medium">{ui.statusCol}</th>
                  <th className="px-4 py-3 font-medium">{ui.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      {ui.noActiveTasks}
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((tk) => {
                    const overdue = isTaskOverdue(tk);
                    const matchedInc = workflowIncidents.find(
                      (i) => i.feature.properties.id === tk.incidentId
                    );
                    const areaVal = tk.areaHa ?? matchedInc?.feature.properties.area_ha ?? null;
                    const yearVal = tk.lossYear ?? matchedInc?.feature.properties.loss_year ?? null;
                    const isHistorical =
                      tk.isHistoricalReference ||
                      Boolean(matchedInc?.feature.properties.data_source.includes('Hansen'));
                    const prioLabel = t.priorities[tk.priorityCategory] || tk.priorityCategory;

                    return (
                      <tr key={tk.id} className="hover:bg-[#F7F8F7] dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-semibold text-[#17251D] dark:text-white">
                              {tk.incidentId}
                            </span>
                            {tk.isDemo && (
                              <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                · {ui.demoRecordBadge}
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {tk.id} · {tk.district}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium">{tk.inspectorName}</td>
                        <td className="px-4 py-3 font-mono text-[11px] tabular-nums">
                          {areaVal !== null
                            ? `${areaVal.toFixed(isHistorical ? 4 : 2)} ${t.common.hectares}`
                            : t.notAvailable}{' '}
                          · {yearVal ?? t.notAvailable}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-slate-500">
                          {formatCoords(tk.coordinates[0], tk.coordinates[1])}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-semibold ${
                              tk.priorityCategory === 'high'
                                ? 'text-[#DC2626]'
                                : tk.priorityCategory === 'medium'
                                  ? 'text-[#D97706]'
                                  : 'text-[#287A4B]'
                            }`}
                          >
                            {prioLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          <span className={overdue ? 'font-bold text-[#DC2626]' : ''}>
                            {tk.deadline}
                          </span>
                          {overdue && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#DC2626]">
                              <AlertTriangle className="h-3 w-3" />
                              {t.common.overdue}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-medium ${
                              tk.stage === 'completed' || tk.stage === 'approved'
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
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {tk.stage === 'report_submitted' && (
                              <button
                                type="button"
                                onClick={() => setTab('reports')}
                                className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-600"
                              >
                                {ui.reviewBtn}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openAssignModal(tk.incidentId)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700"
                            >
                              {ui.reassignBtn}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGN INSPECTOR (SMART ASSIGNMENT) */}
      {tab === 'assign' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleDispatchFromTab}
            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-xs dark:border-slate-800 dark:bg-[#121D17] lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                {ui.dispatchButton}
              </h2>
              <span className="flex items-center gap-1 text-[#287A4B]">
                <Sparkles className="h-3.5 w-3.5" />
                {ui.recommendedMatch}
              </span>
            </div>

            {assignConfirmMsg && (
              <div className="rounded-xl bg-[#E8F5EC] p-3 font-medium text-[#163D2B]">
                {assignConfirmMsg}
              </div>
            )}

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {ui.selectPolygonLabel}
              </label>
              <select
                value={selectedIncidentForAssign?.feature.properties.id || ''}
                onChange={(e) => setAssignIncidentId(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              >
                {bostanlykPolygons.map(({ feature }) => {
                  const fp = feature.properties;
                  const isH = fp.data_source.includes('Hansen');
                  return (
                    <option key={fp.id} value={fp.id}>
                      {fp.id} ·{' '}
                      {fp.area_ha !== null
                        ? `${fp.area_ha.toFixed(isH ? 4 : 2)} ${t.common.hectares}`
                        : t.notAvailable}{' '}
                      · {fp.loss_year ?? '—'}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedIncidentForAssign && (() => {
              const p = selectedIncidentForAssign.feature.properties;
              const c = getGeometryCentroid(selectedIncidentForAssign.feature.geometry);
              const isH = p.data_source.includes('Hansen');
              return (
                <div className="space-y-2.5">
                  {isH && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        <strong>{ui.historicalObservationBadge}:</strong>{' '}
                        {ui.historicalObservationNote}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#F7F8F7] p-3.5 sm:grid-cols-4 dark:bg-[#192820]">
                    <div>
                      <div className="text-[11px] text-slate-500">{ui.areaLabel}</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {p.area_ha !== null
                          ? `${p.area_ha.toFixed(isH ? 4 : 2)} ${t.common.hectares}`
                          : t.notAvailable}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">{ui.yearLabel}</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {p.loss_year ?? t.notAvailable}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[11px] text-slate-500">{ui.coordinatesLabel}</div>
                      <div className="font-mono font-semibold tabular-nums">
                        {formatCoords(c[0], c[1])}
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-4 border-t border-slate-200/70 pt-2 dark:border-slate-700/70">
                      <div className="text-[11px] text-slate-500">{ui.dataSourceLabel}</div>
                      <div className="font-medium text-[#17251D] dark:text-white">
                        {p.data_source}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {ui.selectInspectorStep}
              </label>
              <div className="mt-1.5 space-y-1.5">
                {smartRecs.map((rec, idx) => {
                  const activeInspId = assignInspectorId || smartRecs[0]?.inspector.id;
                  const checked = activeInspId === rec.inspector.id;
                  return (
                    <label
                      key={rec.inspector.id}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                        checked
                          ? 'border-[#287A4B] bg-[#E8F5EC]/60 dark:bg-[#1E3B2B]/60'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="tabAssignInsp"
                          checked={checked}
                          onChange={() => setAssignInspectorId(rec.inspector.id)}
                          className="accent-[#287A4B]"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#17251D] dark:text-white">
                            <span>{rec.inspector.name}</span>
                            {idx === 0 && (
                              <span className="font-normal text-[#287A4B]">
                                · {ui.recommendedMatch}
                              </span>
                            )}
                            {rec.inspector.isDemo && (
                              <span className="text-[11px] font-normal text-amber-700 dark:text-amber-300">
                                · {ui.demoRecordBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {t.availability[rec.inspector.availability]} · {rec.activeWorkload}{' '}
                            {t.inspectorsUi.activeAssignments.toLowerCase()}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300">
                  {ui.priorityLabel}
                </label>
                <select
                  value={assignPriority}
                  onChange={(e) => setAssignPriority(e.target.value as PriorityCategory)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                >
                  <option value="high">{t.priorities.high}</option>
                  <option value="medium">{t.priorities.medium}</option>
                  <option value="low">{t.priorities.low}</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300">
                  {ui.deadlineLabel}
                </label>
                <input
                  type="date"
                  required
                  value={assignDeadline}
                  onChange={(e) => setAssignDeadline(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {ui.instructionsLabel}
              </label>
              <textarea
                rows={3}
                value={assignInstructions}
                placeholder={ui.notesPlaceholder}
                onChange={(e) => setAssignInstructions(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#163D2B] px-5 py-2.5 font-medium text-white hover:bg-[#287A4B]"
            >
              <UserPlus className="h-4 w-4" />
              {ui.dispatchButton}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-xs dark:border-slate-800 dark:bg-[#121D17] lg:col-span-5">
            <h3 className="text-sm font-semibold text-[#17251D] dark:text-white">
              {t.nav.inspections}
            </h3>
            <p className="mt-1 text-slate-500">{ui.sharedLocalBanner}</p>
            <ol className="mt-4 space-y-2">
              {[
                `1. ${t.workflowStages.assigned}`,
                `2. ${t.workflowStages.accepted}`,
                `3. ${t.workflowStages.in_progress}`,
                `4. ${t.workflowStages.report_submitted}`,
                `5. ${t.workflowStages.approved} / ${t.workflowStages.revision_required}`,
              ].map((step) => (
                <li
                  key={step}
                  className="rounded-xl border border-slate-100 bg-[#F7F8F7] px-3.5 py-2.5 font-medium dark:border-slate-800 dark:bg-[#192820]"
                >
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* TAB 3: SUBMITTED REPORTS REVIEW */}
      {tab === 'reports' && (
        <div className="space-y-4">
          {submittedOrReviewedTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
              {ui.noActiveTasks}
            </div>
          ) : (
            submittedOrReviewedTasks.map((tk) => {
              const matchedInc = workflowIncidents.find(
                (i) => i.feature.properties.id === tk.incidentId
              );
              const isHistorical =
                tk.isHistoricalReference ||
                Boolean(matchedInc?.feature.properties.data_source.includes('Hansen'));
              const dataSource =
                tk.dataSource || matchedInc?.feature.properties.data_source || t.notAvailable;
              const areaVal = tk.areaHa ?? matchedInc?.feature.properties.area_ha ?? null;
              const yearVal = tk.lossYear ?? matchedInc?.feature.properties.loss_year ?? null;

              return (
                <div
                  key={tk.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 text-xs dark:border-slate-800 dark:bg-[#121D17]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#17251D] dark:text-white">
                          {tk.incidentId} · {tk.id}
                        </span>
                        {isHistorical && (
                          <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                            {ui.historicalObservationBadge}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-slate-500">
                        {ui.inspectorCol}: <strong>{tk.inspectorName}</strong> · {tk.district} ·{' '}
                        {areaVal !== null
                          ? `${areaVal.toFixed(isHistorical ? 4 : 2)} ${t.common.hectares}`
                          : t.notAvailable}{' '}
                        ({yearVal ?? '—'})
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {ui.dataSourceLabel}: {dataSource}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold ${
                          tk.stage === 'approved' || tk.stage === 'completed'
                            ? 'text-[#287A4B]'
                            : tk.stage === 'revision_required'
                              ? 'text-[#DC2626]'
                              : 'text-[#D97706]'
                        }`}
                      >
                        {t.workflowStages[tk.stage]}
                      </span>
                      {!isHistorical && (
                        <button
                          type="button"
                          onClick={() => openBeforeAfter(tk.incidentId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 hover:bg-slate-50 dark:border-slate-700"
                        >
                          <Columns2 className="h-3.5 w-3.5 text-[#287A4B]" />
                          {t.common.viewBeforeAfter}
                        </button>
                      )}
                    </div>
                  </div>

                  {tk.report ? (
                    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <div className="space-y-2.5 lg:col-span-7">
                        <div className="flex flex-wrap gap-4">
                          <div>
                            <span className="text-slate-500">{ui.verificationDecisionLabel}: </span>
                            <strong className="text-[#17251D] dark:text-white">
                              {tk.report.outcome === 'verified_forest_loss'
                                ? ui.confirmLossOption
                                : tk.report.outcome === 'false_alert'
                                  ? ui.rejectLossOption
                                  : ui.followUpOption}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500">{ui.observedCauseLabel}: </span>
                            <strong className="text-[#17251D] dark:text-white">
                              {getCauseLabel(tk.report.observedCause, ui)}
                            </strong>
                          </div>
                          {tk.report.visitedAt && (
                            <div>
                              <span className="text-slate-500">
                                {t.inspectorPortal.visitedDateLabel}:{' '}
                              </span>
                              <strong className="font-mono tabular-nums">{tk.report.visitedAt}</strong>
                            </div>
                          )}
                          {tk.report.fieldAreaEstimateHa !== null && (
                            <div>
                              <span className="text-slate-500">{ui.areaLabel}: </span>
                              <strong className="font-mono tabular-nums">
                                {tk.report.fieldAreaEstimateHa} {t.common.hectares}
                              </strong>
                            </div>
                          )}
                        </div>
                        <p className="rounded-xl bg-[#F7F8F7] p-3 leading-relaxed text-slate-700 dark:bg-[#192820] dark:text-slate-200">
                          {tk.report.findings}
                        </p>

                        {tk.report.environmentalRecommendation && (
                          <div className="rounded-xl border border-[#287A4B]/25 bg-[#F4FAF6] p-3 dark:border-[#287A4B]/40 dark:bg-[#172A20]">
                            <div className="flex items-center gap-1.5 font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>{t.inspectorPortal.envRecommendationLabel}</span>
                            </div>
                            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
                              {tk.report.environmentalRecommendation}
                            </p>
                          </div>
                        )}

                        {tk.report.photos.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {tk.report.photos.map((ph) => (
                              <div
                                key={ph.id}
                                className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                              >
                                {ph.dataUrl ? (
                                  <img
                                    src={ph.dataUrl}
                                    alt={ph.name}
                                    className="h-24 w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-24 items-center justify-center bg-slate-100 text-[10px] text-slate-500 dark:bg-slate-800">
                                    IndexedDB
                                  </div>
                                )}
                                <div className="truncate px-2 py-1 text-[10px] text-slate-500">
                                  {ph.name}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-700 lg:col-span-5">
                        <textarea
                          rows={2}
                          placeholder={ui.reviewNotesPlaceholder}
                          value={reviewCommentMap[tk.id] ?? tk.reviewComment ?? ''}
                          onChange={(e) =>
                            setReviewCommentMap((prev) => ({ ...prev, [tk.id]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                        />

                        {tk.stage === 'report_submitted' && (() => {
                          const hasPhotos = tk.report!.photos.length > 0;
                          const hasRec = Boolean(tk.report!.environmentalRecommendation?.trim());
                          const rewards = taskRewardsMap[tk.id] || {
                            grantQualityEvidence: hasPhotos,
                            acceptRecommendation: hasRec,
                            grantVerifiedPrevention: false,
                          };
                          const toggle = (
                            key:
                              | 'grantQualityEvidence'
                              | 'acceptRecommendation'
                              | 'grantVerifiedPrevention'
                          ) =>
                            setTaskRewardsMap((prev) => ({
                              ...prev,
                              [tk.id]: { ...rewards, [key]: !rewards[key] },
                            }));

                          return (
                            <>
                              <div className="space-y-1.5 rounded-xl bg-[#F7F8F7] p-2.5 dark:bg-[#192820]">
                                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={rewards.grantQualityEvidence}
                                    onChange={() => toggle('grantQualityEvidence')}
                                    className="accent-[#287A4B]"
                                  />
                                  <span>{t.inspectorPortal.grantQualityEvidenceLabel}</span>
                                </label>
                                {hasRec && (
                                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                    <input
                                      type="checkbox"
                                      checked={rewards.acceptRecommendation}
                                      onChange={() => toggle('acceptRecommendation')}
                                      className="accent-[#287A4B]"
                                    />
                                    <span>{t.inspectorPortal.acceptRecommendationLabel}</span>
                                  </label>
                                )}
                                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={rewards.grantVerifiedPrevention}
                                    onChange={() => toggle('grantVerifiedPrevention')}
                                    className="accent-[#287A4B]"
                                  />
                                  <span>{t.inspectorPortal.grantVerifiedPreventionLabel}</span>
                                </label>
                              </div>

                              <div className="flex flex-col gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    reviewTaskReport(
                                      tk.id,
                                      'approved',
                                      reviewCommentMap[tk.id] ||
                                        'Field evidence verified and approved.',
                                      false,
                                      rewards
                                    )
                                  }
                                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#287A4B] px-3 py-2 font-medium text-white hover:bg-[#163D2B]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {ui.approveReport} (+{POINT_RULE_VALUES.approved_task}{' '}
                                  {t.inspectorPortal.pointsUnit})
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    reviewTaskReport(
                                      tk.id,
                                      'revision_required',
                                      reviewCommentMap[tk.id] ||
                                        'Please conduct another inspection and verify boundary details.'
                                    )
                                  }
                                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-red-300 px-3 py-2 font-medium text-[#DC2626] hover:bg-red-50 dark:border-red-900/50"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  {ui.requestAnotherInspection}
                                </button>
                              </div>
                            </>
                          );
                        })()}

                        {(tk.stage === 'approved' || tk.stage === 'completed') && (
                          <div className="rounded-xl bg-[#E8F5EC] p-2.5 font-medium text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                            {t.workflowStages.approved} · {tk.reviewedAt || tk.completedAt || ''}
                            {tk.reviewComment && (
                              <div className="mt-1 font-normal opacity-90">{tk.reviewComment}</div>
                            )}
                          </div>
                        )}

                        {tk.stage === 'revision_required' && (
                          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                            {t.workflowStages.revision_required}: {tk.inspectorName}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-slate-500">{t.notAvailable}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: DIRECT FIELD LOG */}
      {tab === 'field_log' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-2 dark:border-slate-800 dark:bg-[#121D17]">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                statusFilter === 'all'
                  ? 'bg-[#163D2B] text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {t.common.all} ({filteredIncidents.length})
            </button>
            {ALL_STATUSES.map((st) => {
              const count = filteredIncidents.filter(
                (i) => i.feature.properties.inspection_status === st
              ).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                    statusFilter === st
                      ? 'bg-[#287A4B] text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.statuses[st]} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-5">
              {list.map(({ feature, priority }) => {
                const p = feature.properties;
                const isSelected = activeItem?.feature.properties.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveId(p.id)}
                    className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#287A4B] bg-[#E8F5EC]/60 dark:border-[#287A4B] dark:bg-[#1E3B2B]/50'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#121D17]'
                    }`}
                  >
                    <div>
                      <div className="font-mono text-sm font-bold text-[#17251D] dark:text-white">
                        {p.id}
                      </div>
                      <div className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                        {p.district} · {p.area_ha ?? t.notAvailable} {t.common.hectares}
                      </div>
                      <div className="mt-1.5 text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
                        {t.statuses[p.inspection_status]}
                        {p.assigned_inspector && ` · ${p.assigned_inspector}`}
                      </div>
                    </div>
                    <div className="text-right font-mono text-sm font-bold tabular-nums">
                      {priority.score ?? '—'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              {activeItem &&
                (() => {
                  const p = activeItem.feature.properties;
                  const centroid = getGeometryCentroid(activeItem.feature.geometry);

                  return (
                    <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                        <div>
                          <h2 className="font-mono text-xl font-bold text-[#17251D] dark:text-white">
                            {p.id}
                          </h2>
                          <div className="mt-1 flex items-center gap-2 font-mono text-xs text-slate-600 dark:text-slate-300">
                            <MapPin className="h-3.5 w-3.5 text-[#287A4B]" />
                            <span>{formatCoords(centroid[0], centroid[1])}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(
                                  `${centroid[0].toFixed(5)}, ${centroid[1].toFixed(5)}`
                                );
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1500);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] hover:bg-slate-200 dark:bg-slate-800"
                            >
                              {copied ? (
                                <Check className="h-3 w-3 text-[#22C55E]" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copied ? t.common.copied : t.common.copyCoordinates}
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openAssignModal(p.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-2 text-xs font-medium text-white hover:bg-[#287A4B]"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          {t.common.assignInspection}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                            {ui.inspectorCol}
                          </label>
                          <input
                            type="text"
                            value={inspectorName}
                            onChange={(e) => setInspectorName(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                            {ui.statusCol}
                          </label>
                          <select
                            value={p.inspection_status}
                            onChange={(e) =>
                              updateIncidentInspection(p.id, {
                                status: e.target.value as InspectionStatus,
                                assignedInspector: inspectorName,
                              })
                            }
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          >
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {t.statuses[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateIncidentInspection(p.id, {
                              status: 'verified_forest_loss',
                              assignedInspector: inspectorName,
                              noteText: noteInput || 'Verified forest loss on site.',
                            })
                          }
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {t.statuses.verified_forest_loss}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateIncidentInspection(p.id, {
                              status: 'false_alert',
                              assignedInspector: inspectorName,
                              noteText: noteInput || 'Loss not confirmed.',
                            })
                          }
                          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#17251D] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                        >
                          <XCircle className="h-4 w-4 text-slate-500" />
                          {t.statuses.false_alert}
                        </button>
                      </div>

                      <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={noteInput}
                            onChange={(e) => setNoteInput(e.target.value)}
                            placeholder={ui.notesPlaceholder}
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!noteInput.trim()) return;
                              updateIncidentInspection(p.id, {
                                assignedInspector: inspectorName,
                                noteText: noteInput,
                              });
                              setNoteInput('');
                            }}
                            className="rounded-xl bg-[#163D2B] px-4 py-2 text-xs font-medium text-white hover:bg-[#287A4B]"
                          >
                            +
                          </button>
                        </div>

                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-[#192820]">
                          <Camera className="h-4 w-4 text-[#287A4B]" />
                          {ui.uploadPhotos}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePhotoUpload(p.id, e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
