import React from 'react';
import { Award, Bell, CheckCircle2, ChevronDown, Info, MapPin, Phone, ShieldAlert } from 'lucide-react';
import { useForestGuard } from '../../context/ForestGuardContext';
import {
  COMING_SOON_REWARDS,
  POINT_RULE_VALUES,
} from '../../services/gamificationService';
import { PointEventType } from '../../types/forest';

function getInitials(name: string): string {
  const parts = name.replace(/\./g, '').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

const RULE_KEYS: PointEventType[] = [
  'approved_task',
  'on_time_completion',
  'verified_new_issue',
  'quality_evidence',
  'accepted_recommendation',
  'verified_prevention',
];

export const InspectorProfileView: React.FC = () => {
  const {
    activeInspector,
    activeInspectorTerritory,
    getInspectorGamification,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setInspectorPage,
    t,
  } = useForestGuard();

  const ui = t.workflowUi;
  const portal = t.inspectorPortal;
  const summary = getInspectorGamification(activeInspector.id);

  const myNotifications = notifications.filter(
    (n) =>
      n.targetRole === 'inspector' &&
      (!n.targetInspectorId || n.targetInspectorId === activeInspector.id)
  );

  return (
    <div className="space-y-5">
      {/* Identity & Assigned Territory */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] font-display text-lg font-bold text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
            {getInitials(activeInspector.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#17251D] dark:text-white">
                {activeInspector.name}
              </h2>
              {activeInspector.isDemo && (
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  · {ui.demoRecordBadge}
                </span>
              )}
            </div>
            <div className="text-xs text-[#64748B] dark:text-slate-400">
              {activeInspector.roleTitle}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#287A4B]" />
                <span>{activeInspectorTerritory.sectorLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Phone className="h-3 w-3 text-[#287A4B]" />
                <span>{activeInspector.phone}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#F7F8F7] p-3 text-xs text-slate-600 dark:bg-[#192820] dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#287A4B]" />
          <span>{portal.localMvpDisclosure}</span>
        </div>
      </div>

      {/* Gamification Summary Metrics */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#17251D] dark:text-white">
              {portal.gamificationTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">{portal.pointsOnlyAfterGovNote}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#E8F5EC]/70 p-3.5 dark:bg-[#1E3B2B]/60">
            <div className="text-[11px] text-[#163D2B] dark:text-[#9CE0B6]">
              {portal.totalPointsLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#163D2B] dark:text-white">
              {summary.totalPoints}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-slate-500">{portal.completedTasksLabel}</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#17251D] dark:text-white">
              {summary.completedTasksCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-slate-500">{portal.verifiedDiscoveriesLabel}</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#287A4B] dark:text-[#74C69D]">
              {summary.verifiedDiscoveriesCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-slate-500">{portal.acceptedRecsLabel}</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#17251D] dark:text-white">
              {summary.acceptedRecommendationsCount}
            </div>
          </div>
        </div>

        {/* Points History + Expandable Scoring Rules */}
        <div className="mt-5 space-y-4">
          <div>
            <h4 className="mb-2 text-xs font-semibold text-[#17251D] dark:text-white">
              {portal.pointsHistoryTitle} ({summary.history.length})
            </h4>
            {summary.history.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                {portal.noPointsYet}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 text-xs dark:divide-slate-800 dark:border-slate-800">
                {summary.history.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-medium text-[#17251D] dark:text-white">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#287A4B]" />
                        <span>{portal.pointEvents[entry.eventType]}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {entry.note} · {portal.verifiedByLabel}: {entry.verifiedBy}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                        {entry.awardedAt}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#287A4B]">
                      +{entry.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <details className="group rounded-xl border border-slate-200/80 bg-[#F7F8F7]/60 dark:border-slate-800 dark:bg-[#192820]/50">
            <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2 text-xs font-semibold text-[#17251D] dark:text-white">
              <span>{portal.pointsRulesTitle}</span>
              <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <div className="divide-y divide-slate-100 border-t border-slate-200/80 bg-white text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-[#121D17]">
              {RULE_KEYS.map((key) => (
                <div key={key} className="flex items-center justify-between gap-2 px-3.5 py-2">
                  <span className="text-slate-600 dark:text-slate-300">
                    {portal.pointEvents[key]}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#287A4B]">
                    +{POINT_RULE_VALUES[key]}
                  </span>
                </div>
              ))}
            </div>
          </details>
        </div>
      </div>

      {/* Future Rewards: Coming Soon (Expandable) */}
      <details className="group rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[#17251D] dark:text-white">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#287A4B]" />
            <span>{portal.comingSoonRewardsTitle}</span>
            <span className="text-xs font-normal text-slate-500">· {portal.comingSoonBadge}</span>
          </div>
          <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-slate-100 p-5 dark:border-slate-800">
          <p className="mb-3 text-xs text-slate-500">{portal.comingSoonRewardsSub}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COMING_SOON_REWARDS.map((rw) => (
              <div
                key={rw.id}
                className="flex flex-col justify-between rounded-xl border border-dashed border-slate-200 bg-[#F7F8F7]/60 p-3.5 text-xs dark:border-slate-700 dark:bg-[#192820]/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Award className="h-4 w-4 text-[#287A4B]" />
                    <span className="text-[11px] font-medium text-slate-500">
                      {portal.comingSoonBadge}
                    </span>
                  </div>
                  <div className="mt-2 font-semibold text-[#17251D] dark:text-white">
                    {portal.rewardTitles[rw.titleKey]}
                  </div>
                </div>
                <div className="mt-2 font-mono text-[11px] text-slate-500 tabular-nums">
                  {rw.minPointsHint} {portal.pointsUnit}
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>

      {/* Notifications */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#17251D] dark:text-white">
            {ui.notificationsTitle} ({myNotifications.length})
          </h3>
          {myNotifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs font-medium text-[#287A4B] hover:underline"
            >
              {ui.markAllRead}
            </button>
          )}
        </div>

        {myNotifications.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">{ui.noNotifications}</p>
        ) : (
          <div className="space-y-2.5">
            {myNotifications.map((n) => (
              <div
                key={n.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                  n.read
                    ? 'border-slate-100 dark:border-slate-800'
                    : 'border-[#287A4B]/40 bg-[#E8F5EC]/50 dark:bg-[#1E3B2B]/40'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {n.reportId ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                  ) : (
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#287A4B]" />
                  )}
                  <div>
                    <div className="font-semibold text-[#17251D] dark:text-white">{n.title}</div>
                    <div className="mt-0.5 text-slate-600 dark:text-slate-300">{n.message}</div>
                    <div className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                      {n.createdAt}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    setInspectorPage(n.reportId && !n.taskId ? 'inspector_reports' : 'inspector_tasks');
                  }}
                  className="min-h-[40px] rounded-xl bg-[#163D2B] px-3 py-1.5 font-medium text-white hover:bg-[#287A4B]"
                >
                  {n.reportId && !n.taskId ? t.inspectorNav.inspector_reports : t.inspectorNav.inspector_tasks}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
