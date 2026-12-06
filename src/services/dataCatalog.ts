import {
  DataMode,
  DataSourceRecord,
  DeliverableItem,
  ForestIncidentFeature,
  HistoricalImageryEntry,
  ImportedGeoTiffRecord,
  ValidationPoint,
} from '../types/forest';

export function buildDataSourcesCatalog(params: {
  mode: DataMode;
  hasRealGeoJson: boolean;
  geotiffs: ImportedGeoTiffRecord[];
  lastImportDate: string | null;
}): DataSourceRecord[] {
  const { mode, hasRealGeoJson, geotiffs, lastImportDate } = params;
  const hasRaster = geotiffs.length > 0;

  return [
    {
      id: 'sentinel2-l2a',
      name: 'Sentinel-2 Level-2A (Surface Reflectance)',
      spatialResolution: '10 m (B4 Red, B8 NIR) / 20 m (B11, B12 SWIR)',
      timePeriod: '2018–2025 (July–August summer composites)',
      source: 'Copernicus / European Space Agency (via Google Earth Engine)',
      importStatus: hasRealGeoJson ? 'imported' : mode === 'demo' ? 'demo_fixture' : 'not_imported',
      lastImportedDate: hasRealGeoJson ? lastImportDate : null,
      limitations:
        'Mountain cloud shadows and steep terrain illumination differences require SCL masking and topographic caution.',
    },
    {
      id: 'landsat-c2-l2',
      name: 'Landsat Collection 2 Level-2',
      spatialResolution: '30 m',
      timePeriod: '2018–2025',
      source: 'USGS / NASA',
      importStatus: 'not_imported',
      lastImportedDate: null,
      limitations: 'Coarser 30m pixel size limits small-patch (<0.3 ha) detection compared to Sentinel-2.',
    },
    {
      id: 'hansen-gfc',
      name: 'Hansen Global Forest Change (v1.11)',
      spatialResolution: '30 m',
      timePeriod: '2000–2023/2024',
      source: 'University of Maryland / Global Forest Watch',
      importStatus: mode === 'demo' ? 'demo_fixture' : 'not_imported',
      lastImportedDate: null,
      limitations:
        'Global tree-cover definition (>5m canopy) may under-detect sparse arid juniper (Archa) woodlands in Uzbekistan.',
    },
    {
      id: 'dynamic-world',
      name: 'Dynamic World V1',
      spatialResolution: '10 m',
      timePeriod: '2018–2025',
      source: 'Google / World Resources Institute',
      importStatus: mode === 'demo' ? 'demo_fixture' : 'not_imported',
      lastImportedDate: null,
      limitations:
        'Near-real-time land cover probabilities can confuse dry late-summer shrubland with bare ground.',
    },
    {
      id: 'esa-worldcover',
      name: 'ESA WorldCover (10m)',
      spatialResolution: '10 m',
      timePeriod: '2020 / 2021',
      source: 'European Space Agency',
      importStatus: hasRaster ? 'imported' : 'not_imported',
      lastImportedDate: hasRaster ? geotiffs[0].importedAt : null,
      limitations: 'Static baseline reference years; does not provide annual loss dates after 2021.',
    },
    {
      id: 'nasa-firms',
      name: 'NASA FIRMS Active Fire / Thermal Anomalies',
      spatialResolution: '375 m (VIIRS) / 1 km (MODIS)',
      timePeriod: '2018–2025',
      source: 'NASA LANCE FIRMS',
      importStatus: mode === 'demo' ? 'demo_fixture' : 'not_imported',
      lastImportedDate: null,
      limitations:
        'Coarse thermal footprint cannot confirm small understory burns; absence of FIRMS does not rule out fire.',
    },
    {
      id: 'copernicus-dem',
      name: 'Copernicus DEM (GLO-30)',
      spatialResolution: '30 m',
      timePeriod: 'Static elevation & slope model',
      source: 'European Space Agency / Copernicus',
      importStatus: hasRealGeoJson || mode === 'demo' ? 'demo_fixture' : 'not_imported',
      lastImportedDate: null,
      limitations: '30m slope smoothing may underestimate localized cliff or gully gradients.',
    },
    {
      id: 'sentinel1-sar',
      name: 'Sentinel-1 SAR (C-Band Backscatter)',
      spatialResolution: '10 m',
      timePeriod: '2018–2025',
      source: 'Copernicus / ESA',
      importStatus: 'not_imported',
      lastImportedDate: null,
      limitations:
        'Steep Tien Shan / Turkestan Range topography introduces radar foreshortening and layover artifacts.',
    },
    {
      id: 'osm-reference',
      name: 'OpenStreetMap Roads & Waterways',
      spatialResolution: 'Vector basemap & features',
      timePeriod: 'Current reference',
      source: 'OpenStreetMap Contributors',
      importStatus: 'configured_tiles',
      lastImportedDate: null,
      limitations: 'Unpaved forestry and logging tracks in remote valleys may be unmapped.',
    },
    {
      id: 'official-boundaries',
      name: 'Administrative & Protected Area Boundaries',
      spatialResolution: 'District / Reserve Polygons',
      timePeriod: 'Current reference',
      source: 'Uzbekistan Cadastre / Ministry of Ecology (Reference schematic)',
      importStatus: 'configured_tiles',
      lastImportedDate: null,
      limitations:
        'Demo boundary polygons are schematic extents; import official shapefile/GeoJSON boundaries for legal enforcement.',
    },
  ];
}

export function buildHackathonDeliverables(params: {
  mode: DataMode;
  realIncidents: ForestIncidentFeature[];
  geotiffs: ImportedGeoTiffRecord[];
  validationPoints: ValidationPoint[];
  historicalImagery: HistoricalImageryEntry[];
}): DeliverableItem[] {
  const { mode, realIncidents, geotiffs, validationPoints, historicalImagery } = params;
  const realCount = realIncidents.length;
  const hasRealForestCoverTiff = geotiffs.some(
    (g) => g.layerType === 'forest_cover_2018' || g.layerType === 'tree_cover_raster'
  );
  const hasRealLossTiff = geotiffs.some((g) => g.layerType === 'ndvi_diff');
  const realValidatedCount = validationPoints.filter((v) => !v.isDemo).length;
  const hasRealBeforeAfter = historicalImagery.some((h) => !h.isSyntheticDemo);

  return [
    {
      id: 1,
      title: 'Forest / Non-Forest Baseline Map',
      description: 'Baseline canopy mask for Bostanlyk District (2018) distinguishing tree cover.',
      status: hasRealForestCoverTiff ? 'completed' : 'data_required',
      requirementNote: hasRealForestCoverTiff
        ? 'Real GeoTIFF forest mask imported.'
        : 'Requires imported Sentinel-2 / ESA WorldCover baseline GeoTIFF from GEE.',
    },
    {
      id: 2,
      title: '2018 vs 2025 NDVI Forest Loss Map',
      description: 'July–August NDVI difference layer showing candidate vegetation reduction.',
      status: hasRealLossTiff ? 'completed' : realCount > 0 ? 'in_progress' : 'data_required',
      requirementNote: hasRealLossTiff
        ? 'NDVI loss GeoTIFF imported.'
        : 'GEE script provided; import exported NDVI_diff GeoTIFF or GeoJSON.',
    },
    {
      id: 3,
      title: 'Raster Tree-Cover GeoTIFF Output',
      description: 'Downloadable georeferenced GeoTIFF raster produced by Earth Engine.',
      status: geotiffs.length > 0 ? 'completed' : 'data_required',
      requirementNote:
        geotiffs.length > 0
          ? `${geotiffs.length} GeoTIFF file(s) staged for download.`
          : 'No real GeoTIFF uploaded yet (never fabricated from JSON/PNG).',
    },
    {
      id: 4,
      title: 'Vector Forest Loss GeoJSON',
      description: 'Connected patch polygons (>=0.1 ha MMU) with area and spectral attributes.',
      status: realCount > 0 ? 'completed' : mode === 'demo' ? 'in_progress' : 'data_required',
      requirementNote:
        realCount > 0
          ? `${realCount} real GeoJSON incident polygon(s) loaded.`
          : 'Currently displaying synthetic Demo GeoJSON; import real GEE GeoJSON in Settings.',
    },
    {
      id: 5,
      title: 'Annual & Administrative-Unit Summary Tables',
      description: 'District and annual hectare loss aggregations with CSV export.',
      status: realCount > 0 ? 'completed' : 'in_progress',
      requirementNote:
        realCount > 0
          ? 'Dynamic tables & CSV exports active on real dataset.'
          : 'Aggregation engine & CSV export built; awaiting real GeoJSON dataset.',
    },
    {
      id: 6,
      title: 'Interactive Map with Period Selection & Polygon Export',
      description: 'GIS workspace with 2018–2025 timeline, layer controls, and GeoJSON export.',
      status: realCount > 0 && hasRealBeforeAfter ? 'completed' : 'in_progress',
      requirementNote: 'Interactive GIS workspace & polygon GeoJSON export operational.',
    },
    {
      id: 7,
      title: 'Accuracy Report (>=50 Manually Validated Points)',
      description: 'Confusion matrix, Precision, Recall, F1-score, and Hansen comparison.',
      status:
        realValidatedCount >= 50
          ? 'completed'
          : realValidatedCount > 0
            ? 'in_progress'
            : 'data_required',
      requirementNote:
        realValidatedCount >= 50
          ? `${realValidatedCount} independent reference points validated.`
          : `${realValidatedCount}/50 real reference points validated (target incomplete).`,
    },
    {
      id: 8,
      title: 'Reproducible Methodology & Documentation',
      description: 'Earth Engine scripts, scoring equations, limitations, and project README.',
      status: 'completed',
      requirementNote: 'Included in /gee-processing and /README.md.',
    },
  ];
}
