import {
  HANSEN_BOSTANLYK_BOUNDARY,
  HANSEN_INCIDENT_FEATURES,
} from '../../data/hansenBostanlykAdapter';
import {
  PROTECTED_AREAS_GEOJSON,
  ROADS_GEOJSON,
  WATER_BODIES_GEOJSON,
} from '../../data/uzbekistanDemoData';
import {
  AdvisorAnalysisEnvelope,
  AdvisorTargetOption,
  BudgetLineItem,
  CostEstimationResult,
  DeterministicAdvisorBundle,
  DistanceToFeatureResult,
  EditableUnitPrices,
  MissingDataItem,
  PlantingCalculation,
  PlantingSpacingPreset,
  VerifiedAreaFacts,
  WaterAndLandMetrics,
} from '../../types/aiAdvisor';
import {
  ForestIncidentFeature,
  InspectionTask,
  Language,
  ValidationMetrics,
} from '../../types/forest';
import {
  formatCoords,
  getGeometryCentroid,
  isPointInsideGeoJson,
  pointToGeometryDistanceMeters,
} from '../../utils/geo';
import { runSmartForestAnalysis } from '../smartForestAnalysis';
import { SPACING_PRESETS } from './aiConfig';

export const CLUSTER_IDS = {
  ALL_BOSTANLYK: 'CLUSTER-BOSTANLYK-ALL',
  YEAR_2025: 'CLUSTER-BOSTANLYK-2025',
  YEAR_2024: 'CLUSTER-BOSTANLYK-2024',
  YEAR_2019: 'CLUSTER-BOSTANLYK-2019',
} as const;

export function buildAdvisorTargetOptions(
  bostanlykFeatures: ForestIncidentFeature[],
  language: Language
): AdvisorTargetOption[] {
  const totalHa = bostanlykFeatures.reduce((s, f) => s + (f.properties.area_ha ?? 0), 0);
  const f2025 = bostanlykFeatures.filter((f) => f.properties.loss_year === 2025);
  const f2024 = bostanlykFeatures.filter((f) => f.properties.loss_year === 2024);
  const f2019 = bostanlykFeatures.filter((f) => f.properties.loss_year === 2019);

  const clusterLabels = {
    uz: {
      all: 'Bo‘stonliq tumani — Barcha xaritalangan poligonlar',
      y2025: '2025-yil yo‘qotish klasteri (Bo‘stonliq)',
      y2024: '2024-yil yo‘qotish klasteri (Bo‘stonliq)',
      y2019: '2019-yil eng yirik yo‘qotish klasteri (Bo‘stonliq)',
      polyUnit: 'ta poligon',
    },
    en: {
      all: 'Bostanlyk District — All mapped polygons',
      y2025: '2025 Loss Cluster (Bostanlyk)',
      y2024: '2024 Loss Cluster (Bostanlyk)',
      y2019: '2019 Peak Loss Cluster (Bostanlyk)',
      polyUnit: 'polygons',
    },
    ru: {
      all: 'Бостанлыкский район — Все картированные полигоны',
      y2025: 'Кластер потерь 2025 г. (Бостанлык)',
      y2024: 'Кластер потерь 2024 г. (Бостанлык)',
      y2019: 'Пиковый кластер потерь 2019 г. (Бостанлык)',
      polyUnit: 'полигонов',
    },
  }[language];

  const clusters: AdvisorTargetOption[] = [
    {
      id: CLUSTER_IDS.ALL_BOSTANLYK,
      type: 'cluster',
      label: clusterLabels.all,
      sublabel: `${bostanlykFeatures.length} ${clusterLabels.polyUnit} · ${totalHa.toFixed(4)} ga`,
      areaHa: Number(totalHa.toFixed(4)),
      lossYear: null,
      polygonCount: bostanlykFeatures.length,
    },
    {
      id: CLUSTER_IDS.YEAR_2025,
      type: 'cluster',
      label: clusterLabels.y2025,
      sublabel: `${f2025.length} ${clusterLabels.polyUnit} · ${f2025
        .reduce((s, f) => s + (f.properties.area_ha ?? 0), 0)
        .toFixed(4)} ha`,
      areaHa: Number(f2025.reduce((s, f) => s + (f.properties.area_ha ?? 0), 0).toFixed(4)),
      lossYear: 2025,
      polygonCount: f2025.length,
    },
    {
      id: CLUSTER_IDS.YEAR_2024,
      type: 'cluster',
      label: clusterLabels.y2024,
      sublabel: `${f2024.length} ${clusterLabels.polyUnit} · ${f2024
        .reduce((s, f) => s + (f.properties.area_ha ?? 0), 0)
        .toFixed(4)} ha`,
      areaHa: Number(f2024.reduce((s, f) => s + (f.properties.area_ha ?? 0), 0).toFixed(4)),
      lossYear: 2024,
      polygonCount: f2024.length,
    },
    {
      id: CLUSTER_IDS.YEAR_2019,
      type: 'cluster',
      label: clusterLabels.y2019,
      sublabel: `${f2019.length} ${clusterLabels.polyUnit} · ${f2019
        .reduce((s, f) => s + (f.properties.area_ha ?? 0), 0)
        .toFixed(4)} ha`,
      areaHa: Number(f2019.reduce((s, f) => s + (f.properties.area_ha ?? 0), 0).toFixed(4)),
      lossYear: 2019,
      polygonCount: f2019.length,
    },
  ];

  const sortedPolys = [...bostanlykFeatures].sort(
    (a, b) => (b.properties.area_ha ?? 0) - (a.properties.area_ha ?? 0)
  );

  const polygonOptions: AdvisorTargetOption[] = sortedPolys.map((f) => ({
    id: f.properties.id,
    type: 'polygon',
    label: `${f.properties.id} (${f.properties.loss_year ?? '—'})`,
    sublabel: `${(f.properties.area_ha ?? 0).toFixed(
      f.properties.data_source.includes('Hansen') ? 4 : 2
    )} ha · ${f.properties.data_source.includes('Hansen') ? 'Hansen GFC v1.13' : f.properties.data_source}`,
    areaHa: f.properties.area_ha ?? 0,
    lossYear: f.properties.loss_year,
    polygonCount: 1,
  }));

  return [...polygonOptions, ...clusters];
}

export function resolveTargetFeatures(
  targetId: string,
  allBostanlykFeatures: ForestIncidentFeature[]
): { features: ForestIncidentFeature[]; isCluster: boolean } {
  if (targetId === CLUSTER_IDS.ALL_BOSTANLYK) {
    return { features: allBostanlykFeatures, isCluster: true };
  }
  if (targetId === CLUSTER_IDS.YEAR_2025) {
    return {
      features: allBostanlykFeatures.filter((f) => f.properties.loss_year === 2025),
      isCluster: true,
    };
  }
  if (targetId === CLUSTER_IDS.YEAR_2024) {
    return {
      features: allBostanlykFeatures.filter((f) => f.properties.loss_year === 2024),
      isCluster: true,
    };
  }
  if (targetId === CLUSTER_IDS.YEAR_2019) {
    return {
      features: allBostanlykFeatures.filter((f) => f.properties.loss_year === 2019),
      isCluster: true,
    };
  }
  const found = allBostanlykFeatures.find((f) => f.properties.id === targetId);
  if (found) return { features: [found], isCluster: false };
  // Fallback to largest polygon (HANSEN-000016) or first available
  const fallback =
    allBostanlykFeatures.find((f) => f.properties.id === 'HANSEN-000016') ||
    allBostanlykFeatures[0] ||
    HANSEN_INCIDENT_FEATURES[0];
  return { features: fallback ? [fallback] : [], isCluster: false };
}

function computeCentroidForFeatures(features: ForestIncidentFeature[]): [number, number] {
  if (features.length === 0) return [41.78, 70.22];
  if (features.length === 1) return getGeometryCentroid(features[0].geometry);
  let weightedLat = 0;
  let weightedLng = 0;
  let weightSum = 0;
  for (const f of features) {
    const c = getGeometryCentroid(f.geometry);
    const w = Math.max(0.01, f.properties.area_ha ?? 0.05);
    weightedLat += c[0] * w;
    weightedLng += c[1] * w;
    weightSum += w;
  }
  return [
    Number((weightedLat / weightSum).toFixed(5)),
    Number((weightedLng / weightSum).toFixed(5)),
  ];
}

export function computeWaterAndLandMetrics(
  centroid: [number, number],
  primaryFeature: ForestIncidentFeature | null,
  language: Language
): WaterAndLandMetrics {
  const bostanlykWaters = WATER_BODIES_GEOJSON.features.filter(
    (f) => f.properties?.region_id === 'bostanlyk'
  );

  const waterDistances: DistanceToFeatureResult[] = bostanlykWaters
    .map((wf) => {
      const distM = pointToGeometryDistanceMeters(centroid, wf.geometry);
      return {
        id: String(wf.properties?.id || 'water'),
        name: String(wf.properties?.name || 'Water body'),
        distanceMeters: Math.round(distM),
        distanceKm: Number((distM / 1000).toFixed(2)),
        isSchematicReference: true,
        sourceNote:
          language === 'uz'
            ? 'Shematik GIS tayanch geometriyasi (uzbekistanDemoData)'
            : language === 'ru'
              ? 'Схематическая ГИС-геометрия (uzbekistanDemoData)'
              : 'Schematic GIS reference geometry (uzbekistanDemoData)',
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  const closestWaterMeters =
    waterDistances.length > 0 ? waterDistances[0].distanceMeters : 0;

  const bostanlykRoads = ROADS_GEOJSON.features.filter(
    (f) => f.properties?.region_id === 'bostanlyk'
  );
  const roadDistances: DistanceToFeatureResult[] = bostanlykRoads
    .map((rf, idx) => {
      const distM = pointToGeometryDistanceMeters(centroid, rf.geometry);
      return {
        id: `road-${idx}`,
        name: String(rf.properties?.name || 'Highway'),
        distanceMeters: Math.round(distM),
        distanceKm: Number((distM / 1000).toFixed(2)),
        isSchematicReference: true,
        sourceNote: 'Schematic road centerline',
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  const irrigationDemandTier: WaterAndLandMetrics['irrigationDemandTier'] =
    closestWaterMeters <= 1500
      ? 'low_proximity'
      : closestWaterMeters <= 5000
        ? 'moderate_haulage'
        : 'high_logistics';

  const waterCaveat =
    language === 'uz'
      ? 'Masofa Charvoq suv ombori va Piskom daryosi tayanch konturlaridan hisoblandi. Mahalliy tog‘ soylari, buloqlar va mavsumiy ariqlar joriy GIS qatlamida xaritalanmagan — joyida gidrologik tekshiruv shart.'
      : language === 'ru'
        ? 'Расстояния вычислены до опорных контуров Чарвакского водохранилища и реки Пскем. Локальные горные ручьи и родники отсутствуют в текущем ГИС-слое — требуется полевая гидрологическая проверка.'
        : 'Distances are computed to reference Charvak Reservoir and Pskem River geometries. Local mountain streams, springs, and seasonal irrigation channels are not mapped in the current GIS layer — on-site hydrological survey is required.';

  return {
    nearestWaterSources: waterDistances,
    closestWaterMeters,
    nearestRoad: roadDistances[0] || null,
    irrigationDemandTier,
    slopeDeg: primaryFeature?.properties.slope_deg ?? null,
    soilDataAvailable: false,
    landCoverPixelClassAvailable: false,
    waterCaveat,
  };
}

export function calculatePlantingPlan(
  areaHa: number,
  spacingPreset: PlantingSpacingPreset,
  mortalityBufferPct: number,
  effectiveAreaSharePct = 100
): PlantingCalculation {
  const preset = SPACING_PRESETS[spacingPreset];
  const clampedShare = Math.max(10, Math.min(100, effectiveAreaSharePct));
  const clampedBuffer = Math.max(0, Math.min(50, mortalityBufferPct));
  const effectiveAreaHa = Number(((areaHa * clampedShare) / 100).toFixed(4));
  const baseSeedlings = Math.ceil(effectiveAreaHa * preset.densityPerHa);
  const bufferSeedlings = Math.ceil(baseSeedlings * (clampedBuffer / 100));
  const totalSeedlings = baseSeedlings + bufferSeedlings;

  return {
    spacingPreset,
    spacingMetersLabel: preset.label,
    baseDensityPerHa: preset.densityPerHa,
    effectiveAreaHa,
    mortalityBufferPct: clampedBuffer,
    baseSeedlings,
    bufferSeedlings,
    totalSeedlings,
    formulaDescription: `ceil(${effectiveAreaHa.toFixed(4)} ha × ${preset.densityPerHa}/ha) + ${clampedBuffer}% = ${totalSeedlings}`,
  };
}

export function calculateBudgetUzs(params: {
  planting: PlantingCalculation;
  waterAndLand: WaterAndLandMetrics;
  prices: EditableUnitPrices;
  language: Language;
}): CostEstimationResult {
  const { planting, waterAndLand, prices, language } = params;
  const ha = planting.effectiveAreaHa;
  const seedlings = planting.totalSeedlings;
  const roadKm = Math.max(0.5, waterAndLand.nearestRoad?.distanceKm ?? 1);
  const years = Math.max(1, Math.min(5, Math.round(prices.maintenanceYears)));

  const seedlingsCost = Math.round(seedlings * Math.max(0, prices.seedlingUnitPriceUzs));
  const plantingCost = Math.round(seedlings * Math.max(0, prices.plantingPerSeedlingUzs));
  const irrigationCost = Math.round(ha * Math.max(0, prices.irrigationPerHaYearUzs) * years);
  const transportCost = Math.round(ha * roadKm * Math.max(0, prices.transportPerKmHaUzs));
  const maintenanceCost = Math.round(ha * Math.max(0, prices.maintenancePerHaYearUzs) * years);
  const surveyCost = Math.round(Math.max(0, prices.ecologicalSurveyFlatUzs));

  const labels = {
    uz: {
      seedlings: 'Ko‘chatlar xaridi',
      planting: 'Yer tayyorlash va ekish ishlari',
      irrigation: `Sug‘orish va suv yetkazish (${years} yil)`,
      transportation: `Transport va logistika (~${roadKm.toFixed(2)} km)`,
      maintenance: `Parvarishlash, himoya va monitoring (${years} yil)`,
      survey: 'Dala ekologik, tuproq va nishablik tekshiruvi',
      disclaimer:
        'Barcha summalar foydalanuvchi tahrirlashi mumkin bo‘lgan tayanch narxlar asosida dasturiy hisoblangan. Rasmiy smeta uchun Bo‘stonliq o‘rmon xo‘jaligi ko‘chatxonalari va pudrat narxlari bilan tasdiqlang.',
    },
    en: {
      seedlings: 'Native seedlings procurement',
      planting: 'Site preparation & planting labor',
      irrigation: `Irrigation & water delivery (${years} yr)`,
      transportation: `Transport & field logistics (~${roadKm.toFixed(2)} km)`,
      maintenance: `Maintenance, fencing & protection (${years} yr)`,
      survey: 'Pre-planting ecological, soil & slope survey',
      disclaimer:
        'All UZS figures are calculated programmatically from editable planning unit prices. Confirm against official Bostanlyk nursery and contractor quotes prior to budget approval.',
    },
    ru: {
      seedlings: 'Закупка саженцев местных пород',
      planting: 'Подготовка почвы и посадка',
      irrigation: `Полив и доставка воды (${years} г.)`,
      transportation: `Транспорт и логистика (~${roadKm.toFixed(2)} км)`,
      maintenance: `Уход, ограждение и охрана (${years} г.)`,
      survey: 'Предпосадочное экологическое и почвенное обследование',
      disclaimer:
        'Все суммы в UZS рассчитаны программно по редактируемым ориентировочным ценам. Для официальной сметы уточните тарифы питомников и подрядчиков Бостанлыка.',
    },
  }[language];

  const lineItems: BudgetLineItem[] = [
    {
      id: 'seedlings',
      label: labels.seedlings,
      formula: `${seedlings.toLocaleString()} × ${prices.seedlingUnitPriceUzs.toLocaleString()} UZS`,
      subtotalUzs: seedlingsCost,
    },
    {
      id: 'planting',
      label: labels.planting,
      formula: `${seedlings.toLocaleString()} × ${prices.plantingPerSeedlingUzs.toLocaleString()} UZS`,
      subtotalUzs: plantingCost,
    },
    {
      id: 'irrigation',
      label: labels.irrigation,
      formula: `${ha.toFixed(4)} ha × ${years} × ${prices.irrigationPerHaYearUzs.toLocaleString()} UZS`,
      subtotalUzs: irrigationCost,
    },
    {
      id: 'transportation',
      label: labels.transportation,
      formula: `${ha.toFixed(4)} ha × ${roadKm.toFixed(2)} km × ${prices.transportPerKmHaUzs.toLocaleString()} UZS`,
      subtotalUzs: transportCost,
    },
    {
      id: 'maintenance',
      label: labels.maintenance,
      formula: `${ha.toFixed(4)} ha × ${years} × ${prices.maintenancePerHaYearUzs.toLocaleString()} UZS`,
      subtotalUzs: maintenanceCost,
    },
    {
      id: 'survey',
      label: labels.survey,
      formula: `1 × ${prices.ecologicalSurveyFlatUzs.toLocaleString()} UZS`,
      subtotalUzs: surveyCost,
    },
  ];

  const totalBudgetUzs = lineItems.reduce((sum, item) => sum + item.subtotalUzs, 0);
  const costPerHectareUzs = ha > 0 ? Math.round(totalBudgetUzs / ha) : totalBudgetUzs;

  return {
    currency: 'UZS',
    lineItems,
    totalBudgetUzs,
    costPerHectareUzs,
    disclaimer: labels.disclaimer,
  };
}

export function buildDeterministicAdvisorBundle(params: {
  targetId: string;
  bostanlykFeatures: ForestIncidentFeature[];
  tasks: InspectionTask[];
  validationMetrics: ValidationMetrics;
  spacingPreset: PlantingSpacingPreset;
  mortalityBufferPct: number;
  effectiveAreaSharePct: number;
  unitPrices: EditableUnitPrices;
  language: Language;
}): DeterministicAdvisorBundle {
  const {
    targetId,
    bostanlykFeatures,
    tasks,
    validationMetrics,
    spacingPreset,
    mortalityBufferPct,
    effectiveAreaSharePct,
    unitPrices,
    language,
  } = params;

  const { features, isCluster } = resolveTargetFeatures(targetId, bostanlykFeatures);
  const primary = features[0] || null;
  const centroid = computeCentroidForFeatures(features);
  const areaHa = Number(
    features.reduce((sum, f) => sum + (f.properties.area_ha ?? 0), 0).toFixed(4)
  );
  const lossYears = Array.from(
    new Set(
      features
        .map((f) => f.properties.loss_year)
        .filter((y): y is number => y !== null && y !== undefined)
    )
  ).sort((a, b) => a - b);

  const featureIds = new Set(features.map((f) => f.properties.id));
  const relatedTasks = tasks.filter((tk) => featureIds.has(tk.incidentId));

  const smartAnalysis =
    !isCluster && primary
      ? runSmartForestAnalysis({
          feature: primary,
          allFeatures: bostanlykFeatures,
          boundary: HANSEN_BOSTANLYK_BOUNDARY,
          tasks,
          validationMetrics,
          language,
        })
      : null;

  const insideBostanlykAdm2 = isPointInsideGeoJson(centroid, HANSEN_BOSTANLYK_BOUNDARY);
  const bostanlykReserveFc: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: PROTECTED_AREAS_GEOJSON.features.filter(
      (f) => f.properties?.region_id === 'bostanlyk'
    ),
  };
  const insideUgamChatkalSchematic = isPointInsideGeoJson(centroid, bostanlykReserveFc);

  const latestTask = relatedTasks[0] || null;
  const inspectionStatusLabel =
    smartAnalysis?.inspectionHistoryDisplay ||
    (relatedTasks.length > 0
      ? `${relatedTasks.length} task(s) recorded`
      : language === 'uz'
        ? 'Hali dala tekshiruvi o‘tkazilmagan'
        : language === 'ru'
          ? 'Полевые проверки ещё не проводились'
          : 'No prior field inspection recorded');

  const verifiedFacts: VerifiedAreaFacts = {
    targetId: isCluster ? targetId : primary?.properties.id || targetId,
    targetType: isCluster ? 'cluster' : 'polygon',
    district: 'Bo‘stonliq tumani (Bostanlyk District)',
    polygonCount: features.length,
    areaHa,
    lossYears,
    centroid,
    coordinatesFormatted: formatCoords(centroid[0], centroid[1]),
    insideBostanlykAdm2,
    insideUgamChatkalSchematic,
    dataSource:
      primary?.properties.data_source ||
      'Hansen Global Forest Change v1.13 (Landsat, ~30 m)',
    spatialResolution: primary?.properties.data_source.includes('Hansen')
      ? '~30 m (Landsat)'
      : 'Imported GeoJSON',
    ndviBefore: !isCluster && primary ? primary.properties.ndvi_before : null,
    ndviAfter: !isCluster && primary ? primary.properties.ndvi_after : null,
    slopeDeg: !isCluster && primary ? primary.properties.slope_deg : null,
    inspectionStatusLabel,
    relatedTasksCount: relatedTasks.length,
    latestTaskSummary: latestTask
      ? `${latestTask.id} · ${latestTask.stage} · ${latestTask.inspectorName}${
          latestTask.report?.findings ? ` (${latestTask.report.findings.slice(0, 120)})` : ''
        }`
      : null,
    smartAnalysis,
  };

  const waterAndLand = computeWaterAndLandMetrics(centroid, !isCluster ? primary : null, language);
  const planting = calculatePlantingPlan(
    areaHa,
    spacingPreset,
    mortalityBufferPct,
    effectiveAreaSharePct
  );
  const budget = calculateBudgetUzs({
    planting,
    waterAndLand,
    prices: unitPrices,
    language,
  });

  const missingLabels = {
    uz: {
      ndvi: ['Sentinel-2 10m NDVI va Oldin/Keyin tasvirlar', 'Joriy Hansen GFC to‘plamida mavjud emas — keyingi bosqichda qo‘shiladi.'],
      dem: ['Copernicus DEM 30m nishablik va ekspozitsiya', 'Poligon atributlarida nishablik darajasi mavjud emas — joyida o‘lchash zarur.'],
      soil: ['Tuproq tarkibi, unumdorligi va chuqurligi', 'Tuproq laboratoriyasi yoki dala namunasi hali kiritilmagan.'],
      streams: ['Mahalliy tog‘ soylari va buloqlar GIS qatlami', 'Faqat Charvoq va Piskom tayanch geometriyalari mavjud; mahalliy suv manbalari joyida aniqlanadi.'],
      validation: ['Mustaqil dala validatsiyasi (>=50 nuqta)', '0 ta mustaqil nazorat nuqtasi — aniqlik ko‘rsatkichi sun’iy chiqarilmaydi.'],
    },
    en: {
      ndvi: ['Sentinel-2 10m NDVI & Before/After chips', 'Not included in the preloaded Hansen GFC dataset — Coming Soon.'],
      dem: ['Copernicus DEM 30m slope & aspect', 'Slope angle is null for Hansen polygons — requires DEM overlay or field clinometer check.'],
      soil: ['Soil type, depth, salinity & moisture profile', 'No soil survey layer imported — requires field soil sampling before planting.'],
      streams: ['Local mountain streams & springs GIS layer', 'Only schematic Charvak & Pskem geometries exist; local irrigation sources need field mapping.'],
      validation: ['Independent accuracy validation (>=50 pts)', '0 reference validation points in Real Data Mode — accuracy percentage is withheld.'],
    },
    ru: {
      ndvi: ['Sentinel-2 10 м NDVI и снимки До/После', 'Отсутствуют в текущем наборе Hansen GFC — Скоро.'],
      dem: ['Уклон и экспозиция (Copernicus DEM 30 м)', 'Уклон склона отсутствует в атрибутах Hansen — требуется замер на местности.'],
      soil: ['Тип почвы, мощность и влажность', 'Почвенные данные не загружены — требуется полевой отбор проб до посадки.'],
      streams: ['Слой локальных горных ручьёв и родников', 'Доступны только опорные контуры Чарвака и Пскема; местные источники проверяются на месте.'],
      validation: ['Независимая валидация (>=50 точек)', '0 контрольных точек в режиме реальных данных — точность не выдумывается.'],
    },
  }[language];

  const missingData: MissingDataItem[] = [];
  if (verifiedFacts.ndviBefore === null || verifiedFacts.ndviAfter === null) {
    missingData.push({
      key: 'sentinel2_ndvi',
      label: missingLabels.ndvi[0],
      status: 'coming_soon',
      reason: missingLabels.ndvi[1],
    });
  }
  if (verifiedFacts.slopeDeg === null) {
    missingData.push({
      key: 'dem_slope',
      label: missingLabels.dem[0],
      status: 'unavailable',
      reason: missingLabels.dem[1],
    });
  }
  missingData.push({
    key: 'soil_profile',
    label: missingLabels.soil[0],
    status: 'requires_field_survey',
    reason: missingLabels.soil[1],
  });
  missingData.push({
    key: 'local_hydrology',
    label: missingLabels.streams[0],
    status: 'requires_field_survey',
    reason: missingLabels.streams[1],
  });
  if (validationMetrics.total === 0) {
    missingData.push({
      key: 'independent_validation',
      label: missingLabels.validation[0],
      status: 'unavailable',
      reason: missingLabels.validation[1],
    });
  }

  return {
    targetId,
    language,
    verifiedFacts,
    waterAndLand,
    planting,
    budget,
    missingData,
    relatedTasks,
  };
}

/**
 * Honest deterministic rule-based fallback when Gemini API is unavailable or unconfigured.
 * Explicitly labeled in UI as Rule-Based Fallback (never pretends to be Gemini).
 */
export function buildRuleBasedFallbackRecommendation(
  bundle: DeterministicAdvisorBundle,
  fallbackReason?: string
): AdvisorAnalysisEnvelope {
  const { verifiedFacts: vf, waterAndLand: wl, planting, budget, language } = bundle;
  const closestWater = wl.nearestWaterSources[0];
  const waterDistText = closestWater
    ? `${closestWater.name} (${closestWater.distanceKm.toFixed(2)} km)`
    : 'N/A';

  if (language === 'uz') {
    return {
      provider: 'rule_based_fallback',
      model: 'EcoLens Deterministic Rule Engine',
      generatedAt: new Date().toISOString(),
      fallbackReason,
      recommendation: {
        executiveSummary: `${vf.targetId} hududi Bo‘stonliq tumani chegarasida joylashgan (${vf.areaHa.toFixed(4)} ga, koordinata: ${vf.coordinatesFormatted}). Mavjud Hansen GFC v1.13 (~30 m) ma’lumoti faqat tarixiy daraxt qoplami yo‘qotilishini ko‘rsatadi; haqiqiy ekishdan oldin joyida ekologik va tuproq tekshiruvi talab etiladi.`,
        suitabilityAssessment: {
          verdict: 'verification_required_before_planting',
          rationale:
            '30 metrlik tarixiy Hansen poligoni bo‘sh yoki ekishga yaroqli yer ekanligini avtomatik tasdiqlamaydi. Qiyalik burchagi, toshloq yuzalar, tabiiy o‘tloq yoki qurilish holati dala tekshiruvisiz noma’lum.',
          ecologicalPrerequisites: [
            'Inspektor orqali poligon koordinatasida hozirgi yer qoplamini (o‘tloq, toshloq, tabiiy tiklanish yoki kesilgan maydon) tasdiqlash.',
            'Klinometr/DEM yordamida yonbag‘ir nishabligini o‘lchash (30° dan tik qiyaliklarda maxsus terrasa talab qilinadi).',
            'Tuproq chuqurligi, mexanik tarkibi va sho‘rlanishini baholash.',
            'Yer egaligi va Ugam-Chotqol muhofaza zonasi rejimini tekshirish.',
          ],
        },
        forestRestoration: {
          strategy: `${planting.effectiveAreaHa.toFixed(4)} ga samarali maydon uchun ${planting.spacingMetersLabel} sxemada (${planting.baseDensityPerHa} dona/ga + ${planting.mortalityBufferPct}% zaxira) jami ${planting.totalSeedlings.toLocaleString()} dona mahalliy ko‘chat rejalashtirildi. Dastlabki bosqichda tabiiy tiklanish belgilari bor qismlarga aralashmaslik tavsiya etiladi.`,
          speciesRecommendations: [
            {
              latinName: 'Juniperus seravschanica',
              localName: 'Zarafshon archasi',
              roleInEcosystem: 'Tog‘ yonbag‘irlarini eroziyadan himoya qiluvchi asosiy ignabargli tur',
              suitabilityNote: 'O‘rta va yuqori tog‘ qiyaliklarida qurg‘oqchilikka chidamli; yuqori parvarish talab qiladi.',
            },
            {
              latinName: 'Juglans regia',
              localName: 'Yong‘oq (yovvoyi / mahalliy)',
              roleInEcosystem: 'Namgarchilik yetarli daralar va vodiylarda asosiy daraxt qoplami',
              suitabilityNote: 'Faqat chuqur tuproqli va suvga yaqin yoki sug‘oriladigan uchastkalar uchun mos.',
            },
            {
              latinName: 'Crataegus pontica / turkestanica',
              localName: 'Tog‘ do‘lanasi',
              roleInEcosystem: 'Tuproqni mustahkamlovchi chidamli buta-daraxt qatlami',
              suitabilityNote: 'Quruq va toshloq yonbag‘irlarda omon qolish darajasi yuqori pioner tur.',
            },
          ],
          plantingSeasonAdvice:
            'Bo‘stonliq sharoitida ko‘chat ekish uchun eng maqbul davr kech kuz (noyabr) yoki erta bahor (mart–aprel, kurtaklar uyg‘onishidan oldin).',
          maintenanceGuidance:
            'Birinchi 3 yil davomida yozgi qurg‘oqchilik oylarida (iyun–sentyabr) qo‘shimcha sug‘orish, begona o‘tlardan tozalash va chorva mollaridan to‘siq bilan himoyalash zarur.',
        },
        waterAndLandGuidance: {
          waterAccessInterpretation: `Eng yaqin xaritalangan suv manbai — ${waterDistText}. Bu faqat yirik tayanch suv ob’ektigacha bo‘lgan to‘g‘ri masofa; yaqin atrofdagi tog‘ buloqlari va ariqlar joyida tekshirilishi kerak.`,
          irrigationStrategy:
            wl.irrigationDemandTier === 'low_proximity'
              ? 'Suv havzasiga nisbatan yaqin joylashuv (<=1.5 km), biroq relyef balandligi farqi nasos yoki suv tashish texnikasini talab qilishi mumkin.'
              : 'Masofa >1.5 km bo‘lgani sababli suv tashish texnikasi, gidrogel yoki tomchilatib sug‘orish rezervuarlari byudjetga kiritilgan.',
          terrainAndSoilCaution:
            'Nishablik (DEM) va tuproq tahlili joriy ma’lumotlar bazasida mavjud emas. Har bir bo‘sh ko‘ringan hududni o‘rmonzorlashtirish maydoni deb qarash mumkin emas.',
        },
        deforestationPrevention: {
          monitoringRecommendations: [
            vf.relatedTasksCount > 0
              ? `Ushbu hudud bo‘yicha ${vf.relatedTasksCount} ta dala vazifasi qayd etilgan — natijalarni ko‘rib chiqib, mavsumiy qayta nazorat belgilang.`
              : 'Ushbu poligon uchun Bo‘stonliq inspektorini biriktirib, joyida birlamchi dalolatnoma tuzing.',
            'Keyingi yozgi Sentinel-2 (10 m) NDVI o‘zgarishlari integratsiya qilingach, dinamikani qayta tekshiring.',
          ],
          preventiveMeasures: [
            'Avtoyo‘lga yaqin uchastkalarda (4R12 yo‘nalishi) mavsumiy patrul va kirish nazoratini kuchaytirish.',
            'Yoz oylarida quruq o‘t qoplami atrofida yong‘inga qarshi mineral chiziqlar yaratish.',
          ],
          verificationPriorities: [
            'Tarixiy Hansen yozuvini noqonuniy kesish bilan adashtirmaslik uchun dala foto-fiksatsiyasini o‘tkazish.',
          ],
        },
        environmentalDevelopment: {
          expansionOpportunity: `Agar joyidagi tekshiruv mos deb topsa, ${vf.areaHa.toFixed(4)} ga uchastkani tiklash Charvoq suv havzasi atrofidagi tuproq eroziyasini kamaytirishga xizmat qiladi.`,
          expectedBenefits: [
            'Tog‘ yonbag‘irlarida sel va tuproq yuvilish xavfini kamaytirish.',
            'Mahalliy archa va yong‘oq ekotizimlari o‘rtasidagi ekologik koridorni tiklash.',
          ],
          actionPlan: {
            shortTerm: [
              '0–3 oy: Dala inspeksiyasi, koordinatani tasdiqlash, tuproq va nishablik tekshiruvini o‘tkazish.',
            ],
            mediumTerm: [
              '3–12 oy: Tasdiqlangan uchastkalar uchun mahalliy ko‘chatxonalardan ko‘chat buyurtma qilish va kuzgi/bahorgi ekishni boshlash.',
            ],
            longTerm: [
              `1–3 yil: ${budget.currency} hisobida rejalashtirilgan 3 yillik parvarish, sug‘orish va ko‘chat tutib ketish auditini yuritish.`,
            ],
          },
        },
        honestyCaveats: [
          'Ushbu tavsiyalar Gemini API ulanmagani sababli deterministik qoidalar dvigateli orqali yaratildi (Rule-Based Fallback).',
          'Hansen GFC v1.13 (~30 m) ma’lumoti faqat tarixiy indikator bo‘lib, Sentinel-2 10 m NDVI va tuproq tahlili o‘rnini bosa olmaydi.',
          `Dastlabki taxminiy byudjet (${budget.totalBudgetUzs.toLocaleString()} UZS) foydalanuvchi tahrirlashi mumkin bo‘lgan tayanch narxlarga asoslangan.`,
        ],
      },
    };
  }

  if (language === 'ru') {
    return {
      provider: 'rule_based_fallback',
      model: 'EcoLens Deterministic Rule Engine',
      generatedAt: new Date().toISOString(),
      fallbackReason,
      recommendation: {
        executiveSummary: `Участок ${vf.targetId} расположен в границах Бостанлыкского района (${vf.areaHa.toFixed(4)} га, координаты: ${vf.coordinatesFormatted}). Данные Hansen GFC v1.13 (~30 м) фиксируют лишь историческую потерю покрова; перед посадкой требуется полевое экологическое и почвенное обследование.`,
        suitabilityAssessment: {
          verdict: 'verification_required_before_planting',
          rationale:
            'Исторический полигон 30 м не подтверждает пригодность земли для посадки леса. Без осмотра неизвестны уклон склона, каменистость, естественное возобновление или текущее землепользование.',
          ecologicalPrerequisites: [
            'Провести выезд инспектора для оценки фактического состояния покрова.',
            'Измерить уклон и экспозицию склона (крутые склоны требуют террасирования или естественного восстановления).',
            'Выполнить полевой анализ почвы (глубина, влажность, каменистость).',
            'Уточнить правовой статус земли и режим Угам-Чаткальского заповедника.',
          ],
        },
        forestRestoration: {
          strategy: `Для эффективной площади ${planting.effectiveAreaHa.toFixed(4)} га по схеме ${planting.spacingMetersLabel} (${planting.baseDensityPerHa} шт./га + ${planting.mortalityBufferPct}% резерв) рассчитано ${planting.totalSeedlings.toLocaleString()} саженцев местных пород.`,
          speciesRecommendations: [
            {
              latinName: 'Juniperus seravschanica',
              localName: 'Арча зеравшанская',
              roleInEcosystem: 'Основная почвозащитная хвойная порода горных склонов',
              suitabilityNote: 'Засухоустойчива, подходит для средних и верхних горных поясов при качественном уходе.',
            },
            {
              latinName: 'Juglans regia',
              localName: 'Грецкий орех (местный)',
              roleInEcosystem: 'Формирование плодово-лесного пояса в долинах',
              suitabilityNote: 'Только для участков с глубокой почвой и доступным поливом.',
            },
            {
              latinName: 'Crataegus turkestanica',
              localName: 'Боярышник туркестанский',
              roleInEcosystem: 'Устойчивый кустарниково-древесный подлесок против эрозии',
              suitabilityNote: 'Хорошо приживается на сухих и каменистых склонах.',
            },
          ],
          plantingSeasonAdvice:
            'Оптимальные сроки посадки в Бостанлыке — поздняя осень (ноябрь) или ранняя весна (март–апрель до распускания почек).',
          maintenanceGuidance:
            'Первые 3 года обязательны летний полив (июнь–сентябрь), прополка приствольных кругов и защита от выпаса скота.',
        },
        waterAndLandGuidance: {
          waterAccessInterpretation: `Ближайший картированный водный объект — ${waterDistText}. Это ориентировочное расстояние до крупного контура; местные ручьи и родники не нанесены и требуют проверки на местности.`,
          irrigationStrategy:
            wl.irrigationDemandTier === 'low_proximity'
              ? 'Относительно близкое расположение к водоёму (<=1.5 км), однако перепад высот может потребовать подвоза воды.'
              : 'Удалённость >1.5 км требует планирования подвоза воды, накопительных ёмкостей или гидрогеля.',
          terrainAndSoilCaution:
            'Данные об уклоне (DEM) и почве отсутствуют. Не каждый открытый участок пригоден для посадки деревьев.',
        },
        deforestationPrevention: {
          monitoringRecommendations: [
            vf.relatedTasksCount > 0
              ? `По участку зафиксировано задач инспекции: ${vf.relatedTasksCount}. Учитывайте результаты при планировании контроля.`
              : 'Назначьте инспектора Бостанлыкского района для первичной фотофиксации.',
            'Повторно проверьте динамику после подключения 10 м снимков Sentinel-2.',
          ],
          preventiveMeasures: [
            'Усилить патрулирование вдоль подъездных дорог (трасса 4R12).',
            'Обустроить противопожарные минерализованные полосы перед сухим сезоном.',
          ],
          verificationPriorities: [
            'Подтвердить на местности, что историческая отметка Hansen не является сезонной тенью или старым изменением.',
          ],
        },
        environmentalDevelopment: {
          expansionOpportunity: `При подтверждении пригодности восстановление ${vf.areaHa.toFixed(4)} га укрепит водоохранную зону бассейна Чарвака.`,
          expectedBenefits: [
            'Снижение эрозии почв и селевых рисков на горных склонах.',
            'Поддержание устойчивых лесных коридоров Западного Тянь-Шаня.',
          ],
          actionPlan: {
            shortTerm: ['0–3 мес.: Полевой выезд, проверка границ, уклона и почвы.'],
            mediumTerm: ['3–12 мес.: Заказ саженцев в питомнике и сезонная посадка.'],
            longTerm: ['1–3 года: Полив, охрана от выпаса и ежегодный аудит приживаемости.'],
          },
        },
        honestyCaveats: [
          'Рекомендации сформированы встроенным детерминированным модулем (Gemini API не активен).',
          'Исторические данные Hansen GFC v1.13 (~30 м) не заменяют полевое обследование и анализ Sentinel-2 (10 м).',
          `Предварительный бюджет (${budget.totalBudgetUzs.toLocaleString()} UZS) рассчитан по редактируемым ориентировочным ценам.`,
        ],
      },
    };
  }

  return {
    provider: 'rule_based_fallback',
    model: 'EcoLens Deterministic Rule Engine',
    generatedAt: new Date().toISOString(),
    fallbackReason,
    recommendation: {
      executiveSummary: `${vf.targetId} lies inside Bostanlyk District (${vf.areaHa.toFixed(4)} ha, ${vf.coordinatesFormatted}). Preloaded Hansen GFC v1.13 (~30 m) records indicate historical tree-cover loss only; ecological, slope, and soil verification is required before any planting operation.`,
      suitabilityAssessment: {
        verdict: 'verification_required_before_planting',
        rationale:
          'A ~30 m historical Hansen patch does not confirm planting suitability. Terrain steepness, rocky scree, natural regeneration, or active land use cannot be assumed without a field survey.',
        ecologicalPrerequisites: [
          'Dispatch a field inspector to verify current ground cover and whether natural regeneration is already underway.',
          'Measure actual terrain slope and aspect (steep mountain slopes >30° require anti-erosion terracing or natural protection).',
          'Collect field soil depth, texture, and moisture observations prior to species selection.',
          'Verify land tenure and Ugam-Chatkal reserve buffer regulations.',
        ],
      },
      forestRestoration: {
        strategy: `For ${planting.effectiveAreaHa.toFixed(4)} ha effective area at ${planting.spacingMetersLabel} spacing (${planting.baseDensityPerHa}/ha + ${planting.mortalityBufferPct}% mortality buffer), the programmatic requirement is ${planting.totalSeedlings.toLocaleString()} native seedlings.`,
        speciesRecommendations: [
          {
            latinName: 'Juniperus seravschanica',
            localName: 'Zarafshan Archa (Juniper)',
            roleInEcosystem: 'Primary slope-stabilizing native conifer of Western Tien Shan',
            suitabilityNote: 'Drought-tolerant on mid-to-upper mountain slopes; slow early growth requires protection.',
          },
          {
            latinName: 'Juglans regia',
            localName: 'Native Mountain Walnut',
            roleInEcosystem: 'Deep-rooted broadleaved canopy for sheltered valleys and foothills',
            suitabilityNote: 'Suitable only where soil depth and seasonal moisture or irrigation are verified.',
          },
          {
            latinName: 'Crataegus turkestanica',
            localName: 'Turkestan Hawthorn',
            roleInEcosystem: 'Hardy pioneer shrub/tree stabilizing degraded foothill soils',
            suitabilityNote: 'Strong survival rate on drier, sun-exposed slopes.',
          },
        ],
        plantingSeasonAdvice:
          'Optimal planting windows in Bostanlyk are late autumn (November) or early spring (March–April before budburst).',
        maintenanceGuidance:
          'Plan 3 years of dry-season watering (June–September), weeding, and livestock exclusion fencing.',
      },
      waterAndLandGuidance: {
        waterAccessInterpretation: `Closest mapped water feature is ${waterDistText}. This is straight-line distance to schematic reference water geometries; unmapped mountain springs and local irrigation channels must be checked on site.`,
        irrigationStrategy:
          wl.irrigationDemandTier === 'low_proximity'
            ? 'Relatively close to mapped water (<1.5 km), though elevation gain may still require water haulage or pump planning.'
            : 'Distance >1.5 km from major mapped water requires water bowser transport, storage tanks, or moisture-retention mulching.',
        terrainAndSoilCaution:
          'DEM slope and soil profiles are unavailable in the current dataset. Empty or cleared patches must never be assumed plantable without field verification.',
      },
      deforestationPrevention: {
        monitoringRecommendations: [
          vf.relatedTasksCount > 0
            ? `${vf.relatedTasksCount} field task(s) exist for this area — incorporate inspector findings into follow-up scheduling.`
            : 'Assign a Bostanlyk field inspector to establish ground truth and photo documentation.',
          'Re-evaluate once 10 m Sentinel-2 NDVI and Before/After imagery modules are integrated.',
        ],
        preventiveMeasures: [
          'Increase seasonal patrols near access corridors (4R12 Charvak–Chimgan–Burchmulla road).',
          'Maintain firebreaks in dry grass zones ahead of peak summer fire risk.',
        ],
        verificationPriorities: [
          'Confirm on site that the historical Hansen record represents actual canopy change rather than topographic shadow.',
        ],
      },
      environmentalDevelopment: {
        expansionOpportunity: `If confirmed suitable by field ecologists, restoring ${vf.areaHa.toFixed(4)} ha supports watershed protection across the Charvak–Chirchiq basin.`,
        expectedBenefits: [
          'Reduced mountain slope erosion and spring mudflow sediment load.',
          'Improved habitat connectivity for native Western Tien Shan flora.',
        ],
        actionPlan: {
          shortTerm: ['0–3 months: Conduct field inspection, slope/soil survey, and hydrological check.'],
          mediumTerm: ['3–12 months: Source certified local nursery seedlings and execute seasonal planting on verified sub-plots.'],
          longTerm: ['1–3 years: Deliver summer irrigation, grazing protection, and annual survival audits.'],
        },
      },
      honestyCaveats: [
        'Generated by EcoLens deterministic rule-based fallback because Gemini AI was unavailable or unconfigured.',
        'Historical Hansen GFC v1.13 (~30 m) observations are not proof of recent deforestation or planting suitability.',
        `Estimated budget (${budget.totalBudgetUzs.toLocaleString()} UZS) uses editable benchmark unit prices and requires local tender validation.`,
      ],
    },
  };
}

export function buildRuleBasedChatFallback(
  question: string,
  bundle: DeterministicAdvisorBundle,
  reason?: string
): string {
  const { verifiedFacts: vf, waterAndLand: wl, planting, budget, language } = bundle;
  const q = question.toLowerCase();
  const closestWater = wl.nearestWaterSources[0];

  if (language === 'uz') {
    const prefix = reason
      ? `[Qoidaga asoslangan javob — Gemini mavjud emas: ${reason}]\n\n`
      : '[Qoidaga asoslangan javob]\n\n';
    if (q.includes('suv') || q.includes('sug') || q.includes('water')) {
      return `${prefix}${vf.targetId} (${vf.coordinatesFormatted}) uchun eng yaqin tayanch suv ob’ekti: ${closestWater?.name} (~${closestWater?.distanceKm} km). ${wl.waterCaveat}`;
    }
    if (q.includes('narx') || q.includes('byudjet') || q.includes('xarajat') || q.includes('pul') || q.includes('uzs')) {
      return `${prefix}${planting.effectiveAreaHa.toFixed(4)} ga va ${planting.totalSeedlings.toLocaleString()} dona ko‘chat uchun tahrirlanadigan tayanch byudjet: ${budget.totalBudgetUzs.toLocaleString()} UZS (${budget.costPerHectareUzs.toLocaleString()} UZS/ga). Haqiqiy smeta uchun mahalliy ko‘chatxona narxlarini kiriting.`;
    }
    return `${prefix}Tasdiqlangan ma’lumot: ${vf.targetId}, maydoni ${vf.areaHa.toFixed(4)} ga, Bo‘stonliq tumani (${vf.coordinatesFormatted}). Hisoblangan ko‘chat soni: ${planting.totalSeedlings.toLocaleString()} dona (${planting.spacingMetersLabel}). Muhim eslatma: tuproq, nishablik (DEM) va mahalliy buloqlar ma’lumotlari mavjud emas — ekishdan oldin joyida tekshiruv talab etiladi.`;
  }

  if (language === 'ru') {
    const prefix = reason
      ? `[Детерминированный ответ — Gemini недоступен: ${reason}]\n\n`
      : '[Детерминированный ответ]\n\n';
    if (q.includes('вод') || q.includes('полив')) {
      return `${prefix}Для ${vf.targetId} (${vf.coordinatesFormatted}) ближайший опорный водный объект: ${closestWater?.name} (~${closestWater?.distanceKm} км). ${wl.waterCaveat}`;
    }
    if (q.includes('бюдж') || q.includes('стоим') || q.includes('цен') || q.includes('uzs')) {
      return `${prefix}Расчётный бюджет для ${planting.effectiveAreaHa.toFixed(4)} га и ${planting.totalSeedlings.toLocaleString()} саженцев: ${budget.totalBudgetUzs.toLocaleString()} UZS (${budget.costPerHectareUzs.toLocaleString()} UZS/га). Вы можете изменить базовые ставки прямо в калькуляторе.`;
    }
    return `${prefix}Проверенные факты: ${vf.targetId}, площадь ${vf.areaHa.toFixed(4)} га, Бостанлык (${vf.coordinatesFormatted}). Расчёт: ${planting.totalSeedlings.toLocaleString()} саженцев (${planting.spacingMetersLabel}). Данные по почве и уклону отсутствуют — перед посадкой нужна полевая проверка.`;
  }

  const prefix = reason
    ? `[Rule-Based Fallback — Gemini unavailable: ${reason}]\n\n`
    : '[Rule-Based Fallback]\n\n';
  if (q.includes('water') || q.includes('irrigat')) {
    return `${prefix}For ${vf.targetId} (${vf.coordinatesFormatted}), the closest mapped reference water body is ${closestWater?.name} (~${closestWater?.distanceKm} km). ${wl.waterCaveat}`;
  }
  if (q.includes('cost') || q.includes('budget') || q.includes('price') || q.includes('uzs')) {
    return `${prefix}Programmatic estimate for ${planting.effectiveAreaHa.toFixed(4)} ha and ${planting.totalSeedlings.toLocaleString()} seedlings: ${budget.totalBudgetUzs.toLocaleString()} UZS (${budget.costPerHectareUzs.toLocaleString()} UZS/ha). Adjust unit prices in the calculator to match local nursery quotes.`;
  }
  return `${prefix}Verified facts: ${vf.targetId}, ${vf.areaHa.toFixed(4)} ha in Bostanlyk (${vf.coordinatesFormatted}). Calculated requirement: ${planting.totalSeedlings.toLocaleString()} seedlings at ${planting.spacingMetersLabel}. Soil profile, DEM slope, and local springs are unavailable and require field verification before planting.`;
}
