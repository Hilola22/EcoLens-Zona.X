import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildDemoPeriodAnalyses,
  DEMO_BASELINE_FOREST_HA,
  DEMO_INCIDENTS,
  DEMO_VALIDATION_POINTS,
  REGION_METADATA,
} from '../data/uzbekistanDemoData';
import { AppTranslation, TRANSLATIONS } from '../i18n/translations';
import { storageService } from '../services/localStorageService';
import { calculatePriorityBreakdown, calculateValidationMetrics } from '../services/scoringEngine';
import {
  DEFAULT_INSPECTION_TASKS,
  DEFAULT_INSPECTORS,
  DEFAULT_WORKFLOW_NOTIFICATIONS,
} from '../data/inspectorDemoData';
import { getGeometryCentroid } from '../utils/geo';
import { HANSEN_INCIDENT_FEATURES, HANSEN_PERIOD_RECORD } from '../data/hansenBostanlykAdapter';
import {
  loadFieldPhotosFromIdb,
  saveFieldPhotosToIdb,
  stripPhotosForLocalStorage,
  stripReportPhotosForLocalStorage,
} from '../services/photoStorage';
import {
  buildLedgerForApprovedTask,
  buildLedgerForVerifiedReport,
  computeInspectorGamificationSummary,
  DEFAULT_POINTS_LEDGER,
  ReportReviewRewardOptions,
  sanitizePointsLedger,
  TaskReviewRewardOptions,
} from '../services/gamificationService';
import {
  getInspectorTerritory,
  getTerritoryBoundaryGeoJson,
  isIncidentInTerritory,
  isPointInTerritory,
  resolveTerritoryIdForPoint,
} from '../services/territoryService';
import {
  ComparisonPeriodKey,
  DataMode,
  DetectionParameters,
  FieldPhoto,
  ForestIncidentFeature,
  HistoricalImageryEntry,
  ImportedGeoTiffRecord,
  IndependentFieldReport,
  InspectionStatus,
  InspectionTask,
  InspectorAvailability,
  InspectorGamificationSummary,
  InspectorPageId,
  InspectorProfile,
  InspectorTerritory,
  IssueReportCategory,
  IssueUrgency,
  Language,
  MissingInputPolicy,
  PageId,
  PeriodAnalysisRecord,
  PointsLedgerEntry,
  PriorityBreakdown,
  PriorityCategory,
  PriorityWeights,
  ProbableCause,
  RegionId,
  UserRoleMode,
  ValidationMetrics,
  ValidationPoint,
  WorkflowNotification,
} from '../types/forest';

export interface EnrichedIncident {
  feature: ForestIncidentFeature;
  priority: PriorityBreakdown;
}

interface ForestGuardContextValue {
  page: PageId;
  setPage: (p: PageId) => void;
  pageFilterPreset: {
    priority?: 'high' | 'medium' | 'low' | 'all';
    status?: InspectionStatus | 'all';
  } | null;
  navigateWithFilter: (
    p: PageId,
    preset?: { priority?: 'high' | 'medium' | 'low' | 'all'; status?: InspectionStatus | 'all' }
  ) => void;
  openAiAdvisor: (incidentId?: string) => void;

  mode: DataMode;
  setMode: (m: DataMode) => void;
  language: Language;
  setLanguage: (l: Language) => void;
  t: AppTranslation;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  region: RegionId;
  setRegion: (r: RegionId) => void;
  yearStart: number;
  setYearStart: (y: number) => void;
  yearEnd: number;
  setYearEnd: (y: number) => void;
  singleYear: number | null;
  setSingleYear: (y: number | null) => void;

  allIncidents: EnrichedIncident[];
  filteredIncidents: EnrichedIncident[];
  realIncidents: ForestIncidentFeature[];
  selectedIncidentId: string | null;
  setSelectedIncidentId: (id: string | null) => void;
  selectedIncident: EnrichedIncident | null;
  detailIncidentId: string | null;
  setDetailIncidentId: (id: string | null) => void;

  beforeAfterIncidentId: string | null;
  openBeforeAfter: (id: string) => void;
  closeBeforeAfter: () => void;
  methodologyOpen: boolean;
  setMethodologyOpen: (open: boolean) => void;

  priorityWeights: PriorityWeights;
  setPriorityWeights: (w: PriorityWeights) => void;
  missingPolicy: MissingInputPolicy;
  setMissingPolicy: (p: MissingInputPolicy) => void;

  detectionParams: DetectionParameters;
  setDetectionParams: (p: DetectionParameters) => void;

  validationPoints: ValidationPoint[];
  validationMetrics: ValidationMetrics;
  importValidationPoints: (pts: ValidationPoint[], replace?: boolean) => void;
  addValidationPoint: (pt: ValidationPoint) => void;

  importRealIncidents: (features: ForestIncidentFeature[], replace?: boolean) => void;
  clearRealIncidents: () => void;
  resetDemoData: () => void;

  updateIncidentInspection: (
    incidentId: string,
    updates: {
      status?: InspectionStatus;
      assignedInspector?: string;
      noteText?: string;
      photo?: FieldPhoto;
    }
  ) => void;

  geotiffs: ImportedGeoTiffRecord[];
  addGeoTiff: (item: ImportedGeoTiffRecord) => void;
  removeGeoTiff: (id: string) => void;

  historicalImagery: HistoricalImageryEntry[];
  saveHistoricalImagery: (entry: HistoricalImageryEntry) => void;
  lastImportDate: string | null;

  summaryStats: {
    monitoredAreaHa: number;
    estimatedForestHa: number | null;
    detectedLossHa: number | null;
    incidentCount: number;
    highPriorityCount: number;
    completedInspectionsCount: number;
  };

  // Connected Government & Inspector Modes
  userRoleMode: UserRoleMode;
  setUserRoleMode: (role: UserRoleMode) => void;
  inspectorPage: InspectorPageId;
  setInspectorPage: (p: InspectorPageId) => void;
  activeInspectorId: string;
  setActiveInspectorId: (id: string) => void;
  activeInspector: InspectorProfile;
  activeInspectorTerritory: InspectorTerritory;
  activeInspectorBoundaryGeoJson: GeoJSON.FeatureCollection;
  territoryIncidents: EnrichedIncident[];
  inspectors: InspectorProfile[];
  tasks: InspectionTask[];
  activeTaskForSubmitId: string | null;
  setActiveTaskForSubmitId: (id: string | null) => void;
  assignModalIncidentId: string | null;
  assignModalInspectorId: string | null;
  openAssignModal: (incidentId: string, inspectorId?: string) => void;
  closeAssignModal: () => void;
  notifications: WorkflowNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateInspectorAvailability: (inspectorId: string, availability: InspectorAvailability) => void;
  assignInspectionTask: (params: {
    incidentId: string;
    inspectorId: string;
    deadline: string;
    instructions: string;
    priorityCategory?: PriorityCategory;
  }) => InspectionTask | null;
  acceptTask: (taskId: string) => void;
  startTask: (taskId: string) => void;
  submitTaskReport: (
    taskId: string,
    payload: {
      outcome: 'verified_forest_loss' | 'false_alert' | 'requires_follow_up';
      observedCause: ProbableCause;
      findings: string;
      environmentalRecommendation?: string;
      visitedAt?: string;
      fieldAreaEstimateHa: number | null;
      photos: FieldPhoto[];
    }
  ) => void;
  reviewTaskReport: (
    taskId: string,
    decision: 'approved' | 'revision_required',
    comment: string,
    autoComplete?: boolean,
    rewardOptions?: TaskReviewRewardOptions
  ) => void;
  completeTask: (taskId: string) => void;
  independentReports: IndependentFieldReport[];
  submitIndependentReport: (payload: {
    category: IssueReportCategory;
    urgency: IssueUrgency;
    observedDate: string;
    coordinates: [number, number];
    description: string;
    environmentalRecommendation?: string;
    photos: FieldPhoto[];
  }) => { ok: true; report: IndependentFieldReport } | { ok: false; error: string };
  supplementIndependentReportEvidence: (
    reportId: string,
    additionalNotes: string,
    additionalPhotos: FieldPhoto[]
  ) => void;
  reviewIndependentReport: (
    reportId: string,
    decision: 'approve' | 'reject' | 'evidence_requested',
    comment: string,
    rewardOptions?: ReportReviewRewardOptions
  ) => void;
  createFollowUpTaskFromReport: (
    reportId: string,
    params: {
      inspectorId?: string;
      deadline: string;
      instructions: string;
      priorityCategory?: PriorityCategory;
    }
  ) => InspectionTask | null;
  pointsLedger: PointsLedgerEntry[];
  getInspectorGamification: (inspectorId: string) => InspectorGamificationSummary;
  workflowIncidents: EnrichedIncident[];
  workflowInspectors: InspectorProfile[];
  bostanlykInspectors: InspectorProfile[];

  // Pilot Bostanlyk Period-Scoped Monitoring
  realPeriodAnalyses: Partial<Record<ComparisonPeriodKey, PeriodAnalysisRecord>>;
  getPeriodAnalysis: (
    periodKey: ComparisonPeriodKey,
    customStart?: string,
    customEnd?: string
  ) => {
    record: PeriodAnalysisRecord;
    enrichedIncidents: EnrichedIncident[];
  };
  importPeriodAnalysis: (record: PeriodAnalysisRecord) => void;
  clearPeriodAnalysis: (periodKey: ComparisonPeriodKey) => void;
  realInspectors: InspectorProfile[];
  importRealInspectors: (list: InspectorProfile[]) => void;
}

const ForestGuardContext = createContext<ForestGuardContextValue | null>(null);

export const ForestGuardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [page, setPageState] = useState<PageId>('overview');
  const [pageFilterPreset, setPageFilterPreset] = useState<{
    priority?: 'high' | 'medium' | 'low' | 'all';
    status?: InspectionStatus | 'all';
  } | null>(null);

  const [mode, setModeState] = useState<DataMode>(() => storageService.getMode());
  const [language, setLanguageState] = useState<Language>(() => storageService.getLanguage());
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => storageService.getTheme());

  const [region, setRegion] = useState<RegionId>('bostanlyk');
  const [yearStart, setYearStart] = useState<number>(2018);
  const [yearEnd, setYearEnd] = useState<number>(2025);
  const [singleYear, setSingleYear] = useState<number | null>(null);

  const [realIncidents, setRealIncidents] = useState<ForestIncidentFeature[]>(() =>
    storageService.getRealIncidents()
  );
  const [demoIncidents, setDemoIncidents] = useState<ForestIncidentFeature[]>(
    () => storageService.getDemoIncidentsOverride() || DEMO_INCIDENTS
  );

  const [realValidationPoints, setRealValidationPoints] = useState<ValidationPoint[]>(() =>
    storageService.getRealValidationPoints()
  );

  const [priorityWeights, setPriorityWeightsState] = useState<PriorityWeights>(() =>
    storageService.getPriorityWeights()
  );
  const [missingPolicy, setMissingPolicyState] = useState<MissingInputPolicy>(() =>
    storageService.getMissingPolicy()
  );
  const [detectionParams, setDetectionParamsState] = useState<DetectionParameters>(() =>
    storageService.getDetectionParams()
  );

  const [geotiffs, setGeotiffs] = useState<ImportedGeoTiffRecord[]>(() =>
    storageService.getGeoTiffs()
  );
  const [historicalImagery, setHistoricalImagery] = useState<HistoricalImageryEntry[]>(() =>
    storageService.getHistoricalImagery()
  );
  const [lastImportDate, setLastImportDate] = useState<string | null>(() =>
    storageService.getLastImportDate()
  );

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [detailIncidentId, setDetailIncidentId] = useState<string | null>(null);
  const [beforeAfterIncidentId, setBeforeAfterIncidentId] = useState<string | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState<boolean>(false);

  const [userRoleMode, setUserRoleModeState] = useState<UserRoleMode>(() =>
    storageService.getUserRoleMode()
  );
  const [inspectorPage, setInspectorPage] = useState<InspectorPageId>('inspector_dashboard');
  const [activeInspectorId, setActiveInspectorIdState] = useState<string>(() =>
    storageService.getActiveInspectorId()
  );
  const [inspectors, setInspectors] = useState<InspectorProfile[]>(() =>
    storageService.getInspectors(DEFAULT_INSPECTORS)
  );
  const [realInspectors, setRealInspectors] = useState<InspectorProfile[]>(() =>
    storageService.getRealInspectors()
  );
  const [realPeriodAnalyses, setRealPeriodAnalyses] = useState<
    Partial<Record<ComparisonPeriodKey, PeriodAnalysisRecord>>
  >(() => storageService.getRealPeriodAnalyses());
  const [tasks, setTasks] = useState<InspectionTask[]>(() =>
    storageService.getTasks(DEFAULT_INSPECTION_TASKS)
  );
  const [notifications, setNotifications] = useState<WorkflowNotification[]>(() =>
    storageService.getNotifications(DEFAULT_WORKFLOW_NOTIFICATIONS)
  );
  const [independentReports, setIndependentReports] = useState<IndependentFieldReport[]>(() =>
    storageService.getIndependentReports()
  );
  const [pointsLedger, setPointsLedger] = useState<PointsLedgerEntry[]>(() =>
    sanitizePointsLedger(storageService.getPointsLedger(DEFAULT_POINTS_LEDGER))
  );
  const [activeTaskForSubmitId, setActiveTaskForSubmitId] = useState<string | null>(null);
  const [assignModalIncidentId, setAssignModalIncidentId] = useState<string | null>(null);
  const [assignModalInspectorId, setAssignModalInspectorId] = useState<string | null>(null);

  // Sync HTML .dark class and document lang attribute
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Hydrate uploaded field inspection photos stored in IndexedDB (for tasks & independent reports)
  useEffect(() => {
    const missingIds: string[] = [];
    tasks.forEach((tk) => {
      tk.report?.photos.forEach((ph) => {
        if (ph.id && (!ph.dataUrl || ph.storedInIdb)) {
          missingIds.push(ph.id);
        }
      });
    });
    independentReports.forEach((rep) => {
      rep.photos.forEach((ph) => {
        if (ph.id && (!ph.dataUrl || ph.storedInIdb)) {
          missingIds.push(ph.id);
        }
      });
    });
    if (missingIds.length === 0) return;
    let cancelled = false;
    loadFieldPhotosFromIdb(missingIds).then((photoMap) => {
      if (cancelled || Object.keys(photoMap).length === 0) return;
      setTasks((prev) =>
        prev.map((tk) => {
          if (!tk.report || tk.report.photos.length === 0) return tk;
          let changed = false;
          const hydratedPhotos = tk.report.photos.map((ph) => {
            const found = photoMap[ph.id];
            if (found && found.dataUrl) {
              changed = true;
              return { ...ph, dataUrl: found.dataUrl, storedInIdb: true };
            }
            return ph;
          });
          return changed ? { ...tk, report: { ...tk.report, photos: hydratedPhotos } } : tk;
        })
      );
      setIndependentReports((prev) =>
        prev.map((rep) => {
          if (rep.photos.length === 0) return rep;
          let changed = false;
          const hydratedPhotos = rep.photos.map((ph) => {
            const found = photoMap[ph.id];
            if (found && found.dataUrl) {
              changed = true;
              return { ...ph, dataUrl: found.dataUrl, storedInIdb: true };
            }
            return ph;
          });
          return changed ? { ...rep, photos: hydratedPhotos } : rep;
        })
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setPage = (p: PageId) => {
    setPageFilterPreset(null);
    if (p !== 'incidents') setDetailIncidentId(null);
    const normalized: PageId =
      p === 'incidents'
        ? 'monitoring'
        : p === 'priorities'
          ? 'inspections'
          : p === 'analytics' || p === 'validation'
            ? 'reports'
            : p;
    setPageState(normalized);
  };

  const navigateWithFilter = (
    p: PageId,
    preset?: { priority?: 'high' | 'medium' | 'low' | 'all'; status?: InspectionStatus | 'all' }
  ) => {
    setPageFilterPreset(preset || null);
    setPageState(p);
  };

  const setMode = (m: DataMode) => {
    setModeState(m);
    storageService.setMode(m);
    setSelectedIncidentId(null);
    setDetailIncidentId(null);
  };

  const setLanguage = (l: Language) => {
    setLanguageState(l);
    storageService.setLanguage(l);
  };

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setThemeState(next);
    storageService.setTheme(next);
  };

  const setPriorityWeights = (w: PriorityWeights) => {
    setPriorityWeightsState(w);
    storageService.setPriorityWeights(w);
  };

  const setMissingPolicy = (p: MissingInputPolicy) => {
    setMissingPolicyState(p);
    storageService.setMissingPolicy(p);
  };

  const setDetectionParams = (cfg: DetectionParameters) => {
    setDetectionParamsState(cfg);
    storageService.setDetectionParams(cfg);
  };

  const rawIncidents = mode === 'demo' ? demoIncidents : realIncidents;

  const allIncidents: EnrichedIncident[] = useMemo(() => {
    return rawIncidents.map((feature) => ({
      feature,
      priority: calculatePriorityBreakdown(feature.properties, priorityWeights, missingPolicy),
    }));
  }, [rawIncidents, priorityWeights, missingPolicy]);

  // Shared workflow polygons: includes active incidents + preloaded Hansen 42 polygons + imported Bostanlyk period features
  const workflowIncidents: EnrichedIncident[] = useMemo(() => {
    const seen = new Set<string>();
    const combined: EnrichedIncident[] = [];
    const pushFeature = (feat: ForestIncidentFeature) => {
      if (seen.has(feat.properties.id)) return;
      seen.add(feat.properties.id);
      combined.push({
        feature: feat,
        priority: calculatePriorityBreakdown(feat.properties, priorityWeights, missingPolicy),
      });
    };
    allIncidents.forEach((i) => pushFeature(i.feature));
    Object.values(realPeriodAnalyses).forEach((rec) => {
      rec?.features.forEach((f) => pushFeature(f));
    });
    HANSEN_INCIDENT_FEATURES.forEach((f) => pushFeature(f));
    return combined;
  }, [allIncidents, realPeriodAnalyses, priorityWeights, missingPolicy]);

  const workflowInspectors: InspectorProfile[] = useMemo(() => {
    if (mode === 'real' && realInspectors.length > 0) {
      return realInspectors;
    }
    return inspectors;
  }, [mode, realInspectors, inspectors]);

  const bostanlykInspectors: InspectorProfile[] = useMemo(
    () => workflowInspectors.filter((insp) => insp.assignedDistricts.includes('bostanlyk')),
    [workflowInspectors]
  );

  const activeInspector = useMemo(
    () =>
      workflowInspectors.find((i) => i.id === activeInspectorId) ||
      workflowInspectors[0] ||
      DEFAULT_INSPECTORS[0],
    [workflowInspectors, activeInspectorId]
  );

  const activeInspectorTerritory = useMemo(
    () => getInspectorTerritory(activeInspector),
    [activeInspector]
  );

  const activeInspectorBoundaryGeoJson = useMemo(
    () => getTerritoryBoundaryGeoJson(activeInspectorTerritory.id),
    [activeInspectorTerritory.id]
  );

  const territoryIncidents = useMemo(
    () =>
      workflowIncidents.filter((inc) =>
        isIncidentInTerritory(inc.feature, activeInspectorTerritory.id)
      ),
    [workflowIncidents, activeInspectorTerritory.id]
  );

  const filteredIncidents: EnrichedIncident[] = useMemo(() => {
    return allIncidents.filter(({ feature }) => {
      const p = feature.properties;
      if (region !== 'all' && p.region_id !== region) return false;
      if (singleYear !== null) {
        if (!p.annual_date_supported || p.loss_year !== singleYear) return false;
      } else {
        if (p.annual_date_supported && p.loss_year !== null) {
          if (p.loss_year < yearStart || p.loss_year > yearEnd) return false;
        }
      }
      return true;
    });
  }, [allIncidents, region, yearStart, yearEnd, singleYear]);

  const selectedIncident = useMemo(
    () => allIncidents.find((i) => i.feature.properties.id === selectedIncidentId) || null,
    [allIncidents, selectedIncidentId]
  );

  const validationPoints = mode === 'demo' ? [...DEMO_VALIDATION_POINTS, ...realValidationPoints] : realValidationPoints;

  const validationMetrics = useMemo(
    () => calculateValidationMetrics(validationPoints),
    [validationPoints]
  );

  const importRealIncidents = (features: ForestIncidentFeature[], replace = true) => {
    const next = replace ? features : [...realIncidents, ...features];
    setRealIncidents(next);
    storageService.setRealIncidents(next);
    const today = new Date().toISOString().slice(0, 10);
    setLastImportDate(today);
    storageService.setLastImportDate(today);
    setMode('real');
  };

  const clearRealIncidents = () => {
    setRealIncidents([]);
    storageService.setRealIncidents([]);
  };

  const resetDemoData = () => {
    setDemoIncidents(DEMO_INCIDENTS);
    storageService.setDemoIncidentsOverride(null);
  };

  const importValidationPoints = (pts: ValidationPoint[], replace = false) => {
    const next = replace ? pts : [...realValidationPoints, ...pts];
    setRealValidationPoints(next);
    storageService.setRealValidationPoints(next);
  };

  const addValidationPoint = (pt: ValidationPoint) => {
    const next = [pt, ...realValidationPoints];
    setRealValidationPoints(next);
    storageService.setRealValidationPoints(next);
  };

  const updateIncidentInspection = (
    incidentId: string,
    updates: {
      status?: InspectionStatus;
      assignedInspector?: string;
      noteText?: string;
      photo?: FieldPhoto;
    }
  ) => {
    const applyUpdate = (list: ForestIncidentFeature[]) =>
      list.map((feat) => {
        if (feat.properties.id !== incidentId) return feat;
        const nextProps = { ...feat.properties };
        if (updates.status) nextProps.inspection_status = updates.status;
        if (updates.assignedInspector !== undefined) {
          nextProps.assigned_inspector = updates.assignedInspector;
        }
        if (updates.noteText && updates.noteText.trim()) {
          const existing = nextProps.inspector_notes || [];
          nextProps.inspector_notes = [
            {
              id: `NOTE-${Date.now()}`,
              author: updates.assignedInspector || nextProps.assigned_inspector || 'Field Inspector',
              timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
              text: updates.noteText.trim(),
              statusAfter: updates.status || nextProps.inspection_status,
            },
            ...existing,
          ];
        }
        if (updates.photo) {
          nextProps.field_photos = [updates.photo, ...(nextProps.field_photos || [])];
        }
        return { ...feat, properties: nextProps };
      });

    if (mode === 'demo') {
      const updated = applyUpdate(demoIncidents);
      setDemoIncidents(updated);
      storageService.setDemoIncidentsOverride(updated);
    } else {
      const updated = applyUpdate(realIncidents);
      setRealIncidents(updated);
      storageService.setRealIncidents(updated);
    }
  };

  const addGeoTiff = (item: ImportedGeoTiffRecord) => {
    const next = [item, ...geotiffs];
    setGeotiffs(next);
    storageService.setGeoTiffs(next);
  };

  const removeGeoTiff = (id: string) => {
    const next = geotiffs.filter((g) => g.id !== id);
    setGeotiffs(next);
    storageService.setGeoTiffs(next);
  };

  const saveHistoricalImagery = (entry: HistoricalImageryEntry) => {
    const next = [entry, ...historicalImagery.filter((h) => h.incidentId !== entry.incidentId)];
    setHistoricalImagery(next);
    storageService.setHistoricalImagery(next);
  };

  const summaryStats = useMemo(() => {
    const monitoredAreaHa =
      region === 'all'
        ? REGION_METADATA.bostanlyk.totalAreaHa + REGION_METADATA.zaamin.totalAreaHa
        : REGION_METADATA[region].totalAreaHa;

    const estimatedForestHa =
      mode === 'demo'
        ? region === 'all'
          ? DEMO_BASELINE_FOREST_HA.bostanlyk + DEMO_BASELINE_FOREST_HA.zaamin
          : DEMO_BASELINE_FOREST_HA[region]
        : null; // In Real Mode, only populated if real baseline forest raster stats exist

    const hasIncidents = filteredIncidents.length > 0;
    const detectedLossHa = hasIncidents
      ? Number(
          filteredIncidents
            .reduce((acc, i) => acc + (i.feature.properties.area_ha ?? 0), 0)
            .toFixed(2)
        )
      : mode === 'real'
        ? null
        : 0;

    const highPriorityCount = filteredIncidents.filter(
      (i) => i.priority.category === 'high'
    ).length;

    const completedInspectionsCount = filteredIncidents.filter((i) =>
      ['verified_forest_loss', 'false_alert', 'completed'].includes(
        i.feature.properties.inspection_status
      )
    ).length;

    return {
      monitoredAreaHa,
      estimatedForestHa,
      detectedLossHa,
      incidentCount: filteredIncidents.length,
      highPriorityCount,
      completedInspectionsCount,
    };
  }, [filteredIncidents, mode, region]);

  const value: ForestGuardContextValue = {
    page,
    setPage,
    pageFilterPreset,
    navigateWithFilter,
    openAiAdvisor: (incidentId?: string) => {
      if (incidentId) {
        setSelectedIncidentId(incidentId);
      }
      setPageState('ai_advisor');
    },
    mode,
    setMode,
    language,
    setLanguage,
    t: TRANSLATIONS[language],
    theme,
    toggleTheme,
    region,
    setRegion,
    yearStart,
    setYearStart,
    yearEnd,
    setYearEnd,
    singleYear,
    setSingleYear,
    allIncidents,
    filteredIncidents,
    realIncidents,
    selectedIncidentId,
    setSelectedIncidentId,
    selectedIncident,
    detailIncidentId,
    setDetailIncidentId,
    beforeAfterIncidentId,
    openBeforeAfter: (id) => setBeforeAfterIncidentId(id),
    closeBeforeAfter: () => setBeforeAfterIncidentId(null),
    methodologyOpen,
    setMethodologyOpen,
    priorityWeights,
    setPriorityWeights,
    missingPolicy,
    setMissingPolicy,
    detectionParams,
    setDetectionParams,
    validationPoints,
    validationMetrics,
    importValidationPoints,
    addValidationPoint,
    importRealIncidents,
    clearRealIncidents,
    resetDemoData,
    updateIncidentInspection,
    geotiffs,
    addGeoTiff,
    removeGeoTiff,
    historicalImagery,
    saveHistoricalImagery,
    lastImportDate,
    summaryStats,
    userRoleMode,
    setUserRoleMode: (role: UserRoleMode) => {
      setUserRoleModeState(role);
      storageService.setUserRoleMode(role);
    },
    inspectorPage,
    setInspectorPage,
    activeInspectorId,
    setActiveInspectorId: (id: string) => {
      setActiveInspectorIdState(id);
      storageService.setActiveInspectorId(id);
    },
    activeInspector,
    activeInspectorTerritory,
    activeInspectorBoundaryGeoJson,
    territoryIncidents,
    inspectors,
    tasks,
    activeTaskForSubmitId,
    setActiveTaskForSubmitId,
    assignModalIncidentId,
    assignModalInspectorId,
    openAssignModal: (id: string, inspectorId?: string) => {
      setAssignModalIncidentId(id);
      setAssignModalInspectorId(inspectorId || null);
    },
    closeAssignModal: () => {
      setAssignModalIncidentId(null);
      setAssignModalInspectorId(null);
    },
    notifications,
    markNotificationRead: (id: string) => {
      const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      setNotifications(next);
      storageService.setNotifications(next);
    },
    markAllNotificationsRead: () => {
      const next = notifications.map((n) =>
        n.targetRole === userRoleMode &&
        (userRoleMode === 'government' || !n.targetInspectorId || n.targetInspectorId === activeInspectorId)
          ? { ...n, read: true }
          : n
      );
      setNotifications(next);
      storageService.setNotifications(next);
    },
    updateInspectorAvailability: (inspectorId: string, availability: InspectorAvailability) => {
      if (mode === 'real' && realInspectors.length > 0) {
        const nextReal = realInspectors.map((i) =>
          i.id === inspectorId ? { ...i, availability } : i
        );
        setRealInspectors(nextReal);
        storageService.setRealInspectors(nextReal);
      } else {
        const next = inspectors.map((i) => (i.id === inspectorId ? { ...i, availability } : i));
        setInspectors(next);
        storageService.setInspectors(next);
      }
    },
    assignInspectionTask: ({ incidentId, inspectorId, deadline, instructions, priorityCategory }) => {
      const inc = workflowIncidents.find((i) => i.feature.properties.id === incidentId);
      const insp = workflowInspectors.find((i) => i.id === inspectorId) || inspectors.find((i) => i.id === inspectorId);
      if (!inc || !insp) return null;

      const p = inc.feature.properties;
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const coords = getGeometryCentroid(inc.feature.geometry);
      const existingIdx = tasks.findIndex(
        (t) => t.incidentId === incidentId && t.stage !== 'completed' && t.stage !== 'approved'
      );
      const chosenPriority: PriorityCategory =
        priorityCategory ||
        (inc.priority.category !== 'incomplete' ? inc.priority.category : 'medium');
      const isHistoricalRef = p.data_source.includes('Hansen');
      const territoryId = resolveTerritoryIdForPoint(coords, p.region_id);

      const newTask: InspectionTask = {
        id:
          existingIdx >= 0
            ? tasks[existingIdx].id
            : `TASK-${new Date().getFullYear()}-${String(tasks.length + 1).padStart(3, '0')}`,
        incidentId,
        inspectorId: insp.id,
        inspectorName: insp.name,
        district: p.district,
        regionId: p.region_id,
        territoryId,
        coordinates: coords,
        areaHa: p.area_ha,
        lossYear: p.loss_year,
        dataSource: p.data_source,
        isHistoricalReference: isHistoricalRef,
        isDemo: Boolean(p.is_demo || insp.isDemo),
        priorityScore: inc.priority.score,
        priorityCategory: chosenPriority,
        deadline,
        instructions: instructions.trim() || 'Verify coordinates, photograph site, and assess forest canopy.',
        stage: 'assigned',
        assignedAt: now,
      };

      const nextTasks =
        existingIdx >= 0
          ? tasks.map((t, idx) => (idx === existingIdx ? newTask : t))
          : [newTask, ...tasks];

      setTasks(nextTasks);
      storageService.setTasks(stripPhotosForLocalStorage(nextTasks));

      updateIncidentInspection(incidentId, {
        status: 'assigned',
        assignedInspector: insp.name,
        noteText: `Assigned to ${insp.name} (Priority: ${chosenPriority}, Deadline: ${deadline}). ${newTask.instructions}`,
      });

      const notif: WorkflowNotification = {
        id: `NOTIF-${Date.now()}`,
        targetRole: 'inspector',
        targetInspectorId: insp.id,
        taskId: newTask.id,
        incidentId,
        title: `New Assignment: ${incidentId}`,
        message: `${p.district} · Priority ${chosenPriority.toUpperCase()} · Deadline ${deadline}. ${newTask.instructions}`,
        createdAt: now,
        read: false,
      };
      const nextNotifs = [notif, ...notifications];
      setNotifications(nextNotifs);
      storageService.setNotifications(nextNotifs);

      return newTask;
    },
    acceptTask: (taskId: string) => {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      let target: InspectionTask | null = null;
      const nextTasks = tasks.map((t) => {
        if (t.id !== taskId) return t;
        target = { ...t, stage: 'accepted', acceptedAt: now };
        return target;
      });
      setTasks(nextTasks);
      storageService.setTasks(stripPhotosForLocalStorage(nextTasks));
      if (target) {
        const tObj = target as InspectionTask;
        updateIncidentInspection(tObj.incidentId, {
          assignedInspector: tObj.inspectorName,
          noteText: `Task ${tObj.id} accepted by ${tObj.inspectorName}.`,
        });
        const notif: WorkflowNotification = {
          id: `NOTIF-${Date.now()}`,
          targetRole: 'government',
          taskId: tObj.id,
          incidentId: tObj.incidentId,
          title: `Task Accepted: ${tObj.incidentId}`,
          message: `${tObj.inspectorName} accepted assignment ${tObj.id}.`,
          createdAt: now,
          read: false,
        };
        const nextNotifs = [notif, ...notifications];
        setNotifications(nextNotifs);
        storageService.setNotifications(nextNotifs);
      }
    },
    startTask: (taskId: string) => {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      let target: InspectionTask | null = null;
      const nextTasks = tasks.map((t) => {
        if (t.id !== taskId) return t;
        target = { ...t, stage: 'in_progress', startedAt: t.startedAt || now };
        return target;
      });
      setTasks(nextTasks);
      storageService.setTasks(stripPhotosForLocalStorage(nextTasks));
      if (target) {
        const tObj = target as InspectionTask;
        updateIncidentInspection(tObj.incidentId, {
          status: 'in_progress',
          assignedInspector: tObj.inspectorName,
          noteText: `Field inspection started by ${tObj.inspectorName}.`,
        });
      }
    },
    submitTaskReport: (taskId, payload) => {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const taggedPhotos = payload.photos.map((ph) => ({ ...ph, storedInIdb: true }));
      void saveFieldPhotosToIdb(taggedPhotos);

      let target: InspectionTask | null = null;
      const nextTasks = tasks.map((t) => {
        if (t.id !== taskId) return t;
        target = {
          ...t,
          stage: 'report_submitted',
          submittedAt: now,
          report: {
            ...payload,
            environmentalRecommendation: payload.environmentalRecommendation?.trim() || undefined,
            visitedAt: payload.visitedAt || now.slice(0, 10),
            photos: taggedPhotos,
            submittedBy: t.inspectorName,
            submittedAt: now,
          },
        };
        return target;
      });
      setTasks(nextTasks);
      storageService.setTasks(stripPhotosForLocalStorage(nextTasks));

      if (target) {
        const tObj = target as InspectionTask;
        updateIncidentInspection(tObj.incidentId, {
          status: 'in_progress',
          assignedInspector: tObj.inspectorName,
          noteText: `Field report submitted (${payload.outcome.replace(/_/g, ' ')}, cause: ${payload.observedCause}): ${payload.findings}`,
          photo: taggedPhotos[0],
        });
        const notif: WorkflowNotification = {
          id: `NOTIF-${Date.now()}`,
          targetRole: 'government',
          taskId: tObj.id,
          incidentId: tObj.incidentId,
          title: `Report Submitted: ${tObj.incidentId}`,
          message: `${tObj.inspectorName} submitted findings (${payload.outcome.replace(/_/g, ' ')}) awaiting Government review.`,
          createdAt: now,
          read: false,
        };
        const nextNotifs = [notif, ...notifications];
        setNotifications(nextNotifs);
        storageService.setNotifications(nextNotifs);
      }
    },
    reviewTaskReport: (taskId, decision, comment, autoComplete = false, rewardOptions) => {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      let target: InspectionTask | null = null;
      const nextStage =
        decision === 'revision_required'
          ? 'revision_required'
          : autoComplete
            ? 'completed'
            : 'approved';

      const nextTasks = tasks.map((t) => {
        if (t.id !== taskId) return t;
        target = {
          ...t,
          stage: nextStage,
          reviewedAt: now,
          completedAt: decision === 'approved' ? now : t.completedAt,
          recommendationAccepted:
            decision === 'approved' && Boolean(rewardOptions?.acceptRecommendation),
          qualityEvidenceGranted:
            decision === 'approved' && Boolean(rewardOptions?.grantQualityEvidence),
          verifiedPreventionGranted:
            decision === 'approved' && Boolean(rewardOptions?.grantVerifiedPrevention),
          reviewComment:
            comment.trim() ||
            (decision === 'approved'
              ? 'Report approved.'
              : 'Another inspection requested. Please re-verify site and update notes.'),
        };
        return target;
      });
      setTasks(nextTasks);
      storageService.setTasks(stripPhotosForLocalStorage(nextTasks));

      if (target) {
        const tObj = target as InspectionTask;

        // Points awarded ONLY after Government approval, with idempotent awardKey checks
        if (decision === 'approved' && userRoleMode === 'government') {
          const updatedLedger = buildLedgerForApprovedTask(tObj, pointsLedger, rewardOptions);
          if (updatedLedger !== pointsLedger) {
            setPointsLedger(updatedLedger);
            storageService.setPointsLedger(updatedLedger);
          }
        }

        const outcome = tObj.report?.outcome;
        const mappedIncidentStatus: InspectionStatus =
          decision === 'revision_required'
            ? 'in_progress'
            : outcome === 'verified_forest_loss'
              ? 'verified_forest_loss'
              : outcome === 'false_alert'
                ? 'false_alert'
                : 'completed';

        updateIncidentInspection(tObj.incidentId, {
          status: mappedIncidentStatus,
          noteText: `Government review (${nextStage.replace(/_/g, ' ')}): ${tObj.reviewComment}`,
        });

        const notif: WorkflowNotification = {
          id: `NOTIF-${Date.now()}`,
          targetRole: 'inspector',
          targetInspectorId: tObj.inspectorId,
          taskId: tObj.id,
          incidentId: tObj.incidentId,
          title:
            decision === 'approved'
              ? `Report Approved: ${tObj.incidentId}`
              : `Another Inspection Requested: ${tObj.incidentId}`,
          message: tObj.reviewComment || '',
          createdAt: now,
          read: false,
        };
        const nextNotifs = [notif, ...notifications];
        setNotifications(nextNotifs);
        storageService.setNotifications(nextNotifs);
      }
    },
    completeTask: (taskId: string) => {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      let target: InspectionTask | null = null;
      const nextTasks = tasks.map((t) => {
        if (t.id !== taskId) return t;
        target = { ...t, stage: 'completed', completedAt: now };
        return target;
      });
      setTasks(nextTasks);
      storageService.setTasks(stripPhotosForLocalStorage(nextTasks));
      if (target) {
        const tObj = target as InspectionTask;
        const outcome = tObj.report?.outcome;
        const finalStatus: InspectionStatus =
          outcome === 'verified_forest_loss'
            ? 'verified_forest_loss'
            : outcome === 'false_alert'
              ? 'false_alert'
              : 'completed';
        updateIncidentInspection(tObj.incidentId, {
          status: finalStatus,
          noteText: `Inspection closed and marked Approved (${finalStatus.replace(/_/g, ' ')}).`,
        });
      }
    },
    independentReports,
    submitIndependentReport: (payload) => {
      if (!isPointInTerritory(payload.coordinates, activeInspectorTerritory.id)) {
        return {
          ok: false,
          error: `Selected coordinates lie outside your assigned territory (${activeInspectorTerritory.sectorLabel}).`,
        };
      }
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const taggedPhotos = payload.photos.map((ph) => ({ ...ph, storedInIdb: true }));
      void saveFieldPhotosToIdb(taggedPhotos);

      const id = `REP-${new Date().getFullYear()}-${String(independentReports.length + 1).padStart(3, '0')}`;
      const newReport: IndependentFieldReport = {
        id,
        inspectorId: activeInspector.id,
        inspectorName: activeInspector.name,
        territoryId: activeInspectorTerritory.id,
        territoryName: activeInspectorTerritory.sectorLabel,
        regionId: activeInspectorTerritory.regionId,
        district:
          activeInspectorTerritory.regionId === 'zaamin'
            ? 'Zaamin District'
            : 'Bostanlyk District',
        category: payload.category,
        urgency: payload.urgency,
        observedDate: payload.observedDate,
        coordinates: payload.coordinates,
        description: payload.description.trim(),
        environmentalRecommendation: payload.environmentalRecommendation?.trim() || undefined,
        photos: taggedPhotos,
        status: 'pending_review',
        preliminaryClassificationNotice:
          'Suspected / unverified field observation submitted for Government review (never automatically classified as confirmed illegal activity).',
        createdAt: now,
      };

      const nextReports = [newReport, ...independentReports];
      setIndependentReports(nextReports);
      storageService.setIndependentReports(stripReportPhotosForLocalStorage(nextReports));

      const notif: WorkflowNotification = {
        id: `NOTIF-${Date.now()}`,
        targetRole: 'government',
        taskId: '',
        incidentId: id,
        reportId: id,
        title: `New Field Issue Report: ${id}`,
        message: `${activeInspector.name} reported suspected ${payload.category.replace(/_/g, ' ')} (${payload.urgency}) in ${activeInspectorTerritory.sectorLabel}.`,
        createdAt: now,
        read: false,
      };
      const nextNotifs = [notif, ...notifications];
      setNotifications(nextNotifs);
      storageService.setNotifications(nextNotifs);

      return { ok: true, report: newReport };
    },
    supplementIndependentReportEvidence: (reportId, additionalNotes, additionalPhotos) => {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const tagged = additionalPhotos.map((ph) => ({ ...ph, storedInIdb: true }));
      void saveFieldPhotosToIdb(tagged);

      let updatedRep: IndependentFieldReport | null = null;
      const nextReports = independentReports.map((rep) => {
        if (rep.id !== reportId) return rep;
        const appendedDesc = additionalNotes.trim()
          ? `${rep.description}\n\n[Additional field evidence ${now}]: ${additionalNotes.trim()}`
          : rep.description;
        updatedRep = {
          ...rep,
          description: appendedDesc,
          photos: [...rep.photos, ...tagged],
          status: 'pending_review',
          updatedAt: now,
        };
        return updatedRep;
      });
      setIndependentReports(nextReports);
      storageService.setIndependentReports(stripReportPhotosForLocalStorage(nextReports));

      if (updatedRep) {
        const repObj = updatedRep as IndependentFieldReport;
        const notif: WorkflowNotification = {
          id: `NOTIF-${Date.now()}`,
          targetRole: 'government',
          taskId: '',
          incidentId: repObj.id,
          reportId: repObj.id,
          title: `Updated Evidence Submitted: ${repObj.id}`,
          message: `${repObj.inspectorName} uploaded supplemental field evidence for ${repObj.id}.`,
          createdAt: now,
          read: false,
        };
        const nextNotifs = [notif, ...notifications];
        setNotifications(nextNotifs);
        storageService.setNotifications(nextNotifs);
      }
    },
    reviewIndependentReport: (reportId, decision, comment, rewardOptions) => {
      if (userRoleMode !== 'government') return;
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      let target: IndependentFieldReport | null = null;
      const nextStatus: IndependentFieldReport['status'] =
        decision === 'approve'
          ? 'verified_issue'
          : decision === 'reject'
            ? 'rejected'
            : 'evidence_requested';

      const nextReports = independentReports.map((rep) => {
        if (rep.id !== reportId) return rep;
        target = {
          ...rep,
          status: nextStatus,
          reviewedAt: now,
          reviewedBy: 'Government GIS Reviewer',
          recommendationAccepted:
            decision === 'approve' && Boolean(rewardOptions?.acceptRecommendation),
          qualityEvidenceGranted:
            decision === 'approve' && Boolean(rewardOptions?.grantQualityEvidence),
          verifiedPreventionGranted:
            decision === 'approve' && Boolean(rewardOptions?.grantVerifiedPrevention),
          reviewComment:
            comment.trim() ||
            (decision === 'approve'
              ? 'Field report verified by Government review.'
              : decision === 'reject'
                ? 'Report closed after Government review.'
                : 'Additional site evidence and photos requested.'),
        };
        return target;
      });

      setIndependentReports(nextReports);
      storageService.setIndependentReports(stripReportPhotosForLocalStorage(nextReports));

      if (target) {
        const repObj = target as IndependentFieldReport;
        if (decision === 'approve') {
          const nextLedger = buildLedgerForVerifiedReport(repObj, pointsLedger, rewardOptions);
          if (nextLedger !== pointsLedger) {
            setPointsLedger(nextLedger);
            storageService.setPointsLedger(nextLedger);
          }
        }

        const notif: WorkflowNotification = {
          id: `NOTIF-${Date.now()}`,
          targetRole: 'inspector',
          targetInspectorId: repObj.inspectorId,
          taskId: '',
          incidentId: repObj.id,
          reportId: repObj.id,
          title:
            decision === 'approve'
              ? `Report Verified: ${repObj.id}`
              : decision === 'reject'
                ? `Report Closed: ${repObj.id}`
                : `More Evidence Requested: ${repObj.id}`,
          message: repObj.reviewComment || '',
          createdAt: now,
          read: false,
        };
        const nextNotifs = [notif, ...notifications];
        setNotifications(nextNotifs);
        storageService.setNotifications(nextNotifs);
      }
    },
    createFollowUpTaskFromReport: (reportId, params) => {
      const rep = independentReports.find((r) => r.id === reportId);
      if (!rep) return null;
      const inspId = params.inspectorId || rep.inspectorId;
      const insp =
        workflowInspectors.find((i) => i.id === inspId) ||
        inspectors.find((i) => i.id === inspId);
      if (!insp) return null;

      const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const taskId = `TASK-${new Date().getFullYear()}-${String(tasks.length + 1).padStart(3, '0')}`;
      const priorityCategory: PriorityCategory =
        params.priorityCategory ||
        (rep.urgency === 'critical' || rep.urgency === 'high'
          ? 'high'
          : rep.urgency === 'medium'
            ? 'medium'
            : 'low');

      const followUpTask: InspectionTask = {
        id: taskId,
        incidentId: rep.id,
        inspectorId: insp.id,
        inspectorName: insp.name,
        district: rep.district,
        regionId: rep.regionId,
        territoryId: rep.territoryId,
        coordinates: rep.coordinates,
        areaHa: null,
        lossYear: Number(rep.observedDate.slice(0, 4)) || null,
        dataSource: `Inspector Field Report (${rep.id})`,
        isHistoricalReference: false,
        isDemo: false,
        priorityScore: null,
        priorityCategory,
        deadline: params.deadline,
        instructions:
          params.instructions.trim() ||
          `Follow-up field verification for ${rep.id} (${rep.category.replace(/_/g, ' ')}): ${rep.description}`,
        stage: 'assigned',
        assignedAt: now,
      };

      const nextTasks = [followUpTask, ...tasks];
      setTasks(nextTasks);
      storageService.setTasks(stripPhotosForLocalStorage(nextTasks));

      const nextReports = independentReports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status:
                r.status === 'verified_issue' ? ('verified_issue' as const) : ('follow_up_assigned' as const),
              followUpTaskId: taskId,
              updatedAt: now,
            }
          : r
      );
      setIndependentReports(nextReports);
      storageService.setIndependentReports(stripReportPhotosForLocalStorage(nextReports));

      const notif: WorkflowNotification = {
        id: `NOTIF-${Date.now()}`,
        targetRole: 'inspector',
        targetInspectorId: insp.id,
        taskId,
        incidentId: rep.id,
        reportId: rep.id,
        title: `Follow-Up Assignment: ${rep.id}`,
        message: `${rep.district} · Deadline ${params.deadline}. ${followUpTask.instructions}`,
        createdAt: now,
        read: false,
      };
      const nextNotifs = [notif, ...notifications];
      setNotifications(nextNotifs);
      storageService.setNotifications(nextNotifs);

      return followUpTask;
    },
    pointsLedger,
    getInspectorGamification: (inspectorId: string) =>
      computeInspectorGamificationSummary(inspectorId, tasks, independentReports, pointsLedger),
    workflowIncidents,
    workflowInspectors,
    bostanlykInspectors,
    realPeriodAnalyses,
    getPeriodAnalysis: (periodKey, customStart, customEnd) => {
      if (mode === 'demo') {
        const demoMap = buildDemoPeriodAnalyses(demoIncidents);
        const rec = demoMap[periodKey];
        const enriched = rec.features.map((feature) => ({
          feature,
          priority: calculatePriorityBreakdown(feature.properties, priorityWeights, missingPolicy),
        }));
        return { record: rec, enrichedIncidents: enriched };
      }

      const stored = realPeriodAnalyses[periodKey];
      if (
        stored &&
        (periodKey !== 'custom' ||
          ((!customStart || stored.customStart === customStart) &&
            (!customEnd || stored.customEnd === customEnd)))
      ) {
        const bostanlykOnly = stored.features.filter((f) => f.properties.region_id === 'bostanlyk');
        const enriched = bostanlykOnly.map((feature) => ({
          feature,
          priority: calculatePriorityBreakdown(feature.properties, priorityWeights, missingPolicy),
        }));
        return {
          record: { ...stored, features: bostanlykOnly },
          enrichedIncidents: enriched,
        };
      }

      if (periodKey === '2018_2025') {
        const enriched = HANSEN_PERIOD_RECORD.features.map((feature) => ({
          feature,
          priority: calculatePriorityBreakdown(feature.properties, priorityWeights, missingPolicy),
        }));
        return {
          record: HANSEN_PERIOD_RECORD,
          enrichedIncidents: enriched,
        };
      }

      const fallbackPeriodLabels: Record<ComparisonPeriodKey, string> = {
        '15d': 'Last 15 days',
        '30d': 'Last 30 days',
        '2018_2025': '2018–2025 (Hansen GFC v1.13)',
        custom:
          customStart && customEnd ? `Custom (${customStart} to ${customEnd})` : 'Custom period',
      };

      const statusNote =
        periodKey === '15d' || periodKey === '30d'
          ? 'Recent 15/30-day monitoring is unavailable in the preloaded Hansen Global Forest Change v1.13 annual dataset (2018–2025) unless separately supplied.'
          : 'No satellite analysis output has been imported for this comparison period in Real Data Mode.';

      const emptyRecord: PeriodAnalysisRecord = {
        periodKey,
        periodLabel: fallbackPeriodLabels[periodKey],
        customStart,
        customEnd,
        analysisStatus: 'not_performed',
        datasetName: null,
        datasetSourceUrl: null,
        spatialResolution: null,
        observationDates: null,
        validImageCount: null,
        lastImportedDate: null,
        baselineForestAreaHa: null,
        ndviThreshold: Math.abs(detectionParams.ndviLossThreshold),
        statusNote,
        features: [],
        insufficientDataZones: null,
      };
      return { record: emptyRecord, enrichedIncidents: [] };
    },
    importPeriodAnalysis: (record) => {
      const onlyBostanlyk = record.features.filter((f) => f.properties.region_id === 'bostanlyk');
      const normalized: PeriodAnalysisRecord = {
        ...record,
        features: onlyBostanlyk,
      };
      const next = { ...realPeriodAnalyses, [record.periodKey]: normalized };
      setRealPeriodAnalyses(next);
      storageService.setRealPeriodAnalyses(next);
      // Merge into realIncidents if features exist so Before/After, Assign, & Incidents pages stay synced
      if (onlyBostanlyk.length > 0) {
        const existingOther = realIncidents.filter(
          (r) => !onlyBostanlyk.some((n) => n.properties.id === r.properties.id)
        );
        const merged = [...onlyBostanlyk, ...existingOther];
        setRealIncidents(merged);
        storageService.setRealIncidents(merged);
      }
      const today = new Date().toISOString().slice(0, 10);
      setLastImportDate(today);
      storageService.setLastImportDate(today);
      setMode('real');
    },
    clearPeriodAnalysis: (periodKey) => {
      const next = { ...realPeriodAnalyses };
      delete next[periodKey];
      setRealPeriodAnalyses(next);
      storageService.setRealPeriodAnalyses(next);
    },
    realInspectors,
    importRealInspectors: (list) => {
      setRealInspectors(list);
      storageService.setRealInspectors(list);
    },
  };

  return <ForestGuardContext.Provider value={value}>{children}</ForestGuardContext.Provider>;
};

export function useForestGuard(): ForestGuardContextValue {
  const ctx = useContext(ForestGuardContext);
  if (!ctx) throw new Error('useForestGuard must be used within ForestGuardProvider');
  return ctx;
}
