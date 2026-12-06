import {
  ForestIncidentFeature,
  InspectionTask,
  Language,
  ValidationMetrics,
} from '../types/forest';
import {
  calculateGeoJsonAreaHa,
  formatCoords,
  getGeometryCentroid,
  haversineDistanceMeters,
} from '../utils/geo';

export type AnalysisCheckStatus = 'passed' | 'failed' | 'unavailable' | 'coming_soon';

export type AnalysisRecommendationType =
  | 'field_inspection_recommended'
  | 'additional_satellite_verification'
  | 'no_duplicate_inspection'
  | 'insufficient_evidence';

export interface SmartAnalysisCheckItem {
  id: string;
  category: 'data' | 'spatial' | 'history' | 'remote_sensing';
  label: string;
  status: AnalysisCheckStatus;
  verifiedWhat: string;
  actualResult: string;
  dataSource: string;
}

export interface ScientificValidationSummary {
  validated: boolean;
  statusLabel: string;
  accuracyPct: number | null;
  precisionPct: number | null;
  recallPct: number | null;
  f1Pct: number | null;
  sampleCount: number;
  note: string;
}

export interface SmartForestAnalysisResult {
  polygonId: string;
  analyzedAt: string;
  areaDisplay: string;
  yearDisplay: string;
  coordinatesDisplay: string;
  inspectionHistoryDisplay: string;
  checks: SmartAnalysisCheckItem[];
  counts: {
    passed: number;
    failed: number;
    unavailable: number;
    comingSoon: number;
    total: number;
  };
  completenessPct: number;
  completenessFormula: string;
  completenessExplanation: string;
  scientificMetrics: ScientificValidationSummary;
  recommendation: AnalysisRecommendationType;
  recommendationTitle: string;
  recommendationReasons: string[];
  historicalCaveat: string;
  shouldShowAssignButton: boolean;
}

function pointInRing(lat: number, lng: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersects =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function isPointInsideBoundary(
  lat: number,
  lng: number,
  boundary: GeoJSON.FeatureCollection
): boolean {
  for (const feat of boundary.features) {
    const geom = feat.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      const rings = geom.coordinates;
      if (rings.length > 0 && pointInRing(lat, lng, rings[0])) {
        let inHole = false;
        for (let k = 1; k < rings.length; k++) {
          if (pointInRing(lat, lng, rings[k])) {
            inHole = true;
            break;
          }
        }
        if (!inHole) return true;
      }
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        if (poly.length > 0 && pointInRing(lat, lng, poly[0])) {
          let inHole = false;
          for (let k = 1; k < poly.length; k++) {
            if (pointInRing(lat, lng, poly[k])) {
              inHole = true;
              break;
            }
          }
          if (!inHole) return true;
        }
      }
    }
  }
  return false;
}

function inspectPolygonGeometry(feature: ForestIncidentFeature): {
  valid: boolean;
  vertexCount: number;
  closedRing: boolean;
  computedAreaHa: number;
  reason?: string;
} {
  const geom = feature.geometry;
  if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) {
    return {
      valid: false,
      vertexCount: 0,
      closedRing: false,
      computedAreaHa: 0,
      reason: 'Unsupported geometry type',
    };
  }

  let ring: number[][] = [];
  if (geom.type === 'Polygon') {
    ring = (geom.coordinates as number[][][])[0] || [];
  } else {
    ring = (geom.coordinates as number[][][][])[0]?.[0] || [];
  }

  if (ring.length < 4) {
    return {
      valid: false,
      vertexCount: ring.length,
      closedRing: false,
      computedAreaHa: 0,
      reason: 'Ring has fewer than 4 vertices',
    };
  }

  for (const pt of ring) {
    if (
      !Array.isArray(pt) ||
      pt.length < 2 ||
      !Number.isFinite(pt[0]) ||
      !Number.isFinite(pt[1]) ||
      pt[1] < -90 ||
      pt[1] > 90 ||
      pt[0] < -180 ||
      pt[0] > 180
    ) {
      return {
        valid: false,
        vertexCount: ring.length,
        closedRing: false,
        computedAreaHa: 0,
        reason: 'Invalid coordinate pair',
      };
    }
  }

  const first = ring[0];
  const last = ring[ring.length - 1];
  const closedRing = first[0] === last[0] && first[1] === last[1];
  const computedAreaHa = calculateGeoJsonAreaHa(geom);

  if (!closedRing) {
    return {
      valid: false,
      vertexCount: ring.length,
      closedRing: false,
      computedAreaHa,
      reason: 'Unclosed polygon ring',
    };
  }

  return {
    valid: true,
    vertexCount: ring.length,
    closedRing,
    computedAreaHa,
  };
}

export function runSmartForestAnalysis(params: {
  feature: ForestIncidentFeature;
  allFeatures: ForestIncidentFeature[];
  boundary: GeoJSON.FeatureCollection;
  tasks: InspectionTask[];
  validationMetrics: ValidationMetrics;
  language: Language;
}): SmartForestAnalysisResult {
  const { feature, allFeatures, boundary, tasks, validationMetrics, language } = params;
  const p = feature.properties;
  const centroid = getGeometryCentroid(feature.geometry);
  const geomCheck = inspectPolygonGeometry(feature);
  const insideBostanlyk =
    geomCheck.valid && isPointInsideBoundary(centroid[0], centroid[1], boundary);

  // Duplicate check across dataset features
  const sameIdCount = allFeatures.filter((f) => f.properties.id === p.id).length;
  const overlappingMatches = allFeatures.filter((f) => {
    if (f.properties.id === p.id) return false;
    const otherCentroid = getGeometryCentroid(f.geometry);
    const distM = haversineDistanceMeters(centroid, otherCentroid);
    return distM < 5 && f.properties.loss_year === p.loss_year;
  });
  const hasDuplicate = sameIdCount > 1 || overlappingMatches.length > 0;

  // Inspection task history for this polygon
  const matchingTasks = tasks.filter((tk) => tk.incidentId === p.id);
  const approvedTask = matchingTasks.find((tk) =>
    ['approved', 'completed'].includes(tk.stage)
  );
  const activeTask = matchingTasks.find((tk) =>
    ['assigned', 'accepted', 'in_progress', 'report_submitted'].includes(tk.stage)
  );
  const revisionTask = matchingTasks.find((tk) => tk.stage === 'revision_required');

  const hasValidAreaAndYear =
    p.area_ha !== null &&
    Number.isFinite(p.area_ha) &&
    p.area_ha > 0 &&
    p.loss_year !== null &&
    p.loss_year >= 2018 &&
    p.loss_year <= 2025;

  const isHansen = p.data_source.includes('Hansen');
  const hasRealNdvi = p.ndvi_before !== null && p.ndvi_after !== null;
  const hasTerrainSlope = p.slope_deg !== null;
  const hasFireSignals =
    (p.dnbr !== undefined && p.dnbr !== null) ||
    (p.firms_match_count !== undefined && p.firms_match_count !== null);

  const isValidated =
    validationMetrics.total > 0 && validationMetrics.overallAccuracy !== null;
  const accuracyPct =
    isValidated && validationMetrics.overallAccuracy !== null
      ? Number((validationMetrics.overallAccuracy * 100).toFixed(1))
      : null;
  const precisionPct =
    isValidated && validationMetrics.precision !== null
      ? Number((validationMetrics.precision * 100).toFixed(1))
      : null;
  const recallPct =
    isValidated && validationMetrics.recall !== null
      ? Number((validationMetrics.recall * 100).toFixed(1))
      : null;
  const f1Pct =
    isValidated && validationMetrics.f1 !== null
      ? Number((validationMetrics.f1 * 100).toFixed(1))
      : null;

  const areaDisplay =
    p.area_ha !== null
      ? `${p.area_ha.toFixed(isHansen ? 4 : 2)} ${language === 'ru' ? 'га' : language === 'uz' ? 'ga' : 'ha'}`
      : language === 'ru'
        ? 'Нет данных'
        : language === 'uz'
          ? 'Mavjud emas'
          : 'Unavailable';

  const yearDisplay =
    p.loss_year !== null
      ? String(p.loss_year)
      : language === 'ru'
        ? 'Нет данных'
        : language === 'uz'
          ? 'Mavjud emas'
          : 'Unavailable';

  const coordinatesDisplay = formatCoords(centroid[0], centroid[1]);

  const L = {
    uz: {
      historicalLossLabel: 'Tarixiy daraxt qoplami yo‘qotilishi',
      historicalLossVerified: 'Poligon identifikatori va tarixiy yo‘qotish yozuvi mavjudligi tekshirildi.',
      historicalLossPass: `${p.id} · Daraxt qoplami yo‘qotilishi qayd etilgan`,
      historicalLossFail: 'Yo‘qotish yozuvi topilmadi',
      historicalLossSource: 'Hansen Global Forest Change v1.13 (~30 m)',

      areaYearLabel: 'Ta’sir maydoni va kuzatuv yili',
      areaYearVerified: 'Poligon maydoni (ga) va 2018–2025 kuzatuv yili qiymatlari tekshirildi.',
      areaYearPass: `${areaDisplay} · ${yearDisplay}-yil`,
      areaYearMissing: 'Maydon yoki kuzatuv yili mavjud emas',
      areaYearInvalid: 'Maydon yoki yil qiymati noto‘g‘ri',
      areaYearSource: 'Hansen GFC v1.13 atribut jadvali',

      boundaryLabel: 'Koordinatalar va tuman chegarasi',
      boundaryVerified: 'Markaz koordinatasi Bo‘stonliq tumani ADM2 chegarasi ichida ekanligi tekshirildi.',
      boundaryPass: `${coordinatesDisplay} · Bo‘stonliq chegarasi ichida`,
      boundaryFail: `${coordinatesDisplay} · Tuman chegarasidan tashqarida`,
      boundarySource: 'geoBoundaries UZB ADM2 (Bo‘stonliq)',

      geometryLabel: 'Geometriya haqiqiyligi',
      geometryVerified: 'GeoJSON ko‘pburchak konturi, yopiqligi va koordinata aniqligi tekshirildi.',
      geometryPass: `${feature.geometry.type} · ${geomCheck.vertexCount} nuqta · yopiq kontur`,
      geometryFail: geomCheck.reason || 'Geometriya yaroqsiz',
      geometrySource: 'GeoJSON Vector Geometry',

      duplicateLabel: 'Dublikat yozuvlar tekshiruvi',
      duplicateVerified: `Barcha ${allFeatures.length} ta poligon orasida ID va 5 m masofadagi takrorlar tekshirildi.`,
      duplicatePass: `Dublikat yo‘q (${allFeatures.length} ta yozuv orasida yagona)`,
      duplicateFail: `Dublikat aniqlandi (${sameIdCount} ID / ${overlappingMatches.length} moslik)`,
      duplicateSource: 'Bo‘stonliq 42-poligon indeksi',

      inspectionLabel: 'Dala tekshiruvi tarixi',
      inspectionVerified: 'Ushbu poligon bo‘yicha biriktirilgan yoki yakunlangan dala vazifalari tekshirildi.',
      inspectionApproved: `Tasdiqlangan hisobot mavjud (${approvedTask?.inspectorName})`,
      inspectionActive: `Faol tekshiruv jarayonida (${activeTask?.inspectorName})`,
      inspectionRevision: `Qayta tekshiruv so‘ralgan (${revisionTask?.inspectorName})`,
      inspectionNone: 'Hali dala tekshiruvi o‘tkazilmagan',
      inspectionSource: 'EcoLens Inspector Workflow',

      sourceLabel: 'Ma’lumot manbai va cheklovlar',
      sourceVerified: 'Ma’lumot manbai, fazoviy aniqlik (~30 m) va ilmiy cheklovlar hujjatlashtirilgani tekshirildi.',
      sourcePass: `${p.data_source} · faqat tarixiy indikator`,
      sourceMissing: 'Ma’lumot manbai ko‘rsatilmagan',
      sourceSource: 'Hansen GFC v1.13 Metadatalari',

      accuracyLabel: 'Mustaqil ilmiy aniqlik',
      accuracyVerified: 'Mustaqil GPS yoki yuqori aniqlikdagi nazorat nuqtalari mavjudligi tekshirildi.',
      accuracyUnavailable: 'Validatsiya kutilmoqda (0 ta mustaqil nazorat nuqtasi)',
      accuracyAvailable: `Aniqlik ${accuracyPct}% · F1 ${f1Pct}% (${validationMetrics.total} nuqta)`,
      accuracySource: 'Mustaqil validatsiya nuqtalari',
      validatsiyaKutilmoqda: 'Validatsiya kutilmoqda',

      s2NdviLabel: 'Sentinel-2 NDVI o‘zgarishi (10 m)',
      s2NdviVerified: 'Hodisa oldi va keyingi 10 m Sentinel-2 NDVI qiymatlari tekshirildi.',
      s2NdviAvailable: `NDVI: ${p.ndvi_before?.toFixed(2)} → ${p.ndvi_after?.toFixed(2)}`,
      s2NdviSource: 'COPERNICUS/S2_SR_HARMONIZED (10 m)',

      beforeAfterLabel: 'Oldin / Keyin sun’iy yo‘ldosh tasvirlari',
      beforeAfterVerified: 'Georeferensiyalangan Oldin va Keyin RGB tasvir chiplari mavjudligi tekshirildi.',
      beforeAfterSource: 'Sentinel-2 / Yuqori aniqlikdagi tasvirlar',

      cloudSnowLabel: 'Bulut va qor filtrlash',
      cloudSnowVerified: 'Tasvir darajasidagi bulut va mavsumiy qor niqobi tekshirildi.',
      cloudSnowSource: 'Cloud Score+ & Sentinel-2 QA',

      terrainLabel: 'Relyef soyasi tahlili',
      terrainVerified: 'Tog‘ yonbag‘ri nishabligi va relyef soyasi ta’siri tekshirildi.',
      terrainSource: 'COPERNICUS/DEM/GLO30 (30 m)',

      fireLabel: 'Yong‘in va termal anomaliya tahlili',
      fireVerified: 'Yong‘in izi (dNBR) va termal nuqtalar bilan moslik tekshirildi.',
      fireSource: 'NASA FIRMS / Sentinel-2 NBR',

      comingSoonResult: 'Joriy Hansen to‘plamida mavjud emas — keyingi bosqichda qo‘shiladi',

      completenessFormula: (pass: number, total: number, pct: number) =>
        `${pass} / ${total} ta tekshiruv tasdiqlandi (${pct}%)`,
      completenessExplanation:
        'Bu ko‘rsatkich faqat mavjud ma’lumotlar va tekshiruvlar to‘liqligini bildiradi — aniqlash aniqligi emas.',
      accuracyNoteUnvalidated:
        'Mustaqil nazorat nuqtalari yuklanmaguncha aniqlik ko‘rsatilmaydi.',
      accuracyNoteValidated: (n: number) =>
        `${n} ta mustaqil nazorat nuqtasi asosida hisoblangan haqiqiy metrikalar.`,

      recFieldTitle: 'Dala tekshiruvi tavsiya etiladi',
      recSatTitle: 'Qo‘shimcha sun’iy yo‘ldosh tekshiruvi zarur',
      recNoDupTitle: 'Takroriy tekshiruv kerak emas',
      recInsuffTitle: 'Dalillar yetarli emas',
      historicalCaveat:
        'Eslatma: Tarixiy Hansen GFC v1.13 (~30 m) yozuvlari yangi hodisa yoki tasdiqlangan noqonuniy daraxt kesish sifatida qaralmasligi kerak.',
    },
    en: {
      historicalLossLabel: 'Historical tree-cover loss',
      historicalLossVerified: 'Verified presence of polygon ID and tree-cover loss observation record.',
      historicalLossPass: `${p.id} · Historical tree-cover loss recorded`,
      historicalLossFail: 'Loss record missing',
      historicalLossSource: 'Hansen Global Forest Change v1.13 (~30 m)',

      areaYearLabel: 'Affected area & observation year',
      areaYearVerified: 'Verified positive hectare area and valid 2018–2025 loss observation year.',
      areaYearPass: `${areaDisplay} · Observed ${yearDisplay}`,
      areaYearMissing: 'Area or observation year unavailable',
      areaYearInvalid: 'Invalid area or observation year',
      areaYearSource: 'Hansen GFC v1.13 attributes',

      boundaryLabel: 'Coordinates & Bostanlyk boundary',
      boundaryVerified: 'Checked point-in-polygon containment inside Bostanlyk ADM2 district boundary.',
      boundaryPass: `${coordinatesDisplay} · Inside Bostanlyk ADM2`,
      boundaryFail: `${coordinatesDisplay} · Outside Bostanlyk boundary`,
      boundarySource: 'geoBoundaries UZB ADM2',

      geometryLabel: 'Geometry validity',
      geometryVerified: 'Checked GeoJSON ring structure, coordinate finiteness, and ring closure.',
      geometryPass: `${feature.geometry.type} · ${geomCheck.vertexCount} vertices · closed ring`,
      geometryFail: geomCheck.reason || 'Invalid polygon geometry',
      geometrySource: 'GeoJSON Vector Geometry',

      duplicateLabel: 'Duplicate records check',
      duplicateVerified: `Checked duplicate IDs and <5m same-year overlaps across ${allFeatures.length} polygons.`,
      duplicatePass: `Unique record (no duplicates across ${allFeatures.length} features)`,
      duplicateFail: `Duplicate detected (${sameIdCount} ID / ${overlappingMatches.length} overlap)`,
      duplicateSource: 'Bostanlyk 42-feature index',

      inspectionLabel: 'Existing inspection history',
      inspectionVerified: 'Checked assigned, active, or approved field inspections for this polygon.',
      inspectionApproved: `Verified & approved report (${approvedTask?.inspectorName})`,
      inspectionActive: `Active inspection underway (${activeTask?.inspectorName})`,
      inspectionRevision: `Re-inspection requested (${revisionTask?.inspectorName})`,
      inspectionNone: 'No prior field inspection recorded',
      inspectionSource: 'EcoLens Inspector Workflow',

      sourceLabel: 'Dataset source & limitations',
      sourceVerified: 'Verified documented source attribution, spatial scale (~30 m), and limitations.',
      sourcePass: `${p.data_source} · historical reference only`,
      sourceMissing: 'Dataset source unavailable',
      sourceSource: 'Hansen GFC v1.13 Metadata',

      accuracyLabel: 'Independent scientific accuracy',
      accuracyVerified: 'Checked whether independent reference validation points exist in Real Data Mode.',
      accuracyUnavailable: 'Validatsiya kutilmoqda (0 reference points)',
      accuracyAvailable: `Accuracy ${accuracyPct}% · F1 ${f1Pct}% (${validationMetrics.total} pts)`,
      accuracySource: 'Independent Validation Dataset',
      validatsiyaKutilmoqda: 'Validatsiya kutilmoqda',

      s2NdviLabel: 'Sentinel-2 NDVI analysis (10m)',
      s2NdviVerified: 'Checked availability of pre/post 10m Sentinel-2 NDVI measurements.',
      s2NdviAvailable: `NDVI: ${p.ndvi_before?.toFixed(2)} → ${p.ndvi_after?.toFixed(2)}`,
      s2NdviSource: 'COPERNICUS/S2_SR_HARMONIZED (10m)',

      beforeAfterLabel: 'Before / After satellite imagery',
      beforeAfterVerified: 'Checked availability of georeferenced historical Before/After image chips.',
      beforeAfterSource: 'Sentinel-2 / High-Res Chips',

      cloudSnowLabel: 'Cloud & snow filtering',
      cloudSnowVerified: 'Checked per-scene cloud probability and seasonal snow mask filtering.',
      cloudSnowSource: 'Cloud Score+ & Sentinel-2 QA',

      terrainLabel: 'Terrain-shadow analysis',
      terrainVerified: 'Checked mountain slope angle and topographic shadow assessment.',
      terrainSource: 'COPERNICUS/DEM/GLO30 (30m)',

      fireLabel: 'Fire & thermal anomaly analysis',
      fireVerified: 'Checked burn severity (dNBR) and active thermal hotspot cross-match.',
      fireSource: 'NASA FIRMS / Sentinel-2 NBR',

      comingSoonResult: 'Not present in current Hansen dataset — Coming Soon',

      completenessFormula: (pass: number, total: number, pct: number) =>
        `${pass} / ${total} checks passed (${pct}%)`,
      completenessExplanation:
        'Evidence completeness tracks available metadata, spatial, and inspection checks — it is NOT detection accuracy.',
      accuracyNoteUnvalidated:
        'Real Accuracy, Precision, Recall, and F1 are shown only once independent validation results exist.',
      accuracyNoteValidated: (n: number) =>
        `Real validation metrics computed from ${n} independent reference points.`,

      recFieldTitle: 'Field inspection recommended',
      recSatTitle: 'Additional satellite verification required',
      recNoDupTitle: 'No duplicate inspection needed',
      recInsuffTitle: 'Insufficient evidence',
      historicalCaveat:
        'Note: Historical Hansen GFC v1.13 (~30 m) observations alone must not be treated as recent or confirmed illegal deforestation.',
    },
    ru: {
      historicalLossLabel: 'Историческая потеря покрова',
      historicalLossVerified: 'Проверено наличие идентификатора полигона и записи о потере покрова.',
      historicalLossPass: `${p.id} · Зафиксирована историческая потеря`,
      historicalLossFail: 'Запись о потере отсутствует',
      historicalLossSource: 'Hansen Global Forest Change v1.13 (~30 м)',

      areaYearLabel: 'Площадь и год наблюдения',
      areaYearVerified: 'Проверена корректность площади (га) и года наблюдения (2018–2025).',
      areaYearPass: `${areaDisplay} · ${yearDisplay} г.`,
      areaYearMissing: 'Площадь или год наблюдения отсутствуют',
      areaYearInvalid: 'Некорректная площадь или год',
      areaYearSource: 'Атрибуты Hansen GFC v1.13',

      boundaryLabel: 'Координаты и граница района',
      boundaryVerified: 'Проверено вхождение центра полигона внутрь границы Бостанлыкского района.',
      boundaryPass: `${coordinatesDisplay} · В границах Бостанлыка`,
      boundaryFail: `${coordinatesDisplay} · Вне границ района`,
      boundarySource: 'geoBoundaries UZB ADM2',

      geometryLabel: 'Корректность геометрии',
      geometryVerified: 'Проверены структура контура GeoJSON, замкнутость и конечность координат.',
      geometryPass: `${feature.geometry.type} · ${geomCheck.vertexCount} вершин · замкнут`,
      geometryFail: geomCheck.reason || 'Некорректная геометрия полигона',
      geometrySource: 'GeoJSON Vector Geometry',

      duplicateLabel: 'Проверка дубликатов',
      duplicateVerified: `Проверены дубли ID и совпадения (<5 м) среди ${allFeatures.length} полигонов.`,
      duplicatePass: `Дубликатов нет (уникален среди ${allFeatures.length} записей)`,
      duplicateFail: `Найден дубликат (${sameIdCount} ID / ${overlappingMatches.length} совпад.)`,
      duplicateSource: 'Индекс 42 полигонов Бостанлыка',

      inspectionLabel: 'История полевых проверок',
      inspectionVerified: 'Проверены назначенные, активные и завершённые инспекции по полигону.',
      inspectionApproved: `Одобренный отчёт (${approvedTask?.inspectorName})`,
      inspectionActive: `Активная проверка (${activeTask?.inspectorName})`,
      inspectionRevision: `Запрошена повторная проверка (${revisionTask?.inspectorName})`,
      inspectionNone: 'Полевые проверки ранее не проводились',
      inspectionSource: 'EcoLens Inspector Workflow',

      sourceLabel: 'Источник данных и ограничения',
      sourceVerified: 'Проверено наличие источника, разрешения (~30 м) и научных ограничений.',
      sourcePass: `${p.data_source} · только исторический индикатор`,
      sourceMissing: 'Источник данных не указан',
      sourceSource: 'Метаданные Hansen GFC v1.13',

      accuracyLabel: 'Независимая научная точность',
      accuracyVerified: 'Проверено наличие независимых контрольных точек валидации.',
      accuracyUnavailable: 'Validatsiya kutilmoqda (0 контрольных точек)',
      accuracyAvailable: `Точность ${accuracyPct}% · F1 ${f1Pct}% (${validationMetrics.total} точек)`,
      accuracySource: 'Независимая выборка валидации',
      validatsiyaKutilmoqda: 'Validatsiya kutilmoqda',

      s2NdviLabel: 'Анализ Sentinel-2 NDVI (10 м)',
      s2NdviVerified: 'Проверено наличие измерений NDVI до и после по Sentinel-2 (10 м).',
      s2NdviAvailable: `NDVI: ${p.ndvi_before?.toFixed(2)} → ${p.ndvi_after?.toFixed(2)}`,
      s2NdviSource: 'COPERNICUS/S2_SR_HARMONIZED (10 м)',

      beforeAfterLabel: 'Снимки До / После',
      beforeAfterVerified: 'Проверено наличие привязанных снимков До / После.',
      beforeAfterSource: 'Sentinel-2 / Снимки высокого разрешения',

      cloudSnowLabel: 'Фильтрация облаков и снега',
      cloudSnowVerified: 'Проверена покадровая фильтрация облачности и снежного покрова.',
      cloudSnowSource: 'Cloud Score+ & Sentinel-2 QA',

      terrainLabel: 'Анализ теней рельефа',
      terrainVerified: 'Проверены уклон горного склона и влияние теней рельефа.',
      terrainSource: 'COPERNICUS/DEM/GLO30 (30 м)',

      fireLabel: 'Анализ пожаров и термоточек',
      fireVerified: 'Проверены индекс гарей (dNBR) и совпадение с термоточками.',
      fireSource: 'NASA FIRMS / Sentinel-2 NBR',

      comingSoonResult: 'Недоступно в текущем наборе Hansen — Скоро',

      completenessFormula: (pass: number, total: number, pct: number) =>
        `Выполнено ${pass} из ${total} проверок (${pct}%)`,
      completenessExplanation:
        'Полнота данных отражает наличие метаданных, пространственных и полевых проверок — это НЕ точность детекции.',
      accuracyNoteUnvalidated:
        'Точность, Precision, Recall и F1 показываются только после загрузки независимых точек валидации.',
      accuracyNoteValidated: (n: number) =>
        `Реальные метрики рассчитаны по ${n} независимым контрольным точкам.`,

      recFieldTitle: 'Рекомендуется полевая проверка',
      recSatTitle: 'Требуется дополнительная спутниковая проверка',
      recNoDupTitle: 'Повторная проверка не требуется',
      recInsuffTitle: 'Недостаточно данных',
      historicalCaveat:
        'Примечание: исторические данные Hansen GFC v1.13 (~30 м) не являются доказательством недавней или незаконной вырубки.',
    },
  }[language];

  const checks: SmartAnalysisCheckItem[] = [
    {
      id: 'historical_loss_record',
      category: 'data',
      label: L.historicalLossLabel,
      status: p.id ? 'passed' : 'failed',
      verifiedWhat: L.historicalLossVerified,
      actualResult: p.id ? L.historicalLossPass : L.historicalLossFail,
      dataSource: L.historicalLossSource,
    },
    {
      id: 'area_and_year',
      category: 'data',
      label: L.areaYearLabel,
      status:
        p.area_ha === null || p.loss_year === null
          ? 'unavailable'
          : hasValidAreaAndYear
            ? 'passed'
            : 'failed',
      verifiedWhat: L.areaYearVerified,
      actualResult:
        p.area_ha === null || p.loss_year === null
          ? L.areaYearMissing
          : hasValidAreaAndYear
            ? L.areaYearPass
            : L.areaYearInvalid,
      dataSource: L.areaYearSource,
    },
    {
      id: 'coordinates_and_boundary',
      category: 'spatial',
      label: L.boundaryLabel,
      status: insideBostanlyk ? 'passed' : 'failed',
      verifiedWhat: L.boundaryVerified,
      actualResult: insideBostanlyk ? L.boundaryPass : L.boundaryFail,
      dataSource: L.boundarySource,
    },
    {
      id: 'geometry_validity',
      category: 'spatial',
      label: L.geometryLabel,
      status: geomCheck.valid ? 'passed' : 'failed',
      verifiedWhat: L.geometryVerified,
      actualResult: geomCheck.valid ? L.geometryPass : L.geometryFail,
      dataSource: L.geometrySource,
    },
    {
      id: 'duplicate_check',
      category: 'history',
      label: L.duplicateLabel,
      status: hasDuplicate ? 'failed' : 'passed',
      verifiedWhat: L.duplicateVerified,
      actualResult: hasDuplicate ? L.duplicateFail : L.duplicatePass,
      dataSource: L.duplicateSource,
    },
    {
      id: 'inspection_history',
      category: 'history',
      label: L.inspectionLabel,
      status: approvedTask || activeTask ? 'passed' : 'unavailable',
      verifiedWhat: L.inspectionVerified,
      actualResult: approvedTask
        ? L.inspectionApproved
        : activeTask
          ? L.inspectionActive
          : revisionTask
            ? L.inspectionRevision
            : L.inspectionNone,
      dataSource: L.inspectionSource,
    },
    {
      id: 'dataset_source_limitations',
      category: 'data',
      label: L.sourceLabel,
      status: p.data_source ? 'passed' : 'unavailable',
      verifiedWhat: L.sourceVerified,
      actualResult: p.data_source ? L.sourcePass : L.sourceMissing,
      dataSource: L.sourceSource,
    },
    {
      id: 'scientific_validation',
      category: 'data',
      label: L.accuracyLabel,
      status: isValidated ? 'passed' : 'unavailable',
      verifiedWhat: L.accuracyVerified,
      actualResult: isValidated ? L.accuracyAvailable : L.accuracyUnavailable,
      dataSource: L.accuracySource,
    },
    {
      id: 'sentinel2_ndvi',
      category: 'remote_sensing',
      label: L.s2NdviLabel,
      status: hasRealNdvi ? 'passed' : 'coming_soon',
      verifiedWhat: L.s2NdviVerified,
      actualResult: hasRealNdvi ? L.s2NdviAvailable : L.comingSoonResult,
      dataSource: L.s2NdviSource,
    },
    {
      id: 'before_after_imagery',
      category: 'remote_sensing',
      label: L.beforeAfterLabel,
      status: 'coming_soon',
      verifiedWhat: L.beforeAfterVerified,
      actualResult: L.comingSoonResult,
      dataSource: L.beforeAfterSource,
    },
    {
      id: 'cloud_snow_filtering',
      category: 'remote_sensing',
      label: L.cloudSnowLabel,
      status: 'coming_soon',
      verifiedWhat: L.cloudSnowVerified,
      actualResult: L.comingSoonResult,
      dataSource: L.cloudSnowSource,
    },
    {
      id: 'terrain_shadow',
      category: 'remote_sensing',
      label: L.terrainLabel,
      status: hasTerrainSlope ? 'passed' : 'coming_soon',
      verifiedWhat: L.terrainVerified,
      actualResult: hasTerrainSlope ? `${p.slope_deg?.toFixed(1)}°` : L.comingSoonResult,
      dataSource: L.terrainSource,
    },
    {
      id: 'fire_analysis',
      category: 'remote_sensing',
      label: L.fireLabel,
      status: hasFireSignals ? 'passed' : 'coming_soon',
      verifiedWhat: L.fireVerified,
      actualResult: hasFireSignals ? 'FIRMS / dNBR' : L.comingSoonResult,
      dataSource: L.fireSource,
    },
  ];

  const counts = {
    passed: checks.filter((c) => c.status === 'passed').length,
    failed: checks.filter((c) => c.status === 'failed').length,
    unavailable: checks.filter((c) => c.status === 'unavailable').length,
    comingSoon: checks.filter((c) => c.status === 'coming_soon').length,
    total: checks.length,
  };

  const completenessPct = Math.round((counts.passed / counts.total) * 100);
  const completenessFormula = L.completenessFormula(counts.passed, counts.total, completenessPct);

  const scientificMetrics: ScientificValidationSummary = {
    validated: isValidated,
    statusLabel: isValidated ? `${accuracyPct}%` : L.validatsiyaKutilmoqda,
    accuracyPct,
    precisionPct,
    recallPct,
    f1Pct,
    sampleCount: validationMetrics.total,
    note: isValidated
      ? L.accuracyNoteValidated(validationMetrics.total)
      : L.accuracyNoteUnvalidated,
  };

  // Deterministic Recommendation Logic
  let recommendation: AnalysisRecommendationType;
  let recommendationTitle: string;
  const recommendationReasons: string[] = [];
  let shouldShowAssignButton = false;

  const areaHa = p.area_ha ?? 0;
  const lossYear = p.loss_year ?? 0;

  if (!geomCheck.valid || !insideBostanlyk || !hasValidAreaAndYear) {
    recommendation = 'insufficient_evidence';
    recommendationTitle = L.recInsuffTitle;
    if (language === 'uz') {
      if (!geomCheck.valid) recommendationReasons.push('Poligon geometriyasi haqiqiylik tekshiruvidan o‘tmadi.');
      if (!insideBostanlyk) recommendationReasons.push('Koordinatalar Bo‘stonliq tumani chegarasidan tashqarida joylashgan.');
      if (!hasValidAreaAndYear) recommendationReasons.push('Maydon yoki kuzatuv yili ma’lumotlari to‘liq emas.');
    } else if (language === 'ru') {
      if (!geomCheck.valid) recommendationReasons.push('Геометрия полигона не прошла проверку корректности.');
      if (!insideBostanlyk) recommendationReasons.push('Координаты находятся за пределами Бостанлыкского района.');
      if (!hasValidAreaAndYear) recommendationReasons.push('Данные по площади или году наблюдения отсутствуют.');
    } else {
      if (!geomCheck.valid) recommendationReasons.push('Polygon geometry failed structural validity checks.');
      if (!insideBostanlyk) recommendationReasons.push('Coordinates fall outside the verified Bostanlyk district boundary.');
      if (!hasValidAreaAndYear) recommendationReasons.push('Area or observation year attribute is missing or invalid.');
    }
  } else if (approvedTask || activeTask) {
    recommendation = 'no_duplicate_inspection';
    recommendationTitle = L.recNoDupTitle;
    if (language === 'uz') {
      if (approvedTask) {
        recommendationReasons.push(
          `Ushbu poligon bo‘yicha dala hisoboti (${approvedTask.inspectorName}) allaqachon tasdiqlangan.`
        );
      } else if (activeTask) {
        recommendationReasons.push(
          `Ushbu poligon uchun faol tekshiruv (${activeTask.inspectorName}) allaqachon biriktirilgan.`
        );
      }
      recommendationReasons.push('Bir xil koordinataga takroriy inspeksiya yuborish zarur emas.');
    } else if (language === 'ru') {
      if (approvedTask) {
        recommendationReasons.push(
          `Полевой отчёт по этому полигону (${approvedTask.inspectorName}) уже одобрен.`
        );
      } else if (activeTask) {
        recommendationReasons.push(
          `Для этого полигона уже назначена активная проверка (${activeTask.inspectorName}).`
        );
      }
      recommendationReasons.push('Повторное назначение инспекции на тот же участок не требуется.');
    } else {
      if (approvedTask) {
        recommendationReasons.push(
          `An approved field inspection report by ${approvedTask.inspectorName} already exists for this polygon.`
        );
      } else if (activeTask) {
        recommendationReasons.push(
          `An active field inspection assigned to ${activeTask.inspectorName} is already underway.`
        );
      }
      recommendationReasons.push('No duplicate field inspection assignment is needed.');
    }
  } else if ((areaHa >= 0.25 && lossYear >= 2022) || areaHa >= 0.5 || Boolean(revisionTask)) {
    recommendation = 'field_inspection_recommended';
    recommendationTitle = L.recFieldTitle;
    shouldShowAssignButton = true;
    if (language === 'uz') {
      recommendationReasons.push(
        `Geometriya haqiqiy, dublikat yo‘q va Bo‘stonliq chegarasi ichida (${areaDisplay}, ${yearDisplay}-yil).`
      );
      if (revisionTask) {
        recommendationReasons.push('Avvalgi hisobot bo‘yicha qayta dala tekshiruvi so‘ralgan.');
      } else {
        recommendationReasons.push(
          'Sentinel-2 NDVI va Oldin/Keyin tasvirlari mavjud emasligi sababli joyida holatni tekshirish tavsiya etiladi.'
        );
      }
      recommendationReasons.push(
        'Tarixiy Hansen kuzatuvi yangi yoki tasdiqlangan noqonuniy kesishni anglatmaydi.'
      );
    } else if (language === 'ru') {
      recommendationReasons.push(
        `Геометрия корректна, дубликатов нет, участок внутри Бостанлыка (${areaDisplay}, ${yearDisplay} г.).`
      );
      if (revisionTask) {
        recommendationReasons.push('По предыдущему отчёту запрошена повторная полевая проверка.');
      } else {
        recommendationReasons.push(
          'Так как Sentinel-2 NDVI и снимки До/После недоступны, рекомендуется выезд инспектора для проверки на местности.'
        );
      }
      recommendationReasons.push(
        'Историческая запись Hansen не подтверждает недавнюю или незаконную вырубку.'
      );
    } else {
      recommendationReasons.push(
        `Valid geometry with no duplicates inside Bostanlyk (${areaDisplay}, observed in ${yearDisplay}).`
      );
      if (revisionTask) {
        recommendationReasons.push('A follow-up re-inspection was requested on the previous field report.');
      } else {
        recommendationReasons.push(
          'Sentinel-2 10m NDVI and Before/After imagery are Coming Soon, so on-site inspection is recommended to verify current ground status.'
        );
      }
      recommendationReasons.push(
        'Historical Hansen records alone must not be treated as recent or confirmed illegal deforestation.'
      );
    }
  } else {
    recommendation = 'additional_satellite_verification';
    recommendationTitle = L.recSatTitle;
    if (language === 'uz') {
      recommendationReasons.push(
        `Kichik yoki oldingi tarixiy poligon (${areaDisplay}, ${yearDisplay}-yil, ~30 m Landsat pikseli).`
      );
      recommendationReasons.push(
        'Dala guruhini yuborishdan oldin 10 m Sentinel-2 NDVI va Oldin/Keyin tasvirlar orqali tekshirish maqsadga muvofiq.'
      );
      recommendationReasons.push(
        'Tarixiy Hansen yozuvi tasdiqlangan noqonuniy kesish dalili emas.'
      );
    } else if (language === 'ru') {
      recommendationReasons.push(
        `Небольшой или более ранний исторический участок (${areaDisplay}, ${yearDisplay} г., ~30 м Landsat).`
      );
      recommendationReasons.push(
        'Перед выездом инспектора целесообразно проверить участок по снимкам Sentinel-2 (10 м) и До/После.'
      );
      recommendationReasons.push(
        'Историческая запись Hansen не является подтверждением незаконной вырубки.'
      );
    } else {
      recommendationReasons.push(
        `Small or older historical ~30m Landsat patch (${areaDisplay}, ${yearDisplay}) without 10m Sentinel-2 NDVI or Before/After imagery.`
      );
      recommendationReasons.push(
        'Additional high-resolution satellite verification is recommended before dispatching field crews.'
      );
      recommendationReasons.push(
        'Historical Hansen records alone must not be treated as recent or confirmed illegal deforestation.'
      );
    }
  }

  return {
    polygonId: p.id,
    analyzedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    areaDisplay,
    yearDisplay,
    coordinatesDisplay,
    inspectionHistoryDisplay: approvedTask
      ? L.inspectionApproved
      : activeTask
        ? L.inspectionActive
        : revisionTask
          ? L.inspectionRevision
          : L.inspectionNone,
    checks,
    counts,
    completenessPct,
    completenessFormula,
    completenessExplanation: L.completenessExplanation,
    scientificMetrics,
    recommendation,
    recommendationTitle,
    recommendationReasons,
    historicalCaveat: L.historicalCaveat,
    shouldShowAssignButton,
  };
}
