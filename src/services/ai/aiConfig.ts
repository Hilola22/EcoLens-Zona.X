import { EditableUnitPrices, FutureAiModuleSpec, PlantingSpacingPreset } from '../../types/aiAdvisor';

export const AI_ADVISOR_CONFIG = {
  apiBasePath: '/api/ai',
  modelDisplayName: 'Gemini 4 Hydrogen',
  defaultSpacingPreset: '4x4' as PlantingSpacingPreset,
  defaultMortalityBufferPct: 15,
  defaultEffectiveAreaSharePct: 100,
} as const;

export const SPACING_PRESETS: Record<
  PlantingSpacingPreset,
  { label: string; densityPerHa: number }
> = {
  '3x3': { label: '3 m × 3 m', densityPerHa: 1111 },
  '3.5x3.5': { label: '3.5 m × 3.5 m', densityPerHa: 816 },
  '4x4': { label: '4 m × 4 m', densityPerHa: 625 },
  '5x5': { label: '5 m × 5 m', densityPerHa: 400 },
};

/**
 * Editable reference unit prices in UZS.
 * Explicitly marked as adjustable planning benchmarks, NOT official state tender tariffs.
 */
export const DEFAULT_EDITABLE_UNIT_PRICES: EditableUnitPrices = {
  seedlingUnitPriceUzs: 18000,
  plantingPerSeedlingUzs: 12000,
  irrigationPerHaYearUzs: 4200000,
  transportPerKmHaUzs: 140000,
  maintenancePerHaYearUzs: 2800000,
  maintenanceYears: 3,
  ecologicalSurveyFlatUzs: 3500000,
  priceSourceNote:
    'Editable planning benchmark in UZS — replace with verified Bo‘stonliq forestry nursery & contractor quotes.',
};

/**
 * Registry of planned EcoLens AI modules for future expansion without restructuring the app.
 * Not implemented in this release (Coming Soon).
 */
export const FUTURE_AI_MODULES_REGISTRY: FutureAiModuleSpec[] = [
  {
    id: 'forest_loss_prediction',
    status: 'coming_soon',
    endpoint: '/api/ai/predict/loss-risk',
    requiredInputs: ['Multi-year Sentinel-2 NDVI time series', 'Slope & road proximity', 'Climate anomalies'],
  },
  {
    id: 'satellite_image_analysis',
    status: 'coming_soon',
    endpoint: '/api/ai/vision/satellite-chip',
    requiredInputs: ['Georeferenced Before/After RGB + NIR chips', 'Cloud Score+ mask'],
  },
  {
    id: 'inspection_report_analysis',
    status: 'coming_soon',
    endpoint: '/api/ai/inspections/summarize',
    requiredInputs: ['Inspector field photos', 'GPS notes', 'Cause verification logs'],
  },
  {
    id: 'environmental_report_generation',
    status: 'coming_soon',
    endpoint: '/api/ai/reports/draft',
    requiredInputs: ['District annual statistics', 'Validation confusion matrix', 'Approved tasks'],
  },
  {
    id: 'inspector_assignment_assistant',
    status: 'coming_soon',
    endpoint: '/api/ai/dispatch/recommend',
    requiredInputs: ['Inspector availability & workload', 'Polygon priority breakdown', 'Road travel time'],
  },
];
