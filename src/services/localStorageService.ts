import {
  ComparisonPeriodKey,
  DataMode,
  DetectionParameters,
  ForestIncidentFeature,
  HistoricalImageryEntry,
  ImportedGeoTiffRecord,
  IndependentFieldReport,
  InspectionTask,
  InspectorProfile,
  Language,
  MissingInputPolicy,
  PeriodAnalysisRecord,
  PointsLedgerEntry,
  PriorityWeights,
  UserRoleMode,
  ValidationPoint,
  WorkflowNotification,
} from '../types/forest';
import { DEFAULT_PRIORITY_WEIGHTS } from './scoringEngine';

const KEYS = {
  MODE: 'fg_data_mode',
  LANG: 'fg_language',
  THEME: 'fg_theme',
  REAL_INCIDENTS: 'fg_real_incidents',
  DEMO_OVERRIDES: 'fg_demo_incident_overrides',
  REAL_VALIDATION: 'fg_real_validation_points',
  WEIGHTS: 'fg_priority_weights',
  MISSING_POLICY: 'fg_missing_policy',
  DETECTION_CONFIG: 'fg_detection_params_v2',
  GEOTIFFS: 'fg_imported_geotiffs',
  HISTORICAL_IMAGERY: 'fg_historical_imagery',
  LAST_IMPORT_DATE: 'fg_last_import_date',
  USER_ROLE_MODE: 'fg_user_role_mode',
  ACTIVE_INSPECTOR_ID: 'fg_active_inspector_id',
  INSPECTORS: 'fg_inspectors_v1',
  REAL_INSPECTORS: 'fg_real_inspectors_v1',
  REAL_PERIOD_ANALYSES: 'fg_real_period_analyses_v1',
  TASKS: 'fg_inspection_tasks_v1',
  NOTIFICATIONS: 'fg_workflow_notifications_v1',
  INDEPENDENT_REPORTS: 'fg_independent_reports_v1',
  POINTS_LEDGER: 'fg_points_ledger_v1',
};

export const DEFAULT_DETECTION_PARAMS: DetectionParameters = {
  ndviLossThreshold: -0.20,
  minMappingUnitHa: 0.1,
  cloudMaskMaxPct: 15,
  baselineYear: 2018,
  comparisonYear: 2025,
  baselineForestNdviMin: 0.45,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const storageService = {
  getMode: (): DataMode => safeRead<DataMode>(KEYS.MODE, 'real'),
  setMode: (mode: DataMode) => safeWrite(KEYS.MODE, mode),

  getLanguage: (): Language => safeRead<Language>(KEYS.LANG, 'uz'),
  setLanguage: (lang: Language) => safeWrite(KEYS.LANG, lang),

  getTheme: (): 'light' | 'dark' => safeRead<'light' | 'dark'>(KEYS.THEME, 'light'),
  setTheme: (theme: 'light' | 'dark') => safeWrite(KEYS.THEME, theme),

  getRealIncidents: (): ForestIncidentFeature[] =>
    safeRead<ForestIncidentFeature[]>(KEYS.REAL_INCIDENTS, []),
  setRealIncidents: (features: ForestIncidentFeature[]) =>
    safeWrite(KEYS.REAL_INCIDENTS, features),

  getDemoIncidentsOverride: (): ForestIncidentFeature[] | null =>
    safeRead<ForestIncidentFeature[] | null>(KEYS.DEMO_OVERRIDES, null),
  setDemoIncidentsOverride: (features: ForestIncidentFeature[] | null) =>
    safeWrite(KEYS.DEMO_OVERRIDES, features),

  getRealValidationPoints: (): ValidationPoint[] =>
    safeRead<ValidationPoint[]>(KEYS.REAL_VALIDATION, []),
  setRealValidationPoints: (pts: ValidationPoint[]) =>
    safeWrite(KEYS.REAL_VALIDATION, pts),

  getPriorityWeights: (): PriorityWeights =>
    safeRead<PriorityWeights>(KEYS.WEIGHTS, DEFAULT_PRIORITY_WEIGHTS),
  setPriorityWeights: (w: PriorityWeights) => safeWrite(KEYS.WEIGHTS, w),

  getMissingPolicy: (): MissingInputPolicy =>
    safeRead<MissingInputPolicy>(KEYS.MISSING_POLICY, 'mark_incomplete'),
  setMissingPolicy: (p: MissingInputPolicy) => safeWrite(KEYS.MISSING_POLICY, p),

  getDetectionParams: (): DetectionParameters =>
    safeRead<DetectionParameters>(KEYS.DETECTION_CONFIG, DEFAULT_DETECTION_PARAMS),
  setDetectionParams: (cfg: DetectionParameters) => safeWrite(KEYS.DETECTION_CONFIG, cfg),

  getGeoTiffs: (): ImportedGeoTiffRecord[] =>
    safeRead<ImportedGeoTiffRecord[]>(KEYS.GEOTIFFS, []),
  setGeoTiffs: (items: ImportedGeoTiffRecord[]) => safeWrite(KEYS.GEOTIFFS, items),

  getHistoricalImagery: (): HistoricalImageryEntry[] =>
    safeRead<HistoricalImageryEntry[]>(KEYS.HISTORICAL_IMAGERY, []),
  setHistoricalImagery: (items: HistoricalImageryEntry[]) =>
    safeWrite(KEYS.HISTORICAL_IMAGERY, items),

  getLastImportDate: (): string | null => safeRead<string | null>(KEYS.LAST_IMPORT_DATE, null),
  setLastImportDate: (d: string | null) => safeWrite(KEYS.LAST_IMPORT_DATE, d),

  getUserRoleMode: (): UserRoleMode => safeRead<UserRoleMode>(KEYS.USER_ROLE_MODE, 'government'),
  setUserRoleMode: (role: UserRoleMode) => safeWrite(KEYS.USER_ROLE_MODE, role),

  getActiveInspectorId: (): string => safeRead<string>(KEYS.ACTIVE_INSPECTOR_ID, 'INSP-01'),
  setActiveInspectorId: (id: string) => safeWrite(KEYS.ACTIVE_INSPECTOR_ID, id),

  getInspectors: (fallback: InspectorProfile[]): InspectorProfile[] =>
    safeRead<InspectorProfile[]>(KEYS.INSPECTORS, fallback),
  setInspectors: (list: InspectorProfile[]) => safeWrite(KEYS.INSPECTORS, list),

  getRealInspectors: (): InspectorProfile[] =>
    safeRead<InspectorProfile[]>(KEYS.REAL_INSPECTORS, []),
  setRealInspectors: (list: InspectorProfile[]) => safeWrite(KEYS.REAL_INSPECTORS, list),

  getRealPeriodAnalyses: (): Partial<Record<ComparisonPeriodKey, PeriodAnalysisRecord>> =>
    safeRead<Partial<Record<ComparisonPeriodKey, PeriodAnalysisRecord>>>(
      KEYS.REAL_PERIOD_ANALYSES,
      {}
    ),
  setRealPeriodAnalyses: (
    data: Partial<Record<ComparisonPeriodKey, PeriodAnalysisRecord>>
  ) => safeWrite(KEYS.REAL_PERIOD_ANALYSES, data),

  getTasks: (fallback: InspectionTask[]): InspectionTask[] =>
    safeRead<InspectionTask[]>(KEYS.TASKS, fallback),
  setTasks: (list: InspectionTask[]) => safeWrite(KEYS.TASKS, list),

  getNotifications: (fallback: WorkflowNotification[]): WorkflowNotification[] =>
    safeRead<WorkflowNotification[]>(KEYS.NOTIFICATIONS, fallback),
  setNotifications: (list: WorkflowNotification[]) => safeWrite(KEYS.NOTIFICATIONS, list),

  getIndependentReports: (): IndependentFieldReport[] =>
    safeRead<IndependentFieldReport[]>(KEYS.INDEPENDENT_REPORTS, []),
  setIndependentReports: (list: IndependentFieldReport[]) =>
    safeWrite(KEYS.INDEPENDENT_REPORTS, list),

  getPointsLedger: (fallback: PointsLedgerEntry[]): PointsLedgerEntry[] =>
    safeRead<PointsLedgerEntry[]>(KEYS.POINTS_LEDGER, fallback),
  setPointsLedger: (list: PointsLedgerEntry[]) => safeWrite(KEYS.POINTS_LEDGER, list),
};

