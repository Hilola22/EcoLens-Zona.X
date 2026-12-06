import {
  ComparisonPeriodKey,
  ForestIncidentFeature,
  PeriodAnalysisRecord,
  RegionSummaryMeta,
  ValidationPoint,
} from '../types/forest';

export const REGION_METADATA: Record<'bostanlyk' | 'zaamin', RegionSummaryMeta> = {
  bostanlyk: {
    id: 'bostanlyk',
    name: 'Bostanlyk District',
    province: 'Tashkent Region',
    totalAreaHa: 494000,
    baselineForestAreaHa: null, // Computed from imported forest mask or demo fixture
    center: [41.78, 70.22],
    zoom: 10,
    statusLabel: 'Bo‘stonliq tumani — Pilot hudud',
  },
  zaamin: {
    id: 'zaamin',
    name: 'Zaamin District',
    province: 'Jizzakh Region',
    totalAreaHa: 287000,
    baselineForestAreaHa: null,
    center: [39.74, 68.45],
    zoom: 11,
    statusLabel: 'Secondary Expansion Region',
  },
};

export const DEMO_BASELINE_FOREST_HA: Record<'bostanlyk' | 'zaamin', number> = {
  bostanlyk: 68420,
  zaamin: 26850,
};

/**
 * Reference administrative boundaries (simplified schematic polygons for GIS viewport context).
 */
export const DISTRICT_BOUNDARIES_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'bostanlyk',
        name: 'Bostanlyk District',
        uzName: 'Bo‘stonliq tumani',
        province: 'Tashkent Region',
        verifiedPilotBoundary: true,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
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
            [69.63, 41.53],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'zaamin', name: 'Zaamin District', province: 'Jizzakh Region' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [68.18, 39.52],
            [68.78, 39.52],
            [68.82, 39.98],
            [68.25, 40.02],
            [68.18, 39.52],
          ],
        ],
      },
    },
  ],
};

/**
 * Protected area reference outlines (Ugam-Chatkal & Zaamin National Parks).
 */
export const PROTECTED_AREAS_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'pa-ugam-chatkal',
        name: 'Ugam-Chatkal State Biosphere Reserve & National Park',
        region_id: 'bostanlyk',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [69.88, 41.56],
            [70.38, 41.54],
            [70.58, 41.88],
            [70.28, 42.06],
            [69.92, 41.88],
            [69.88, 41.56],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'pa-zaamin',
        name: 'Zaamin National Nature Park',
        region_id: 'zaamin',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [68.32, 39.58],
            [68.66, 39.58],
            [68.68, 39.84],
            [68.34, 39.84],
            [68.32, 39.58],
          ],
        ],
      },
    },
  ],
};

/**
 * Major water bodies reference features (Charvak Reservoir, Pskem River, Zaamin Reservoir).
 */
export const WATER_BODIES_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id: 'water-charvak', name: 'Charvak Reservoir', region_id: 'bostanlyk' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [69.95, 41.615],
            [70.03, 41.62],
            [70.085, 41.655],
            [70.055, 41.675],
            [69.985, 41.65],
            [69.95, 41.615],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'water-pskem', name: 'Pskem River Corridor', region_id: 'bostanlyk' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [70.08, 41.66],
          [70.18, 41.76],
          [70.29, 41.88],
          [70.41, 41.98],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'water-zaamin', name: 'Zaamin Reservoir', region_id: 'zaamin' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [68.39, 39.81],
            [68.42, 39.815],
            [68.425, 39.835],
            [68.395, 39.832],
            [68.39, 39.81],
          ],
        ],
      },
    },
  ],
};

/**
 * Road corridor reference lines.
 */
export const ROADS_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: '4R12 Charvak–Chimgan–Burchmulla Highway', region_id: 'bostanlyk' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [69.85, 41.58],
          [69.96, 41.61],
          [70.04, 41.58],
          [70.11, 41.64],
          [70.21, 41.73],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { name: 'Zaamin Alpine Access Road', region_id: 'zaamin' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [68.38, 39.91],
          [68.42, 39.82],
          [68.46, 39.70],
          [68.50, 39.62],
        ],
      },
    },
  ],
};

/**
 * Representative Demo Forest Cover Zones (2018 & 2025) - clearly synthetic for Demo Mode visualization.
 */
export const DEMO_FOREST_COVER_2018: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id: 'fc18-b1', label: 'Pskem Juniper & Walnut Belt (Demo 2018)', region_id: 'bostanlyk' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [70.09, 41.70],
            [70.32, 41.72],
            [70.42, 41.92],
            [70.16, 41.90],
            [70.09, 41.70],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'fc18-b2', label: 'Chimgan-Beldersay Forest Stand (Demo 2018)', region_id: 'bostanlyk' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [69.96, 41.54],
            [70.16, 41.55],
            [70.18, 41.63],
            [69.98, 41.61],
            [69.96, 41.54],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'fc18-z1', label: 'Zaamin Archa (Juniper) Forest (Demo 2018)', region_id: 'zaamin' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [68.36, 39.61],
            [68.61, 39.61],
            [68.62, 39.77],
            [68.38, 39.77],
            [68.36, 39.61],
          ],
        ],
      },
    },
  ],
};

export const DEMO_FOREST_COVER_2025: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id: 'fc25-b1', label: 'Pskem Residual Canopy (Demo 2025)', region_id: 'bostanlyk' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [70.10, 41.71],
            [70.31, 41.73],
            [70.40, 41.91],
            [70.17, 41.89],
            [70.10, 41.71],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'fc25-b2', label: 'Chimgan Residual Stand (Demo 2025)', region_id: 'bostanlyk' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [69.97, 41.55],
            [70.15, 41.56],
            [70.17, 41.62],
            [69.99, 41.60],
            [69.97, 41.55],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'fc25-z1', label: 'Zaamin Archa Canopy (Demo 2025)', region_id: 'zaamin' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [68.37, 39.62],
            [68.60, 39.62],
            [68.61, 39.76],
            [68.39, 39.76],
            [68.37, 39.62],
          ],
        ],
      },
    },
  ],
};

export const DEMO_FIRE_HOTSPOTS: Array<{
  id: string;
  lat: number;
  lng: number;
  date: string;
  confidence: string;
  region_id: 'bostanlyk' | 'zaamin';
}> = [
  { id: 'FIRMS-DEMO-01', lat: 41.786, lng: 70.214, date: '2023-08-14', confidence: 'Nominal', region_id: 'bostanlyk' },
  { id: 'FIRMS-DEMO-02', lat: 41.789, lng: 70.218, date: '2023-08-14', confidence: 'High', region_id: 'bostanlyk' },
  { id: 'FIRMS-DEMO-03', lat: 41.586, lng: 70.068, date: '2021-07-29', confidence: 'High', region_id: 'bostanlyk' },
  { id: 'FIRMS-DEMO-04', lat: 39.674, lng: 68.498, date: '2024-08-03', confidence: 'Nominal', region_id: 'zaamin' },
];

/**
 * Synthetic Demo Incident Fixtures (explicitly labeled is_demo: true).
 * Covers Bostanlyk & Zaamin 2018-2025 with realistic parameter ranges and 1 incomplete-data case.
 */
export const DEMO_INCIDENTS: ForestIncidentFeature[] = [
  {
    type: 'Feature',
    id: 'FG-BST-2024-001',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.046, 41.648],
          [70.054, 41.648],
          [70.056, 41.653],
          [70.048, 41.654],
          [70.046, 41.648],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2024-001',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 8.6,
      detection_start: '2018-07-15',
      detection_end: '2025-08-20',
      loss_year: 2024,
      annual_date_supported: true,
      ndvi_before: 0.68,
      ndvi_after: 0.24,
      ndvi_change: -0.44,
      nbr_before: 0.49,
      nbr_after: 0.08,
      dnbr: 0.14,
      ndbi_change: 0.27,
      firms_match_count: 0,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Tree cover -> Bare soil / Built-up surface (Dynamic World demo)',
      presumed_cause: 'possible_construction',
      cause_evidence: [
        'Abrupt NDVI drop (-0.44) near Charvak eastern shoreline',
        'Positive NDBI shift (+0.27) indicating bare soil or impervious surface transition',
        '180m from mapped 4R12 access road; zero matching NASA FIRMS thermal anomalies',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 24.5,
      distance_to_water_m: 140,
      distance_to_road_m: 180,
      protected_area_overlap: true,
      protected_area_name: 'Ugam-Chatkal State Biosphere Reserve (Buffer)',
      inspection_status: 'assigned',
      assigned_inspector: 'A. Karimov (Tashkent Forestry)',
      inspector_notes: [
        {
          id: 'N-1',
          author: 'A. Karimov',
          timestamp: '2025-09-02 10:15',
          text: 'Scheduled field check along Charvak eastern slope access track.',
          statusAfter: 'assigned',
        },
      ],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 methodology simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-2023-002',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.210, 41.784],
          [70.221, 41.784],
          [70.223, 41.792],
          [70.211, 41.791],
          [70.210, 41.784],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2023-002',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 14.2,
      detection_start: '2023-07-01',
      detection_end: '2023-09-01',
      loss_year: 2023,
      annual_date_supported: true,
      ndvi_before: 0.71,
      ndvi_after: 0.19,
      ndvi_change: -0.52,
      nbr_before: 0.56,
      nbr_after: -0.14,
      dnbr: 0.70,
      ndbi_change: 0.04,
      firms_match_count: 2,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Mixed mountain woodland -> Burn scar',
      presumed_cause: 'possible_wildfire',
      cause_evidence: [
        'Severe dNBR (+0.70) consistent with high-severity burn scar',
        '2 matching NASA FIRMS thermal hotspot observations on 2023-08-14',
        'Sharp NDVI reduction (-0.52) across 14.2 ha hillside patch in Pskem Valley',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 31.2,
      distance_to_water_m: 380,
      distance_to_road_m: 1450,
      protected_area_overlap: true,
      protected_area_name: 'Ugam-Chatkal National Park',
      inspection_status: 'verified_forest_loss',
      assigned_inspector: 'D. Rakhimov',
      inspector_notes: [
        {
          id: 'N-2',
          author: 'D. Rakhimov',
          timestamp: '2024-06-18 14:40',
          text: 'Ground verification confirmed charred juniper and scrub canopy; erosion mitigation flagged.',
          statusAfter: 'verified_forest_loss',
        },
      ],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 + FIRMS simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-2024-003',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.142, 41.732],
          [70.149, 41.732],
          [70.150, 41.737],
          [70.143, 41.737],
          [70.142, 41.732],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2024-003',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 5.4,
      detection_start: '2024-06-20',
      detection_end: '2024-08-28',
      loss_year: 2024,
      annual_date_supported: true,
      ndvi_before: 0.74,
      ndvi_after: 0.31,
      ndvi_change: -0.43,
      nbr_before: 0.51,
      nbr_after: 0.22,
      dnbr: 0.29,
      ndbi_change: 0.03,
      firms_match_count: 0,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Dense walnut/broadleaf canopy -> Grass/shrub clearing',
      presumed_cause: 'possible_logging',
      cause_evidence: [
        'Abrupt canopy loss (-0.43 NDVI) in compact rectilinear clearing',
        'No NASA FIRMS fire detections and minimal NDBI built-up signal (+0.03)',
        'Located 420m from valley track; requires field verification before attributing human cause',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 27.0,
      distance_to_water_m: 260,
      distance_to_road_m: 420,
      protected_area_overlap: true,
      protected_area_name: 'Ugam-Chatkal National Park',
      inspection_status: 'pending',
      assigned_inspector: null,
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 methodology simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-2022-004',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.008, 41.582],
          [70.015, 41.582],
          [70.016, 41.587],
          [70.009, 41.587],
          [70.008, 41.582],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2022-004',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 4.1,
      detection_start: '2021-07-01',
      detection_end: '2022-08-30',
      loss_year: 2022,
      annual_date_supported: true,
      ndvi_before: 0.65,
      ndvi_after: 0.27,
      ndvi_change: -0.38,
      nbr_before: 0.44,
      nbr_after: 0.14,
      dnbr: 0.12,
      ndbi_change: 0.24,
      firms_match_count: 0,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Hillside tree cover -> Graded soil / recreational plot',
      presumed_cause: 'possible_construction',
      cause_evidence: [
        'NDBI increase (+0.24) near Chimgan resort corridor',
        'Direct adjacency (95m) to paved mountain road',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 19.8,
      distance_to_water_m: 620,
      distance_to_road_m: 95,
      protected_area_overlap: false,
      protected_area_name: null,
      inspection_status: 'in_progress',
      assigned_inspector: 'S. Tursunova',
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 methodology simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-2021-005',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.064, 41.583],
          [70.072, 41.583],
          [70.073, 41.589],
          [70.065, 41.589],
          [70.064, 41.583],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2021-005',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 6.8,
      detection_start: '2021-07-01',
      detection_end: '2021-08-31',
      loss_year: 2021,
      annual_date_supported: true,
      ndvi_before: 0.62,
      ndvi_after: 0.21,
      ndvi_change: -0.41,
      nbr_before: 0.41,
      nbr_after: -0.10,
      dnbr: 0.51,
      ndbi_change: 0.02,
      firms_match_count: 1,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Dry scrub/juniper slope -> Burned slope',
      presumed_cause: 'possible_wildfire',
      cause_evidence: [
        'dNBR (+0.51) with 1 matching NASA FIRMS observation on 2021-07-29',
        'NDVI decline (-0.41) following mid-summer fire event',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 28.4,
      distance_to_water_m: 890,
      distance_to_road_m: 740,
      protected_area_overlap: true,
      protected_area_name: 'Ugam-Chatkal National Park',
      inspection_status: 'completed',
      assigned_inspector: 'D. Rakhimov',
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 + FIRMS simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-2020-006',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.258, 41.832],
          [70.264, 41.832],
          [70.265, 41.837],
          [70.259, 41.837],
          [70.258, 41.832],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2020-006',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 3.7,
      detection_start: '2018-07-15',
      detection_end: '2022-08-20',
      loss_year: 2020,
      annual_date_supported: true,
      ndvi_before: 0.69,
      ndvi_after: 0.43,
      ndvi_change: -0.26,
      nbr_before: 0.45,
      nbr_after: 0.29,
      dnbr: 0.16,
      ndbi_change: 0.01,
      firms_match_count: 0,
      multi_year_trend: 'gradual_decline',
      land_cover_transition: 'Closed canopy -> Sparse degraded woodland',
      presumed_cause: 'possible_natural_degradation',
      cause_evidence: [
        'Gradual multi-year NDVI trajectory (-0.26 over 4 summers) without abrupt clearing boundary',
        'No fire detections or built-up spectral shift',
      ],
      evidence_quality: 'moderate',
      priority_score: null,
      slope_deg: 22.1,
      distance_to_water_m: 410,
      distance_to_road_m: 2300,
      protected_area_overlap: true,
      protected_area_name: 'Ugam-Chatkal National Park',
      inspection_status: 'pending',
      assigned_inspector: null,
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 multi-year trend simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-2025-007',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.112, 41.685],
          [70.118, 41.685],
          [70.119, 41.690],
          [70.113, 41.690],
          [70.112, 41.685],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2025-007',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 4.9,
      detection_start: '2024-08-15',
      detection_end: '2025-08-25',
      loss_year: 2025,
      annual_date_supported: true,
      ndvi_before: 0.72,
      ndvi_after: 0.28,
      ndvi_change: -0.44,
      nbr_before: 0.50,
      nbr_after: 0.19,
      dnbr: 0.31,
      ndbi_change: 0.05,
      firms_match_count: 0,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Riparian tree cover -> Cleared terrace',
      presumed_cause: 'possible_logging',
      cause_evidence: [
        'Abrupt 2025 summer NDVI drop (-0.44) along upper Pskem tributary',
        'No active fire alerts; high proximity (120m) to stream channel',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 29.5,
      distance_to_water_m: 120,
      distance_to_road_m: 510,
      protected_area_overlap: true,
      protected_area_name: 'Ugam-Chatkal National Park',
      inspection_status: 'pending',
      assigned_inspector: null,
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 methodology simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-2019-008',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [69.920, 41.622],
          [69.925, 41.622],
          [69.926, 41.626],
          [69.921, 41.626],
          [69.920, 41.622],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-2019-008',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 2.3,
      detection_start: '2018-07-10',
      detection_end: '2019-08-22',
      loss_year: 2019,
      annual_date_supported: true,
      ndvi_before: 0.60,
      ndvi_after: 0.34,
      ndvi_change: -0.26,
      nbr_before: 0.38,
      nbr_after: 0.21,
      dnbr: 0.17,
      ndbi_change: 0.02,
      firms_match_count: 0,
      multi_year_trend: 'gradual_decline',
      land_cover_transition: 'Orchard/woodland edge -> Seasonal grassland',
      presumed_cause: 'possible_natural_degradation',
      cause_evidence: [
        'Moderate NDVI decline (-0.26) in agricultural/orchard transition zone',
      ],
      evidence_quality: 'moderate',
      priority_score: null,
      slope_deg: 11.4,
      distance_to_water_m: 980,
      distance_to_road_m: 310,
      protected_area_overlap: false,
      protected_area_name: null,
      inspection_status: 'false_alert',
      assigned_inspector: 'S. Tursunova',
      inspector_notes: [
        {
          id: 'N-8',
          author: 'S. Tursunova',
          timestamp: '2023-07-11 09:20',
          text: 'Verified as private walnut orchard pruning/replanting rather than natural forest deforestation.',
          statusAfter: 'false_alert',
        },
      ],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 methodology simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-BST-PERIOD-009',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [70.312, 41.860],
          [70.317, 41.860],
          [70.318, 41.864],
          [70.313, 41.864],
          [70.312, 41.860],
        ],
      ],
    },
    properties: {
      id: 'FG-BST-PERIOD-009',
      district: 'Bostanlyk District',
      region_id: 'bostanlyk',
      area_ha: 2.9,
      detection_start: '2018-07-01',
      detection_end: '2025-08-31',
      loss_year: null, // Demonstrates honest handling when only 2018 vs 2025 endpoint composites exist
      annual_date_supported: false,
      ndvi_before: 0.64,
      ndvi_after: 0.33,
      ndvi_change: -0.31,
      nbr_before: null,
      nbr_after: null,
      dnbr: null,
      ndbi_change: null,
      firms_match_count: null,
      multi_year_trend: 'unknown',
      land_cover_transition: null,
      presumed_cause: 'unknown',
      cause_evidence: [
        'Only 2018 and 2025 endpoint NDVI composites available; intermediate annual images & terrain slope missing',
      ],
      evidence_quality: 'low',
      priority_score: null,
      slope_deg: null, // Intentionally missing to demonstrate incomplete priority handling!
      distance_to_water_m: 540,
      distance_to_road_m: null,
      protected_area_overlap: true,
      protected_area_name: 'Ugam-Chatkal National Park',
      inspection_status: 'pending',
      assigned_inspector: null,
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Endpoint-only comparison)',
      is_demo: true,
    },
  },
  // ZAAMIN DISTRICT (Jizzakh Region) Demo Fixtures
  {
    type: 'Feature',
    id: 'FG-ZMN-2024-010',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [68.494, 39.670],
          [68.503, 39.670],
          [68.504, 39.677],
          [68.495, 39.677],
          [68.494, 39.670],
        ],
      ],
    },
    properties: {
      id: 'FG-ZMN-2024-010',
      district: 'Zaamin District',
      region_id: 'zaamin',
      area_ha: 9.4,
      detection_start: '2024-07-01',
      detection_end: '2024-08-30',
      loss_year: 2024,
      annual_date_supported: true,
      ndvi_before: 0.67,
      ndvi_after: 0.22,
      ndvi_change: -0.45,
      nbr_before: 0.48,
      nbr_after: -0.09,
      dnbr: 0.57,
      ndbi_change: 0.03,
      firms_match_count: 1,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Archa juniper woodland -> Burned slope',
      presumed_cause: 'possible_wildfire',
      cause_evidence: [
        'dNBR (+0.57) supported by 1 NASA FIRMS thermal detection on 2024-08-03',
        'Steep high-altitude slope inside Zaamin National Nature Park',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 30.8,
      distance_to_water_m: 430,
      distance_to_road_m: 1120,
      protected_area_overlap: true,
      protected_area_name: 'Zaamin National Nature Park',
      inspection_status: 'assigned',
      assigned_inspector: 'B. Mirzayev (Jizzakh Forestry)',
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 + FIRMS simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-ZMN-2023-011',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [68.426, 39.742],
          [68.432, 39.742],
          [68.433, 39.746],
          [68.427, 39.746],
          [68.426, 39.742],
        ],
      ],
    },
    properties: {
      id: 'FG-ZMN-2023-011',
      district: 'Zaamin District',
      region_id: 'zaamin',
      area_ha: 3.8,
      detection_start: '2022-07-15',
      detection_end: '2023-08-25',
      loss_year: 2023,
      annual_date_supported: true,
      ndvi_before: 0.63,
      ndvi_after: 0.25,
      ndvi_change: -0.38,
      nbr_before: 0.42,
      nbr_after: 0.12,
      dnbr: 0.15,
      ndbi_change: 0.21,
      firms_match_count: 0,
      multi_year_trend: 'abrupt',
      land_cover_transition: 'Woodland margin -> Road widening / earthworks',
      presumed_cause: 'possible_construction',
      cause_evidence: [
        'Adjacent (65m) to Zaamin alpine access corridor',
        'NDBI increase (+0.21) consistent with bare rock/earthworks',
      ],
      evidence_quality: 'high',
      priority_score: null,
      slope_deg: 21.5,
      distance_to_water_m: 780,
      distance_to_road_m: 65,
      protected_area_overlap: true,
      protected_area_name: 'Zaamin National Nature Park',
      inspection_status: 'verified_forest_loss',
      assigned_inspector: 'B. Mirzayev (Jizzakh Forestry)',
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 methodology simulation)',
      is_demo: true,
    },
  },
  {
    type: 'Feature',
    id: 'FG-ZMN-2022-012',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [68.550, 39.698],
          [68.556, 39.698],
          [68.557, 39.703],
          [68.551, 39.703],
          [68.550, 39.698],
        ],
      ],
    },
    properties: {
      id: 'FG-ZMN-2022-012',
      district: 'Zaamin District',
      region_id: 'zaamin',
      area_ha: 4.5,
      detection_start: '2019-07-01',
      detection_end: '2022-08-31',
      loss_year: 2022,
      annual_date_supported: true,
      ndvi_before: 0.61,
      ndvi_after: 0.38,
      ndvi_change: -0.23,
      nbr_before: 0.39,
      nbr_after: 0.25,
      dnbr: 0.14,
      ndbi_change: 0.01,
      firms_match_count: 0,
      multi_year_trend: 'gradual_decline',
      land_cover_transition: 'Juniper stand -> Sparse canopy stress',
      presumed_cause: 'possible_natural_degradation',
      cause_evidence: [
        'Gradual multi-year canopy thinning (-0.23 NDVI) without clear-cut edges',
      ],
      evidence_quality: 'moderate',
      priority_score: null,
      slope_deg: 25.0,
      distance_to_water_m: 1200,
      distance_to_road_m: 1950,
      protected_area_overlap: true,
      protected_area_name: 'Zaamin National Nature Park',
      inspection_status: 'pending',
      assigned_inspector: null,
      inspector_notes: [],
      field_photos: [],
      data_source: 'Synthetic Demo Fixture (Sentinel-2 multi-year trend simulation)',
      is_demo: true,
    },
  },
];

/**
 * Starter demo validation points (24 points < 50) to honestly demonstrate the incomplete 50-point target.
 */
export const DEMO_VALIDATION_POINTS: ValidationPoint[] = Array.from({ length: 24 }, (_, idx) => {
  const isBostanlyk = idx < 16;
  const latBase = isBostanlyk ? 41.62 + (idx % 6) * 0.035 : 39.64 + (idx % 4) * 0.035;
  const lngBase = isBostanlyk ? 69.98 + Math.floor(idx / 4) * 0.065 : 68.38 + (idx % 3) * 0.055;
  // Realistic confusion outcomes: 11 TP, 2 FP, 1 FN, 10 TN
  let ref: 'forest_loss' | 'no_loss' = 'no_loss';
  let pred: 'forest_loss' | 'no_loss' = 'no_loss';
  if (idx < 11) {
    ref = 'forest_loss';
    pred = 'forest_loss';
  } else if (idx < 13) {
    ref = 'no_loss';
    pred = 'forest_loss';
  } else if (idx === 13) {
    ref = 'forest_loss';
    pred = 'no_loss';
  } else {
    ref = 'no_loss';
    pred = 'no_loss';
  }

  return {
    id: `DEMO-VAL-${String(idx + 1).padStart(3, '0')}`,
    lat: Number(latBase.toFixed(4)),
    lng: Number(lngBase.toFixed(4)),
    district: isBostanlyk ? 'Bostanlyk District' : 'Zaamin District',
    referenceLabel: ref,
    predictedLabel: pred,
    referenceSource: 'Synthetic Demo Visual Check (Google Earth / Sentinel-2)',
    notes:
      ref === pred
        ? 'Synthetic demo sample matching expected canopy state'
        : ref === 'no_loss'
          ? 'Synthetic false positive (seasonal herbaceous dryness)'
          : 'Synthetic missed partial thinning patch',
    validatedAt: '2025-09-10',
    isDemo: true,
  };
});

/**
 * Generates a 52-row CSV string for testing the mandatory >=50-point validation workflow.
 */
export function buildSample52ValidationCsv(): string {
  const rows = ['id,lat,lng,district,reference_label,predicted_label,reference_source,notes'];
  for (let i = 1; i <= 52; i++) {
    const isBostanlyk = i <= 36;
    const lat = (isBostanlyk ? 41.58 + (i % 9) * 0.032 : 39.60 + (i % 6) * 0.035).toFixed(5);
    const lng = (isBostanlyk ? 69.92 + Math.floor(i / 6) * 0.045 : 68.34 + (i % 4) * 0.052).toFixed(5);
    const district = isBostanlyk ? 'Bostanlyk District' : 'Zaamin District';
    let ref = 'no_loss';
    let pred = 'no_loss';
    if (i <= 23) {
      ref = 'forest_loss';
      pred = 'forest_loss';
    } else if (i <= 26) {
      ref = 'no_loss';
      pred = 'forest_loss';
    } else if (i <= 29) {
      ref = 'forest_loss';
      pred = 'no_loss';
    }
    rows.push(
      `SAMPLE-VAL-${String(i).padStart(3, '0')},${lat},${lng},${district},${ref},${pred},High-res reference imagery sample,Sample fixture point #${i}`
    );
  }
  return rows.join('\n');
}

/**
 * Verified single-district pilot boundary GeoJSON for Bostanlyk District (Tashkent Region).
 */
export const BOSTANLYK_BOUNDARY_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [DISTRICT_BOUNDARIES_GEOJSON.features[0]],
};

/**
 * Representative Demo Non-Forest Zones (rock/scree, valley agriculture, urban settlements) inside Bostanlyk.
 */
export const BOSTANLYK_NON_FOREST_DEMO: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id: 'nf-b1', label: 'Chirchik Valley / Gazalkent Non-Forest Zone (Demo)' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [69.70, 41.52],
            [69.93, 41.48],
            [69.95, 41.60],
            [69.76, 41.66],
            [69.70, 41.52],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'nf-b2', label: 'High-Alpine Bare Rock & Scree (Demo)' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [70.48, 41.78],
            [70.82, 41.90],
            [70.92, 42.12],
            [70.56, 42.10],
            [70.48, 41.78],
          ],
        ],
      },
    },
  ],
};

/**
 * Demo Insufficient-Data Polygons (Cloud Score+ / snow / terrain shadow masked zones).
 */
export const BOSTANLYK_INSUFFICIENT_DATA_RECENT_DEMO: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'insuff-pskem-ridge',
        label: 'Insufficient valid observations (seasonal snow & cloud cover)',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [70.12, 41.74],
            [70.46, 41.78],
            [70.55, 42.02],
            [70.18, 42.00],
            [70.12, 41.74],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'insuff-chimgan-shadow',
        label: 'Insufficient valid observations (steep terrain shadow)',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [69.98, 41.54],
            [70.16, 41.55],
            [70.18, 41.63],
            [69.99, 41.62],
            [69.98, 41.54],
          ],
        ],
      },
    },
  ],
};

export const BOSTANLYK_INSUFFICIENT_DATA_HISTORICAL_DEMO: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'insuff-hist-north',
        label: 'Insufficient observations (persistent glacier/shadow mask in July–Aug)',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [70.52, 41.98],
            [70.88, 42.02],
            [70.96, 42.16],
            [70.58, 42.15],
            [70.52, 41.98],
          ],
        ],
      },
    },
  ],
};

/**
 * Period-scoped Demo Monitoring records for Bostanlyk District.
 * Demonstrates all 4 comparison periods independently without ever cross-contaminating results.
 */
export function buildDemoPeriodAnalyses(
  bostanlykIncidents: ForestIncidentFeature[]
): Record<ComparisonPeriodKey, PeriodAnalysisRecord> {
  const onlyBostanlyk = bostanlykIncidents.filter((f) => f.properties.region_id === 'bostanlyk');
  return {
    '2018_2025': {
      periodKey: '2018_2025',
      periodLabel: '2018–2025 (July–August composites)',
      analysisStatus: 'candidate_loss_detected',
      datasetName:
        'COPERNICUS/S2_SR_HARMONIZED + GOOGLE/DYNAMICWORLD/V1 + CLOUD_SCORE_PLUS + COPERNICUS/DEM/GLO30 (Demo Fixture)',
      datasetSourceUrl: 'https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED',
      spatialResolution: '10 m (Sentinel-2) · 30 m DEM slope correction',
      observationDates: '2018-07-01 – 2018-08-31 vs. 2025-07-01 – 2025-08-31',
      validImageCount: 18,
      lastImportedDate: '2025-09-12',
      baselineForestAreaHa: DEMO_BASELINE_FOREST_HA.bostanlyk,
      ndviThreshold: 0.2,
      statusNote:
        'Demo Mode fixture simulating July–August multi-year forest change detection inside Dynamic World forest mask.',
      features: onlyBostanlyk,
      insufficientDataZones: BOSTANLYK_INSUFFICIENT_DATA_HISTORICAL_DEMO,
    },
    '30d': {
      periodKey: '30d',
      periodLabel: 'Last 30 days',
      analysisStatus: 'completed_zero_loss',
      datasetName:
        'COPERNICUS/S2_SR_HARMONIZED + GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED (Demo Fixture)',
      datasetSourceUrl: 'https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED',
      spatialResolution: '10 m',
      observationDates: '2026-11-05 – 2026-12-05 vs. baseline window',
      validImageCount: 4,
      lastImportedDate: '2026-12-05',
      baselineForestAreaHa: DEMO_BASELINE_FOREST_HA.bostanlyk,
      ndviThreshold: 0.2,
      statusNote:
        'Demo Mode: seasonality check active; 0 persistent candidate loss patches (>= 0.1 ha) detected across 4 valid observations.',
      features: [],
      insufficientDataZones: BOSTANLYK_INSUFFICIENT_DATA_HISTORICAL_DEMO,
    },
    '15d': {
      periodKey: '15d',
      periodLabel: 'Last 15 days',
      analysisStatus: 'insufficient_data',
      datasetName:
        'COPERNICUS/S2_SR_HARMONIZED + GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED (Demo Fixture)',
      datasetSourceUrl: 'https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED',
      spatialResolution: '10 m',
      observationDates: '2026-11-20 – 2026-12-05 (1 valid clear scene; >= 2 required)',
      validImageCount: 1,
      lastImportedDate: '2026-12-05',
      baselineForestAreaHa: DEMO_BASELINE_FOREST_HA.bostanlyk,
      ndviThreshold: 0.2,
      statusNote:
        'Insufficient cloud/snow-free observations for persistent change verification; hatched areas indicate masked ridges.',
      features: [],
      insufficientDataZones: BOSTANLYK_INSUFFICIENT_DATA_RECENT_DEMO,
    },
    custom: {
      periodKey: 'custom',
      periodLabel: 'Custom period',
      analysisStatus: 'not_performed',
      datasetName: null,
      datasetSourceUrl: 'https://code.earthengine.google.com/',
      spatialResolution: null,
      observationDates: null,
      validImageCount: null,
      lastImportedDate: null,
      baselineForestAreaHa: DEMO_BASELINE_FOREST_HA.bostanlyk,
      ndviThreshold: 0.2,
      statusNote:
        'Select a start and end date and import corresponding Earth Engine GeoJSON results for this custom window.',
      features: [],
      insufficientDataZones: null,
    },
  };
}

