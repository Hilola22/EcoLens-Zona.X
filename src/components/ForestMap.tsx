import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Plus,
  Minus,
  Maximize2,
  Minimize2,
  RotateCcw,
  Ruler,
  Download,
  Compass,
  Layers,
  Trash2,
  AlertCircle,
  Columns2,
  RefreshCw,
  X,
  Calendar,
  MoveHorizontal,
  Info,
} from 'lucide-react';
import { EnrichedIncident, useForestGuard } from '../context/ForestGuardContext';
import { HANSEN_BOSTANLYK_BOUNDARY } from '../data/hansenBostanlykAdapter';
import { REGION_METADATA } from '../data/uzbekistanDemoData';
import { isPointInTerritory } from '../services/territoryService';
import {
  CompositeYear,
  getTerrascopeLayerDescriptor,
  MapBasemapMode,
  OSM_STANDARD_METADATA,
  OSM_STANDARD_TILE_URL,
  TERRASCOPE_WMS_ENDPOINT,
  WmsLayerDescriptor,
} from '../services/wmsLayers';
import { InspectorTerritoryId } from '../types/forest';
import {
  calculateGeoJsonAreaHa,
  exportIncidentsAsGeoJson,
  getGeometryCentroid,
  haversineDistanceMeters,
} from '../utils/geo';

export type BasemapId = MapBasemapMode;

export interface MapMarkerOverlay {
  id: string;
  coords: [number, number];
  label: string;
  subtitle?: string;
  color?: string;
  radius?: number;
  incidentId?: string;
}

export interface TimelineYearStat {
  year: number;
  polygonCount: number;
  lossHa: number;
}

export interface TimelineFilterConfig {
  years: readonly number[];
  selectedYear: number | null;
  onSelectYear: (year: number | null) => void;
  yearStats?: TimelineYearStat[];
}

export interface ForestMapProps {
  heightClass?: string;
  incidentsOverride?: EnrichedIncident[];
  onIncidentSelect?: (id: string) => void;
  showFullControls?: boolean;
  focusIncidentId?: string | null;
  pilotBostanlykOnly?: boolean;
  insufficientDataGeoJson?: GeoJSON.FeatureCollection | null;
  nonForestGeoJson?: GeoJSON.FeatureCollection | null;
  boundaryOverrideGeoJson?: GeoJSON.FeatureCollection | null;
  isReferenceOnlyMode?: boolean;
  exportFilename?: string;
  lockToBoundary?: boolean;
  markerOverlays?: MapMarkerOverlay[];
  legendVariant?: 'government' | 'inspector' | 'advisor' | 'validation';
  compactDefault?: boolean;
  pickerCoords?: [number, number] | null;
  pickerBoundaryTerritoryId?: InspectorTerritoryId;
  pickerOutsideWarning?: string;
  onPickCoordinate?: (coords: [number, number]) => void;
  defaultBasemap?: MapBasemapMode;
  timelineFilter?: TimelineFilterConfig;
  autoZoomOnSelect?: boolean;
}

function buildInverseMaskGeoJson(
  boundary: GeoJSON.FeatureCollection
): GeoJSON.FeatureCollection {
  const holes: number[][][] = [];
  boundary.features.forEach((feat) => {
    const g = feat.geometry;
    if (!g) return;
    if (g.type === 'Polygon' && g.coordinates[0]) {
      holes.push(g.coordinates[0]);
    } else if (g.type === 'MultiPolygon') {
      g.coordinates.forEach((poly) => {
        if (poly[0]) holes.push(poly[0]);
      });
    }
  });

  const outerWorldRing: number[][] = [
    [-180, -85],
    [180, -85],
    [180, 85],
    [-180, 85],
    [-180, -85],
  ];

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { role: 'outside_mask' },
        geometry: {
          type: 'Polygon',
          coordinates: [outerWorldRing, ...holes],
        },
      },
    ],
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const MIN_WMS_DISPATCH_GAP_MS = 180;
let nextWmsDispatchAt = 0;

type CancelableTileImg = HTMLImageElement & {
  __fgCancel?: () => void;
};

class ThrottledWmsLayer extends L.TileLayer.WMS {
  private layerDestroyed = false;
  private timerIds = new Set<number>();
  private unloadHandlerBound = false;

  private scheduleTimer(fn: () => void, delayMs: number): number {
    const id = window.setTimeout(() => {
      this.timerIds.delete(id);
      fn();
    }, delayMs);
    this.timerIds.add(id);
    return id;
  }

  private cancelTimer(id: number | null): void {
    if (id === null) return;
    window.clearTimeout(id);
    this.timerIds.delete(id);
  }

  private handleTileUnload = (ev: L.TileEvent): void => {
    const img = ev.tile as CancelableTileImg | undefined;
    img?.__fgCancel?.();
  };

  onAdd(map: L.Map): this {
    this.layerDestroyed = false;
    this.timerIds.clear();
    if (!this.unloadHandlerBound) {
      this.on('tileunload', this.handleTileUnload);
      this.unloadHandlerBound = true;
    }
    return super.onAdd(map);
  }

  onRemove(map: L.Map): this {
    this.layerDestroyed = true;
    this.timerIds.forEach((id) => window.clearTimeout(id));
    this.timerIds.clear();
    if (this.unloadHandlerBound) {
      this.off('tileunload', this.handleTileUnload);
      this.unloadHandlerBound = false;
    }
    return super.onRemove(map);
  }

  createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const tile = document.createElement('img') as CancelableTileImg;
    tile.alt = '';
    tile.setAttribute('role', 'presentation');

    const tileUrl = this.getTileUrl(coords);
    let attempts = 0;
    let settled = false;
    let cancelled = false;
    let pendingTimerId: number | null = null;

    tile.__fgCancel = () => {
      if (cancelled || settled) return;
      cancelled = true;
      settled = true;
      this.cancelTimer(pendingTimerId);
      pendingTimerId = null;
    };

    tile.onload = () => {
      if (settled || cancelled) return;
      settled = true;
      done(undefined, tile);
    };

    tile.onerror = () => {
      if (settled || cancelled || this.layerDestroyed || tile.src.startsWith('data:')) {
        settled = true;
        return;
      }
      if (attempts < 1) {
        attempts += 1;
        pendingTimerId = this.scheduleTimer(() => {
          pendingTimerId = null;
          scheduleDispatch();
        }, 850);
        return;
      }
      settled = true;
      done(new Error('WMS tile load failed'), tile);
    };

    const scheduleDispatch = () => {
      if (this.layerDestroyed || cancelled || settled || !this._map) {
        settled = true;
        return;
      }

      const now = Date.now();
      const base = Math.max(now, Math.min(nextWmsDispatchAt, now + 2200));
      const waitMs = Math.max(0, base - now);
      nextWmsDispatchAt = base + MIN_WMS_DISPATCH_GAP_MS;

      if (waitMs > 0) {
        pendingTimerId = this.scheduleTimer(() => {
          pendingTimerId = null;
          if (!this.layerDestroyed && !cancelled && !settled && this._map && tile.parentNode) {
            tile.src = tileUrl;
          } else {
            settled = true;
          }
        }, waitMs);
      } else if (tile.parentNode) {
        tile.src = tileUrl;
      } else {
        settled = true;
      }
    };

    // Defer 1 tick so Leaflet finishes appending tile to DOM before dispatch
    pendingTimerId = this.scheduleTimer(() => {
      pendingTimerId = null;
      scheduleDispatch();
    }, 16);

    return tile;
  }
}

function createWmsTileLayer(
  descriptor: WmsLayerDescriptor,
  paneName: string
): L.TileLayer.WMS {
  return new ThrottledWmsLayer(TERRASCOPE_WMS_ENDPOINT, {
    layers: descriptor.wmsLayerName,
    format: 'image/png',
    transparent: descriptor.transparent,
    version: '1.3.0',
    crs: L.CRS.EPSG3857,
    opacity: descriptor.opacity,
    pane: paneName,
    tileSize: 256,
    maxZoom: 19,
    maxNativeZoom: 14,
    keepBuffer: 0,
    updateWhenIdle: true,
    updateWhenZooming: false,
    attribution: descriptor.attribution,
  });
}

export const ForestMap: React.FC<ForestMapProps> = ({
  heightClass = 'h-[440px]',
  incidentsOverride,
  onIncidentSelect,
  showFullControls = true,
  focusIncidentId,
  pilotBostanlykOnly = true,
  insufficientDataGeoJson = null,
  nonForestGeoJson = null,
  boundaryOverrideGeoJson = null,
  exportFilename,
  lockToBoundary = false,
  markerOverlays = [],
  legendVariant = 'government',
  compactDefault = false,
  pickerCoords = null,
  pickerBoundaryTerritoryId,
  pickerOutsideWarning,
  onPickCoordinate,
  defaultBasemap = 'satellite',
  timelineFilter,
  autoZoomOnSelect = true,
}) => {
  const {
    filteredIncidents,
    selectedIncidentId,
    setSelectedIncidentId,
    t,
  } = useForestGuard();

  const incidentsToShow = useMemo(() => {
    const base = incidentsOverride ?? filteredIncidents;
    if (!pilotBostanlykOnly) return base;
    return base.filter((i) => i.feature.properties.region_id === 'bostanlyk');
  }, [incidentsOverride, filteredIncidents, pilotBostanlykOnly]);

  const activeBoundary = useMemo(
    () => boundaryOverrideGeoJson || HANSEN_BOSTANLYK_BOUNDARY,
    [boundaryOverrideGeoJson]
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Raster layers for single view & single-map Copernicus curtain comparison
  const osmUnderlayRef = useRef<L.TileLayer | null>(null);
  const wmsPrimaryRef = useRef<L.TileLayer.WMS | null>(null); // Right / Single (2021 or Forest/NDVI)
  const wmsLeftCompareRef = useRef<L.TileLayer.WMS | null>(null); // Left (2020)
  const mountedPrimaryDescIdRef = useRef<string | null>(null);
  const mountedLeftDescIdRef = useRef<string | null>(null);
  const lastRetryTokenRef = useRef<number>(0);

  const panesRef = useRef<{
    wmsLeft: HTMLElement;
    wmsRight: HTMLElement;
  } | null>(null);

  const groupsRef = useRef<{
    mask: L.LayerGroup;
    boundary: L.LayerGroup;
    reference: L.LayerGroup;
    lossPolygons: L.LayerGroup;
    markers: L.LayerGroup;
    picker: L.LayerGroup;
    measure: L.LayerGroup;
  } | null>(null);

  const [basemap, setBasemap] = useState<MapBasemapMode>(defaultBasemap);
  const [compositeYear, setCompositeYear] = useState<CompositeYear>('2021');
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [splitRatio, setSplitRatio] = useState<number>(0.5);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);

  const [retryToken, setRetryToken] = useState<number>(0);
  const [failedLayer, setFailedLayer] = useState<WmsLayerDescriptor | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(10);

  const [outsideWarningVisible, setOutsideWarningVisible] = useState(false);
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cursorCoords, setCursorCoords] = useState<[number, number] | null>(null);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<Array<[number, number]>>([]);

  const supportsYearComparison = basemap === 'satellite' || basemap === 'ndvi';
  const isCompareActive = compareMode && supportsYearComparison;
  const activeSelectionId = focusIncidentId !== undefined ? focusIncidentId : selectedIncidentId;

  const lastZoomedSelectionRef = useRef<string | null>(null);

  const callbacksRef = useRef({
    onIncidentSelect,
    onPickCoordinate,
    pickerBoundaryTerritoryId,
    measureMode,
    focusIncidentId,
  });
  callbacksRef.current = {
    onIncidentSelect,
    onPickCoordinate,
    pickerBoundaryTerritoryId,
    measureMode,
    focusIncidentId,
  };

  // Clip helper for single-map Copernicus curtain wipe (2020 left / 2021 right)
  const applyWmsCurtainClip = useCallback(
    (ratio: number, compareEnabled: boolean) => {
      const map = mapRef.current;
      const panes = panesRef.current;
      if (!map || !panes) return;

      if (!compareEnabled) {
        panes.wmsLeft.style.clip = 'auto';
        panes.wmsRight.style.clip = 'auto';
        return;
      }

      const size = map.getSize();
      if (size.x <= 0 || size.y <= 0) return;

      const splitPx = Math.round(size.x * ratio);
      const nwL = map.containerPointToLayerPoint([0, 0]);
      const seL = map.containerPointToLayerPoint([splitPx, size.y]);
      const nwR = map.containerPointToLayerPoint([splitPx, 0]);
      const seR = map.containerPointToLayerPoint([size.x, size.y]);

      panes.wmsLeft.style.clip = `rect(${nwL.y}px, ${seL.x}px, ${seL.y}px, ${nwL.x}px)`;
      panes.wmsRight.style.clip = `rect(${nwR.y}px, ${seR.x}px, ${seR.y}px, ${nwR.x}px)`;
    },
    []
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: REGION_METADATA.bostanlyk.center,
      zoom: 10,
      zoomControl: false,
      attributionControl: false,
    });

    // Dedicated raster panes below vector layers so OSM < 2020 WMS < 2021 WMS < vectors
    const wmsLeftPane = map.createPane('fgWmsLeftPane');
    wmsLeftPane.style.zIndex = '205';
    wmsLeftPane.style.pointerEvents = 'none';

    const wmsRightPane = map.createPane('fgWmsRightPane');
    wmsRightPane.style.zIndex = '206';
    wmsRightPane.style.pointerEvents = 'none';

    panesRef.current = {
      wmsLeft: wmsLeftPane,
      wmsRight: wmsRightPane,
    };

    // Explicit vector zIndex panes strictly above raster satellite/forest/NDVI layers
    const maskPane = map.createPane('fgMaskPane');
    maskPane.style.zIndex = '410';
    maskPane.style.pointerEvents = 'none';

    const boundaryPane = map.createPane('fgBoundaryPane');
    boundaryPane.style.zIndex = '420';
    boundaryPane.style.pointerEvents = 'none';

    const refPane = map.createPane('fgRefPane');
    refPane.style.zIndex = '430';

    const lossPane = map.createPane('fgLossPane');
    lossPane.style.zIndex = '450';

    const markersPane = map.createPane('fgMarkersPane');
    markersPane.style.zIndex = '470';

    // Always-on OSM Standard underlay guarantees instant fallback and street context
    const osmUnderlay = L.tileLayer(OSM_STANDARD_TILE_URL, {
      attribution: OSM_STANDARD_METADATA.attribution,
      maxZoom: 19,
      maxNativeZoom: 19,
      zIndex: 1,
    });
    osmUnderlay.addTo(map);
    osmUnderlay.bringToBack();
    osmUnderlayRef.current = osmUnderlay;

    groupsRef.current = {
      mask: L.layerGroup().addTo(map),
      boundary: L.layerGroup().addTo(map),
      reference: L.layerGroup().addTo(map),
      lossPolygons: L.layerGroup().addTo(map),
      markers: L.layerGroup().addTo(map),
      picker: L.layerGroup().addTo(map),
      measure: L.layerGroup().addTo(map),
    };
    mapRef.current = map;

    const bounds = L.geoJSON(activeBoundary).getBounds();
    requestAnimationFrame(() => {
      if (!mapRef.current) return;
      map.invalidateSize({ animate: false });
      if (bounds.isValid() && !callbacksRef.current.focusIncidentId) {
        map.fitBounds(bounds, { padding: [22, 22] });
      }
      if (bounds.isValid() && lockToBoundary) {
        map.setMaxBounds(bounds.pad(0.08));
        map.setMinZoom(10);
        (map as L.Map & { options: L.MapOptions }).options.maxBoundsViscosity = 1.0;
      }
      setCurrentZoom(map.getZoom());
    });

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords([e.latlng.lat, e.latlng.lng]);
    });

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (callbacksRef.current.measureMode) {
        setMeasurePoints((prev) => [...prev, [e.latlng.lat, e.latlng.lng]]);
        return;
      }
      if (!callbacksRef.current.onPickCoordinate) return;
      const candidate: [number, number] = [
        Number(e.latlng.lat.toFixed(5)),
        Number(e.latlng.lng.toFixed(5)),
      ];
      if (
        callbacksRef.current.pickerBoundaryTerritoryId &&
        !isPointInTerritory(candidate, callbacksRef.current.pickerBoundaryTerritoryId)
      ) {
        setOutsideWarningVisible(true);
        return;
      }
      setOutsideWarningVisible(false);
      callbacksRef.current.onPickCoordinate(candidate);
    });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mapElRef.current) {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      observer.observe(mapElRef.current);
    }

    return () => {
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      panesRef.current = null;
      groupsRef.current = null;
      osmUnderlayRef.current = null;
      wmsPrimaryRef.current = null;
      wmsLeftCompareRef.current = null;
      mountedPrimaryDescIdRef.current = null;
      mountedLeftDescIdRef.current = null;
    };
  }, []);

  // Re-fit bounds whenever boundary / territory changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    setOutsideWarningVisible(false);
    const bounds = L.geoJSON(activeBoundary).getBounds();
    if (!bounds.isValid()) return;

    if (lockToBoundary) {
      map.setMaxBounds(bounds.pad(0.08));
      map.setMinZoom(10);
      (map as L.Map & { options: L.MapOptions }).options.maxBoundsViscosity = 1.0;
    } else {
      map.setMaxBounds(undefined as unknown as L.LatLngBoundsExpression);
      map.setMinZoom(2);
    }

    if (!focusIncidentId) {
      map.fitBounds(bounds, { padding: [22, 22] });
    }
  }, [activeBoundary, focusIncidentId, lockToBoundary]);

  // Keep curtain clip aligned during pan / zoom / resize / slider drag
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClipUpdate = () => applyWmsCurtainClip(splitRatio, isCompareActive);
    handleClipUpdate();

    if (!isCompareActive) return;

    map.on('move zoom viewreset resize', handleClipUpdate);
    return () => {
      map.off('move zoom viewreset resize', handleClipUpdate);
    };
  }, [splitRatio, isCompareActive, applyWmsCurtainClip]);

  // Manage Terrascope WMS layer(s): Single View OR Copernicus 2020 / 2021 Curtain Wipe
  // Reuses matching already-mounted layers so entering Compare 2020 | 2021 from 2021 never re-fetches 2021 tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let isEffectActive = true;

    const removePrimary = () => {
      if (wmsPrimaryRef.current && map.hasLayer(wmsPrimaryRef.current)) {
        map.removeLayer(wmsPrimaryRef.current);
      }
      wmsPrimaryRef.current = null;
      mountedPrimaryDescIdRef.current = null;
    };

    const removeLeft = () => {
      if (wmsLeftCompareRef.current && map.hasLayer(wmsLeftCompareRef.current)) {
        map.removeLayer(wmsLeftCompareRef.current);
      }
      wmsLeftCompareRef.current = null;
      mountedLeftDescIdRef.current = null;
    };

    const attachMonitor = (layer: L.TileLayer.WMS, descriptor: WmsLayerDescriptor) => {
      let loaded = 0;
      let errors = 0;

      layer.on('tileload', () => {
        if (!isEffectActive) return;
        loaded += 1;
        if (loaded === 1) {
          setFailedLayer(null);
        }
      });

      layer.on('tileerror', () => {
        if (!isEffectActive) return;
        errors += 1;
        if ((errors >= 3 && loaded === 0) || errors >= 6) {
          if (map.hasLayer(layer)) {
            map.removeLayer(layer);
          }
          if (wmsPrimaryRef.current === layer) {
            wmsPrimaryRef.current = null;
            mountedPrimaryDescIdRef.current = null;
          }
          if (wmsLeftCompareRef.current === layer) {
            wmsLeftCompareRef.current = null;
            mountedLeftDescIdRef.current = null;
          }
          setFailedLayer(descriptor);
        }
      });
    };

    // Only force-remount when Retry was explicitly clicked
    if (lastRetryTokenRef.current !== retryToken) {
      lastRetryTokenRef.current = retryToken;
      removePrimary();
      removeLeft();
    }

    setFailedLayer(null);

    if (basemap === 'standard') {
      removePrimary();
      removeLeft();
      return () => {
        isEffectActive = false;
      };
    }

    const desiredLeftDesc = isCompareActive
      ? getTerrascopeLayerDescriptor(basemap, '2020')
      : basemap !== 'forest' && compositeYear === '2020'
        ? getTerrascopeLayerDescriptor(basemap, '2020')
        : null;

    const desiredRightDesc = isCompareActive
      ? getTerrascopeLayerDescriptor(basemap, '2021')
      : basemap === 'forest' || compositeYear === '2021'
        ? getTerrascopeLayerDescriptor(basemap, '2021')
        : null;

    if (!desiredLeftDesc) {
      removeLeft();
    } else if (mountedLeftDescIdRef.current !== desiredLeftDesc.id) {
      removeLeft();
      const layerLeft = createWmsTileLayer(desiredLeftDesc, 'fgWmsLeftPane');
      attachMonitor(layerLeft, desiredLeftDesc);
      layerLeft.addTo(map);
      wmsLeftCompareRef.current = layerLeft;
      mountedLeftDescIdRef.current = desiredLeftDesc.id;
    }

    if (!desiredRightDesc) {
      removePrimary();
    } else if (mountedPrimaryDescIdRef.current !== desiredRightDesc.id) {
      removePrimary();
      const layerRight = createWmsTileLayer(desiredRightDesc, 'fgWmsRightPane');
      attachMonitor(layerRight, desiredRightDesc);
      layerRight.addTo(map);
      wmsPrimaryRef.current = layerRight;
      mountedPrimaryDescIdRef.current = desiredRightDesc.id;
    }

    requestAnimationFrame(() => applyWmsCurtainClip(splitRatio, isCompareActive));

    return () => {
      isEffectActive = false;
    };
  }, [basemap, compositeYear, isCompareActive, retryToken, applyWmsCurtainClip]);

  // Pointer drag handling for Copernicus curtain wipe divider
  useEffect(() => {
    if (!isDraggingSplit) return;

    const updateSplitFromClientX = (clientX: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const raw = (clientX - rect.left) / rect.width;
      const clamped = Math.max(0.06, Math.min(0.94, raw));
      setSplitRatio(clamped);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateSplitFromClientX(e.clientX);
    };

    const handlePointerUp = () => {
      setIsDraggingSplit(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDraggingSplit]);

  // Render measurement geometries
  useEffect(() => {
    const groups = groupsRef.current;
    if (!groups) return;
    groups.measure.clearLayers();
    if (measurePoints.length === 0) return;

    measurePoints.forEach((pt, idx) => {
      L.circleMarker(pt, {
        pane: 'fgMarkersPane',
        radius: 4.5,
        color: '#163D2B',
        fillColor: '#FFFFFF',
        fillOpacity: 1,
        weight: 2,
      })
        .bindTooltip(`P${idx + 1}`, { direction: 'top' })
        .addTo(groups.measure);
    });

    if (measurePoints.length >= 2) {
      L.polyline(measurePoints, {
        pane: 'fgMarkersPane',
        color: '#F59E0B',
        weight: 2.5,
        dashArray: '5,4',
      }).addTo(groups.measure);
    }

    if (measurePoints.length >= 3) {
      L.polygon(measurePoints, {
        pane: 'fgMarkersPane',
        color: '#F59E0B',
        weight: 2,
        fillColor: '#F59E0B',
        fillOpacity: 0.18,
      }).addTo(groups.measure);
    }
  }, [measurePoints]);

  // Render coordinate picker pin
  useEffect(() => {
    const groups = groupsRef.current;
    if (!groups) return;
    groups.picker.clearLayers();
    if (!pickerCoords) return;

    L.circleMarker(pickerCoords, {
      pane: 'fgMarkersPane',
      radius: 8,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#F97316',
      fillOpacity: 0.96,
    })
      .bindTooltip(`${pickerCoords[0].toFixed(4)}° N, ${pickerCoords[1].toFixed(4)}° E`, {
        direction: 'top',
      })
      .addTo(groups.picker)
      .bringToFront();
  }, [pickerCoords]);

  // Render Boundary, Inverse Mask, Reference Layers, 42 Red Loss Polygons & Marker Overlays
  useEffect(() => {
    const map = mapRef.current;
    const groups = groupsRef.current;
    if (!map || !groups) return;

    const isDistrictZoom = currentZoom <= 12;
    const isDarkBackdrop = basemap === 'satellite' && !failedLayer;

    // Outside-boundary mask so Bostanlyk / territory stays visually crisp
    groups.mask.clearLayers();
    const maskFc = buildInverseMaskGeoJson(activeBoundary);
    L.geoJSON(maskFc, {
      pane: 'fgMaskPane',
      interactive: false,
      style: {
        stroke: false,
        fillColor: isDarkBackdrop ? '#070E0A' : '#EEF2EF',
        fillOpacity: isDarkBackdrop ? 0.42 : 0.52,
      },
    }).addTo(groups.mask);

    // Clean district or inspector territory outline
    groups.boundary.clearLayers();
    L.geoJSON(activeBoundary, {
      pane: 'fgBoundaryPane',
      interactive: false,
      style: {
        color: isDarkBackdrop ? '#A7F3D0' : '#163D2B',
        weight: 2,
        opacity: isDarkBackdrop ? 0.9 : 0.85,
        fillOpacity: 0,
      },
    }).addTo(groups.boundary);

    // Reference overlays (validation / non-forest masks)
    groups.reference.clearLayers();
    if (nonForestGeoJson && nonForestGeoJson.features.length > 0) {
      L.geoJSON(nonForestGeoJson, {
        pane: 'fgRefPane',
        style: {
          color: '#64748B',
          weight: 1,
          fillColor: '#94A3B8',
          fillOpacity: 0.25,
        },
      }).addTo(groups.reference);
    }
    if (insufficientDataGeoJson && insufficientDataGeoJson.features.length > 0) {
      L.geoJSON(insufficientDataGeoJson, {
        pane: 'fgRefPane',
        style: {
          color: '#64748B',
          weight: 1.5,
          dashArray: '4,3',
          fillColor: '#94A3B8',
          fillOpacity: 0.48,
        },
      }).addTo(groups.reference);
    }

    // Forest loss polygons: transparent red fills + crisp outlines above satellite imagery
    groups.lossPolygons.clearLayers();
    incidentsToShow.forEach(({ feature }) => {
      const p = feature.properties;
      const isSelected = p.id === activeSelectionId;
      const isHansen = p.data_source.includes('Hansen');

      const geoLayer = L.geoJSON(feature as unknown as GeoJSON.GeoJsonObject, {
        pane: 'fgLossPane',
        style: {
          color: isSelected ? '#FFFFFF' : '#EF4444',
          weight: isSelected ? 2.6 : 1.8,
          opacity: isSelected ? 1 : 0.95,
          fillColor: '#DC2626',
          fillOpacity: isSelected ? 0.52 : 0.34,
        },
      });

      const yearText =
        p.loss_year !== null ? `${t.monitoringUi.observationYear}: ${p.loss_year}<br/>` : '';
      const areaText =
        p.area_ha !== null
          ? `${t.monitoringUi.areaLabel}: ${p.area_ha.toFixed(isHansen ? 4 : 2)} ${t.common.hectares}`
          : `${t.monitoringUi.areaLabel}: ${t.notAvailable}`;
      const tooltipHtml = `<div style="font-size:11px;line-height:1.4"><strong>${p.id}</strong><br/>${yearText}${areaText}</div>`;

      const handleSelect = () => {
        if (callbacksRef.current.measureMode) return;
        setSelectedIncidentId(p.id);
        callbacksRef.current.onIncidentSelect?.(p.id);
      };

      geoLayer.bindTooltip(tooltipHtml);
      geoLayer.on('click', handleSelect);
      geoLayer.addTo(groups.lossPolygons);

      // At low zoom (<= 12), make sub-hectare polygons easily discoverable without changing GeoJSON geometry
      const centroid = getGeometryCentroid(feature.geometry);
      const hitTarget = L.circleMarker(centroid, {
        pane: 'fgLossPane',
        radius: isSelected ? 11 : isDistrictZoom ? 7.5 : 5,
        color: isSelected ? '#FFFFFF' : '#EF4444',
        weight: isSelected ? 2 : isDistrictZoom ? 1.5 : 0,
        opacity: isSelected ? 0.95 : isDistrictZoom ? 0.85 : 0,
        fillColor: '#EF4444',
        fillOpacity: isSelected ? 0.25 : isDistrictZoom ? 0.32 : 0,
      });
      hitTarget.bindTooltip(tooltipHtml);
      hitTarget.on('click', handleSelect);
      hitTarget.addTo(groups.lossPolygons);

      if (isSelected) {
        geoLayer.bringToFront();
        hitTarget.bringToFront();
      }
    });

    // Inspection / reference markers
    groups.markers.clearLayers();
    markerOverlays.forEach((mk) => {
      const marker = L.circleMarker(mk.coords, {
        pane: 'fgMarkersPane',
        radius: mk.radius ?? 5.5,
        color: '#FFFFFF',
        weight: 2,
        fillColor: mk.color || '#F97316',
        fillOpacity: 0.95,
      });
      marker.bindTooltip(
        `<div style="font-size:11px;line-height:1.35"><strong>${mk.label}</strong>${
          mk.subtitle ? `<br/>${mk.subtitle}` : ''
        }</div>`
      );
      if (mk.incidentId) {
        const linkedId = mk.incidentId;
        marker.on('click', () => {
          if (callbacksRef.current.measureMode) return;
          setSelectedIncidentId(linkedId);
          callbacksRef.current.onIncidentSelect?.(linkedId);
        });
      }
      marker.addTo(groups.markers);
      marker.bringToFront();
    });
  }, [
    activeBoundary,
    basemap,
    failedLayer,
    currentZoom,
    incidentsToShow,
    activeSelectionId,
    insufficientDataGeoJson,
    nonForestGeoJson,
    markerOverlays,
    setSelectedIncidentId,
    t,
  ]);

  // Smooth zoom to selected / focused polygon when selection ID changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !autoZoomOnSelect) return;

    if (!activeSelectionId) {
      lastZoomedSelectionRef.current = null;
      return;
    }

    if (lastZoomedSelectionRef.current === activeSelectionId) return;

    const target = incidentsToShow.find(
      (i) => i.feature.properties.id === activeSelectionId
    );
    if (!target) return;

    const targetBounds = L.geoJSON(
      target.feature as unknown as GeoJSON.GeoJsonObject
    ).getBounds();
    if (!targetBounds.isValid()) return;

    lastZoomedSelectionRef.current = activeSelectionId;
    const duration = prefersReducedMotion() ? 0 : 0.65;
    map.flyToBounds(targetBounds, {
      maxZoom: 15,
      padding: [64, 64],
      duration,
    });
  }, [activeSelectionId, incidentsToShow, autoZoomOnSelect]);

  // Fullscreen listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const fsActive = Boolean(document.fullscreenElement === containerRef.current);
      setIsFullscreen(fsActive);
      requestAnimationFrame(() => {
        mapRef.current?.invalidateSize({ animate: false });
      });
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = L.geoJSON(activeBoundary).getBounds();
    if (!bounds.isValid()) return;
    lastZoomedSelectionRef.current = null;
    map.flyToBounds(bounds, {
      padding: [24, 24],
      duration: prefersReducedMotion() ? 0 : 0.55,
    });
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const activeDescriptor = getTerrascopeLayerDescriptor(basemap, compositeYear);

  const activeMetadataSummary = useMemo(() => {
    if (failedLayer || basemap === 'standard') {
      return {
        year: failedLayer ? t.mapUi.osmFallbackBadge : OSM_STANDARD_METADATA.datasetYear,
        resolution: OSM_STANDARD_METADATA.resolution,
        source: OSM_STANDARD_METADATA.source,
        attribution: OSM_STANDARD_METADATA.attribution,
        layerId: 'OSM Standard',
      };
    }
    const desc = activeDescriptor!;
    return {
      year: isCompareActive
        ? `2020 ↔ 2021 (${t.mapUi.annualTagShort})`
        : `${desc.datasetYear} (${t.mapUi.annualTagShort})`,
      resolution: desc.resolution,
      source: desc.source,
      attribution: desc.attribution,
      layerId: isCompareActive
        ? basemap === 'satellite'
          ? 's2rgbnir-10m-{2020,2021}'
          : 'ndvi-10m-{2020,2021}'
        : desc.wmsLayerName,
    };
  }, [failedLayer, basemap, activeDescriptor, isCompareActive, t.mapUi]);

  const measurementStats = useMemo(() => {
    if (measurePoints.length < 2) return null;
    let totalMeters = 0;
    for (let i = 1; i < measurePoints.length; i++) {
      totalMeters += haversineDistanceMeters(measurePoints[i - 1], measurePoints[i]);
    }
    let areaHa = 0;
    if (measurePoints.length >= 3) {
      const ring = [
        ...measurePoints.map(([lat, lng]) => [lng, lat]),
        [measurePoints[0][1], measurePoints[0][0]],
      ];
      areaHa = calculateGeoJsonAreaHa({ type: 'Polygon', coordinates: [ring] });
    }
    return { totalMeters: Math.round(totalMeters), areaHa };
  }, [measurePoints]);

  const maxTimelineHa = useMemo(() => {
    if (!timelineFilter?.yearStats?.length) return 1;
    return Math.max(1, ...timelineFilter.yearStats.map((s) => s.lossHa));
  }, [timelineFilter]);

  const hasInspectionMarkers =
    legendVariant === 'government' &&
    markerOverlays.some((m) => (m.color || '#F97316') === '#F97316');
  const hasWaterMarkers = markerOverlays.some((m) => m.color === '#0064C8');

  const compareLeftTag =
    basemap === 'ndvi'
      ? `2020 NDVI · ${t.mapUi.annualTagShort}`
      : `2020 Sentinel-2 RGB · ${t.mapUi.annualTagShort}`;
  const compareRightTag =
    basemap === 'ndvi'
      ? `2021 NDVI · ${t.mapUi.annualTagShort}`
      : `2021 Sentinel-2 RGB · ${t.mapUi.annualTagShort}`;

  return (
    <div className="space-y-1.5">
      <div
        ref={containerRef}
        className={`relative overflow-hidden rounded-2xl border border-slate-200/90 bg-[#0E1812] shadow-xs dark:border-slate-800 ${
          isFullscreen ? 'h-screen w-screen rounded-none border-0' : heightClass
        }`}
      >
        {/* Map Canvas */}
        <div ref={mapElRef} className="h-full w-full" />

        {/* Copernicus Curtain Wipe Divider Overlay (Single Map, Synced 2020 vs 2021) */}
        {isCompareActive && !failedLayer && (
          <div className="pointer-events-none absolute inset-0 z-[390] select-none">
            {/* Vertical split hairline */}
            <div
              className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_8px_rgba(0,0,0,0.65)]"
              style={{ left: `${splitRatio * 100}%` }}
            >
              {/* Draggable Copernicus Handle */}
              <button
                type="button"
                role="slider"
                tabIndex={0}
                aria-label={t.mapUi.dragToCompareHint}
                aria-valuemin={6}
                aria-valuemax={94}
                aria-valuenow={Math.round(splitRatio * 100)}
                title={t.mapUi.dragToCompareHint}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingSplit(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    setSplitRatio((r) => Math.max(0.06, r - 0.04));
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    setSplitRatio((r) => Math.min(0.94, r + 0.04));
                  }
                }}
                className={`pointer-events-auto absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-white bg-[#112419]/92 text-white shadow-lg transition-transform hover:scale-105 focus:ring-2 focus:ring-[#9CE0B6] focus:outline-none ${
                  isDraggingSplit ? 'scale-110 bg-[#287A4B]' : ''
                }`}
              >
                <MoveHorizontal className="h-4 w-4" />
              </button>
            </div>

            {/* 2020 & 2021 Clear Composite Labels */}
            <div className="absolute top-14 left-3 rounded-lg border border-white/25 bg-[#0D1711]/82 px-2.5 py-1 font-mono text-[10px] font-semibold text-white shadow-sm backdrop-blur-md sm:top-3 sm:left-auto sm:right-auto sm:translate-x-0 md:bottom-auto">
              <span className="sr-only">Left layer: </span>
              {compareLeftTag}
            </div>
            <div
              className={`absolute right-13 rounded-lg border border-white/25 bg-[#0D1711]/82 px-2.5 py-1 font-mono text-[10px] font-semibold text-white shadow-sm backdrop-blur-md ${
                timelineFilter ? 'bottom-16 sm:bottom-16' : 'bottom-9 sm:bottom-8'
              }`}
            >
              {compareRightTag}
            </div>
          </div>
        )}

        {/* Top Left: Compact Floating GIS Layer Controls */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-14 z-[400] flex flex-col items-start gap-1.5">
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1.5">
            {/* 4 Mode Pill Switcher: Satellite | Forest | NDVI | Standard */}
            <div
              className="flex max-w-full items-center overflow-x-auto rounded-xl border border-slate-200/80 bg-white/92 p-0.5 shadow-md backdrop-blur-md dark:border-slate-700/90 dark:bg-[#0F1913]/92"
              role="group"
              aria-label={t.mapUi.layers}
            >
              {(
                [
                  { id: 'satellite', label: t.mapUi.satelliteMap },
                  { id: 'forest', label: t.mapUi.forestMap },
                  { id: 'ndvi', label: t.mapUi.ndviMap },
                  { id: 'standard', label: t.mapUi.standardMap },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBasemap(b.id);
                    if (b.id !== 'satellite' && b.id !== 'ndvi') {
                      setCompareMode(false);
                    }
                  }}
                  className={`min-h-[30px] shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap sm:text-xs ${
                    basemap === b.id
                      ? 'bg-[#163D2B] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#17251D] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* 2020 / 2021 Composite Year & Copernicus Comparison Toggle */}
            {supportsYearComparison && (
              <div className="flex items-center gap-0.5 rounded-xl border border-slate-200/80 bg-white/92 p-0.5 shadow-md backdrop-blur-md dark:border-slate-700/90 dark:bg-[#0F1913]/92">
                {!isCompareActive &&
                  (['2020', '2021'] as const).map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setCompositeYear(yr)}
                      className={`min-h-[30px] shrink-0 rounded-lg px-2 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        compositeYear === yr
                          ? 'bg-[#287A4B] text-white'
                          : 'text-slate-600 hover:text-[#17251D] dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={() => setCompareMode((prev) => !prev)}
                  className={`inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    isCompareActive
                      ? 'bg-[#163D2B] text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isCompareActive ? t.mapUi.exitCompareLabel : t.mapUi.compareYears}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Honest Disclaimers (only when needed: Compare clarification, NDVI visual-only notice, or WMS Fallback error) */}
          {failedLayer && (
            <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border border-amber-300/90 bg-amber-50/95 px-2.5 py-1.5 text-[11px] text-amber-950 shadow-md backdrop-blur-md dark:border-amber-700 dark:bg-amber-950/92 dark:text-amber-100">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="flex-1">
                {t.mapUi.terrascopeFallback}{' '}
                <span className="font-mono text-[10px] opacity-80">
                  ({failedLayer.wmsLayerName})
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setFailedLayer(null);
                  setRetryToken((n) => n + 1);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-200/80 px-2 py-0.5 text-[10px] font-semibold text-amber-950 hover:bg-amber-300 dark:bg-amber-800 dark:text-amber-100"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                <span>{t.mapUi.retryLayer}</span>
              </button>
            </div>
          )}

          {!failedLayer && isCompareActive && (
            <div className="pointer-events-auto flex max-w-lg items-center gap-1.5 rounded-lg border border-white/20 bg-[#0D1711]/82 px-2.5 py-1 text-[11px] text-slate-100 shadow-sm backdrop-blur-md">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#9CE0B6]" />
              <span>{t.mapUi.compareDisclaimer}</span>
            </div>
          )}

          {!failedLayer && !isCompareActive && basemap === 'ndvi' && (
            <div className="pointer-events-auto flex max-w-md items-center gap-1.5 rounded-lg border border-white/20 bg-[#0D1711]/82 px-2.5 py-1 text-[11px] text-slate-100 shadow-sm backdrop-blur-md">
              <Info className="h-3.5 w-3.5 shrink-0 text-sky-300" />
              <span>{t.mapUi.ndviVisualOnlyDisclaimer}</span>
            </div>
          )}
        </div>

        {/* Top Right Minimal GIS Control Stack */}
        <div className="absolute top-2.5 right-2.5 z-[400] flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white/92 shadow-md backdrop-blur-md dark:border-slate-700/90 dark:bg-[#0F1913]/92">
          <button
            type="button"
            onClick={handleZoomIn}
            className="flex h-8 w-8 items-center justify-center border-b border-slate-200/80 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            title={t.mapUi.zoomIn}
            aria-label={t.mapUi.zoomIn}
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="flex h-8 w-8 items-center justify-center border-b border-slate-200/80 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            title={t.mapUi.zoomOut}
            aria-label={t.mapUi.zoomOut}
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className={`flex h-8 w-8 items-center justify-center text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 ${
              showFullControls ? 'border-b border-slate-200/80 dark:border-slate-700' : ''
            }`}
            title={t.mapUi.resetView}
            aria-label={t.mapUi.resetView}
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          {showFullControls && (
            <>
              <button
                type="button"
                onClick={() => setMeasureMode((m) => !m)}
                className={`flex h-8 w-8 items-center justify-center border-b border-slate-200/80 transition-colors dark:border-slate-700 ${
                  measureMode
                    ? 'bg-amber-500 text-white'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
                title={t.mapUi.measureTool}
                aria-label={t.mapUi.measureTool}
              >
                <Ruler className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLegendOpen((v) => !v)}
                className={`flex h-8 w-8 items-center justify-center border-b border-slate-200/80 transition-colors dark:border-slate-700 ${
                  legendOpen
                    ? 'bg-[#E8F5EC] text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
                title={t.mapUi.legendTitle}
                aria-label={t.mapUi.legendTitle}
              >
                <Layers className="h-4 w-4" />
              </button>
              {incidentsToShow.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    exportIncidentsAsGeoJson(
                      incidentsToShow.map((i) => i.feature),
                      exportFilename || 'ecolens_bostanlyk_export.geojson'
                    )
                  }
                  className="flex h-8 w-8 items-center justify-center border-b border-slate-200/80 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  title={t.common.exportGeoJson}
                  aria-label={t.common.exportGeoJson}
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="flex h-8 w-8 items-center justify-center text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                title={t.mapUi.fullscreen}
                aria-label={t.mapUi.fullscreen}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            </>
          )}
        </div>

        {/* Measurement Toolbar */}
        {measureMode && (
          <div
            className={`absolute left-2.5 z-[400] flex items-center gap-2 rounded-xl border border-amber-300 bg-white/95 px-3 py-1.5 text-xs shadow-md backdrop-blur-md dark:border-amber-800 dark:bg-[#0F1913]/95 ${
              timelineFilter ? 'bottom-26 sm:bottom-24' : 'bottom-12'
            }`}
          >
            {measurementStats ? (
              <span className="font-mono font-semibold tabular-nums text-[#287A4B] dark:text-[#74C69D]">
                {measurementStats.totalMeters} m
                {measurePoints.length >= 3 && ` · ${measurementStats.areaHa} ${t.common.hectares}`}
              </span>
            ) : (
              <span className="text-slate-500">0 pt</span>
            )}
            <button
              type="button"
              onClick={() => setMeasurePoints([])}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t.common.resetFilters}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMeasureMode(false);
                setMeasurePoints([]);
              }}
              className="rounded-lg bg-[#163D2B] px-2 py-0.5 text-[11px] font-medium text-white"
            >
              {t.common.close}
            </button>
          </div>
        )}

        {/* Small Floating Map Legend (Bottom Left, lifts neatly above timeline when active) */}
        {showFullControls && (
          <div
            className={`absolute left-2.5 z-[400] ${
              timelineFilter ? 'bottom-16 sm:bottom-16' : 'bottom-2.5'
            }`}
          >
            {legendOpen ? (
              <div className="w-[224px] rounded-xl border border-slate-200/85 bg-white/94 px-3 py-2 text-[11px] shadow-md backdrop-blur-md dark:border-slate-700/90 dark:bg-[#0F1913]/94">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#17251D] dark:text-white">
                    {t.mapUi.legendTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLegendOpen(false)}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    aria-label={t.common.close}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>

                <div className="space-y-1 text-slate-700 dark:text-slate-300">
                  {incidentsToShow.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-xs border border-[#EF4444] bg-[#DC2626]/65" />
                      <span className="leading-tight">
                        {t.mapUi.historicalLoss} ({incidentsToShow.length})
                      </span>
                    </div>
                  )}

                  {legendVariant === 'inspector' ? (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F97316]" />
                        <span className="leading-tight">{t.mapUi.activeTasksLegend}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#287A4B]" />
                        <span className="leading-tight">{t.mapUi.completedInspectionsLegend}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D97706]" />
                        <span className="leading-tight">{t.mapUi.newReportsLegend}</span>
                      </div>
                    </>
                  ) : hasInspectionMarkers ? (
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F97316]" />
                      <span className="leading-tight">{t.mapUi.inspectionLocations}</span>
                    </div>
                  ) : null}

                  {hasWaterMarkers && (
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0064C8]" />
                      <span className="leading-tight">{t.mapUi.waterReferenceLabel}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="h-0.5 w-2.5 shrink-0 bg-[#163D2B] dark:bg-[#A7F3D0]" />
                    <span className="leading-tight">{t.mapUi.districtBoundary}</span>
                  </div>

                  {basemap === 'forest' && !failedLayer && (
                    <div className="mt-1.5 space-y-1 border-t border-slate-200/80 pt-1.5 dark:border-slate-700/80">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#006400]" />
                        <span className="leading-tight">{t.mapUi.treeCover}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#0064C8]" />
                        <span className="leading-tight">{t.mapUi.waterBodies}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#7ED957]" />
                        <span className="leading-tight">{t.mapUi.grassland}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#D6C7A9]" />
                        <span className="leading-tight">{t.mapUi.bareLand}</span>
                      </div>
                    </div>
                  )}

                  {basemap === 'ndvi' && !failedLayer && (
                    <div className="mt-1.5 space-y-1 border-t border-slate-200/80 pt-1.5 dark:border-slate-700/80">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#15803D]" />
                        <span className="leading-tight">{t.mapUi.ndviHighVeg}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#A3E635]" />
                        <span className="leading-tight">{t.mapUi.ndviModerateVeg}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#D6D3D1]" />
                        <span className="leading-tight">{t.mapUi.ndviLowBare}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLegendOpen(true)}
                className="inline-flex min-h-[30px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-[#17251D] shadow-md backdrop-blur-md transition-colors hover:border-[#287A4B] dark:border-slate-700/90 dark:bg-[#0F1913]/92 dark:text-white"
              >
                <Layers className="h-3.5 w-3.5 text-[#287A4B]" />
                <span>{t.mapUi.legendTitle}</span>
              </button>
            )}
          </div>
        )}

        {/* Bottom Right Subtle Coordinate Readout */}
        <div
          className={`pointer-events-none absolute right-2.5 z-[400] hidden items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/88 px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-700 shadow-xs backdrop-blur-sm sm:flex dark:border-slate-700/80 dark:bg-[#0F1913]/88 dark:text-slate-300 ${
            timelineFilter ? 'bottom-16' : 'bottom-2.5'
          }`}
        >
          <Compass className="h-3 w-3 text-[#287A4B]" />
          {cursorCoords
            ? `${cursorCoords[0].toFixed(4)}° N, ${cursorCoords[1].toFixed(4)}° E`
            : '41.7800° N, 70.2200° E'}
        </div>

        {/* Bottom Historical Loss Timeline (2018–2025, explicitly separate from satellite composite year) */}
        {timelineFilter && (
          <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 z-[400] flex justify-center">
            <div
              className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-slate-200/85 bg-white/94 px-2.5 py-1.5 shadow-lg backdrop-blur-md dark:border-slate-700/90 dark:bg-[#0F1913]/94"
              role="group"
              aria-label={t.monitoringUi.yearFilterLabel}
            >
              <div className="hidden items-center gap-1.5 pr-1 text-[11px] font-semibold text-[#17251D] whitespace-nowrap md:flex dark:text-white">
                <Calendar className="h-3.5 w-3.5 text-[#DC2626]" />
                <span>{t.mapUi.lossTimelineLabel}</span>
              </div>

              <button
                type="button"
                onClick={() => timelineFilter.onSelectYear(null)}
                className={`min-h-[30px] shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  timelineFilter.selectedYear === null
                    ? 'bg-[#163D2B] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#17251D] dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.mapUi.allYearsShort}
              </button>

              {timelineFilter.years.map((yr) => {
                const active = timelineFilter.selectedYear === yr;
                const stat = timelineFilter.yearStats?.find((s) => s.year === yr);
                const barWidthPct = stat
                  ? Math.max(stat.lossHa > 0 ? 18 : 0, Math.round((stat.lossHa / maxTimelineHa) * 100))
                  : 0;

                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => timelineFilter.onSelectYear(active ? null : yr)}
                    title={
                      stat
                        ? `${yr}: ${stat.polygonCount} ${t.mapUi.polygonsCount} · ${stat.lossHa.toFixed(2)} ${t.common.hectares}`
                        : String(yr)
                    }
                    className={`group flex min-h-[30px] shrink-0 flex-col items-center justify-center rounded-lg px-2 py-1 transition-colors ${
                      active
                        ? 'bg-[#DC2626] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-semibold leading-none tabular-nums">
                      {yr}
                    </span>
                    {stat && (
                      <span className="mt-1 h-1 w-7 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                        <span
                          className={`block h-full rounded-full transition-all ${
                            active ? 'bg-white' : 'bg-[#DC2626]/80'
                          }`}
                          style={{ width: `${barWidthPct}%` }}
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Minimal Single-Line Attribution & Dataset Disclosure */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-1 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-2">
          <span className="font-medium text-[#17251D] dark:text-slate-200">
            {activeMetadataSummary.year}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{activeMetadataSummary.resolution}</span>
          <span aria-hidden="true">·</span>
          <span>{activeMetadataSummary.source}</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span>{activeMetadataSummary.layerId}</span>
          {incidentsToShow.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#DC2626] dark:text-red-400">
                {incidentsToShow.length} {t.mapUi.polygonsCount}
              </span>
            </>
          )}
        </div>
      </div>

      {outsideWarningVisible && pickerOutsideWarning && (
        <p className="px-1 text-[11px] font-medium text-[#DC2626]">{pickerOutsideWarning}</p>
      )}
    </div>
  );
};
