export type DataMode = 'demo' | 'real';

export type Language = 'en' | 'uz' | 'ru';

export type RegionId = 'bostanlyk' | 'zaamin' | 'all';

export type PageId =
  | 'overview'
  | 'monitoring'
  | 'inspectors'
  | 'inspections'
  | 'ai_advisor'
  | 'reports'
  | 'settings'
  | 'incidents'
  | 'priorities'
  | 'analytics'
  | 'validation';

export type ProbableCause =
  | 'possible_logging'
  | 'possible_wildfire'
  | 'possible_construction'
  | 'possible_natural_degradation'
  | 'unknown';

export type EvidenceQuality = 'high' | 'moderate' | 'low';

export type InspectionStatus =
  | 'pending'
  | 'assigned'
  | 'in_progress'
  | 'verified_forest_loss'
  | 'false_alert'
  | 'completed';

export type PriorityCategory = 'high' | 'medium' | 'low' | 'incomplete';

export type MissingInputPolicy = 'mark_incomplete' | 'reweight_available';

export interface FieldPhoto {
  id: string;
  name: string;
  dataUrl: string;
  capturedAt: string;
  caption?: string;
  storedInIdb?: boolean;
}

export interface InspectorNote {
  id: string;
  author: string;
  timestamp: string;
  text: string;
  statusAfter?: InspectionStatus;
}

export interface ForestIncidentProperties {
  id: string;
  district: string;
  region_id: 'bostanlyk' | 'zaamin' | string;
  area_ha: number | null;
  detection_start: string;
  detection_end: string;
  loss_year: number | null;
  annual_date_supported: boolean;
  ndvi_before: number | null;
  ndvi_after: number | null;
  ndvi_change: number | null;
  nbr_before?: number | null;
  nbr_after?: number | null;
  dnbr?: number | null;
  ndbi_change?: number | null;
  firms_match_count?: number | null;
  multi_year_trend?: 'abrupt' | 'gradual_decline' | 'unknown' | null;
  land_cover_transition?: string | null;
  presumed_cause: ProbableCause;
  cause_evidence: string[];
  evidence_quality: EvidenceQuality;
  priority_score: number | null;
  slope_deg: number | null;
  distance_to_water_m: number | null;
  distance_to_road_m: number | null;
  protected_area_overlap: boolean | null;
  protected_area_name?: string | null;
  inspection_status: InspectionStatus;
  assigned_inspector?: string | null;
  inspector_notes?: InspectorNote[];
  field_photos?: FieldPhoto[];
  data_source: string;
  is_demo: boolean;
}

export interface GeoJsonPolygonGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

export interface ForestIncidentFeature {
  type: 'Feature';
  id?: string;
  geometry: GeoJsonPolygonGeometry;
  properties: ForestIncidentProperties;
}

export interface IncidentFeatureCollection {
  type: 'FeatureCollection';
  features: ForestIncidentFeature[];
  metadata?: {
    source?: string;
    importedAt?: string;
    period?: string;
    isDemo?: boolean;
  };
}

export interface PriorityWeights {
  area: number;
  protectedArea: number;
  slope: number;
  waterProximity: number;
  recency: number;
}

export interface PriorityFactorScore {
  key: keyof PriorityWeights;
  label: string;
  weight: number;
  rawValueDisplay: string;
  normalizedScore: number | null;
  weightedContribution: number | null;
  isMissing: boolean;
}

export interface PriorityBreakdown {
  score: number | null;
  isIncomplete: boolean;
  availableWeightSum: number;
  category: PriorityCategory;
  factors: PriorityFactorScore[];
  topContributors: string[];
  missingInputs: string[];
  recommendedAction: string;
}

export interface CauseAnalysisResult {
  cause: ProbableCause;
  explanation: string;
  supportingEvidence: string[];
  conflictingOrMissing: string[];
  caveat: string;
}

export type ReferenceLabel = 'forest_loss' | 'no_loss';

export interface ValidationPoint {
  id: string;
  lat: number;
  lng: number;
  district: string;
  referenceLabel: ReferenceLabel;
  predictedLabel: ReferenceLabel;
  referenceSource: string;
  notes: string;
  validatedAt: string;
  isDemo: boolean;
}

export interface ValidationMetrics {
  total: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number | null;
  recall: number | null;
  f1: number | null;
  overallAccuracy: number | null;
  meetsFiftyPointTarget: boolean;
}

export interface HansenComparisonData {
  available: boolean;
  sourceLabel: string;
  hansenLossHa: number | null;
  detectedLossHa: number | null;
  spatialOverlapPct: number | null;
  notes: string;
}

export interface DataSourceRecord {
  id: string;
  name: string;
  spatialResolution: string;
  timePeriod: string;
  source: string;
  importStatus: 'configured_tiles' | 'imported' | 'not_imported' | 'demo_fixture';
  lastImportedDate: string | null;
  limitations: string;
}

export type DeliverableStatus = 'not_started' | 'data_required' | 'in_progress' | 'completed';

export interface DeliverableItem {
  id: number;
  title: string;
  description: string;
  status: DeliverableStatus;
  requirementNote: string;
}

export interface HistoricalImageryEntry {
  incidentId: string;
  beforeDate: string;
  afterDate: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  source: string;
  isSyntheticDemo: boolean;
}

export interface ImportedGeoTiffRecord {
  id: string;
  fileName: string;
  layerType: 'forest_cover_2018' | 'forest_cover_2025' | 'ndvi_diff' | 'tree_cover_raster';
  regionId: RegionId;
  sizeBytes: number;
  importedAt: string;
  dataUrl: string;
}

export interface DetectionParameters {
  ndviLossThreshold: number;
  minMappingUnitHa: number;
  cloudMaskMaxPct: number;
  baselineYear: number;
  comparisonYear: number;
  baselineForestNdviMin: number;
}

export interface RegionSummaryMeta {
  id: 'bostanlyk' | 'zaamin';
  name: string;
  province: string;
  totalAreaHa: number;
  baselineForestAreaHa: number | null;
  center: [number, number];
  zoom: number;
  statusLabel: string;
}

export type UserRoleMode = 'government' | 'inspector';

export type InspectorPageId =
  | 'inspector_dashboard'
  | 'inspector_tasks'
  | 'inspector_map'
  | 'inspector_reports'
  | 'inspector_profile';

export type WorkflowStage =
  | 'detected'
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'report_submitted'
  | 'approved'
  | 'revision_required'
  | 'completed';

export type InspectorAvailability = 'available' | 'busy' | 'field_duty' | 'off_duty';

export type InspectorTerritoryId =
  | 'bostanlyk_charvak_west'
  | 'bostanlyk_pskem_alpine'
  | 'bostanlyk_chimgan_south'
  | 'zaamin_sector';

export interface InspectorTerritory {
  id: InspectorTerritoryId;
  regionId: 'bostanlyk' | 'zaamin';
  sectorLabel: string;
  bounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
}

export interface InspectorProfile {
  id: string;
  name: string;
  roleTitle: string;
  assignedDistricts: Array<'bostanlyk' | 'zaamin'>;
  territoryId?: InspectorTerritoryId;
  territoryName?: string;
  availability: InspectorAvailability;
  phone: string;
  isDemo?: boolean;
}

export interface SubmittedInspectionReport {
  outcome: 'verified_forest_loss' | 'false_alert' | 'requires_follow_up';
  observedCause?: ProbableCause;
  findings: string;
  environmentalRecommendation?: string;
  visitedAt?: string;
  fieldAreaEstimateHa: number | null;
  photos: FieldPhoto[];
  submittedBy: string;
  submittedAt: string;
}

export interface InspectionTask {
  id: string;
  incidentId: string;
  inspectorId: string;
  inspectorName: string;
  district: string;
  regionId: 'bostanlyk' | 'zaamin' | string;
  territoryId?: InspectorTerritoryId;
  coordinates: [number, number];
  areaHa?: number | null;
  lossYear?: number | null;
  dataSource?: string;
  isHistoricalReference?: boolean;
  isDemo?: boolean;
  priorityScore: number | null;
  priorityCategory: PriorityCategory;
  deadline: string;
  instructions: string;
  stage: WorkflowStage;
  assignedAt: string;
  acceptedAt?: string;
  startedAt?: string;
  submittedAt?: string;
  reviewedAt?: string;
  completedAt?: string;
  reviewComment?: string;
  recommendationAccepted?: boolean;
  qualityEvidenceGranted?: boolean;
  verifiedPreventionGranted?: boolean;
  report?: SubmittedInspectionReport;
}

export type IssueReportCategory =
  | 'deforestation'
  | 'illegal_logging'
  | 'fire'
  | 'construction'
  | 'degradation';

export type IssueUrgency = 'low' | 'medium' | 'high' | 'critical';

export type IndependentReportStatus =
  | 'pending_review'
  | 'evidence_requested'
  | 'verified_issue'
  | 'rejected'
  | 'follow_up_assigned';

export interface IndependentFieldReport {
  id: string;
  inspectorId: string;
  inspectorName: string;
  territoryId: InspectorTerritoryId;
  territoryName: string;
  regionId: 'bostanlyk' | 'zaamin';
  district: string;
  category: IssueReportCategory;
  urgency: IssueUrgency;
  observedDate: string;
  coordinates: [number, number];
  description: string;
  environmentalRecommendation?: string;
  photos: FieldPhoto[];
  status: IndependentReportStatus;
  preliminaryClassificationNotice: string;
  createdAt: string;
  updatedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewComment?: string;
  followUpTaskId?: string;
  recommendationAccepted?: boolean;
  qualityEvidenceGranted?: boolean;
  verifiedPreventionGranted?: boolean;
}

export type PointEventType =
  | 'approved_task'
  | 'on_time_completion'
  | 'verified_new_issue'
  | 'quality_evidence'
  | 'accepted_recommendation'
  | 'verified_prevention';

export interface PointsLedgerEntry {
  id: string;
  awardKey: string;
  inspectorId: string;
  eventType: PointEventType;
  points: number;
  sourceType: 'task' | 'independent_report';
  sourceId: string;
  note: string;
  verifiedBy: string;
  awardedAt: string;
}

export interface InspectorGamificationSummary {
  inspectorId: string;
  totalPoints: number;
  completedTasksCount: number;
  verifiedDiscoveriesCount: number;
  acceptedRecommendationsCount: number;
  onTimeCompletionsCount: number;
  qualityEvidenceCount: number;
  preventionAchievementsCount: number;
  history: PointsLedgerEntry[];
}

export interface WorkflowNotification {
  id: string;
  targetRole: UserRoleMode;
  targetInspectorId?: string;
  taskId: string;
  incidentId: string;
  reportId?: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export type ComparisonPeriodKey = '15d' | '30d' | '2018_2025' | 'custom';

export type MonitoringAnalysisStatus =
  | 'not_performed'
  | 'insufficient_data'
  | 'completed_zero_loss'
  | 'candidate_loss_detected';

export interface PeriodAnalysisRecord {
  periodKey: ComparisonPeriodKey;
  periodLabel: string;
  customStart?: string;
  customEnd?: string;
  analysisStatus: MonitoringAnalysisStatus;
  datasetName: string | null;
  datasetSourceUrl: string | null;
  spatialResolution: string | null;
  observationDates: string | null;
  validImageCount: number | null;
  lastImportedDate: string | null;
  baselineForestAreaHa: number | null;
  ndviThreshold: number;
  statusNote?: string;
  features: ForestIncidentFeature[];
  insufficientDataZones?: GeoJSON.FeatureCollection | null;
}
