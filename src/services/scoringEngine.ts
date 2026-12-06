import {
  CauseAnalysisResult,
  ForestIncidentProperties,
  MissingInputPolicy,
  PriorityBreakdown,
  PriorityCategory,
  PriorityFactorScore,
  PriorityWeights,
  ValidationMetrics,
  ValidationPoint,
} from '../types/forest';

export const DEFAULT_PRIORITY_WEIGHTS: PriorityWeights = {
  area: 0.25,
  protectedArea: 0.25,
  slope: 0.20,
  waterProximity: 0.15,
  recency: 0.15,
};

export const NORMALIZATION_RULES_DOC = [
  {
    factor: 'Affected Area (25%)',
    rule: 'min(100, (area_ha / 10.0) × 100). Patches >= 10 ha score 100; 0.1 ha MMU scores 1.',
  },
  {
    factor: 'Protected-Area Overlap (25%)',
    rule: '100 if inside/overlapping designated reserve or national park buffer; 0 if outside.',
  },
  {
    factor: 'Terrain Slope (20%)',
    rule: 'min(100, (slope_deg / 35.0) × 100). Steeper slopes (>=35°) score 100 due to watershed erosion sensitivity.',
  },
  {
    factor: 'Water Body Proximity (15%)',
    rule: 'max(0, 100 - (distance_to_water_m / 1000) × 100). 0 m = 100; >=1000 m = 0.',
  },
  {
    factor: 'Event Recency (15%)',
    rule: '2025=100, 2024=90, 2023=75, 2022=60, 2021=45, 2020=35, 2018–2019=20. Null if annual date unsupported.',
  },
];

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Heuristic Inspection Priority Engine.
 * Does NOT silently treat missing inputs as zero.
 */
export function calculatePriorityBreakdown(
  props: ForestIncidentProperties,
  weights: PriorityWeights = DEFAULT_PRIORITY_WEIGHTS,
  missingPolicy: MissingInputPolicy = 'mark_incomplete'
): PriorityBreakdown {
  const missingInputs: string[] = [];

  // 1. Area Score
  let areaNorm: number | null = null;
  if (props.area_ha !== null && props.area_ha !== undefined && !Number.isNaN(props.area_ha)) {
    areaNorm = Number(clamp((props.area_ha / 10) * 100).toFixed(1));
  } else {
    missingInputs.push('Affected area (ha)');
  }

  // 2. Protected Area Score
  let paNorm: number | null = null;
  if (props.protected_area_overlap !== null && props.protected_area_overlap !== undefined) {
    paNorm = props.protected_area_overlap ? 100 : 0;
  } else {
    missingInputs.push('Protected-area overlap');
  }

  // 3. Terrain Slope Score
  let slopeNorm: number | null = null;
  if (props.slope_deg !== null && props.slope_deg !== undefined && !Number.isNaN(props.slope_deg)) {
    slopeNorm = Number(clamp((props.slope_deg / 35) * 100).toFixed(1));
  } else {
    missingInputs.push('Terrain slope (DEM)');
  }

  // 4. Water Proximity Score
  let waterNorm: number | null = null;
  if (
    props.distance_to_water_m !== null &&
    props.distance_to_water_m !== undefined &&
    !Number.isNaN(props.distance_to_water_m)
  ) {
    waterNorm = Number(clamp(100 - (props.distance_to_water_m / 1000) * 100).toFixed(1));
  } else {
    missingInputs.push('Distance to water body');
  }

  // 5. Event Recency Score
  let recencyNorm: number | null = null;
  if (props.loss_year !== null && props.loss_year !== undefined) {
    const yearMap: Record<number, number> = {
      2025: 100,
      2024: 90,
      2023: 75,
      2022: 60,
      2021: 45,
      2020: 35,
      2019: 25,
      2018: 20,
    };
    recencyNorm = yearMap[props.loss_year] ?? clamp(100 - Math.max(0, 2025 - props.loss_year) * 12);
  } else {
    missingInputs.push('Annual loss year');
  }

  const rawFactors: Array<Omit<PriorityFactorScore, 'weightedContribution'>> = [
    {
      key: 'area',
      label: 'Affected Area',
      weight: weights.area,
      rawValueDisplay: props.area_ha !== null ? `${props.area_ha.toFixed(2)} ha` : 'Missing',
      normalizedScore: areaNorm,
      isMissing: areaNorm === null,
    },
    {
      key: 'protectedArea',
      label: 'Protected Area Overlap',
      weight: weights.protectedArea,
      rawValueDisplay:
        props.protected_area_overlap === null
          ? 'Missing'
          : props.protected_area_overlap
            ? props.protected_area_name || 'Inside Reserve/Park'
            : 'Outside Protected Area',
      normalizedScore: paNorm,
      isMissing: paNorm === null,
    },
    {
      key: 'slope',
      label: 'Terrain Slope',
      weight: weights.slope,
      rawValueDisplay: props.slope_deg !== null ? `${props.slope_deg.toFixed(1)}°` : 'Missing',
      normalizedScore: slopeNorm,
      isMissing: slopeNorm === null,
    },
    {
      key: 'waterProximity',
      label: 'Water Proximity',
      weight: weights.waterProximity,
      rawValueDisplay:
        props.distance_to_water_m !== null ? `${Math.round(props.distance_to_water_m)} m` : 'Missing',
      normalizedScore: waterNorm,
      isMissing: waterNorm === null,
    },
    {
      key: 'recency',
      label: 'Event Recency',
      weight: weights.recency,
      rawValueDisplay: props.loss_year !== null ? String(props.loss_year) : 'Period-only (no year)',
      normalizedScore: recencyNorm,
      isMissing: recencyNorm === null,
    },
  ];

  const availableFactors = rawFactors.filter((f) => !f.isMissing && f.normalizedScore !== null);
  const availableWeightSum = availableFactors.reduce((acc, f) => acc + f.weight, 0);
  const totalConfiguredWeight =
    weights.area + weights.protectedArea + weights.slope + weights.waterProximity + weights.recency;

  const isIncomplete = missingInputs.length > 0;

  let finalScore: number | null = null;
  const factors: PriorityFactorScore[] = rawFactors.map((f) => {
    if (f.isMissing || f.normalizedScore === null) {
      return { ...f, weightedContribution: null };
    }
    const effectiveWeight =
      missingPolicy === 'reweight_available' && availableWeightSum > 0
        ? f.weight / availableWeightSum
        : totalConfiguredWeight > 0
          ? f.weight / totalConfiguredWeight
          : 0;
    return {
      ...f,
      weightedContribution: Number((f.normalizedScore * effectiveWeight).toFixed(1)),
    };
  });

  if (isIncomplete && missingPolicy === 'mark_incomplete') {
    finalScore = null;
  } else if (availableWeightSum > 0) {
    const sum = factors.reduce((acc, f) => acc + (f.weightedContribution ?? 0), 0);
    finalScore = Number(clamp(sum).toFixed(1));
  }

  let category: PriorityCategory = 'incomplete';
  if (finalScore !== null) {
    if (finalScore >= 75) category = 'high';
    else if (finalScore >= 50) category = 'medium';
    else category = 'low';
  }

  const topContributors = [...factors]
    .filter((f) => f.weightedContribution !== null && f.weightedContribution > 0)
    .sort((a, b) => (b.weightedContribution ?? 0) - (a.weightedContribution ?? 0))
    .slice(0, 3)
    .map((f) => `${f.label} (+${f.weightedContribution} pts)`);

  let recommendedAction = 'Monitor in subsequent summer composite cycle.';
  if (isIncomplete && missingPolicy === 'mark_incomplete') {
    recommendedAction =
      'Supply missing DEM slope, annual imagery, or reserve overlay before finalizing inspection queue rank.';
  } else if (category === 'high') {
    recommendedAction =
      'Dispatch district forestry inspection team within 7 days; verify ground coordinates and boundary markers.';
  } else if (category === 'medium') {
    recommendedAction =
      'Schedule field verification during next regional patrol; cross-check high-resolution imagery.';
  }

  return {
    score: finalScore,
    isIncomplete,
    availableWeightSum: Number(availableWeightSum.toFixed(2)),
    category,
    factors,
    topContributors,
    missingInputs,
    recommendedAction,
  };
}

/**
 * Explainable Probable Cause Analysis Engine.
 * Uses multi-sensor rules without ever claiming satellite imagery proves illegal activity.
 */
export function analyzeProbableCause(props: ForestIncidentProperties): CauseAnalysisResult {
  const supporting: string[] = [...(props.cause_evidence || [])];
  const missing: string[] = [];

  if (props.dnbr === null || props.dnbr === undefined) missing.push('NBR / dNBR burn severity index');
  if (props.firms_match_count === null || props.firms_match_count === undefined) {
    missing.push('NASA FIRMS thermal anomaly cross-check');
  }
  if (props.ndbi_change === null || props.ndbi_change === undefined) {
    missing.push('NDBI built-up transition index');
  }
  if (props.distance_to_road_m === null || props.distance_to_road_m === undefined) {
    missing.push('Road proximity measurement');
  }

  let explanation = '';
  switch (props.presumed_cause) {
    case 'possible_wildfire':
      explanation =
        'Significant dNBR increase combined with matching NASA FIRMS thermal observations suggests a probable wildfire burn scar.';
      break;
    case 'possible_construction':
      explanation =
        'Abrupt tree-cover NDVI drop accompanied by positive NDBI shift and road proximity indicates possible earthworks or construction transition.';
      break;
    case 'possible_logging':
      explanation =
        'Abrupt canopy loss inside baseline forest mask with no matching fire detections or built-up spectral transition suggests possible tree clearing/logging.';
      break;
    case 'possible_natural_degradation':
      explanation =
        'Gradual multi-year NDVI decline without sharp clearing geometry or thermal anomalies points toward possible drought, pest stress, or natural canopy thinning.';
      break;
    default:
      explanation =
        'Available spectral and spatial inputs are insufficient or conflicting to assign a probable cause.';
  }

  return {
    cause: props.presumed_cause,
    explanation,
    supportingEvidence: supporting,
    conflictingOrMissing: missing,
    caveat:
      'Satellite indicators identify probable physical land-cover changes only and never constitute legal proof of illegal activity without ground verification.',
  };
}

/**
 * Calculates Validation Confusion Matrix & Metrics safely (no division by zero).
 */
export function calculateValidationMetrics(points: ValidationPoint[]): ValidationMetrics {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;

  for (const p of points) {
    if (p.referenceLabel === 'forest_loss' && p.predictedLabel === 'forest_loss') tp++;
    else if (p.referenceLabel === 'no_loss' && p.predictedLabel === 'forest_loss') fp++;
    else if (p.referenceLabel === 'forest_loss' && p.predictedLabel === 'no_loss') fn++;
    else tn++;
  }

  const total = points.length;
  const precision = tp + fp > 0 ? tp / (tp + fp) : null;
  const recall = tp + fn > 0 ? tp / (tp + fn) : null;
  const f1 =
    precision !== null && recall !== null && precision + recall > 0
      ? (2 * precision * recall) / (precision + recall)
      : null;
  const overallAccuracy = total > 0 ? (tp + tn) / total : null;

  return {
    total,
    tp,
    fp,
    fn,
    tn,
    precision,
    recall,
    f1,
    overallAccuracy,
    meetsFiftyPointTarget: total >= 50,
  };
}
