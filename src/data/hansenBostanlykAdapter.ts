import hansenRaw from './bostanlykHansenGfc.json';
import { ForestIncidentFeature, GeoJsonPolygonGeometry, PeriodAnalysisRecord } from '../types/forest';

export interface HansenAnnualStat {
  year: number;
  yearLabel: string;
  lossHa: number;
  polygonCount: number;
}

export const HANSEN_METADATA = hansenRaw.metadata;

export const HANSEN_BOSTANLYK_BOUNDARY: GeoJSON.FeatureCollection =
  hansenRaw.boundary as unknown as GeoJSON.FeatureCollection;

export const HANSEN_INCIDENT_FEATURES: ForestIncidentFeature[] = hansenRaw.loss.features.map(
  (feat) => {
    const year = feat.properties.year;
    return {
      type: 'Feature',
      id: feat.properties.id,
      geometry: feat.geometry as unknown as GeoJsonPolygonGeometry,
      properties: {
        id: feat.properties.id,
        district: 'Bo‘stonliq tumani (Bostanlik)',
        region_id: 'bostanlyk',
        area_ha: feat.properties.area_ha,
        detection_start: `${year}-01-01`,
        detection_end: `${year}-12-31`,
        loss_year: year,
        annual_date_supported: true,
        ndvi_before: null,
        ndvi_after: null,
        ndvi_change: null,
        presumed_cause: 'unknown',
        cause_evidence: [],
        evidence_quality: 'low',
        priority_score: null,
        slope_deg: null,
        distance_to_water_m: null,
        distance_to_road_m: null,
        protected_area_overlap: null,
        inspection_status: 'pending',
        data_source: 'Hansen Global Forest Change v1.13 (Landsat, approximately 30 m)',
        is_demo: false,
      },
    };
  }
);

export const HANSEN_YEARS: readonly number[] = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

export const HANSEN_ANNUAL_CHART_DATA: HansenAnnualStat[] = HANSEN_YEARS.map((year) => {
  const annualMap = hansenRaw.metadata.annual_mapped_loss_ha as Record<string, number>;
  const lossHa = annualMap[String(year)] ?? 0;
  const polygonCount = HANSEN_INCIDENT_FEATURES.filter(
    (f) => f.properties.loss_year === year
  ).length;
  return {
    year,
    yearLabel: String(year),
    lossHa,
    polygonCount,
  };
});

export const HANSEN_TOTAL_MAPPED_AREA_HA: number = HANSEN_INCIDENT_FEATURES.reduce(
  (sum, feat) => sum + (feat.properties.area_ha ?? 0),
  0
);

export const HANSEN_PERIOD_RECORD: PeriodAnalysisRecord = {
  periodKey: '2018_2025',
  periodLabel: '2018–2025 (Hansen GFC v1.13)',
  analysisStatus: 'candidate_loss_detected',
  datasetName: hansenRaw.metadata.source,
  datasetSourceUrl: hansenRaw.metadata.source_url,
  spatialResolution: `~${hansenRaw.metadata.resolution_m_approx} m (Landsat)`,
  observationDates: `${hansenRaw.metadata.period_start} to ${hansenRaw.metadata.period_end}`,
  validImageCount: null,
  lastImportedDate: 'Preloaded reference dataset',
  baselineForestAreaHa: hansenRaw.metadata.baseline_forest_area_ha,
  ndviThreshold: 0.2,
  statusNote: hansenRaw.metadata.area_note,
  features: HANSEN_INCIDENT_FEATURES,
  insufficientDataZones: null,
};
