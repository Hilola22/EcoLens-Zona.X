import {
  IndependentFieldReport,
  InspectionTask,
  InspectorGamificationSummary,
  PointEventType,
  PointsLedgerEntry,
} from '../types/forest';

export const POINT_RULE_VALUES: Record<PointEventType, number> = {
  approved_task: 20,
  on_time_completion: 10,
  verified_new_issue: 50,
  quality_evidence: 15,
  accepted_recommendation: 25,
  verified_prevention: 100,
};

export interface ComingSoonRewardSpec {
  id: string;
  minPointsHint: number;
  titleKey: 'districtCommendation' | 'fieldGearGrant' | 'trainingFellowship' | 'annualEcoAward';
}

export const COMING_SOON_REWARDS: ComingSoonRewardSpec[] = [
  { id: 'reward_commendation', minPointsHint: 150, titleKey: 'districtCommendation' },
  { id: 'reward_equipment', minPointsHint: 300, titleKey: 'fieldGearGrant' },
  { id: 'reward_training', minPointsHint: 500, titleKey: 'trainingFellowship' },
  { id: 'reward_annual', minPointsHint: 800, titleKey: 'annualEcoAward' },
];

export const DEFAULT_POINTS_LEDGER: PointsLedgerEntry[] = [
  {
    id: 'PTS-SEED-001',
    awardKey: 'task:TASK-2026-005:approved_task',
    inspectorId: 'INSP-02',
    eventType: 'approved_task',
    points: POINT_RULE_VALUES.approved_task,
    sourceType: 'task',
    sourceId: 'TASK-2026-005',
    note: 'FG-BST-2023-002 verified and approved (Demo historical record)',
    verifiedBy: 'Bo‘stonliq GIS Government Review',
    awardedAt: '2026-11-15 11:20',
  },
  {
    id: 'PTS-SEED-002',
    awardKey: 'task:TASK-2026-005:on_time_completion',
    inspectorId: 'INSP-02',
    eventType: 'on_time_completion',
    points: POINT_RULE_VALUES.on_time_completion,
    sourceType: 'task',
    sourceId: 'TASK-2026-005',
    note: 'Submitted 2026-11-14 before 2026-11-20 deadline',
    verifiedBy: 'Bo‘stonliq GIS Government Review',
    awardedAt: '2026-11-15 11:20',
  },
];

export interface TaskReviewRewardOptions {
  grantQualityEvidence?: boolean;
  acceptRecommendation?: boolean;
  grantVerifiedPrevention?: boolean;
  verifiedBy?: string;
}

export interface ReportReviewRewardOptions {
  grantQualityEvidence?: boolean;
  acceptRecommendation?: boolean;
  grantVerifiedPrevention?: boolean;
  verifiedBy?: string;
}

function isSubmittedOnTime(submittedAt: string | undefined, deadline: string): boolean {
  if (!submittedAt || !deadline) return false;
  const submittedDate = submittedAt.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(submittedDate) && submittedDate <= deadline;
}

/**
 * Appends strictly deduplicated, rule-validated ledger entries for a Government-approved task.
 * Never awards points unless task stage is approved/completed, and blocks duplicate keys.
 */
export function buildLedgerForApprovedTask(
  task: InspectionTask,
  existingLedger: PointsLedgerEntry[],
  options: TaskReviewRewardOptions = {}
): PointsLedgerEntry[] {
  if (task.stage !== 'approved' && task.stage !== 'completed') {
    return existingLedger;
  }

  const existingKeys = new Set(existingLedger.map((e) => e.awardKey));
  const now = task.reviewedAt || new Date().toISOString().replace('T', ' ').slice(0, 16);
  const verifier = options.verifiedBy || 'Government Review';
  const additions: PointsLedgerEntry[] = [];

  const tryAdd = (eventType: PointEventType, note: string) => {
    const awardKey = `task:${task.id}:${eventType}`;
    if (existingKeys.has(awardKey)) return;
    existingKeys.add(awardKey);
    additions.push({
      id: `PTS-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      awardKey,
      inspectorId: task.inspectorId,
      eventType,
      points: POINT_RULE_VALUES[eventType],
      sourceType: 'task',
      sourceId: task.id,
      note,
      verifiedBy: verifier,
      awardedAt: now,
    });
  };

  tryAdd('approved_task', `${task.incidentId} (${task.id})`);

  if (isSubmittedOnTime(task.submittedAt || task.report?.submittedAt, task.deadline)) {
    tryAdd('on_time_completion', `${task.id} · ${task.deadline}`);
  }

  const hasPhotosOrDetail =
    Boolean(task.report?.photos && task.report.photos.length > 0) ||
    Boolean(task.report?.findings && task.report.findings.trim().length >= 25);

  if (options.grantQualityEvidence && hasPhotosOrDetail) {
    tryAdd('quality_evidence', `${task.incidentId} (${task.id})`);
  }

  const hasRecommendation = Boolean(task.report?.environmentalRecommendation?.trim());
  if (options.acceptRecommendation && hasRecommendation) {
    tryAdd('accepted_recommendation', `${task.incidentId} (${task.id})`);
  }

  if (options.grantVerifiedPrevention) {
    tryAdd('verified_prevention', `${task.incidentId} (${task.id})`);
  }

  return additions.length > 0 ? [...additions, ...existingLedger] : existingLedger;
}

/**
 * Appends strictly deduplicated, rule-validated ledger entries for a Government-verified new field report.
 * Never awards points on unverified or rejected reports.
 */
export function buildLedgerForVerifiedReport(
  report: IndependentFieldReport,
  existingLedger: PointsLedgerEntry[],
  options: ReportReviewRewardOptions = {}
): PointsLedgerEntry[] {
  if (report.status !== 'verified_issue' && report.status !== 'follow_up_assigned') {
    return existingLedger;
  }

  const existingKeys = new Set(existingLedger.map((e) => e.awardKey));
  const now = report.reviewedAt || new Date().toISOString().replace('T', ' ').slice(0, 16);
  const verifier = options.verifiedBy || 'Government Review';
  const additions: PointsLedgerEntry[] = [];

  const tryAdd = (eventType: PointEventType, note: string) => {
    const awardKey = `report:${report.id}:${eventType}`;
    if (existingKeys.has(awardKey)) return;
    existingKeys.add(awardKey);
    additions.push({
      id: `PTS-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      awardKey,
      inspectorId: report.inspectorId,
      eventType,
      points: POINT_RULE_VALUES[eventType],
      sourceType: 'independent_report',
      sourceId: report.id,
      note,
      verifiedBy: verifier,
      awardedAt: now,
    });
  };

  tryAdd('verified_new_issue', `${report.id} · ${report.category}`);

  const hasPhotosOrDetail =
    report.photos.length > 0 || report.description.trim().length >= 25;
  if (options.grantQualityEvidence && hasPhotosOrDetail) {
    tryAdd('quality_evidence', `${report.id}`);
  }

  const hasRecommendation = Boolean(report.environmentalRecommendation?.trim());
  if (options.acceptRecommendation && hasRecommendation) {
    tryAdd('accepted_recommendation', `${report.id}`);
  }

  if (options.grantVerifiedPrevention) {
    tryAdd('verified_prevention', `${report.id}`);
  }

  return additions.length > 0 ? [...additions, ...existingLedger] : existingLedger;
}

/**
 * Sanitizes ledger read from localStorage against fixed rules and duplicates
 * so tampered or duplicate entries cannot inflate an inspector's score.
 */
export function sanitizePointsLedger(raw: PointsLedgerEntry[]): PointsLedgerEntry[] {
  const seenKeys = new Set<string>();
  const valid: PointsLedgerEntry[] = [];
  for (const entry of raw) {
    if (!entry || !entry.awardKey || !entry.inspectorId) continue;
    if (!(entry.eventType in POINT_RULE_VALUES)) continue;
    if (seenKeys.has(entry.awardKey)) continue;
    seenKeys.add(entry.awardKey);
    valid.push({
      ...entry,
      points: POINT_RULE_VALUES[entry.eventType],
    });
  }
  return valid;
}

export function computeInspectorGamificationSummary(
  inspectorId: string,
  tasks: InspectionTask[],
  reports: IndependentFieldReport[],
  ledger: PointsLedgerEntry[]
): InspectorGamificationSummary {
  const history = sanitizePointsLedger(ledger).filter(
    (entry) => entry.inspectorId === inspectorId
  );

  const totalPoints = history.reduce((sum, entry) => sum + entry.points, 0);

  const completedTasksCount = tasks.filter(
    (tk) =>
      tk.inspectorId === inspectorId &&
      (tk.stage === 'approved' || tk.stage === 'completed')
  ).length;

  const verifiedDiscoveriesCount = reports.filter(
    (rep) =>
      rep.inspectorId === inspectorId &&
      (rep.status === 'verified_issue' || rep.status === 'follow_up_assigned')
  ).length;

  const acceptedRecommendationsCount = history.filter(
    (e) => e.eventType === 'accepted_recommendation'
  ).length;
  const onTimeCompletionsCount = history.filter(
    (e) => e.eventType === 'on_time_completion'
  ).length;
  const qualityEvidenceCount = history.filter(
    (e) => e.eventType === 'quality_evidence'
  ).length;
  const preventionAchievementsCount = history.filter(
    (e) => e.eventType === 'verified_prevention'
  ).length;

  return {
    inspectorId,
    totalPoints,
    completedTasksCount,
    verifiedDiscoveriesCount,
    acceptedRecommendationsCount,
    onTimeCompletionsCount,
    qualityEvidenceCount,
    preventionAchievementsCount,
    history,
  };
}
