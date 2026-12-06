import {
  ForestIncidentFeature,
  GeoJsonPolygonGeometry,
  IncidentFeatureCollection,
  ProbableCause,
  ReferenceLabel,
  ValidationPoint,
} from '../types/forest';

const EARTH_RADIUS_M = 6371008.8;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes spherical polygon ring area in square meters using the geospatial shoelace formula.
 */
function ringAreaSqMeters(ring: number[][]): number {
  if (!ring || ring.length < 3) return 0;
  let total = 0;
  const len = ring.length;
  for (let i = 0; i < len; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % len];
    const lon1 = toRad(p1[0]);
    const lat1 = toRad(p1[1]);
    const lon2 = toRad(p2[0]);
    const lat2 = toRad(p2[1]);
    total += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs((total * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

/**
 * Calculates area in hectares for a GeoJSON Polygon or MultiPolygon.
 */
export function calculateGeoJsonAreaHa(geometry: GeoJsonPolygonGeometry): number {
  if (!geometry) return 0;
  let sqMeters = 0;

  if (geometry.type === 'Polygon') {
    const rings = geometry.coordinates as number[][][];
    if (rings.length > 0) {
      sqMeters += ringAreaSqMeters(rings[0]);
      for (let i = 1; i < rings.length; i++) {
        sqMeters -= ringAreaSqMeters(rings[i]);
      }
    }
  } else if (geometry.type === 'MultiPolygon') {
    const polygons = geometry.coordinates as number[][][][];
    for (const poly of polygons) {
      if (poly.length > 0) {
        sqMeters += ringAreaSqMeters(poly[0]);
        for (let i = 1; i < poly.length; i++) {
          sqMeters -= ringAreaSqMeters(poly[i]);
        }
      }
    }
  }

  return Math.max(0, Number((sqMeters / 10000).toFixed(2)));
}

/**
 * Computes [lat, lng] centroid for a GeoJSON Polygon or MultiPolygon.
 */
export function getGeometryCentroid(geometry: GeoJsonPolygonGeometry): [number, number] {
  let coords: number[][] = [];
  if (geometry.type === 'Polygon') {
    coords = (geometry.coordinates as number[][][])[0] || [];
  } else if (geometry.type === 'MultiPolygon') {
    coords = (geometry.coordinates as number[][][][])[0]?.[0] || [];
  }
  if (coords.length === 0) return [41.68, 70.05];

  let sumLng = 0;
  let sumLat = 0;
  // Ignore closing vertex if identical
  const count =
    coords.length > 1 &&
    coords[0][0] === coords[coords.length - 1][0] &&
    coords[0][1] === coords[coords.length - 1][1]
      ? coords.length - 1
      : coords.length;

  for (let i = 0; i < count; i++) {
    sumLng += coords[i][0];
    sumLat += coords[i][1];
  }
  return [Number((sumLat / count).toFixed(5)), Number((sumLng / count).toFixed(5))];
}

/**
 * Computes Haversine distance in meters between two [lat, lng] coordinates.
 */
export function haversineDistanceMeters(a: [number, number], b: [number, number]): number {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}

function pointToSegmentDistanceMeters(
  p: [number, number],
  a: [number, number],
  b: [number, number]
): number {
  // Local tangent-plane projection around p[0] (latitude) for closest-point parameter t
  const cosLat = Math.cos(toRad(p[0]));
  const ax = (a[1] - p[1]) * cosLat;
  const ay = a[0] - p[0];
  const bx = (b[1] - p[1]) * cosLat;
  const by = b[0] - p[0];

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 1e-16) {
    t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  }
  const closestLat = a[0] + t * (b[0] - a[0]);
  const closestLng = a[1] + t * (b[1] - a[1]);
  return haversineDistanceMeters(p, [closestLat, closestLng]);
}

function minDistToRing(p: [number, number], ring: number[][]): number {
  if (!ring || ring.length === 0) return Infinity;
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const curr: [number, number] = [ring[i][1], ring[i][0]];
    if (i + 1 < ring.length) {
      const next: [number, number] = [ring[i + 1][1], ring[i + 1][0]];
      const d = pointToSegmentDistanceMeters(p, curr, next);
      if (d < best) best = d;
    } else {
      const d = haversineDistanceMeters(p, curr);
      if (d < best) best = d;
    }
  }
  return best;
}

function pointInRingLatLng(lat: number, lng: number, ring: number[][]): boolean {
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

export function isPointInsideGeoJson(
  point: [number, number],
  collection: GeoJSON.FeatureCollection
): boolean {
  const [lat, lng] = point;
  for (const feat of collection.features) {
    const g = feat.geometry;
    if (!g) continue;
    if (g.type === 'Polygon') {
      const rings = g.coordinates;
      if (rings.length > 0 && pointInRingLatLng(lat, lng, rings[0])) {
        let inHole = false;
        for (let k = 1; k < rings.length; k++) {
          if (pointInRingLatLng(lat, lng, rings[k])) {
            inHole = true;
            break;
          }
        }
        if (!inHole) return true;
      }
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates) {
        if (poly.length > 0 && pointInRingLatLng(lat, lng, poly[0])) {
          let inHole = false;
          for (let k = 1; k < poly.length; k++) {
            if (pointInRingLatLng(lat, lng, poly[k])) {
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

export function pointToGeometryDistanceMeters(
  point: [number, number],
  geometry: GeoJSON.Geometry
): number {
  if (!geometry) return Infinity;
  if (geometry.type === 'Point') {
    return haversineDistanceMeters(point, [geometry.coordinates[1], geometry.coordinates[0]]);
  }
  if (geometry.type === 'LineString') {
    return minDistToRing(point, geometry.coordinates);
  }
  if (geometry.type === 'Polygon') {
    if (geometry.coordinates.length > 0 && pointInRingLatLng(point[0], point[1], geometry.coordinates[0])) {
      return 0;
    }
    return minDistToRing(point, geometry.coordinates[0] || []);
  }
  if (geometry.type === 'MultiPolygon') {
    let best = Infinity;
    for (const poly of geometry.coordinates) {
      if (poly.length > 0 && pointInRingLatLng(point[0], point[1], poly[0])) return 0;
      const d = minDistToRing(point, poly[0] || []);
      if (d < best) best = d;
    }
    return best;
  }
  return Infinity;
}

function normalizeCause(raw: unknown): ProbableCause {
  const s = String(raw || '').toLowerCase();
  if (s.includes('fire') || s.includes('burn')) return 'possible_wildfire';
  if (s.includes('log') || s.includes('cut') || s.includes('harvest')) return 'possible_logging';
  if (s.includes('construct') || s.includes('built') || s.includes('urban') || s.includes('road')) {
    return 'possible_construction';
  }
  if (s.includes('degrad') || s.includes('natural') || s.includes('drought')) {
    return 'possible_natural_degradation';
  }
  return 'unknown';
}

export const BOSTANLYK_BOUNDS = {
  minLat: 41.40,
  maxLat: 42.32,
  minLng: 69.55,
  maxLng: 71.25,
};

function isFiniteCoordPair(coord: unknown): coord is [number, number] {
  return (
    Array.isArray(coord) &&
    coord.length >= 2 &&
    typeof coord[0] === 'number' &&
    typeof coord[1] === 'number' &&
    Number.isFinite(coord[0]) &&
    Number.isFinite(coord[1]) &&
    coord[1] >= -90 &&
    coord[1] <= 90 &&
    coord[0] >= -180 &&
    coord[0] <= 180
  );
}

function validatePolygonGeometry(geom: GeoJsonPolygonGeometry): string | null {
  if (geom.type === 'Polygon') {
    const rings = geom.coordinates as unknown;
    if (!Array.isArray(rings) || rings.length === 0 || !Array.isArray(rings[0]) || rings[0].length < 4) {
      return 'Polygon outer ring must have at least 4 coordinates.';
    }
    for (const pt of rings[0]) {
      if (!isFiniteCoordPair(pt)) return 'Polygon contains invalid or non-numeric coordinates.';
    }
    return null;
  }
  if (geom.type === 'MultiPolygon') {
    const polys = geom.coordinates as unknown;
    if (!Array.isArray(polys) || polys.length === 0) return 'MultiPolygon has no rings.';
    for (const poly of polys) {
      if (!Array.isArray(poly) || !Array.isArray(poly[0]) || poly[0].length < 4) {
        return 'MultiPolygon ring must have at least 4 coordinates.';
      }
      for (const pt of poly[0]) {
        if (!isFiniteCoordPair(pt)) return 'MultiPolygon contains invalid or non-numeric coordinates.';
      }
    }
    return null;
  }
  return 'Geometry must be Polygon or MultiPolygon.';
}

export function isWithinBostanlykBounds(lat: number, lng: number): boolean {
  return (
    lat >= BOSTANLYK_BOUNDS.minLat &&
    lat <= BOSTANLYK_BOUNDS.maxLat &&
    lng >= BOSTANLYK_BOUNDS.minLng &&
    lng <= BOSTANLYK_BOUNDS.maxLng
  );
}

/**
 * Validates and normalizes an uploaded GeoJSON FeatureCollection into ForestIncidentFeature[]
 */
export function parseAndValidateIncidentGeoJson(
  rawJson: unknown,
  sourceLabel = 'Imported Earth Engine GeoJSON',
  options?: { restrictToBostanlyk?: boolean }
): {
  features: ForestIncidentFeature[];
  warnings: string[];
  error?: string;
  collectionMetadata?: Record<string, unknown>;
} {
  if (!rawJson || typeof rawJson !== 'object') {
    return { features: [], warnings: [], error: 'Invalid JSON object.' };
  }

  const obj = rawJson as Record<string, unknown>;
  if (obj.type !== 'FeatureCollection' || !Array.isArray(obj.features)) {
    return {
      features: [],
      warnings: [],
      error: 'Expected a GeoJSON FeatureCollection with a "features" array.',
    };
  }

  const warnings: string[] = [];
  const validFeatures: ForestIncidentFeature[] = [];
  const collectionMetadata =
    obj.metadata && typeof obj.metadata === 'object'
      ? (obj.metadata as Record<string, unknown>)
      : undefined;

  if (obj.features.length === 0) {
    return {
      features: [],
      warnings: ['GeoJSON FeatureCollection contains 0 detected forest loss polygons.'],
      collectionMetadata,
    };
  }

  obj.features.forEach((f: unknown, idx: number) => {
    if (!f || typeof f !== 'object') return;
    const feat = f as Record<string, unknown>;
    const geom = feat.geometry as GeoJsonPolygonGeometry | undefined;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) {
      warnings.push(`Feature #${idx + 1} skipped: geometry must be Polygon or MultiPolygon.`);
      return;
    }

    const geomError = validatePolygonGeometry(geom);
    if (geomError) {
      warnings.push(`Feature #${idx + 1} skipped: ${geomError}`);
      return;
    }

    const centroid = getGeometryCentroid(geom);
    if (options?.restrictToBostanlyk && !isWithinBostanlykBounds(centroid[0], centroid[1])) {
      warnings.push(
        `Feature #${idx + 1} excluded: coordinates (${centroid[0].toFixed(3)}, ${centroid[1].toFixed(3)}) fall outside Bostanlyk District pilot bounds.`
      );
      return;
    }

    const props = (feat.properties || {}) as Record<string, unknown>;
    const computedArea = calculateGeoJsonAreaHa(geom);
    const rawArea =
      typeof props.area_ha === 'number' && !Number.isNaN(props.area_ha)
        ? props.area_ha
        : computedArea;

    const id = String(props.id || feat.id || `FG-IMP-${String(idx + 1).padStart(3, '0')}`);
    const district = options?.restrictToBostanlyk
      ? 'Bostanlyk District'
      : String(props.district || props.ADM2_NAME || 'Bostanlyk District');
    const regionId =
      !options?.restrictToBostanlyk &&
      (district.toLowerCase().includes('zaamin') || district.toLowerCase().includes('zomin'))
        ? 'zaamin'
        : 'bostanlyk';

    const ndviBefore = typeof props.ndvi_before === 'number' ? props.ndvi_before : null;
    const ndviAfter = typeof props.ndvi_after === 'number' ? props.ndvi_after : null;
    const ndviChange =
      typeof props.ndvi_change === 'number'
        ? props.ndvi_change
        : ndviBefore !== null && ndviAfter !== null
          ? Number((ndviAfter - ndviBefore).toFixed(3))
          : null;

    const lossYear = typeof props.loss_year === 'number' ? props.loss_year : null;

    validFeatures.push({
      type: 'Feature',
      id,
      geometry: geom,
      properties: {
        id,
        district,
        region_id: regionId,
        area_ha: rawArea,
        detection_start: String(props.detection_start || '2018-07-01'),
        detection_end: String(props.detection_end || '2025-08-31'),
        loss_year: lossYear,
        annual_date_supported: lossYear !== null,
        ndvi_before: ndviBefore,
        ndvi_after: ndviAfter,
        ndvi_change: ndviChange,
        nbr_before: typeof props.nbr_before === 'number' ? props.nbr_before : null,
        nbr_after: typeof props.nbr_after === 'number' ? props.nbr_after : null,
        dnbr: typeof props.dnbr === 'number' ? props.dnbr : null,
        ndbi_change: typeof props.ndbi_change === 'number' ? props.ndbi_change : null,
        firms_match_count: typeof props.firms_match_count === 'number' ? props.firms_match_count : null,
        multi_year_trend:
          props.multi_year_trend === 'abrupt' || props.multi_year_trend === 'gradual_decline'
            ? props.multi_year_trend
            : 'unknown',
        land_cover_transition:
          typeof props.land_cover_transition === 'string' ? props.land_cover_transition : null,
        presumed_cause: normalizeCause(props.presumed_cause),
        cause_evidence: Array.isArray(props.cause_evidence)
          ? props.cause_evidence.map(String)
          : ['Imported from external GeoJSON output'],
        evidence_quality:
          props.evidence_quality === 'high' ||
          props.evidence_quality === 'moderate' ||
          props.evidence_quality === 'low'
            ? props.evidence_quality
            : ndviChange !== null
              ? 'moderate'
              : 'low',
        priority_score: typeof props.priority_score === 'number' ? props.priority_score : null,
        slope_deg: typeof props.slope_deg === 'number' ? props.slope_deg : null,
        distance_to_water_m:
          typeof props.distance_to_water_m === 'number' ? props.distance_to_water_m : null,
        distance_to_road_m:
          typeof props.distance_to_road_m === 'number' ? props.distance_to_road_m : null,
        protected_area_overlap:
          typeof props.protected_area_overlap === 'boolean' ? props.protected_area_overlap : null,
        protected_area_name:
          typeof props.protected_area_name === 'string' ? props.protected_area_name : null,
        inspection_status:
          props.inspection_status === 'assigned' ||
          props.inspection_status === 'in_progress' ||
          props.inspection_status === 'verified_forest_loss' ||
          props.inspection_status === 'false_alert' ||
          props.inspection_status === 'completed'
            ? props.inspection_status
            : 'pending',
        assigned_inspector:
          typeof props.assigned_inspector === 'string' ? props.assigned_inspector : null,
        inspector_notes: [],
        field_photos: [],
        data_source: String(props.data_source || sourceLabel),
        is_demo: false,
      },
    });
  });

  if (validFeatures.length === 0) {
    return {
      features: [],
      warnings,
      error: options?.restrictToBostanlyk
        ? 'No valid Polygon or MultiPolygon features inside Bostanlyk District bounds were found.'
        : 'No valid Polygon or MultiPolygon features found in the GeoJSON file.',
      collectionMetadata,
    };
  }

  return { features: validFeatures, warnings, collectionMetadata };
}

/**
 * Parses CSV or GeoJSON validation reference points.
 */
export function parseValidationCsv(csvText: string): {
  points: ValidationPoint[];
  error?: string;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { points: [], error: 'CSV must contain a header row and at least one data row.' };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const latIdx = headers.findIndex((h) => h === 'lat' || h === 'latitude');
  const lngIdx = headers.findIndex((h) => h === 'lng' || h === 'lon' || h === 'longitude');
  const refIdx = headers.findIndex((h) => h.includes('ref') || h === 'actual' || h === 'truth');
  const predIdx = headers.findIndex((h) => h.includes('pred') || h === 'detected');

  if (latIdx === -1 || lngIdx === -1 || refIdx === -1 || predIdx === -1) {
    return {
      points: [],
      error:
        'CSV requires columns: lat, lng (or lon), reference_label, predicted_label (plus optional id, district, reference_source, notes).',
    };
  }

  const idIdx = headers.indexOf('id');
  const distIdx = headers.indexOf('district');
  const srcIdx = headers.findIndex((h) => h.includes('source') || h.includes('image'));
  const notesIdx = headers.indexOf('notes');

  const parseLabel = (val: string): ReferenceLabel => {
    const v = val.trim().toLowerCase();
    return v === '1' || v === 'true' || v === 'loss' || v === 'forest_loss' || v === 'yes'
      ? 'forest_loss'
      : 'no_loss';
  };

  const points: ValidationPoint[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const lat = Number(cols[latIdx]);
    const lng = Number(cols[lngIdx]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

    points.push({
      id: idIdx !== -1 && cols[idIdx] ? cols[idIdx] : `VAL-${String(i).padStart(3, '0')}`,
      lat,
      lng,
      district: distIdx !== -1 && cols[distIdx] ? cols[distIdx] : 'Bostanlyk District',
      referenceLabel: parseLabel(cols[refIdx]),
      predictedLabel: parseLabel(cols[predIdx]),
      referenceSource:
        srcIdx !== -1 && cols[srcIdx] ? cols[srcIdx] : 'High-res visual interpretation',
      notes: notesIdx !== -1 && cols[notesIdx] ? cols[notesIdx] : '',
      validatedAt: new Date().toISOString().slice(0, 10),
      isDemo: false,
    });
  }

  if (points.length === 0) {
    return { points: [], error: 'No valid coordinate rows could be parsed from the CSV.' };
  }

  return { points };
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportIncidentsAsGeoJson(
  features: ForestIncidentFeature[],
  filename = 'ecolens_incidents.geojson'
): void {
  const fc: IncidentFeatureCollection = {
    type: 'FeatureCollection',
    metadata: {
      source: 'EcoLens Export',
      importedAt: new Date().toISOString(),
    },
    features,
  };
  downloadTextFile(filename, JSON.stringify(fc, null, 2), 'application/geo+json');
}

export function exportCsvRows(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const escape = (v: unknown) => {
    const str = v === null || v === undefined ? '' : String(v);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  downloadTextFile(filename, csv, 'text/csv;charset=utf-8;');
}
