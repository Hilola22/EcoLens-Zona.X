/**
 * ForestGuard AI — Google Earth Engine Pipeline (Uzspace Hackathon 2026)
 * Single Pilot Region: Bostanlyk District, Tashkent Region, Uzbekistan (Bo'stonliq tumani — Pilot hudud)
 * Platform: https://code.earthengine.google.com/
 *
 * Official Datasets Used:
 * 1. Sentinel-2 Surface Reflectance: COPERNICUS/S2_SR_HARMONIZED (10 m)
 * 2. Dynamic World Land Cover:     GOOGLE/DYNAMICWORLD/V1 (10 m)
 * 3. Cloud Score+ Masking:         GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED
 * 4. Copernicus DEM 30m:           COPERNICUS/DEM/GLO30 (terrain & solar illumination shadow suppression)
 *    (Consistent historical fallback if 2018 S2 scenes < minScenesRequired: LANDSAT/LC08/C02/T1_L2 at 30 m)
 *
 * Methodology:
 * 1. Identify baseline forest areas using Dynamic World (trees class / probability).
 * 2. Remove clouds, snow, and cloud shadows using Cloud Score+ (cs_cdf) & S2 SCL snow/shadow classes.
 * 3. Reduce terrain-shadow errors using Copernicus DEM GLO30 and solar zenith/azimuth illumination.
 * 4. Compute NDVI = (B8 - B4) / (B8 + B4).
 * 5. Compare before-and-after vegetation conditions across selected period.
 * 6. Verify persistent changes using multiple valid observations (>= minValidObsPerPixel).
 * 7. Group connected affected pixels into candidate polygons.
 * 8. Filter patches >= 0.1 ha and compute affected area in hectares.
 *
 * Note: Candidate detections require field/visual verification. No detection accuracy is guaranteed.
 */

// ---------------------------------------------------------------------------
// 1. CONFIGURATION & PILOT BOUNDARY (BOSTANLYK DISTRICT ONLY)
// ---------------------------------------------------------------------------
var CONFIG = {
  // Supported comparison modes: '2018_2025' | '30d' | '15d' | 'custom'
  periodKey: '2018_2025',
  customBeforeStart: '2024-07-01',
  customBeforeEnd: '2024-08-31',
  customAfterStart: '2025-07-01',
  customAfterEnd: '2025-08-31',

  // Detection parameters (configurable)
  ndviLossThreshold: 0.20,      // Initial threshold: NDVI_before - NDVI_after >= 0.20
  minMappingUnitHa: 0.1,        // Target patches >= 0.1 ha (1,000 sq m)
  cloudScorePlusThreshold: 0.60,// GOOGLE/CLOUD_SCORE_PLUS cs_cdf minimum quality
  minIlluminationScore: 0.25,   // Suppress steep terrain cast shadows via DEM + sun geometry
  minValidObsPerPixel: 2,       // Persistence verification: require >= 2 valid observations
  minScenesFor2018S2: 3,        // Minimum scenes before falling back to Landsat C2 L2 (30 m)
  dynamicWorldTreeProbMin: 0.35,// Baseline forest mask threshold from Dynamic World
  maxCloudScenePct: 45
};

// Bostanlyk District administrative pilot geometry (replace with official cadastral Asset if available)
var aoi = ee.Geometry.Polygon([
  [
    [69.63, 41.53],
    [69.75, 41.48],
    [69.92, 41.44],
    [70.18, 41.47],
    [70.48, 41.58],
    [70.72, 41.78],
    [70.98, 41.96],
    [71.15, 42.18],
    [70.78, 42.26],
    [70.25, 42.19],
    [69.85, 41.95],
    [69.67, 41.72],
    [69.63, 41.53]
  ]
]);

// ---------------------------------------------------------------------------
// 2. NON-OVERLAPPING COMPARISON WINDOWS & SEASONALITY CHECK
// ---------------------------------------------------------------------------
var nowDate = ee.Date(Date.now());
var beforeStart, beforeEnd, afterStart, afterEnd, periodLabel;

if (CONFIG.periodKey === '2018_2025') {
  // July-August summer composites for consistent peak-leaf phenology
  beforeStart = ee.Date('2018-07-01');
  beforeEnd   = ee.Date('2018-08-31');
  afterStart  = ee.Date('2025-07-01');
  afterEnd    = ee.Date('2025-08-31');
  periodLabel = '2018-2025 (July-August composites)';
} else if (CONFIG.periodKey === '30d') {
  // Non-overlapping 30-day windows
  afterEnd    = nowDate;
  afterStart  = nowDate.advance(-30, 'day');
  beforeEnd   = afterStart.advance(-1, 'day');
  beforeStart = beforeEnd.advance(-30, 'day');
  periodLabel = 'Last 30 days (non-overlapping)';
} else if (CONFIG.periodKey === '15d') {
  // Non-overlapping 15-day windows
  afterEnd    = nowDate;
  afterStart  = nowDate.advance(-15, 'day');
  beforeEnd   = afterStart.advance(-1, 'day');
  beforeStart = beforeEnd.advance(-15, 'day');
  periodLabel = 'Last 15 days (non-overlapping)';
} else {
  beforeStart = ee.Date(CONFIG.customBeforeStart);
  beforeEnd   = ee.Date(CONFIG.customBeforeEnd);
  afterStart  = ee.Date(CONFIG.customAfterStart);
  afterEnd    = ee.Date(CONFIG.customAfterEnd);
  periodLabel = 'Custom (' + CONFIG.customBeforeStart + ' vs ' + CONFIG.customAfterStart + ')';
}

// Seasonality notice for recent monitoring outside peak leaf-on (May-September)
var afterMonth = afterStart.get('month');
var isDormantSeason = afterMonth.lt(5).or(afterMonth.gt(9));

// ---------------------------------------------------------------------------
// 3. COPERNICUS DEM TERRAIN-SHADOW CORRECTION
// ---------------------------------------------------------------------------
var dem = ee.ImageCollection('COPERNICUS/DEM/GLO30').select('DEM').mosaic().clip(aoi);
var terrain = ee.Terrain.products(dem);
var slopeDeg = terrain.select('slope').rename('slope_deg');
var slopeRad = terrain.select('slope').multiply(Math.PI).divide(180);
var aspectRad = terrain.select('aspect').multiply(Math.PI).divide(180);

function computeIlluminationMask(s2Image) {
  var zenithDeg = ee.Number(s2Image.get('MEAN_SOLAR_ZENITH_ANGLE'));
  var azimuthDeg = ee.Number(s2Image.get('MEAN_SOLAR_AZIMUTH_ANGLE'));
  var zenithRad = zenithDeg.multiply(Math.PI).divide(180);
  var azimuthRad = azimuthDeg.multiply(Math.PI).divide(180);

  // Local solar incidence cosine: cos(i) = cos(Z)*cos(S) + sin(Z)*sin(S)*cos(A_sun - A_terrain)
  var cosI = slopeRad.cos().multiply(zenithRad.cos())
    .add(
      slopeRad.sin().multiply(zenithRad.sin())
        .multiply(azimuthRad.subtract(aspectRad).cos())
    );
  return cosI.gte(CONFIG.minIlluminationScore);
}

// ---------------------------------------------------------------------------
// 4. CLOUD SCORE+, SNOW/CLOUD SHADOW MASKING & S2 / LANDSAT AVAILABILITY CHECK
// ---------------------------------------------------------------------------
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED');
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');

function prepareS2Collection(startDate, endDate) {
  return s2
    .filterBounds(aoi)
    .filterDate(startDate, endDate)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', CONFIG.maxCloudScenePct))
    .linkCollection(csPlus, ['cs_cdf'])
    .map(function(img) {
      var scl = img.select('SCL');
      // Remove cloud shadow (3), clouds (8, 9, 10), snow/ice (11)
      var clearScl = scl.neq(3).and(scl.neq(8)).and(scl.neq(9)).and(scl.neq(10)).and(scl.neq(11));
      var clearCs = img.select('cs_cdf').gte(CONFIG.cloudScorePlusThreshold);
      var litMask = computeIlluminationMask(img);
      var scaled = img.select(['B4', 'B8', 'B11', 'B12']).divide(10000);
      var ndvi = scaled.normalizedDifference(['B8', 'B4']).rename('NDVI');
      var nbr  = scaled.normalizedDifference(['B8', 'B12']).rename('NBR');
      var ndbi = scaled.normalizedDifference(['B11', 'B8']).rename('NDBI');
      return scaled.addBands([ndvi, nbr, ndbi])
        .updateMask(clearScl.and(clearCs).and(litMask))
        .copyProperties(img, ['system:time_start']);
    });
}

// Consistent Landsat-8/9 C2 L2 fallback (30m) if 2018 S2 availability is insufficient
function prepareLandsatCollection(startDate, endDate) {
  return ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterBounds(aoi)
    .filterDate(startDate, endDate)
    .filter(ee.Filter.lt('CLOUD_COVER', CONFIG.maxCloudScenePct))
    .map(function(img) {
      var qa = img.select('QA_PIXEL');
      var clear = qa.bitwiseAnd(1 << 3).eq(0)  // cloud
        .and(qa.bitwiseAnd(1 << 4).eq(0))      // cloud shadow
        .and(qa.bitwiseAnd(1 << 5).eq(0));     // snow
      var sr = img.select(['SR_B4', 'SR_B5', 'SR_B6', 'SR_B7'])
        .multiply(0.0000275).add(-0.2)
        .rename(['B4', 'B8', 'B11', 'B12']);
      var ndvi = sr.normalizedDifference(['B8', 'B4']).rename('NDVI');
      var nbr  = sr.normalizedDifference(['B8', 'B12']).rename('NBR');
      var ndbi = sr.normalizedDifference(['B11', 'B8']).rename('NDBI');
      return sr.addBands([ndvi, nbr, ndbi])
        .updateMask(clear)
        .copyProperties(img, ['system:time_start']);
    });
}

var s2BeforeRaw = prepareS2Collection(beforeStart, beforeEnd);
var s2AfterRaw  = prepareS2Collection(afterStart, afterEnd);

var s2BeforeCount = s2BeforeRaw.size();
var s2AfterCount  = s2AfterRaw.size();

// Check 2018 Sentinel-2 availability; if insufficient, use Landsat C2 L2 (30m) for BOTH periods
var useLandsatFallback = ee.Algorithms.If(
  ee.String(CONFIG.periodKey).equals('2018_2025').and(s2BeforeCount.lt(CONFIG.minScenesFor2018S2)),
  true,
  false
);

var activeDatasetName = ee.Algorithms.If(
  useLandsatFallback,
  'LANDSAT/LC08/C02/T1_L2 (Fallback for 2018 consistency) + GOOGLE/DYNAMICWORLD/V1 + COPERNICUS/DEM/GLO30',
  'COPERNICUS/S2_SR_HARMONIZED + GOOGLE/DYNAMICWORLD/V1 + GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED + COPERNICUS/DEM/GLO30'
);
var activeResolutionMeters = ee.Number(ee.Algorithms.If(useLandsatFallback, 30, 10));

var colBefore = ee.ImageCollection(ee.Algorithms.If(
  useLandsatFallback,
  prepareLandsatCollection(beforeStart, beforeEnd),
  s2BeforeRaw
));
var colAfter = ee.ImageCollection(ee.Algorithms.If(
  useLandsatFallback,
  prepareLandsatCollection(afterStart, afterEnd),
  s2AfterRaw
));

// Multi-observation persistence counts
var validBeforeCountImg = colBefore.select('NDVI').count().rename('valid_before');
var validAfterCountImg  = colAfter.select('NDVI').count().rename('valid_after');
var persistentValidMask = validBeforeCountImg.gte(CONFIG.minValidObsPerPixel)
  .and(validAfterCountImg.gte(CONFIG.minValidObsPerPixel));

var compBefore = colBefore.median().clip(aoi);
var compAfter  = colAfter.median().clip(aoi);

// ---------------------------------------------------------------------------
// 5. BASELINE FOREST AREA (GOOGLE/DYNAMICWORLD/V1)
// ---------------------------------------------------------------------------
var dwCollection = ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1')
  .filterBounds(aoi)
  .filterDate(
    ee.Algorithms.If(ee.String(CONFIG.periodKey).equals('2018_2025'), '2018-06-01', beforeStart.advance(-365, 'day')),
    afterEnd
  );

// Use Dynamic World trees probability & modal label == 1 (Trees)
var dwTreesProb = dwCollection.select('trees').mean().clip(aoi);
var dwModalLabel = dwCollection.select('label').mode().clip(aoi);
var baselineForestMask = dwModalLabel.eq(1)
  .or(dwTreesProb.gte(CONFIG.dynamicWorldTreeProbMin))
  .and(compBefore.select('NDVI').gte(0.35));

// Compute baseline forest area (ha) inside Bostanlyk District
var pixelAreaHa = ee.Image.pixelArea().divide(10000);
var baselineForestAreaStats = baselineForestMask.selfMask().multiply(pixelAreaHa).reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: aoi,
  scale: 30,
  maxPixels: 1e9
});

// Insufficient data mask (baseline forest pixels lacking >=2 valid observations in either window)
var insufficientDataMask = baselineForestMask.and(persistentValidMask.not()).selfMask();

// ---------------------------------------------------------------------------
// 6. PERSISTENT VEGETATION LOSS & POLYGON GROUPING (>= 0.1 HA)
// ---------------------------------------------------------------------------
var ndviLoss   = compBefore.select('NDVI').subtract(compAfter.select('NDVI')).rename('NDVI_loss');
var dnbr       = compBefore.select('NBR').subtract(compAfter.select('NBR')).rename('dNBR');
var ndbiChange = compAfter.select('NDBI').subtract(compBefore.select('NDBI')).rename('NDBI_change');

// Candidate loss requires: inside Dynamic World forest, persistent valid observations, NDVI drop >= 0.20
var rawCandidateLoss = ndviLoss.gte(CONFIG.ndviLossThreshold)
  .and(baselineForestMask)
  .and(persistentValidMask)
  .selfMask();

// Connected pixel filtering based on active spatial resolution (10 pixels at 10m, or 2 pixels at 30m)
var minConnectedPixels = ee.Number(ee.Algorithms.If(useLandsatFallback, 2, 10));
var connectedCount = rawCandidateLoss.connectedPixelCount(128, true);
var denoisedLoss = rawCandidateLoss.updateMask(connectedCount.gte(minConnectedPixels));

var vectors = denoisedLoss.reduceToVectors({
  geometry: aoi,
  scale: activeResolutionMeters,
  geometryType: 'polygon',
  eightConnected: true,
  maxPixels: 1e9
});

var enrichedPatches = vectors.map(function(feat) {
  var geom = feat.geometry();
  var areaHa = geom.area(1).divide(10000);

  var stats = compBefore.select('NDVI').rename('ndvi_before')
    .addBands(compAfter.select('NDVI').rename('ndvi_after'))
    .addBands(dnbr.rename('dnbr'))
    .addBands(ndbiChange.rename('ndbi_change'))
    .addBands(slopeDeg)
    .reduceRegion({
      reducer: ee.Reducer.mean(),
      geometry: geom,
      scale: activeResolutionMeters,
      maxPixels: 1e6
    });

  var ndviB = ee.Number(stats.get('ndvi_before'));
  var ndviA = ee.Number(stats.get('ndvi_after'));

  return feat.set({
    'district': 'Bostanlyk District',
    'region_id': 'bostanlyk',
    'area_ha': areaHa,
    'detection_start': beforeStart.format('YYYY-MM-dd'),
    'detection_end': afterEnd.format('YYYY-MM-dd'),
    'loss_year': null,
    'ndvi_before': ndviB,
    'ndvi_after': ndviA,
    'ndvi_change': ndviA.subtract(ndviB),
    'dnbr': stats.get('dnbr'),
    'ndbi_change': stats.get('ndbi_change'),
    'slope_deg': stats.get('slope_deg'),
    'data_source': activeDatasetName
  });
}).filter(ee.Filter.gte('area_ha', CONFIG.minMappingUnitHa));

// ---------------------------------------------------------------------------
// 7. METADATA SUMMARY & EXPORTS FOR FORESTGUARD AI
// ---------------------------------------------------------------------------
var validTotalImages = colBefore.size().add(colAfter.size());
var patchCount = enrichedPatches.size();

var metadataSummary = ee.Dictionary({
  'periodKey': CONFIG.periodKey,
  'periodLabel': periodLabel,
  'district': 'Bostanlyk District',
  'datasetName': activeDatasetName,
  'spatialResolution': ee.String(activeResolutionMeters.format('%d')).cat(' m'),
  'observationDates': beforeStart.format('YYYY-MM-dd').cat('..').cat(beforeEnd.format('YYYY-MM-dd'))
    .cat(' vs ').cat(afterStart.format('YYYY-MM-dd')).cat('..').cat(afterEnd.format('YYYY-MM-dd')),
  'validImageCount': validTotalImages,
  'baselineForestAreaHa': baselineForestAreaStats.get('trees'),
  'ndviThreshold': CONFIG.ndviLossThreshold,
  'seasonalityDormantWarning': isDormantSeason,
  'candidatePatchCount': patchCount,
  'analysisStatus': ee.Algorithms.If(
    validTotalImages.lt(CONFIG.minValidObsPerPixel),
    'insufficient_data',
    ee.Algorithms.If(patchCount.gt(0), 'candidate_loss_detected', 'completed_zero_loss')
  )
});

print('ForestGuard AI — Bostanlyk Analysis Metadata (Import into Forest Monitoring Page):', metadataSummary);
print('Candidate Patches Count (>= 0.1 ha):', patchCount);

Export.table.toDrive({
  collection: enrichedPatches,
  description: 'ForestGuard_Bostanlyk_' + CONFIG.periodKey + '_Loss_GeoJSON',
  folder: 'ForestGuard_Exports',
  fileFormat: 'GeoJSON'
});

Export.table.toDrive({
  collection: ee.FeatureCollection([ee.Feature(null, metadataSummary)]),
  description: 'ForestGuard_Bostanlyk_' + CONFIG.periodKey + '_Metadata',
  folder: 'ForestGuard_Exports',
  fileFormat: 'GeoJSON'
});

Export.image.toDrive({
  image: baselineForestMask.toByte(),
  description: 'ForestGuard_Bostanlyk_DynamicWorld_ForestMask',
  folder: 'ForestGuard_Exports',
  region: aoi,
  scale: activeResolutionMeters,
  maxPixels: 1e9,
  fileFormat: 'GeoTIFF'
});

Export.image.toDrive({
  image: ndviLoss.toFloat(),
  description: 'ForestGuard_Bostanlyk_' + CONFIG.periodKey + '_NDVI_Loss',
  folder: 'ForestGuard_Exports',
  region: aoi,
  scale: activeResolutionMeters,
  maxPixels: 1e9,
  fileFormat: 'GeoTIFF'
});

// Map Visualization inside Google Earth Engine
Map.centerObject(aoi, 10);
Map.addLayer(aoi, {color: '#64748B'}, 'Bostanlyk Pilot Boundary');
Map.addLayer(baselineForestMask.selfMask(), {palette: ['#287A4B']}, 'Dynamic World Forest Mask');
Map.addLayer(insufficientDataMask, {palette: ['#94A3B8']}, 'Insufficient Valid Observations');
Map.addLayer(denoisedLoss, {palette: ['#DC2626']}, 'Candidate Forest Loss (NDVI drop >= 0.20)');
