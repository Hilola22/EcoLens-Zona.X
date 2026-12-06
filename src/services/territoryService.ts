import { HANSEN_BOSTANLYK_BOUNDARY } from '../data/hansenBostanlykAdapter';
import {
  ForestIncidentFeature,
  InspectorProfile,
  InspectorTerritory,
  InspectorTerritoryId,
} from '../types/forest';
import { getGeometryCentroid, isPointInsideGeoJson } from '../utils/geo';

export const INSPECTOR_TERRITORIES: Record<InspectorTerritoryId, InspectorTerritory> = {
  bostanlyk_charvak_west: {
    id: 'bostanlyk_charvak_west',
    regionId: 'bostanlyk',
    sectorLabel: 'Bo‘stonliq — G‘arbiy Chorvoq va Chirchiq sektori',
    bounds: {
      minLat: 41.59,
      maxLat: 42.32,
      minLng: 69.5,
      maxLng: 70.12,
    },
  },
  bostanlyk_pskem_alpine: {
    id: 'bostanlyk_pskem_alpine',
    regionId: 'bostanlyk',
    sectorLabel: 'Bo‘stonliq — Pskom va Ugom-Chotqol baland tog‘ sektori',
    bounds: {
      minLat: 41.18,
      maxLat: 42.32,
      minLng: 70.12,
      maxLng: 71.3,
    },
  },
  bostanlyk_chimgan_south: {
    id: 'bostanlyk_chimgan_south',
    regionId: 'bostanlyk',
    sectorLabel: 'Bo‘stonliq — Chimyon va Oqsoqota janubiy sektori',
    bounds: {
      minLat: 41.18,
      maxLat: 41.59,
      minLng: 69.5,
      maxLng: 70.12,
    },
  },
  zaamin_sector: {
    id: 'zaamin_sector',
    regionId: 'zaamin',
    sectorLabel: 'Zomin tumani sektori (Jizzax)',
    bounds: {
      minLat: 39.5,
      maxLat: 39.95,
      minLng: 68.2,
      maxLng: 68.75,
    },
  },
};

type EdgeKey = 'left' | 'right' | 'bottom' | 'top';

function clipPolygonToBbox(
  ring: number[][],
  box: InspectorTerritory['bounds']
): number[][] {
  let output = ring.slice();
  if (
    output.length > 1 &&
    output[0][0] === output[output.length - 1][0] &&
    output[0][1] === output[output.length - 1][1]
  ) {
    output = output.slice(0, -1);
  }

  const edges: EdgeKey[] = ['left', 'right', 'bottom', 'top'];

  const isInside = (pt: number[], edge: EdgeKey): boolean => {
    const [lng, lat] = pt;
    switch (edge) {
      case 'left':
        return lng >= box.minLng;
      case 'right':
        return lng <= box.maxLng;
      case 'bottom':
        return lat >= box.minLat;
      case 'top':
        return lat <= box.maxLat;
    }
  };

  const intersect = (a: number[], b: number[], edge: EdgeKey): number[] => {
    const [x1, y1] = a;
    const [x2, y2] = b;
    const dx = x2 - x1;
    const dy = y2 - y1;
    switch (edge) {
      case 'left': {
        const t = dx === 0 ? 0 : (box.minLng - x1) / dx;
        return [box.minLng, y1 + t * dy];
      }
      case 'right': {
        const t = dx === 0 ? 0 : (box.maxLng - x1) / dx;
        return [box.maxLng, y1 + t * dy];
      }
      case 'bottom': {
        const t = dy === 0 ? 0 : (box.minLat - y1) / dy;
        return [x1 + t * dx, box.minLat];
      }
      case 'top': {
        const t = dy === 0 ? 0 : (box.maxLat - y1) / dy;
        return [x1 + t * dx, box.maxLat];
      }
    }
  };

  for (const edge of edges) {
    if (output.length === 0) break;
    const input = output;
    output = [];
    for (let i = 0; i < input.length; i++) {
      const curr = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const currIn = isInside(curr, edge);
      const prevIn = isInside(prev, edge);
      if (currIn) {
        if (!prevIn) output.push(intersect(prev, curr, edge));
        output.push(curr);
      } else if (prevIn) {
        output.push(intersect(prev, curr, edge));
      }
    }
  }

  if (output.length >= 3) {
    output.push([...output[0]]);
    return output;
  }
  return [];
}

const cachedBoundaries: Partial<Record<InspectorTerritoryId, GeoJSON.FeatureCollection>> = {};

export function getTerritoryBoundaryGeoJson(
  territoryId: InspectorTerritoryId
): GeoJSON.FeatureCollection {
  if (cachedBoundaries[territoryId]) {
    return cachedBoundaries[territoryId]!;
  }

  const territory = INSPECTOR_TERRITORIES[territoryId];

  if (territory.regionId === 'zaamin') {
    const { minLat, maxLat, minLng, maxLng } = territory.bounds;
    const fc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { territoryId, name: territory.sectorLabel },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [minLng, minLat],
                [maxLng, minLat],
                [maxLng, maxLat],
                [minLng, maxLat],
                [minLng, minLat],
              ],
            ],
          },
        },
      ],
    };
    cachedBoundaries[territoryId] = fc;
    return fc;
  }

  const clippedPolygons: number[][][][] = [];
  HANSEN_BOSTANLYK_BOUNDARY.features.forEach((feat) => {
    const g = feat.geometry;
    if (!g) return;
    if (g.type === 'Polygon' && g.coordinates[0]) {
      const ring = clipPolygonToBbox(g.coordinates[0], territory.bounds);
      if (ring.length >= 4) clippedPolygons.push([ring]);
    } else if (g.type === 'MultiPolygon') {
      g.coordinates.forEach((poly) => {
        if (poly[0]) {
          const ring = clipPolygonToBbox(poly[0], territory.bounds);
          if (ring.length >= 4) clippedPolygons.push([ring]);
        }
      });
    }
  });

  if (clippedPolygons.length === 0) {
    const { minLat, maxLat, minLng, maxLng } = territory.bounds;
    clippedPolygons.push([
      [
        [minLng, minLat],
        [maxLng, minLat],
        [maxLng, maxLat],
        [minLng, maxLat],
        [minLng, minLat],
      ],
    ]);
  }

  const fc: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { territoryId, name: territory.sectorLabel },
        geometry: {
          type: 'MultiPolygon',
          coordinates: clippedPolygons,
        },
      },
    ],
  };

  cachedBoundaries[territoryId] = fc;
  return fc;
}

export function resolveInspectorTerritoryId(inspector: InspectorProfile): InspectorTerritoryId {
  if (inspector.territoryId && INSPECTOR_TERRITORIES[inspector.territoryId]) {
    return inspector.territoryId;
  }
  if (inspector.id === 'INSP-01') return 'bostanlyk_charvak_west';
  if (inspector.id === 'INSP-02') return 'bostanlyk_pskem_alpine';
  if (inspector.id === 'INSP-03') return 'bostanlyk_chimgan_south';
  if (inspector.assignedDistricts.includes('bostanlyk')) return 'bostanlyk_charvak_west';
  return 'zaamin_sector';
}

export function getInspectorTerritory(inspector: InspectorProfile): InspectorTerritory {
  const id = resolveInspectorTerritoryId(inspector);
  return INSPECTOR_TERRITORIES[id];
}

export function isPointInTerritory(
  coords: [number, number],
  territoryId: InspectorTerritoryId
): boolean {
  const [lat, lng] = coords;
  const territory = INSPECTOR_TERRITORIES[territoryId];
  const { minLat, maxLat, minLng, maxLng } = territory.bounds;
  if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) {
    return false;
  }
  const boundary = getTerritoryBoundaryGeoJson(territoryId);
  return isPointInsideGeoJson(coords, boundary);
}

export function isIncidentInTerritory(
  feature: ForestIncidentFeature,
  territoryId: InspectorTerritoryId
): boolean {
  const territory = INSPECTOR_TERRITORIES[territoryId];
  if (feature.properties.region_id !== territory.regionId) {
    return false;
  }
  const centroid = getGeometryCentroid(feature.geometry);
  return isPointInTerritory(centroid, territoryId);
}

export function getTerritoryCenter(territoryId: InspectorTerritoryId): [number, number] {
  if (territoryId === 'bostanlyk_charvak_west') return [41.66, 69.92];
  if (territoryId === 'bostanlyk_pskem_alpine') return [41.84, 70.31];
  if (territoryId === 'bostanlyk_chimgan_south') return [41.52, 69.95];
  return [39.71, 68.46];
}

export function resolveTerritoryIdForPoint(
  coords: [number, number],
  regionId: 'bostanlyk' | 'zaamin' | string
): InspectorTerritoryId {
  if (regionId === 'zaamin') return 'zaamin_sector';
  const candidates: InspectorTerritoryId[] = [
    'bostanlyk_charvak_west',
    'bostanlyk_pskem_alpine',
    'bostanlyk_chimgan_south',
  ];
  for (const id of candidates) {
    if (isPointInTerritory(coords, id)) return id;
  }
  // Nearest fallback by longitude/latitude
  if (coords[1] >= 70.12) return 'bostanlyk_pskem_alpine';
  if (coords[0] < 41.59) return 'bostanlyk_chimgan_south';
  return 'bostanlyk_charvak_west';
}
