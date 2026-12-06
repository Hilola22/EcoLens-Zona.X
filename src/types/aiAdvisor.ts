import { SmartForestAnalysisResult } from '../services/smartForestAnalysis';
import { InspectionTask, Language } from './forest';

export type AdvisorTargetType = 'polygon' | 'cluster';

export type PlantingSpacingPreset = '3x3' | '3.5x3.5' | '4x4' | '5x5';

export interface AdvisorTargetOption {
  id: string;
  type: AdvisorTargetType;
  label: string;
  sublabel: string;
  areaHa: number;
  lossYear: number | null;
  polygonCount: number;
}

export interface DistanceToFeatureResult {
  id: string;
  name: string;
  distanceMeters: number;
  distanceKm: number;
  isSchematicReference: boolean;
  sourceNote: string;
}

export interface VerifiedAreaFacts {
  targetId: string;
  targetType: AdvisorTargetType;
  district: string;
  polygonCount: number;
  areaHa: number;
  lossYears: number[];
  centroid: [number, number];
  coordinatesFormatted: string;
  insideBostanlykAdm2: boolean;
  insideUgamChatkalSchematic: boolean;
  dataSource: string;
  spatialResolution: string;
  ndviBefore: number | null;
  ndviAfter: number | null;
  slopeDeg: number | null;
  inspectionStatusLabel: string;
  relatedTasksCount: number;
  latestTaskSummary: string | null;
  smartAnalysis: SmartForestAnalysisResult | null;
}

export interface MissingDataItem {
  key: string;
  label: string;
  status: 'unavailable' | 'coming_soon' | 'requires_field_survey';
  reason: string;
}

export interface WaterAndLandMetrics {
  nearestWaterSources: DistanceToFeatureResult[];
  closestWaterMeters: number;
  nearestRoad: DistanceToFeatureResult | null;
  irrigationDemandTier: 'low_proximity' | 'moderate_haulage' | 'high_logistics';
  slopeDeg: number | null;
  soilDataAvailable: boolean;
  landCoverPixelClassAvailable: boolean;
  waterCaveat: string;
}

export interface PlantingCalculation {
  spacingPreset: PlantingSpacingPreset;
  spacingMetersLabel: string;
  baseDensityPerHa: number;
  effectiveAreaHa: number;
  mortalityBufferPct: number;
  baseSeedlings: number;
  bufferSeedlings: number;
  totalSeedlings: number;
  formulaDescription: string;
}

export interface EditableUnitPrices {
  seedlingUnitPriceUzs: number;
  plantingPerSeedlingUzs: number;
  irrigationPerHaYearUzs: number;
  transportPerKmHaUzs: number;
  maintenancePerHaYearUzs: number;
  maintenanceYears: number;
  ecologicalSurveyFlatUzs: number;
  priceSourceNote: string;
}

export interface BudgetLineItem {
  id: 'seedlings' | 'planting' | 'irrigation' | 'transportation' | 'maintenance' | 'survey';
  label: string;
  formula: string;
  subtotalUzs: number;
}

export interface CostEstimationResult {
  currency: 'UZS';
  lineItems: BudgetLineItem[];
  totalBudgetUzs: number;
  costPerHectareUzs: number;
  disclaimer: string;
}

export interface SpeciesRecommendation {
  latinName: string;
  localName: string;
  roleInEcosystem: string;
  suitabilityNote: string;
}

export interface AdvisorStructuredRecommendation {
  executiveSummary: string;
  suitabilityAssessment: {
    verdict:
      | 'verification_required_before_planting'
      | 'conditional_restoration_candidate'
      | 'natural_regeneration_preferred'
      | 'not_recommended_without_survey';
    rationale: string;
    ecologicalPrerequisites: string[];
  };
  forestRestoration: {
    strategy: string;
    speciesRecommendations: SpeciesRecommendation[];
    plantingSeasonAdvice: string;
    maintenanceGuidance: string;
  };
  waterAndLandGuidance: {
    waterAccessInterpretation: string;
    irrigationStrategy: string;
    terrainAndSoilCaution: string;
  };
  deforestationPrevention: {
    monitoringRecommendations: string[];
    preventiveMeasures: string[];
    verificationPriorities: string[];
  };
  environmentalDevelopment: {
    expansionOpportunity: string;
    expectedBenefits: string[];
    actionPlan: {
      shortTerm: string[];
      mediumTerm: string[];
      longTerm: string[];
    };
  };
  honestyCaveats: string[];
}

export interface AdvisorAnalysisEnvelope {
  provider: 'gemini' | 'rule_based_fallback';
  model: string;
  generatedAt: string;
  fallbackReason?: string;
  recommendation: AdvisorStructuredRecommendation;
}

export interface AdvisorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: 'gemini' | 'rule_based_fallback';
  timestamp: string;
}

export interface DeterministicAdvisorBundle {
  targetId: string;
  language: Language;
  verifiedFacts: VerifiedAreaFacts;
  waterAndLand: WaterAndLandMetrics;
  planting: PlantingCalculation;
  budget: CostEstimationResult;
  missingData: MissingDataItem[];
  relatedTasks: InspectionTask[];
}

export interface FutureAiModuleSpec {
  id:
    | 'forest_loss_prediction'
    | 'satellite_image_analysis'
    | 'inspection_report_analysis'
    | 'environmental_report_generation'
    | 'inspector_assignment_assistant';
  status: 'coming_soon';
  endpoint: string;
  requiredInputs: string[];
}
