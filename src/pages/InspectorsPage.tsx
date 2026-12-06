import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Info,
  Lock,
  MapPin,
  MessageSquarePlus,
  Phone,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import {
  COMING_SOON_REWARDS,
  POINT_RULE_VALUES,
} from '../services/gamificationService';
import {
  getInspectorTerritory,
  INSPECTOR_TERRITORIES,
} from '../services/territoryService';
import { formatCoords } from '../utils/geo';
import {
  IndependentFieldReport,
  InspectorAvailability,
  InspectorProfile,
  PriorityCategory,
  ProbableCause,
} from '../types/forest';

type InspectorsPageTab = 'directory' | 'incoming';
type IncomingFilter = 'all' | 'pending' | 'verified' | 'rejected';

function getInitials(name: string): string {
  const parts = name.replace(/\./g, '').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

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

export const InspectorsPage: React.FC = () => {
  const {
    bostanlykInspectors,
    workflowInspectors,
    tasks,
    independentReports,
    updateInspectorAvailability,
    openAssignModal,
    reviewIndependentReport,
    createFollowUpTaskFromReport,
    reviewTaskReport,
    getInspectorGamification,
    t,
  } = useForestGuard();

  const portal = t.inspectorPortal;

  const [activeTab, setActiveTab] = useState<InspectorsPageTab>('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | InspectorAvailability>('all');
  const [profileInspector, setProfileInspector] = useState<InspectorProfile | null>(null);

  const [incomingFilter, setIncomingFilter] = useState<IncomingFilter>('all');
  const [reportCommentMap, setReportCommentMap] = useState<Record<string, string>>({});
  const [reportRewardsMap, setReportRewardsMap] = useState<
    Record<
      string,
      {
        grantQualityEvidence: boolean;
        acceptRecommendation: boolean;
        grantVerifiedPrevention: boolean;
      }
    >
  >({});

  const [followUpOpenId, setFollowUpOpenId] = useState<string | null>(null);
  const [followUpInspectorId, setFollowUpInspectorId] = useState<string>('');
  const [followUpDeadline, setFollowUpDeadline] = useState<string>('2026-12-15');
  const [followUpPriority, setFollowUpPriority] = useState<PriorityCategory>('high');
  const [followUpInstructions, setFollowUpInstructions] = useState<string>('');
  const [followUpSuccessBanner, setFollowUpSuccessBanner] = useState<string | null>(null);

  const [taskCommentMap, setTaskCommentMap] = useState<Record<string, string>>({});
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

  const hasDemoInspectors = bostanlykInspectors.some((i) => i.isDemo);

  const pendingReportsCount = useMemo(
    () =>
      independentReports.filter(
        (r) => r.status === 'pending_review' || r.status === 'evidence_requested'
      ).length,
    [independentReports]
  );

  const taskReportsList = useMemo(() => {
    const withReport = tasks.filter((tk) => Boolean(tk.report));
    const rank = (s: string) =>
      s === 'report_submitted' ? 0 : s === 'revision_required' ? 1 : 2;
    return withReport.sort((a, b) => rank(a.stage) - rank(b.stage));
  }, [tasks]);

  const pendingTaskReportsCount = useMemo(
    () => taskReportsList.filter((tk) => tk.stage === 'report_submitted').length,
    [taskReportsList]
  );

  const totalPendingIncoming = pendingReportsCount + pendingTaskReportsCount;

  const filteredInspectors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bostanlykInspectors.filter((insp) => {
      if (availabilityFilter !== 'all' && insp.availability !== availabilityFilter) {
        return false;
      }
      if (q) {
        const terr = getInspectorTerritory(insp).sectorLabel;
        const hay = `${insp.name} ${insp.roleTitle} ${terr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bostanlykInspectors, searchQuery, availabilityFilter]);

  const filteredReports = useMemo(() => {
    return independentReports.filter((rep) => {
      if (incomingFilter === 'pending') {
        return rep.status === 'pending_review' || rep.status === 'evidence_requested';
      }
      if (incomingFilter === 'verified') {
        return rep.status === 'verified_issue' || rep.status === 'follow_up_assigned';
      }
      if (incomingFilter === 'rejected') {
        return rep.status === 'rejected';
      }
      return true;
    });
  }, [independentReports, incomingFilter]);

  const getReportRewards = (rep: IndependentFieldReport) => {
    return (
      reportRewardsMap[rep.id] || {
        grantQualityEvidence: rep.photos.length > 0,
        acceptRecommendation: Boolean(rep.environmentalRecommendation?.trim()),
        grantVerifiedPrevention: false,
      }
    );
  };

  const toggleReportReward = (
    rep: IndependentFieldReport,
    key: 'grantQualityEvidence' | 'acceptRecommendation' | 'grantVerifiedPrevention'
  ) => {
    const curr = getReportRewards(rep);
    setReportRewardsMap((prev) => ({
      ...prev,
      [rep.id]: { ...curr, [key]: !curr[key] },
    }));
  };

  const getTaskRewards = (taskId: string, hasPhotos: boolean, hasRec: boolean) => {
    return (
      taskRewardsMap[taskId] || {
        grantQualityEvidence: hasPhotos,
        acceptRecommendation: hasRec,
        grantVerifiedPrevention: false,
      }
    );
  };

  const toggleTaskReward = (
    taskId: string,
    hasPhotos: boolean,
    hasRec: boolean,
    key: 'grantQualityEvidence' | 'acceptRecommendation' | 'grantVerifiedPrevention'
  ) => {
    const curr = getTaskRewards(taskId, hasPhotos, hasRec);
    setTaskRewardsMap((prev) => ({
      ...prev,
      [taskId]: { ...curr, [key]: !curr[key] },
    }));
  };

  const openFollowUpEditor = (rep: IndependentFieldReport) => {
    if (followUpOpenId === rep.id) {
      setFollowUpOpenId(null);
      return;
    }
    setFollowUpOpenId(rep.id);
    setFollowUpInspectorId(rep.inspectorId);
    setFollowUpPriority(
      rep.urgency === 'critical' || rep.urgency === 'high'
        ? 'high'
        : rep.urgency === 'medium'
          ? 'medium'
          : 'low'
    );
    setFollowUpInstructions(
      `Field verification follow-up for ${rep.id} (${portal.issueCategories[rep.category]}): ${rep.description.slice(0, 140)}`
    );
    setFollowUpSuccessBanner(null);
  };

  const handleCreateFollowUp = (rep: IndependentFieldReport) => {
    const created = createFollowUpTaskFromReport(rep.id, {
      inspectorId: followUpInspectorId || rep.inspectorId,
      deadline: followUpDeadline,
      instructions: followUpInstructions,
      priorityCategory: followUpPriority,
    });
    if (created) {
      setFollowUpOpenId(null);
      setFollowUpSuccessBanner(`${portal.followUpCreatedSuccess} (${created.id})`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{t.pilotBadge}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.inspectorsUi.title}
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            {t.inspectorsUi.subtitle}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200/80 bg-white p-1 dark:border-slate-800 dark:bg-[#121D17]">
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'directory'
                ? 'bg-[#163D2B] text-white'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {portal.govDirectoryTab} ({filteredInspectors.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('incoming')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'incoming'
                ? 'bg-[#163D2B] text-white'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>{portal.govIncomingTab}</span>
            {totalPendingIncoming > 0 && (
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === 'incoming'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                }`}
              >
                {totalPendingIncoming}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Honest Demo Notice */}
      {hasDemoInspectors && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#121D17] dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#287A4B]" />
          <span>{t.inspectorsUi.demoProfileNote}</span>
        </div>
      )}

      {/* TAB 1: INSPECTORS DIRECTORY & PROFILES */}
      {activeTab === 'directory' && (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#121D17]">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.inspectorsUi.searchPlaceholder}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-[#F7F8F7] py-1.5 pr-3 pl-9 text-xs text-[#17251D] placeholder:text-slate-400 focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: t.inspectorsUi.allAvailability },
                  { id: 'available', label: t.availability.available },
                  { id: 'field_duty', label: t.availability.field_duty },
                  { id: 'busy', label: t.availability.busy },
                  { id: 'off_duty', label: t.availability.off_duty },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvailabilityFilter(opt.id)}
                  className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-medium transition-colors ${
                    availabilityFilter === opt.id
                      ? 'border-[#163D2B] bg-[#163D2B] text-white'
                      : 'border-slate-200 bg-[#F7F8F7] text-slate-600 hover:border-[#287A4B] dark:border-slate-700 dark:bg-[#192820] dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredInspectors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
              {t.inspectorsUi.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredInspectors.map((insp) => {
                const territory = getInspectorTerritory(insp);
                const gamification = getInspectorGamification(insp.id);
                const inspTasks = tasks.filter((tk) => tk.inspectorId === insp.id);
                const activeCount = inspTasks.filter((tk) =>
                  ['assigned', 'accepted', 'in_progress', 'revision_required'].includes(tk.stage)
                ).length;

                const statusColor =
                  insp.availability === 'available'
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : insp.availability === 'field_duty'
                      ? 'text-sky-700 dark:text-sky-300'
                      : insp.availability === 'busy'
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-500';

                return (
                  <div
                    key={insp.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] font-display text-sm font-bold text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                            {getInitials(insp.name)}
                          </div>
                          <div className="min-w-0">
                            <h2 className="truncate text-sm font-semibold text-[#17251D] dark:text-white">
                              {insp.name}
                            </h2>
                            <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                              {insp.roleTitle}
                            </p>
                          </div>
                        </div>

                        {insp.isDemo && (
                          <span className="shrink-0 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                            {t.common.demoData}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                        <div>
                          <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                            {portal.assignedTerritoryLabel}
                          </div>
                          <div className="mt-0.5 font-medium text-[#17251D] dark:text-white">
                            {territory.sectorLabel}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-medium ${statusColor}`}>
                            {t.availability[insp.availability]} · {t.inspectorsUi.activeAssignments}:{' '}
                            <span className="font-mono tabular-nums">{activeCount}</span>
                          </span>
                          <select
                            value={insp.availability}
                            onChange={(e) =>
                              updateInspectorAvailability(
                                insp.id,
                                e.target.value as InspectorAvailability
                              )
                            }
                            aria-label={`${insp.name} ${t.workflowUi.statusCol}`}
                            className="rounded-lg border border-slate-200 bg-[#F7F8F7] px-2.5 py-1 text-xs font-medium text-[#17251D] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          >
                            <option value="available">{t.availability.available}</option>
                            <option value="field_duty">{t.availability.field_duty}</option>
                            <option value="busy">{t.availability.busy}</option>
                            <option value="off_duty">{t.availability.off_duty}</option>
                          </select>
                        </div>

                        {/* Gamification Stats Grid */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div className="rounded-xl bg-[#E8F5EC]/70 px-3 py-2 dark:bg-[#192820]">
                            <div className="text-[11px] text-[#287A4B] dark:text-[#74C69D]">
                              {portal.totalPointsLabel}
                            </div>
                            <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#163D2B] dark:text-white">
                              {gamification.totalPoints}{' '}
                              <span className="text-[11px] font-medium">{portal.pointsUnit}</span>
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F7F8F7] px-3 py-2 dark:bg-[#192820]">
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                              {portal.completedTasksLabel}
                            </div>
                            <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#17251D] dark:text-white">
                              {gamification.completedTasksCount}
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F7F8F7] px-3 py-2 dark:bg-[#192820]">
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                              {portal.verifiedDiscoveriesLabel}
                            </div>
                            <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#17251D] dark:text-white">
                              {gamification.verifiedDiscoveriesCount}
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F7F8F7] px-3 py-2 dark:bg-[#192820]">
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                              {portal.acceptedRecsLabel}
                            </div>
                            <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#287A4B] dark:text-[#74C69D]">
                              {gamification.acceptedRecommendationsCount}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setProfileInspector(insp)}
                        className="min-h-[40px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-[#17251D] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
                      >
                        {t.inspectorsUi.viewProfile}
                      </button>
                      <button
                        type="button"
                        onClick={() => openAssignModal('', insp.id)}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#287A4B]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>{t.inspectorsUi.assignTask}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: INCOMING FIELD REPORTS & RECOMMENDATIONS */}
      {activeTab === 'incoming' && (
        <div className="space-y-6">
          {followUpSuccessBanner && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#287A4B]/30 bg-[#E8F5EC] px-4 py-3 text-xs font-medium text-[#163D2B] dark:border-[#287A4B]/50 dark:bg-[#193024] dark:text-[#9CE0B6]">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {followUpSuccessBanner}
              </span>
              <button
                type="button"
                onClick={() => setFollowUpSuccessBanner(null)}
                className="text-xs underline"
              >
                {t.common.close}
              </button>
            </div>
          )}

          {/* Filter Strip + Gamification Verification Disclosure */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#121D17]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: t.common.all },
                  { id: 'pending', label: portal.reportStatuses.pending_review },
                  { id: 'verified', label: portal.reportStatuses.verified_issue },
                  { id: 'rejected', label: portal.reportStatuses.rejected },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setIncomingFilter(f.id)}
                  className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-medium transition-colors ${
                    incomingFilter === f.id
                      ? 'border-[#163D2B] bg-[#163D2B] text-white'
                      : 'border-slate-200 bg-[#F7F8F7] text-slate-600 hover:border-[#287A4B] dark:border-slate-700 dark:bg-[#192820] dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {portal.pointsOnlyAfterGovNote}
            </div>
          </div>

          {/* SECTION A: INDEPENDENT FIELD ISSUE REPORTS */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <FileWarning className="h-4 w-4 text-[#287A4B]" />
              <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                {portal.govIncomingReportsTitle} ({filteredReports.length})
              </h2>
            </div>

            {filteredReports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
                {portal.noIncomingReports}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReports.map((rep) => {
                  const rewards = getReportRewards(rep);
                  const territoryLabel =
                    INSPECTOR_TERRITORIES[rep.territoryId]?.sectorLabel || rep.district;
                  const isPendingLike =
                    rep.status === 'pending_review' || rep.status === 'evidence_requested';
                  const hasRec = Boolean(rep.environmentalRecommendation?.trim());

                  const statusClass =
                    rep.status === 'verified_issue' || rep.status === 'follow_up_assigned'
                      ? 'text-[#287A4B] dark:text-[#74C69D]'
                      : rep.status === 'rejected'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-amber-700 dark:text-amber-300';

                  return (
                    <div
                      key={rep.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#121D17]"
                    >
                      {/* Clean Metadata Strip */}
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-[#17251D] dark:text-white">
                              {rep.id}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className="font-semibold text-[#17251D] dark:text-white">
                              {portal.issueCategories[rep.category]}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className="text-slate-600 dark:text-slate-300">
                              {portal.urgencyLevels[rep.urgency]}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className={`font-semibold ${statusClass}`}>
                              {portal.reportStatuses[rep.status]}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {rep.inspectorName} · {territoryLabel} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatCoords(rep.coordinates[0], rep.coordinates[1])}
                            </span>{' '}
                            · {portal.observedDateLabel}:{' '}
                            <span className="font-mono tabular-nums">{rep.observedDate}</span>
                          </div>
                        </div>

                        {rep.followUpTaskId && (
                          <span className="rounded-lg bg-[#E8F5EC] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                            {rep.followUpTaskId}
                          </span>
                        )}
                      </div>

                      {/* Unverified Warning */}
                      {isPendingLike && (
                        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{portal.suspectedUnverifiedNotice}</span>
                        </div>
                      )}

                      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                        {/* Left Column: Description, Recommendation, Photos */}
                        <div className="space-y-3 lg:col-span-7">
                          <p className="rounded-xl bg-[#F7F8F7] p-3 text-xs leading-relaxed text-[#17251D] dark:bg-[#192820] dark:text-slate-200">
                            {rep.description}
                          </p>

                          {hasRec && (
                            <div className="rounded-xl border border-[#287A4B]/25 bg-[#F4FAF6] p-3 text-xs dark:border-[#287A4B]/40 dark:bg-[#172A20]">
                              <div className="flex items-center gap-1.5 font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>{portal.envRecommendationLabel}</span>
                              </div>
                              <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
                                {rep.environmentalRecommendation}
                              </p>
                            </div>
                          )}

                          {rep.photos.length > 0 && (
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                              {rep.photos.map((ph) => (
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

                        {/* Right Column: Government Review & Follow-Up Controls */}
                        <div className="space-y-3 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-700 lg:col-span-5">
                          <textarea
                            rows={2}
                            placeholder={t.workflowUi.reviewNotesPlaceholder}
                            value={reportCommentMap[rep.id] ?? rep.reviewComment ?? ''}
                            onChange={(e) =>
                              setReportCommentMap((prev) => ({
                                ...prev,
                                [rep.id]: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          />

                          {isPendingLike && (
                            <div className="space-y-1.5 rounded-xl bg-[#F7F8F7] p-2.5 dark:bg-[#192820]">
                              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                <input
                                  type="checkbox"
                                  checked={rewards.grantQualityEvidence}
                                  onChange={() => toggleReportReward(rep, 'grantQualityEvidence')}
                                  className="accent-[#287A4B]"
                                />
                                <span>{portal.grantQualityEvidenceLabel}</span>
                              </label>
                              {hasRec && (
                                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={rewards.acceptRecommendation}
                                    onChange={() =>
                                      toggleReportReward(rep, 'acceptRecommendation')
                                    }
                                    className="accent-[#287A4B]"
                                  />
                                  <span>{portal.acceptRecommendationLabel}</span>
                                </label>
                              )}
                              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                <input
                                  type="checkbox"
                                  checked={rewards.grantVerifiedPrevention}
                                  onChange={() =>
                                    toggleReportReward(rep, 'grantVerifiedPrevention')
                                  }
                                  className="accent-[#287A4B]"
                                />
                                <span>{portal.grantVerifiedPreventionLabel}</span>
                              </label>
                            </div>
                          )}

                          <div className="flex flex-col gap-2">
                            {isPendingLike && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    reviewIndependentReport(
                                      rep.id,
                                      'approve',
                                      reportCommentMap[rep.id] || '',
                                      rewards
                                    )
                                  }
                                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#287A4B] px-3 py-2 font-medium text-white hover:bg-[#163D2B]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>
                                    {portal.approveVerifyBtn} (+{POINT_RULE_VALUES.verified_new_issue}{' '}
                                    {portal.pointsUnit})
                                  </span>
                                </button>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reviewIndependentReport(
                                        rep.id,
                                        'evidence_requested',
                                        reportCommentMap[rep.id] || ''
                                      )
                                    }
                                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-amber-300 px-2.5 py-1.5 font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950/30"
                                  >
                                    <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate">{portal.requestMoreEvidenceBtn}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reviewIndependentReport(
                                        rep.id,
                                        'reject',
                                        reportCommentMap[rep.id] || ''
                                      )
                                    }
                                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-red-200 px-2.5 py-1.5 font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400"
                                  >
                                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate">{portal.rejectBtn}</span>
                                  </button>
                                </div>
                              </>
                            )}

                            {!isPendingLike && rep.reviewComment && (
                              <div className="rounded-xl bg-[#E8F5EC] p-2.5 text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                                <div className="font-semibold">
                                  {portal.reportStatuses[rep.status]} · {rep.reviewedAt}
                                </div>
                                <div className="mt-0.5 opacity-90">{rep.reviewComment}</div>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => openFollowUpEditor(rep)}
                              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 font-medium text-[#17251D] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
                            >
                              <UserPlus className="h-3.5 w-3.5 text-[#287A4B]" />
                              <span>{portal.createFollowUpBtn}</span>
                            </button>
                          </div>

                          {/* Inline Follow-Up Assignment Drawer */}
                          {followUpOpenId === rep.id && (
                            <div className="space-y-2.5 rounded-xl border border-[#287A4B]/30 bg-[#F7FBF8] p-3 dark:border-[#287A4B]/40 dark:bg-[#172820]">
                              <div className="font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                                {portal.followUpFormTitle}
                              </div>
                              <select
                                value={followUpInspectorId}
                                onChange={(e) => setFollowUpInspectorId(e.target.value)}
                                className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                              >
                                {workflowInspectors.map((insp) => (
                                  <option key={insp.id} value={insp.id}>
                                    {insp.name} ({getInspectorTerritory(insp).sectorLabel})
                                  </option>
                                ))}
                              </select>
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="date"
                                  value={followUpDeadline}
                                  onChange={(e) => setFollowUpDeadline(e.target.value)}
                                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                                />
                                <select
                                  value={followUpPriority}
                                  onChange={(e) =>
                                    setFollowUpPriority(e.target.value as PriorityCategory)
                                  }
                                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                                >
                                  <option value="high">{t.priorities.high}</option>
                                  <option value="medium">{t.priorities.medium}</option>
                                  <option value="low">{t.priorities.low}</option>
                                </select>
                              </div>
                              <textarea
                                rows={2}
                                value={followUpInstructions}
                                onChange={(e) => setFollowUpInstructions(e.target.value)}
                                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setFollowUpOpenId(null)}
                                  className="min-h-[34px] rounded-lg border border-slate-200 px-3 py-1 text-xs dark:border-slate-700"
                                >
                                  {t.common.close}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCreateFollowUp(rep)}
                                  className="min-h-[34px] rounded-lg bg-[#163D2B] px-3 py-1 text-xs font-medium text-white hover:bg-[#287A4B]"
                                >
                                  {portal.createFollowUpBtn}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION B: SUBMITTED TASK REPORTS & ENVIRONMENTAL RECOMMENDATIONS */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#287A4B]" />
              <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                {portal.govTaskReportsTitle} ({taskReportsList.length})
              </h2>
            </div>

            {taskReportsList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
                {portal.noSubmittedReports}
              </div>
            ) : (
              <div className="space-y-4">
                {taskReportsList.map((tk) => {
                  const rep = tk.report!;
                  const hasPhotos = rep.photos.length > 0;
                  const hasRec = Boolean(rep.environmentalRecommendation?.trim());
                  const rewards = getTaskRewards(tk.id, hasPhotos, hasRec);

                  return (
                    <div
                      key={tk.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#121D17]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs dark:border-slate-800">
                        <div>
                          <span className="font-mono font-semibold text-[#17251D] dark:text-white">
                            {tk.incidentId} · {tk.id}
                          </span>
                          <span className="mx-2 text-slate-300 dark:text-slate-600">·</span>
                          <span className="text-slate-600 dark:text-slate-300">
                            {tk.inspectorName}
                          </span>
                          <span className="mx-2 text-slate-300 dark:text-slate-600">·</span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {t.workflowUi.deadlineLabel}: {tk.deadline}
                          </span>
                        </div>
                        <span
                          className={`font-semibold ${
                            tk.stage === 'approved' || tk.stage === 'completed'
                              ? 'text-[#287A4B] dark:text-[#74C69D]'
                              : tk.stage === 'revision_required'
                                ? 'text-red-600'
                                : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {t.workflowStages[tk.stage]}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="space-y-3 text-xs lg:col-span-7">
                          <div className="flex flex-wrap gap-x-5 gap-y-1">
                            <div>
                              <span className="text-slate-500">
                                {t.workflowUi.verificationDecisionLabel}:{' '}
                              </span>
                              <strong className="text-[#17251D] dark:text-white">
                                {rep.outcome === 'verified_forest_loss'
                                  ? t.workflowUi.confirmLossOption
                                  : rep.outcome === 'false_alert'
                                    ? t.workflowUi.rejectLossOption
                                    : t.workflowUi.followUpOption}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500">
                                {t.workflowUi.observedCauseLabel}:{' '}
                              </span>
                              <strong className="text-[#17251D] dark:text-white">
                                {getCauseLabel(rep.observedCause, t.workflowUi)}
                              </strong>
                            </div>
                            {rep.visitedAt && (
                              <div>
                                <span className="text-slate-500">{portal.visitedDateLabel}: </span>
                                <strong className="font-mono tabular-nums">{rep.visitedAt}</strong>
                              </div>
                            )}
                          </div>

                          <p className="rounded-xl bg-[#F7F8F7] p-3 leading-relaxed text-[#17251D] dark:bg-[#192820] dark:text-slate-200">
                            {rep.findings}
                          </p>

                          {hasRec && (
                            <div className="rounded-xl border border-[#287A4B]/25 bg-[#F4FAF6] p-3 dark:border-[#287A4B]/40 dark:bg-[#172A20]">
                              <div className="flex items-center gap-1.5 font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>{portal.envRecommendationLabel}</span>
                              </div>
                              <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
                                {rep.environmentalRecommendation}
                              </p>
                            </div>
                          )}

                          {rep.photos.length > 0 && (
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                              {rep.photos.map((ph) => (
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

                        <div className="space-y-3 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-700 lg:col-span-5">
                          <textarea
                            rows={2}
                            placeholder={t.workflowUi.reviewNotesPlaceholder}
                            value={taskCommentMap[tk.id] ?? tk.reviewComment ?? ''}
                            onChange={(e) =>
                              setTaskCommentMap((prev) => ({ ...prev, [tk.id]: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs focus:border-[#287A4B] focus:outline-none dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          />

                          {tk.stage === 'report_submitted' && (
                            <>
                              <div className="space-y-1.5 rounded-xl bg-[#F7F8F7] p-2.5 dark:bg-[#192820]">
                                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={rewards.grantQualityEvidence}
                                    onChange={() =>
                                      toggleTaskReward(
                                        tk.id,
                                        hasPhotos,
                                        hasRec,
                                        'grantQualityEvidence'
                                      )
                                    }
                                    className="accent-[#287A4B]"
                                  />
                                  <span>{portal.grantQualityEvidenceLabel}</span>
                                </label>
                                {hasRec && (
                                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                    <input
                                      type="checkbox"
                                      checked={rewards.acceptRecommendation}
                                      onChange={() =>
                                        toggleTaskReward(
                                          tk.id,
                                          hasPhotos,
                                          hasRec,
                                          'acceptRecommendation'
                                        )
                                      }
                                      className="accent-[#287A4B]"
                                    />
                                    <span>{portal.acceptRecommendationLabel}</span>
                                  </label>
                                )}
                                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={rewards.grantVerifiedPrevention}
                                    onChange={() =>
                                      toggleTaskReward(
                                        tk.id,
                                        hasPhotos,
                                        hasRec,
                                        'grantVerifiedPrevention'
                                      )
                                    }
                                    className="accent-[#287A4B]"
                                  />
                                  <span>{portal.grantVerifiedPreventionLabel}</span>
                                </label>
                              </div>

                              <div className="flex flex-col gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    reviewTaskReport(
                                      tk.id,
                                      'approved',
                                      taskCommentMap[tk.id] ||
                                        'Field evidence verified and approved.',
                                      false,
                                      rewards
                                    )
                                  }
                                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#287A4B] px-3 py-2 font-medium text-white hover:bg-[#163D2B]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>
                                    {t.workflowUi.approveReport} (+{POINT_RULE_VALUES.approved_task}{' '}
                                    {portal.pointsUnit})
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    reviewTaskReport(
                                      tk.id,
                                      'revision_required',
                                      taskCommentMap[tk.id] ||
                                        'Please conduct another inspection and verify boundary details.'
                                    )
                                  }
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-red-300 px-3 py-2 font-medium text-[#DC2626] hover:bg-red-50 dark:border-red-900/50"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>{t.workflowUi.requestAnotherInspection}</span>
                                </button>
                              </div>
                            </>
                          )}

                          {(tk.stage === 'approved' || tk.stage === 'completed') && (
                            <div className="rounded-xl bg-[#E8F5EC] p-2.5 text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                              <div className="font-semibold">
                                {t.workflowStages.approved} · {tk.reviewedAt || tk.completedAt || ''}
                              </div>
                              {tk.reviewComment && (
                                <div className="mt-1 opacity-90">{tk.reviewComment}</div>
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
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Profile Detail, Gamification & Inspection History Modal */}
      {profileInspector && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={t.inspectorsUi.profileModalTitle}
        >
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#121D17]">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F5EC] font-display text-base font-bold text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                  {getInitials(profileInspector.name)}
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#17251D] dark:text-white">
                    {profileInspector.name}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {profileInspector.roleTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileInspector(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t.common.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const gamification = getInspectorGamification(profileInspector.id);
              const territory = getInspectorTerritory(profileInspector);
              const history = tasks.filter((tk) => tk.inspectorId === profileInspector.id);

              return (
                <div className="mt-4 space-y-4 text-xs">
                  {/* Territory & Contact */}
                  <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F7F8F7] p-3.5 sm:grid-cols-2 dark:bg-[#192820]">
                    <div>
                      <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                        {portal.assignedTerritoryLabel}
                      </div>
                      <div className="mt-0.5 font-medium text-[#17251D] dark:text-white">
                        {territory.sectorLabel}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                        {t.inspectorsUi.phoneLabel}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 font-mono text-[#17251D] dark:text-white">
                        <Phone className="h-3 w-3 text-[#287A4B]" />
                        <span>{profileInspector.phone}</span>
                      </div>
                    </div>
                  </div>

                  {/* Verified Gamification KPIs */}
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#17251D] dark:text-white">
                        <Award className="h-4 w-4 text-[#287A4B]" />
                        <span>{portal.gamificationTitle}</span>
                      </h3>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {portal.pointsOnlyAfterGovNote}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-xl border border-[#287A4B]/20 bg-[#F4FAF6] p-3 dark:border-[#287A4B]/30 dark:bg-[#172A20]">
                        <div className="text-[11px] text-[#287A4B] dark:text-[#74C69D]">
                          {portal.totalPointsLabel}
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#163D2B] dark:text-white">
                          {gamification.totalPoints}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8F7] p-3 dark:border-slate-800 dark:bg-[#192820]">
                        <div className="text-[11px] text-slate-500">
                          {portal.completedTasksLabel}
                        </div>
                        <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#17251D] dark:text-white">
                          {gamification.completedTasksCount}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8F7] p-3 dark:border-slate-800 dark:bg-[#192820]">
                        <div className="text-[11px] text-slate-500">
                          {portal.verifiedDiscoveriesLabel}
                        </div>
                        <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#17251D] dark:text-white">
                          {gamification.verifiedDiscoveriesCount}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8F7] p-3 dark:border-slate-800 dark:bg-[#192820]">
                        <div className="text-[11px] text-slate-500">{portal.acceptedRecsLabel}</div>
                        <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#287A4B] dark:text-[#74C69D]">
                          {gamification.acceptedRecommendationsCount}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Points History Ledger */}
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-[#17251D] dark:text-white">
                      {portal.pointsHistoryTitle}
                    </h3>
                    {gamification.history.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-slate-500 dark:border-slate-800">
                        {portal.noPointsYet}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                        {gamification.history.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#17251D] dark:text-white">
                                {portal.pointEvents[entry.eventType]}
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-slate-500">
                                {entry.note} · {portal.verifiedByLabel}: {entry.verifiedBy}
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="font-mono font-bold tabular-nums text-[#287A4B] dark:text-[#74C69D]">
                                +{entry.points} {portal.pointsUnit}
                              </div>
                              <div className="flex items-center justify-end gap-1 font-mono text-[10px] text-slate-400 tabular-nums">
                                <Calendar className="h-3 w-3" />
                                <span>{entry.awardedAt}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Future Rewards (Coming Soon) */}
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-[#17251D] dark:text-white">
                      {portal.comingSoonRewardsTitle}
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {COMING_SOON_REWARDS.map((rw) => (
                        <div
                          key={rw.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#F7F8F7] px-3 py-2 dark:border-slate-800 dark:bg-[#192820]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <div className="min-w-0">
                              <div className="truncate font-medium text-[#17251D] dark:text-white">
                                {portal.rewardTitles[rw.titleKey]}
                              </div>
                              <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                                {rw.minPointsHint} {portal.pointsUnit}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {portal.comingSoonBadge}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Assignment History */}
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-[#17251D] dark:text-white">
                      {t.inspectorsUi.assignmentHistory}
                    </h3>
                    {history.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-slate-500 dark:border-slate-800">
                        {t.inspectorsUi.noHistory}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                        {history.map((tk) => (
                          <div
                            key={tk.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="font-mono font-semibold text-[#17251D] dark:text-white">
                                {tk.incidentId} · {tk.id}
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-slate-500">
                                {tk.instructions}
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="font-medium text-[#287A4B]">
                                {t.workflowStages[tk.stage]}
                              </div>
                              <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                                {tk.deadline}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setProfileInspector(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                {t.common.close}
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = profileInspector.id;
                  setProfileInspector(null);
                  openAssignModal('', id);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-4 py-2 text-xs font-medium text-white hover:bg-[#287A4B]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{t.inspectorsUi.assignTask}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
