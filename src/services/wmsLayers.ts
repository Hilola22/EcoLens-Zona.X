export type MapBasemapMode = 'standard' | 'satellite' | 'forest' | 'ndvi';
export type CompositeYear = '2020' | '2021';

export const TERRASCOPE_WMS_ENDPOINT = 'https://mapproxy.terrascope.be/mapproxy/service';
export const OSM_STANDARD_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export interface WmsLayerDescriptor {
  id: string;
  mode: Exclude<MapBasemapMode, 'standard'>;
  wmsLayerName: string;
  datasetYear: CompositeYear;
  resolution: string;
  source: string;
  attribution: string;
  transparent: boolean;
  opacity: number;
  isAnnualComposite: boolean;
  isNdviVisualOnly: boolean;
}

export const TERRASCOPE_VERIFIED_LAYERS = {
  satellite_2021: {
    id: 'satellite_2021',
    mode: 'satellite',
    wmsLayerName: 'esa-worldcover-s2rgbnir-10m-2021-v2_tcc',
    datasetYear: '2021',
    resolution: '10 m',
    source: 'ESA WorldCover / Copernicus Sentinel-2 (Terrascope WMS)',
    attribution: '© Copernicus Sentinel-2 / ESA WorldCover 2021 (10 m) · Terrascope',
    transparent: false,
    opacity: 1,
    isAnnualComposite: true,
    isNdviVisualOnly: false,
  },
  satellite_2020: {
    id: 'satellite_2020',
    mode: 'satellite',
    wmsLayerName: 'esa-worldcover-s2rgbnir-10m-2020-v1_tcc',
    datasetYear: '2020',
    resolution: '10 m',
    source: 'ESA WorldCover / Copernicus Sentinel-2 (Terrascope WMS)',
    attribution: '© Copernicus Sentinel-2 / ESA WorldCover 2020 (10 m) · Terrascope',
    transparent: false,
    opacity: 1,
    isAnnualComposite: true,
    isNdviVisualOnly: false,
  },
  forest_2021: {
    id: 'forest_2021',
    mode: 'forest',
    wmsLayerName: 'esa-worldcover-map-10m-2021-v2_map',
    datasetYear: '2021',
    resolution: '10 m',
    source: 'ESA WorldCover Land Cover Map (Terrascope WMS)',
    attribution: '© ESA WorldCover 2021 (10 m) · Copernicus · Terrascope',
    transparent: true,
    opacity: 0.84,
    isAnnualComposite: true,
    isNdviVisualOnly: false,
  },
  ndvi_2021: {
    id: 'ndvi_2021',
    mode: 'ndvi',
    wmsLayerName: 'esa-worldcover-ndvi-10m-2021-v2_ndvi',
    datasetYear: '2021',
    resolution: '10 m',
    source: 'ESA WorldCover / Copernicus Sentinel-2 NDVI (Terrascope WMS)',
    attribution: '© Copernicus Sentinel-2 NDVI / ESA WorldCover 2021 (10 m) · Terrascope',
    transparent: false,
    opacity: 0.94,
    isAnnualComposite: true,
    isNdviVisualOnly: true,
  },
  ndvi_2020: {
    id: 'ndvi_2020',
    mode: 'ndvi',
    wmsLayerName: 'esa-worldcover-ndvi-10m-2020-v1_ndvi',
    datasetYear: '2020',
    resolution: '10 m',
    source: 'ESA WorldCover / Copernicus Sentinel-2 NDVI (Terrascope WMS)',
    attribution: '© Copernicus Sentinel-2 NDVI / ESA WorldCover 2020 (10 m) · Terrascope',
    transparent: false,
    opacity: 0.94,
    isAnnualComposite: true,
    isNdviVisualOnly: true,
  },
} as const satisfies Record<string, WmsLayerDescriptor>;

export function getTerrascopeLayerDescriptor(
  mode: MapBasemapMode,
  year: CompositeYear
): WmsLayerDescriptor | null {
  if (mode === 'standard') return null;
  if (mode === 'forest') return TERRASCOPE_VERIFIED_LAYERS.forest_2021;
  if (mode === 'satellite') {
    return year === '2020'
      ? TERRASCOPE_VERIFIED_LAYERS.satellite_2020
      : TERRASCOPE_VERIFIED_LAYERS.satellite_2021;
  }
  return year === '2020'
    ? TERRASCOPE_VERIFIED_LAYERS.ndvi_2020
    : TERRASCOPE_VERIFIED_LAYERS.ndvi_2021;
}

export const OSM_STANDARD_METADATA = {
  datasetYear: 'OSM Standard',
  resolution: 'Web Mercator (EPSG:3857)',
  source: 'OpenStreetMap',
  attribution: '© OpenStreetMap contributors',
} as const;
