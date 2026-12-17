import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Grid2x2,
  Hash,
  Layers,
  LocateFixed,
  Loader2,
  Minus,
  Plus,
  PlusCircle,
  Ruler,
  Settings,
  X,
} from 'lucide-react';
import {
  CITY_CENTER,
  INITIAL_ZOOM,
  UI_TEXT,
  type Language,
  type MapLocation,
  type MarkerIconKind,
} from '../data/locations';
import {
  CADASTRAL_QUARTER_LABELS,
  MOGOK_CADASTRAL_PARCELS,
  type CadastralParcel,
  type CadastralQuarterCode,
} from '../data/cadastral';
import {
  formatPropertyShortPrice,
  type RealEstateProperty,
} from '../data/properties';
import {
  MOGOK_ZONES,
  ZONE_STYLE,
  type ZoneType,
  type ZoningColorConfig,
} from '../data/zoning';
import {
  calculatePolygonMetrics,
  snapToCadastralBoundaries,
} from '../utils/geometry';
import type { SavedMeasurement } from '../utils/measurementExport';

export type MapLayerMode = 'satellite' | 'street';

interface SatelliteMapProps {
  locations: MapLocation[];
  properties: RealEstateProperty[];
  selectedLocation: MapLocation | null;
  selectedProperty: RealEstateProperty | null;
  lang: Language;
  layerMode: MapLayerMode;
  onToggleLayerMode: () => void;
  onSelectLocation: (loc: MapLocation) => void;
  onSelectProperty: (prop: RealEstateProperty) => void;
  onClearSelection: () => void;
  userLocation: [number, number] | null;
  isLocating: boolean;
  onRequestMyLocation: () => void;
  locationError: string | null;
  routeCoords: [number, number][] | null;
  flyToTrigger: number;
  flyToTarget: { center: [number, number]; zoom: number; trigger: number } | null;
  isMeasuring: boolean;
  onToggleMeasure: () => void;
  measurePoints: [number, number][];
  onAddMeasurePoint: (point: [number, number]) => void;
  onUpdateMeasurePoint: (index: number, point: [number, number]) => void;
  measureFitTrigger: number;
  showZoning: boolean;
  onToggleZoning: () => void;
  activeZoneFilter: ZoneType | 'all';
  onChangeZoneFilter: (filter: ZoneType | 'all') => void;
  zoneColors: ZoningColorConfig;
  onOpenZoningSettings: () => void;
  savedMeasurements: SavedMeasurement[];
  selectedSavedParcelId: string | null;
  onSelectSavedParcel: (parcel: SavedMeasurement) => void;
  snapEnabled: boolean;
  onLastSnapChange: (snapKind: 'vertex' | 'edge' | null) => void;
  showCadastralOverlay: boolean;
  onToggleCadastralOverlay: () => void;
  activeCadastralQuarter: CadastralQuarterCode | 'all';
  onChangeCadastralQuarter: (quarter: CadastralQuarterCode | 'all') => void;
  selectedCadastralId: string | null;
  onSelectCadastralParcel: (parcel: CadastralParcel) => void;
  resetNorthTrigger?: number;
  isPickingPropertyPin: boolean;
  onOpenAddProperty: () => void;
  onPickPropertyCoord: (coord: [number, number]) => void;
  onCancelPickPropertyPin: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMarkerSvg(kind: MarkerIconKind): string {
  const base =
    'width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"';

  switch (kind) {
    case 'landmark':
      return `<svg ${base}><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>`;
    case 'shop':
      return `<svg ${base}><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2v0a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12v0a2 2 0 0 1-2-2V7"/></svg>`;
    case 'building':
      return `<svg ${base}><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>`;
    case 'park':
      return `<svg ${base}><path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/></svg>`;
    case 'utensils':
      return `<svg ${base}><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`;
    case 'briefcase':
    default:
      return `<svg ${base}><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/></svg>`;
  }
}

function getHomeSvg(): string {
  return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
}

export function SatelliteMap({
  locations,
  properties,
  selectedLocation,
  selectedProperty,
  lang,
  layerMode,
  onToggleLayerMode,
  onSelectLocation,
  onSelectProperty,
  onClearSelection,
  userLocation,
  isLocating,
  onRequestMyLocation,
  locationError,
  routeCoords,
  flyToTrigger,
  flyToTarget,
  isMeasuring,
  onToggleMeasure,
  measurePoints,
  onAddMeasurePoint,
  onUpdateMeasurePoint,
  measureFitTrigger,
  showZoning,
  onToggleZoning,
  activeZoneFilter,
  onChangeZoneFilter,
  zoneColors,
  onOpenZoningSettings,
  savedMeasurements,
  selectedSavedParcelId,
  onSelectSavedParcel,
  snapEnabled,
  onLastSnapChange,
  showCadastralOverlay,
  onToggleCadastralOverlay,
  activeCadastralQuarter,
  onChangeCadastralQuarter,
  selectedCadastralId,
  onSelectCadastralParcel,
  resetNorthTrigger = 0,
  isPickingPropertyPin,
  onOpenAddProperty,
  onPickPropertyCoord,
  onCancelPickPropertyPin,
}: SatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const zoningLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const cadastralLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const propertyBoundariesLayerRef = useRef<L.LayerGroup | null>(null);
  const savedLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const measureLayerRef = useRef<L.LayerGroup | null>(null);
  const snapPreviewLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const [mapViewTick, setMapViewTick] = useState(0);

  const onClearRef = useRef(onClearSelection);
  const onSelectRef = useRef(onSelectLocation);
  const onSelectPropertyRef = useRef(onSelectProperty);
  const onSelectSavedRef = useRef(onSelectSavedParcel);
  const onSelectCadastralRef = useRef(onSelectCadastralParcel);
  const onPickPropertyCoordRef = useRef(onPickPropertyCoord);
  const isMeasuringRef = useRef(isMeasuring);
  const isPickingPinRef = useRef(isPickingPropertyPin);
  const snapEnabledRef = useRef(snapEnabled);
  const savedMeasurementsRef = useRef(savedMeasurements);
  const onAddPointRef = useRef(onAddMeasurePoint);
  const onUpdatePointRef = useRef(onUpdateMeasurePoint);
  const onLastSnapRef = useRef(onLastSnapChange);

  onClearRef.current = onClearSelection;
  onSelectRef.current = onSelectLocation;
  onSelectPropertyRef.current = onSelectProperty;
  onSelectSavedRef.current = onSelectSavedParcel;
  onSelectCadastralRef.current = onSelectCadastralParcel;
  onPickPropertyCoordRef.current = onPickPropertyCoord;
  isMeasuringRef.current = isMeasuring;
  isPickingPinRef.current = isPickingPropertyPin;
  snapEnabledRef.current = snapEnabled;
  savedMeasurementsRef.current = savedMeasurements;
  onAddPointRef.current = onAddMeasurePoint;
  onUpdatePointRef.current = onUpdateMeasurePoint;
  onLastSnapRef.current = onLastSnapChange;

  const getAllSnapPolygons = () => [
    ...MOGOK_CADASTRAL_PARCELS.map((p) => p.polygon),
    ...savedMeasurementsRef.current
      .filter((m) => m.points.length >= 3)
      .map((m) => m.points),
  ];

  const getSnapThresholdMeters = (map: L.Map, lat: number): number => {
    const metersPerPx =
      (40075016.686 * Math.cos((lat * Math.PI) / 180)) /
      Math.pow(2, map.getZoom() + 8);
    return Math.max(8, Math.min(180, metersPerPx * 24));
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: CITY_CENTER,
      zoom: INITIAL_ZOOM,
      zoomControl: false,
      attributionControl: true,
      minZoom: 4,
      maxZoom: 19,
    });

    const baseGroup = L.layerGroup().addTo(map);
    const zoningGroup = L.layerGroup().addTo(map);
    const cadastralGroup = L.layerGroup().addTo(map);
    const propertyBoundariesGroup = L.layerGroup().addTo(map);
    const savedGroup = L.layerGroup().addTo(map);
    const routeGroup = L.layerGroup().addTo(map);
    const measureGroup = L.layerGroup().addTo(map);
    const snapPreviewGroup = L.layerGroup().addTo(map);
    const markersGroup = L.layerGroup().addTo(map);
    const userGroup = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (isPickingPinRef.current) {
        onPickPropertyCoordRef.current([e.latlng.lat, e.latlng.lng]);
        return;
      }
      if (isMeasuringRef.current) {
        const rawPt: [number, number] = [e.latlng.lat, e.latlng.lng];
        if (snapEnabledRef.current) {
          const snapRes = snapToCadastralBoundaries(
            rawPt,
            getAllSnapPolygons(),
            getSnapThresholdMeters(map, rawPt[0])
          );
          onLastSnapRef.current(snapRes.snapKind);
          onAddPointRef.current(snapRes.point);
        } else {
          onLastSnapRef.current(null);
          onAddPointRef.current(rawPt);
        }
      } else {
        onClearRef.current();
      }
    });

    map.on('zoomend moveend', () => {
      setMapViewTick((t) => t + 1);
    });

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      snapPreviewGroup.clearLayers();
      if (!isMeasuringRef.current || !snapEnabledRef.current) return;

      const rawPt: [number, number] = [e.latlng.lat, e.latlng.lng];
      const snapRes = snapToCadastralBoundaries(
        rawPt,
        getAllSnapPolygons(),
        getSnapThresholdMeters(map, rawPt[0])
      );

      if (snapRes.snapped) {
        L.circleMarker(snapRes.point, {
          radius: snapRes.snapKind === 'vertex' ? 8 : 6,
          color: '#0284c7',
          weight: 2.5,
          fillColor: '#38bdf8',
          fillOpacity: 0.45,
          interactive: false,
        }).addTo(snapPreviewGroup);
      }
    });

    mapRef.current = map;
    baseLayerGroupRef.current = baseGroup;
    zoningLayerGroupRef.current = zoningGroup;
    cadastralLayerGroupRef.current = cadastralGroup;
    propertyBoundariesLayerRef.current = propertyBoundariesGroup;
    savedLayerGroupRef.current = savedGroup;
    routeLayerRef.current = routeGroup;
    measureLayerRef.current = measureGroup;
    snapPreviewLayerRef.current = snapPreviewGroup;
    markersLayerRef.current = markersGroup;
    userLayerRef.current = userGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      baseLayerGroupRef.current = null;
      zoningLayerGroupRef.current = null;
      cadastralLayerGroupRef.current = null;
      propertyBoundariesLayerRef.current = null;
      savedLayerGroupRef.current = null;
      routeLayerRef.current = null;
      measureLayerRef.current = null;
      snapPreviewLayerRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // Swap Satellite + Labels vs Standard Street layers (Esri public tiles only)
  useEffect(() => {
    const baseGroup = baseLayerGroupRef.current;
    if (!baseGroup) return;

    baseGroup.clearLayers();

    if (layerMode === 'satellite') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          attribution: 'Imagery &copy; Esri',
        }
      ).addTo(baseGroup);

      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          opacity: 0.8,
        }
      ).addTo(baseGroup);

      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          attribution: 'Labels &copy; Esri',
        }
      ).addTo(baseGroup);
    } else {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          attribution: 'Tiles &copy; Esri',
        }
      ).addTo(baseGroup);
    }
  }, [layerMode]);

  // Render Mogok color-coded Land Zoning overlay
  useEffect(() => {
    const zoningGroup = zoningLayerGroupRef.current;
    if (!zoningGroup) return;

    zoningGroup.clearLayers();
    if (!showZoning) return;

    const visibleZones =
      activeZoneFilter === 'all'
        ? MOGOK_ZONES
        : MOGOK_ZONES.filter((z) => z.type === activeZoneFilter);

    visibleZones.forEach((zone) => {
      const style = ZONE_STYLE[zone.type];
      const customColor = zoneColors[zone.type];
      const poly = L.polygon(zone.polygon, {
        color: customColor,
        weight: 2.2,
        opacity: 0.92,
        dashArray: zone.type === 'mining' ? '6 4' : undefined,
        fillColor: customColor,
        fillOpacity: 0.28,
        interactive: !isMeasuring,
      });

      if (!isMeasuring) {
        poly.bindPopup(
          `<div style="min-width: 190px; font-family: 'Plus Jakarta Sans', 'Noto Sans Myanmar', sans-serif;">
            <div style="font-size: 11px; font-weight: 700; color: ${escapeHtml(customColor)}; margin-bottom: 2px;">
              ${escapeHtml(style.label[lang])}
            </div>
            <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
              ${escapeHtml(zone.name[lang])}
            </div>
            <div style="font-size: 11px; line-height: 1.45; color: #475569;">
              ${escapeHtml(zone.summary[lang])}
            </div>
          </div>`
        );
      }

      poly.addTo(zoningGroup);
    });
  }, [showZoning, activeZoneFilter, lang, isMeasuring, zoneColors]);

  // Render Interactive Cadastral Survey Lot Numbering Overlay + Snapping Reference Grid
  useEffect(() => {
    const cadastralGroup = cadastralLayerGroupRef.current;
    const snapPreviewGroup = snapPreviewLayerRef.current;
    const map = mapRef.current;
    if (!cadastralGroup || !map) return;

    cadastralGroup.clearLayers();
    const showSnapGrid = isMeasuring && snapEnabled;
    if (!showSnapGrid && !showCadastralOverlay) {
      snapPreviewGroup?.clearLayers();
      return;
    }

    const visibleParcels =
      showCadastralOverlay && activeCadastralQuarter !== 'all' && !isMeasuring
        ? MOGOK_CADASTRAL_PARCELS.filter(
            (p) => p.quarterCode === activeCadastralQuarter
          )
        : MOGOK_CADASTRAL_PARCELS;

    visibleParcels.forEach((cad) => {
      const isSelected = !isMeasuring && cad.id === selectedCadastralId;

      const poly = L.polygon(cad.polygon, {
        color: isSelected ? '#f59e0b' : showCadastralOverlay ? '#0284c7' : '#38bdf8',
        weight: isSelected ? 3 : showCadastralOverlay ? 2 : 1.6,
        opacity: isSelected ? 1 : 0.9,
        dashArray: showSnapGrid && !showCadastralOverlay ? '4 4' : undefined,
        fillColor: isSelected ? '#fbbf24' : '#0ea5e9',
        fillOpacity: isSelected ? 0.3 : showCadastralOverlay ? 0.16 : 0.08,
        interactive: !isMeasuring && showCadastralOverlay,
      });

      if (!isMeasuring && showCadastralOverlay) {
        poly.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectCadastralRef.current(cad);
          map.fitBounds(poly.getBounds(), {
            paddingTopLeft: [48, 160],
            paddingBottomRight: [48, 280],
            maxZoom: 18,
            animate: true,
          });
        });
      }

      poly.addTo(cadastralGroup);

      // Render Survey Lot Numbering label at parcel centroid
      if (showCadastralOverlay || showSnapGrid) {
        const center = poly.getBounds().getCenter();
        const labelHtml = showCadastralOverlay
          ? `
            <div style="transform: translate(-50%, -50%); display: inline-flex;">
              <button
                type="button"
                class="${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 border-white ring-3 ring-amber-300/70 scale-105'
                    : 'bg-sky-900/90 hover:bg-sky-700 text-white border-sky-200/80'
                } border rounded-md px-1.5 py-0.5 shadow-md text-[10px] font-mono font-bold leading-tight whitespace-nowrap cursor-pointer transition ${
                  isMeasuring ? 'pointer-events-none opacity-75' : ''
                }"
              >
                <span>${escapeHtml(cad.blockCode)}</span>
              </button>
            </div>
          `
          : `
            <div style="transform: translate(-50%, -50%); pointer-events: none;">
              <span class="px-1.5 py-0.5 rounded bg-sky-950/75 text-sky-200 text-[9px] font-mono font-semibold border border-sky-400/50 whitespace-nowrap">
                ${escapeHtml(cad.blockCode)}
              </span>
            </div>
          `;

        const lotMarker = L.marker(center, {
          icon: L.divIcon({
            className: 'pill-div-icon',
            html: labelHtml,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
          interactive: !isMeasuring && showCadastralOverlay,
          zIndexOffset: isSelected ? 960 : 210,
        });

        if (!isMeasuring && showCadastralOverlay) {
          lotMarker.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            onSelectCadastralRef.current(cad);
            map.fitBounds(poly.getBounds(), {
              paddingTopLeft: [48, 160],
              paddingBottomRight: [48, 280],
              maxZoom: 18,
              animate: true,
            });
          });
        }

        lotMarker.addTo(cadastralGroup);
      }
    });

    if (showSnapGrid) {
      savedMeasurements.forEach((parcel) => {
        if (parcel.points.length < 3) return;
        L.polygon(parcel.points, {
          color: '#38bdf8',
          weight: 1.6,
          opacity: 0.8,
          dashArray: '4 4',
          fillColor: '#0ea5e9',
          fillOpacity: 0.06,
          interactive: false,
        }).addTo(cadastralGroup);
      });
    }
  }, [
    isMeasuring,
    snapEnabled,
    savedMeasurements,
    showCadastralOverlay,
    activeCadastralQuarter,
    selectedCadastralId,
  ]);

  // Render saved land parcels on the map when not actively measuring
  useEffect(() => {
    const savedGroup = savedLayerGroupRef.current;
    const map = mapRef.current;
    if (!savedGroup || !map) return;

    savedGroup.clearLayers();
    if (isMeasuring || savedMeasurements.length === 0) return;

    savedMeasurements.forEach((parcel) => {
      if (parcel.points.length < 3) return;
      const isSelected = parcel.id === selectedSavedParcelId;

      const poly = L.polygon(parcel.points, {
        color: isSelected ? '#4338ca' : '#7c3aed',
        weight: isSelected ? 3.5 : 2,
        opacity: 0.95,
        fillColor: isSelected ? '#6366f1' : '#8b5cf6',
        fillOpacity: isSelected ? 0.34 : 0.2,
      });

      poly.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectSavedRef.current(parcel);
        map.fitBounds(poly.getBounds(), {
          paddingTopLeft: [48, 150],
          paddingBottomRight: [48, 280],
          maxZoom: 18,
          animate: true,
        });
      });

      poly.addTo(savedGroup);

      const center = poly.getBounds().getCenter();
      const photoCount = parcel.photos?.length ?? 0;
      const cameraChip =
        photoCount > 0
          ? `<span class="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-mono">📷 ${photoCount}</span>`
          : '';

      const labelIcon = L.divIcon({
        className: 'pill-div-icon',
        html: `
          <div style="transform: translate(-50%, -50%); display: inline-flex;">
            <button
              type="button"
              class="${
                isSelected
                  ? 'bg-indigo-700 ring-4 ring-indigo-300/75 scale-105'
                  : 'bg-slate-900/85 hover:bg-indigo-700'
              } text-white border-2 border-white rounded-full px-2.5 py-1 shadow-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
            >
              <span>${escapeHtml(parcel.name)}</span>
              ${cameraChip}
            </button>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const badgeMarker = L.marker(center, {
        icon: labelIcon,
        zIndexOffset: isSelected ? 950 : 250,
      });

      badgeMarker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectSavedRef.current(parcel);
        map.fitBounds(poly.getBounds(), {
          paddingTopLeft: [48, 150],
          paddingBottomRight: [48, 280],
          maxZoom: 18,
          animate: true,
        });
      });

      badgeMarker.addTo(savedGroup);
    });
  }, [savedMeasurements, selectedSavedParcelId, isMeasuring]);

  // Render Real Estate Property Boundary Polygons (Feature 2)
  useEffect(() => {
    const boundariesGroup = propertyBoundariesLayerRef.current;
    if (!boundariesGroup) return;

    boundariesGroup.clearLayers();
    if (isMeasuring) return;

    properties.forEach((prop) => {
      if (prop.polygon.length < 3) return;
      const isSelected = selectedProperty?.id === prop.id;
      const strokeColor =
        prop.listingType === 'sale'
          ? '#10b981'
          : prop.listingType === 'rent'
            ? '#a855f7'
            : '#64748b';
      const fillColor =
        prop.listingType === 'sale'
          ? '#34d399'
          : prop.listingType === 'rent'
            ? '#f97316'
            : '#94a3b8';

      const poly = L.polygon(prop.polygon, {
        color: strokeColor,
        weight: isSelected ? 3.5 : 2,
        opacity: isSelected ? 1 : 0.85,
        dashArray: prop.listingType === 'sold' ? '4 4' : undefined,
        fillColor,
        fillOpacity: isSelected ? 0.36 : 0.18,
        interactive: !isPickingPropertyPin,
      });

      if (!isPickingPropertyPin) {
        poly.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectPropertyRef.current(prop);
        });
      }

      poly.addTo(boundariesGroup);
    });
  }, [properties, selectedProperty?.id, isMeasuring, isPickingPropertyPin]);

  // Render Clustered Landmark & Real Estate Color-Coded Pill Markers (Feature 1)
  useEffect(() => {
    const markersGroup = markersLayerRef.current;
    const map = mapRef.current;
    if (!markersGroup || !map) return;

    markersGroup.clearLayers();

    type UnifiedItem =
      | { kind: 'landmark'; loc: MapLocation; lat: number; lng: number; isSelected: boolean }
      | { kind: 'property'; prop: RealEstateProperty; lat: number; lng: number; isSelected: boolean };

    const items: UnifiedItem[] = [
      ...locations.map((loc) => ({
        kind: 'landmark' as const,
        loc,
        lat: loc.lat,
        lng: loc.lng,
        isSelected: selectedLocation?.id === loc.id,
      })),
      ...properties.map((prop) => ({
        kind: 'property' as const,
        prop,
        lat: prop.lat,
        lng: prop.lng,
        isSelected: selectedProperty?.id === prop.id,
      })),
    ];

    const currentZoom = map.getZoom();
    const clusterRadiusPx = currentZoom >= 16 ? 24 : 58;

    const clusters: Array<{
      items: UnifiedItem[];
      centerPx: L.Point;
      latSum: number;
      lngSum: number;
    }> = [];

    // Keep selected item isolated so it's never swallowed by a cluster
    const unclusteredSelected: UnifiedItem[] = [];
    const clusterCandidates: UnifiedItem[] = [];
    items.forEach((item) => {
      if (item.isSelected) unclusteredSelected.push(item);
      else clusterCandidates.push(item);
    });

    clusterCandidates.forEach((item) => {
      const pt = map.latLngToLayerPoint([item.lat, item.lng]);
      let matchedCluster: (typeof clusters)[number] | null = null;
      for (const c of clusters) {
        if (c.centerPx.distanceTo(pt) <= clusterRadiusPx) {
          matchedCluster = c;
          break;
        }
      }
      if (matchedCluster) {
        matchedCluster.items.push(item);
        matchedCluster.latSum += item.lat;
        matchedCluster.lngSum += item.lng;
        const n = matchedCluster.items.length;
        matchedCluster.centerPx = map.latLngToLayerPoint([
          matchedCluster.latSum / n,
          matchedCluster.lngSum / n,
        ]);
      } else {
        clusters.push({
          items: [item],
          centerPx: pt,
          latSum: item.lat,
          lngSum: item.lng,
        });
      }
    });

    const renderSingleItem = (item: UnifiedItem) => {
      if (item.kind === 'landmark') {
        const loc = item.loc;
        const isSelected = item.isSelected;
        const isPurple = loc.colorTheme === 'purple';

        const colorClasses = isPurple
          ? isSelected
            ? 'bg-purple-700 ring-4 ring-purple-300/75 scale-110 shadow-xl'
            : 'bg-purple-600/95 hover:bg-purple-700 shadow-lg'
          : isSelected
            ? 'bg-blue-700 ring-4 ring-blue-300/75 scale-110 shadow-xl'
            : 'bg-blue-600/95 hover:bg-blue-700 shadow-lg';

        const html = `
          <div style="transform: translate(-50%, -50%); display: inline-flex; align-items: center; justify-content: center;">
            <button
              type="button"
              aria-label="${escapeHtml(loc.name[lang])}"
              class="${colorClasses} text-white border-2 border-white rounded-full px-2.5 py-1.5 flex items-center gap-1.5 transition-all duration-200 ${
                isMeasuring || isPickingPropertyPin
                  ? 'pointer-events-none opacity-65'
                  : 'cursor-pointer'
              } select-none whitespace-nowrap"
            >
              ${getMarkerSvg(loc.iconKind)}
              <span class="text-xs font-semibold tracking-tight leading-none whitespace-nowrap">${escapeHtml(
                loc.name[lang]
              )}</span>
            </button>
          </div>
        `;

        const marker = L.marker([loc.lat, loc.lng], {
          icon: L.divIcon({
            className: 'pill-div-icon',
            html,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
          interactive: !isMeasuring && !isPickingPropertyPin,
          zIndexOffset: isSelected ? 1050 : 20,
        });

        if (!isMeasuring && !isPickingPropertyPin) {
          marker.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            onSelectRef.current(loc);
          });
        }
        marker.addTo(markersGroup);
        return;
      }

      const prop = item.prop;
      const isSelected = item.isSelected;
      const priceLabel = formatPropertyShortPrice(prop.priceLakhs, prop.listingType, lang);

      const pillTheme =
        prop.listingType === 'sale'
          ? isSelected
            ? 'bg-emerald-700 ring-4 ring-emerald-300/80 scale-110 shadow-xl'
            : 'bg-emerald-600/95 hover:bg-emerald-700 shadow-lg'
          : prop.listingType === 'rent'
            ? isSelected
              ? 'bg-gradient-to-r from-purple-700 to-orange-600 ring-4 ring-orange-300/80 scale-110 shadow-xl'
              : 'bg-gradient-to-r from-purple-600 to-orange-500 hover:from-purple-700 hover:to-orange-600 shadow-lg'
            : isSelected
              ? 'bg-slate-700 ring-4 ring-slate-300/80 scale-110 shadow-xl'
              : 'bg-slate-600/95 hover:bg-slate-700 shadow-md opacity-90';

      const html = `
        <div style="transform: translate(-50%, -50%); display: inline-flex; align-items: center; justify-content: center;">
          <button
            type="button"
            aria-label="${escapeHtml(prop.title[lang])}"
            class="${pillTheme} text-white border-2 border-white rounded-full px-2.5 py-1.5 flex items-center gap-1.5 transition-all duration-200 ${
              isMeasuring || isPickingPropertyPin
                ? 'pointer-events-none opacity-65'
                : 'cursor-pointer'
            } select-none whitespace-nowrap"
          >
            ${getHomeSvg()}
            <span class="text-xs font-bold tracking-tight leading-none whitespace-nowrap">${escapeHtml(
              priceLabel
            )}</span>
          </button>
        </div>
      `;

      const marker = L.marker([prop.lat, prop.lng], {
        icon: L.divIcon({
          className: 'pill-div-icon',
          html,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        interactive: !isMeasuring && !isPickingPropertyPin,
        zIndexOffset: isSelected ? 1100 : 120,
      });

      if (!isMeasuring && !isPickingPropertyPin) {
        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectPropertyRef.current(prop);
        });
      }
      marker.addTo(markersGroup);
    };

    unclusteredSelected.forEach(renderSingleItem);

    clusters.forEach((cluster) => {
      if (cluster.items.length === 1) {
        renderSingleItem(cluster.items[0]);
        return;
      }

      const n = cluster.items.length;
      const centerLat = cluster.latSum / n;
      const centerLng = cluster.lngSum / n;
      const hasSale = cluster.items.some(
        (i) => i.kind === 'property' && i.prop.listingType === 'sale'
      );
      const hasRent = cluster.items.some(
        (i) => i.kind === 'property' && i.prop.listingType === 'rent'
      );

      const ringClass = hasSale
        ? 'ring-emerald-400/80'
        : hasRent
          ? 'ring-orange-400/80'
          : 'ring-indigo-400/80';

      const clusterHtml = `
        <div style="transform: translate(-50%, -50%); display: inline-flex;">
          <button
            type="button"
            aria-label="${n} clustered map pins"
            class="w-10 h-10 rounded-full bg-slate-900/90 hover:bg-slate-950 text-white border-2 border-white ring-4 ${ringClass} shadow-xl flex items-center justify-center font-mono text-xs font-extrabold tabular-nums cursor-pointer transition hover:scale-110"
          >
            ${n}
          </button>
        </div>
      `;

      const clusterMarker = L.marker([centerLat, centerLng], {
        icon: L.divIcon({
          className: 'pill-div-icon',
          html: clusterHtml,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        interactive: !isMeasuring && !isPickingPropertyPin,
        zIndexOffset: 500,
      });

      if (!isMeasuring && !isPickingPropertyPin) {
        clusterMarker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          const bounds = L.latLngBounds(
            cluster.items.map((it) => [it.lat, it.lng] as [number, number])
          );
          map.fitBounds(bounds, {
            paddingTopLeft: [60, 165],
            paddingBottomRight: [60, 140],
            maxZoom: Math.min(18, map.getZoom() + 2),
            animate: true,
          });
        });
      }

      clusterMarker.addTo(markersGroup);
    });
  }, [
    locations,
    properties,
    selectedLocation?.id,
    selectedProperty?.id,
    lang,
    isMeasuring,
    isPickingPropertyPin,
    mapViewTick,
  ]);

  // Render interactive polygon area measurement geometry & draggable corners
  useEffect(() => {
    const measureGroup = measureLayerRef.current;
    if (!measureGroup) return;

    measureGroup.clearLayers();
    if (measurePoints.length === 0) return;

    if (measurePoints.length === 2) {
      L.polyline(measurePoints, {
        color: '#ffffff',
        weight: 5,
        opacity: 0.85,
      }).addTo(measureGroup);

      L.polyline(measurePoints, {
        color: '#7c3aed',
        weight: 2.5,
        dashArray: '6 6',
        opacity: 0.95,
      }).addTo(measureGroup);
    }

    if (measurePoints.length >= 3) {
      L.polygon(measurePoints, {
        color: '#ffffff',
        weight: 5,
        opacity: 0.85,
        fill: false,
        interactive: false,
      }).addTo(measureGroup);

      const polygon = L.polygon(measurePoints, {
        color: '#7c3aed',
        weight: 2.5,
        opacity: 0.95,
        fillColor: '#8b5cf6',
        fillOpacity: 0.28,
        interactive: false,
      }).addTo(measureGroup);

      const center = polygon.getBounds().getCenter();
      const metrics = calculatePolygonMetrics(measurePoints);
      const sqFtLabel = metrics.areaSqFeet.toLocaleString('en-US', {
        maximumFractionDigits: metrics.areaSqFeet >= 100 ? 0 : 1,
      });
      const acresLabel = metrics.areaAcres.toLocaleString('en-US', {
        minimumFractionDigits: metrics.areaAcres < 0.01 && metrics.areaAcres > 0 ? 4 : 2,
        maximumFractionDigits: metrics.areaAcres < 0.1 ? 4 : 2,
      });

      const badgeIcon = L.divIcon({
        className: 'pill-div-icon',
        html: `
          <div style="transform: translate(-50%, -50%); pointer-events: none;">
            <div class="bg-slate-900/85 backdrop-blur-md text-white border border-white/75 rounded-full px-3 py-1 shadow-lg whitespace-nowrap text-[11px] font-semibold font-mono tabular-nums">
              ${sqFtLabel} sq ft · ${acresLabel} ac
            </div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      L.marker(center, {
        icon: badgeIcon,
        interactive: false,
        zIndexOffset: 1100,
      }).addTo(measureGroup);
    }

    measurePoints.forEach((pt, index) => {
      const isFirst = index === 0;
      const handleIcon = L.divIcon({
        className: 'pill-div-icon',
        html: `
          <div style="transform: translate(-50%, -50%); width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; cursor: grab;">
            <span style="width: ${isFirst ? '14px' : '12px'}; height: ${isFirst ? '14px' : '12px'}; border-radius: 9999px; background: ${
              isFirst ? '#7c3aed' : '#ffffff'
            }; border: 2.5px solid ${isFirst ? '#ffffff' : '#6d28d9'}; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const vertexMarker = L.marker(pt, {
        icon: handleIcon,
        draggable: isMeasuring,
        zIndexOffset: 1200,
      });

      vertexMarker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
      });

      vertexMarker.on('dragend', () => {
        const next = vertexMarker.getLatLng();
        const rawPt: [number, number] = [next.lat, next.lng];
        const map = mapRef.current;
        if (snapEnabledRef.current && map) {
          const snapRes = snapToCadastralBoundaries(
            rawPt,
            getAllSnapPolygons(),
            getSnapThresholdMeters(map, rawPt[0])
          );
          onLastSnapRef.current(snapRes.snapKind);
          onUpdatePointRef.current(index, snapRes.point);
        } else {
          onLastSnapRef.current(null);
          onUpdatePointRef.current(index, rawPt);
        }
      });

      vertexMarker.addTo(measureGroup);
    });
  }, [measurePoints, isMeasuring]);

  // Smoothly frame loaded saved polygon when requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || measureFitTrigger === 0 || measurePoints.length < 3) return;
    const bounds = L.latLngBounds(measurePoints);
    map.fitBounds(bounds, {
      paddingTopLeft: [48, 150],
      paddingBottomRight: [48, 280],
      maxZoom: 18,
      animate: true,
    });
  }, [measureFitTrigger]);

  // Smooth pan & zoom when a location is selected
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLocation) return;

    const targetZoom = Math.max(map.getZoom(), 15);
    map.flyTo([selectedLocation.lat, selectedLocation.lng], targetZoom, {
      duration: 0.65,
      easeLinearity: 0.25,
    });
  }, [selectedLocation?.id, flyToTrigger]);

  // Smooth pan & zoom when a real estate property is selected
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedProperty) return;

    const targetZoom = Math.max(map.getZoom(), 16);
    map.flyTo([selectedProperty.lat, selectedProperty.lng], targetZoom, {
      duration: 0.65,
      easeLinearity: 0.25,
    });
  }, [selectedProperty?.id, flyToTrigger]);

  // Smooth flyTo when a neighborhood quick-jump is selected
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget || flyToTarget.trigger === 0) return;

    map.flyTo(flyToTarget.center, flyToTarget.zoom, {
      duration: 0.75,
      easeLinearity: 0.25,
    });
  }, [flyToTarget]);

  // Smoothly re-center North-up Mogok view when top-bar compass is clicked in 2D mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || resetNorthTrigger === 0) return;

    map.flyTo(CITY_CENTER, Math.max(map.getZoom(), INITIAL_ZOOM), {
      duration: 0.65,
      easeLinearity: 0.25,
    });
  }, [resetNorthTrigger]);

  // Render pulsing User GPS marker
  useEffect(() => {
    const userGroup = userLayerRef.current;
    const map = mapRef.current;
    if (!userGroup || !map) return;

    userGroup.clearLayers();
    if (!userLocation) return;

    const userIcon = L.divIcon({
      className: 'pill-div-icon',
      html: `
        <div style="transform: translate(-50%, -50%); position: relative; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
          <span style="position: absolute; inset: -6px; border-radius: 9999px; background: rgba(59, 130, 246, 0.3); animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
          <span style="width: 14px; height: 14px; border-radius: 9999px; background: #2563eb; border: 2.5px solid #ffffff; box-shadow: 0 2px 6px rgba(0,0,0,0.35);"></span>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    L.marker(userLocation, { icon: userIcon, zIndexOffset: 900, interactive: false }).addTo(
      userGroup
    );
  }, [userLocation]);

  // Render active directions polyline and fit route in view
  useEffect(() => {
    const routeGroup = routeLayerRef.current;
    const map = mapRef.current;
    if (!routeGroup || !map) return;

    routeGroup.clearLayers();
    if (!routeCoords || routeCoords.length < 2) return;

    L.polyline(routeCoords, {
      color: '#ffffff',
      weight: 7,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(routeGroup);

    const routeLine = L.polyline(routeCoords, {
      color: '#4f46e5',
      weight: 4,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(routeGroup);

    map.fitBounds(routeLine.getBounds(), {
      paddingTopLeft: [48, 150],
      paddingBottomRight: [48, 250],
      maxZoom: 16,
      animate: true,
    });
  }, [routeCoords]);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut();
  };

  const handleCenterOnUser = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.flyTo(userLocation, 15, { duration: 0.65 });
    }
    onRequestMyLocation();
  };

  const hasBottomPanel =
    Boolean(selectedLocation) ||
    Boolean(selectedProperty) ||
    Boolean(selectedSavedParcelId) ||
    Boolean(selectedCadastralId) ||
    isMeasuring;

  const handleJumpCadastralQuarter = (quarter: CadastralQuarterCode | 'all') => {
    onChangeCadastralQuarter(quarter);
    const map = mapRef.current;
    if (!map) return;
    const matching =
      quarter === 'all'
        ? MOGOK_CADASTRAL_PARCELS
        : MOGOK_CADASTRAL_PARCELS.filter((p) => p.quarterCode === quarter);
    if (matching.length === 0) return;
    const pts = matching.flatMap((p) => p.polygon);
    map.fitBounds(L.latLngBounds(pts), {
      paddingTopLeft: [48, 175],
      paddingBottomRight: [48, 220],
      maxZoom: 17,
      animate: true,
    });
  };

  return (
    <div
      className={`relative w-full h-full ${
        isMeasuring || isPickingPropertyPin ? 'measuring-mode' : ''
      }`}
    >
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        aria-label="Interactive Mogok map"
      />

      {/* Tap-to-Pin Agent Banner */}
      {isPickingPropertyPin && (
        <div className="fixed left-1/2 -translate-x-1/2 top-36 sm:top-28 z-[520] px-4 w-[min(440px,calc(100vw-24px))]">
          <div className="bg-emerald-900/95 backdrop-blur-md text-white text-xs font-semibold px-3.5 py-2.5 rounded-2xl shadow-xl border border-emerald-400/40 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Crosshair className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="leading-snug">{UI_TEXT.pickOnMapBanner[lang]}</span>
            </div>
            <button
              type="button"
              onClick={onCancelPickPropertyPin}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>{UI_TEXT.cancelBtn[lang]}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating + Add Property Agent Tool Button */}
      {!hasBottomPanel && !isPickingPropertyPin && (
        <div className="fixed left-3 sm:left-5 bottom-6 z-[450]">
          <button
            type="button"
            onClick={onOpenAddProperty}
            className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-300/60 shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{UI_TEXT.addPropertyBtn[lang]}</span>
          </button>
        </div>
      )}

      {/* Geolocation Notice Banner */}
      {locationError && (
        <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 top-36 sm:top-28 z-[500] px-4">
          <div className="bg-slate-900/85 backdrop-blur-md text-white text-xs font-medium px-3.5 py-2 rounded-xl shadow-lg border border-white/15">
            {locationError}
          </div>
        </div>
      )}

      {/* Stacked Glassmorphic Overlays Legend (Zoning & Cadastral Survey Lots) */}
      {(showZoning || showCadastralOverlay) && (
        <div className="fixed left-3 sm:left-4 top-[174px] sm:top-[122px] z-[450] max-w-[calc(100vw-110px)] flex flex-col gap-2">
          {showZoning && (
            <div className="bg-white/85 backdrop-blur-md border border-white/75 rounded-2xl shadow-lg px-3 py-2.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-slate-800 whitespace-nowrap">
                  {UI_TEXT.zoningLegendTitle[lang]}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeZoneFilter('all')}
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full transition cursor-pointer whitespace-nowrap ${
                      activeZoneFilter === 'all'
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {UI_TEXT.zoningAll[lang]}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenZoningSettings}
                    aria-label={UI_TEXT.zoningSettingsTitle[lang]}
                    title={UI_TEXT.zoningSettingsTitle[lang]}
                    className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['commercial', 'residential', 'mining'] as const).map((zoneType) => {
                  const style = ZONE_STYLE[zoneType];
                  const customColor = zoneColors[zoneType];
                  const isSelected = activeZoneFilter === zoneType;
                  return (
                    <button
                      key={zoneType}
                      type="button"
                      onClick={() =>
                        onChangeZoneFilter(isSelected ? 'all' : zoneType)
                      }
                      className={`min-h-[30px] px-2.5 py-1 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? `${style.badgeClass} ring-2 ring-slate-900/15`
                          : 'bg-white/90 text-slate-700 border-slate-200 hover:bg-white'
                      }`}
                    >
                      <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 10 10" aria-hidden="true">
                        <circle cx="5" cy="5" r="5" fill={customColor} />
                      </svg>
                      <span>{style.label[lang]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {showCadastralOverlay && (
            <div className="bg-white/88 backdrop-blur-md border border-sky-200/80 rounded-2xl shadow-lg px-3 py-2">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-sky-900 flex items-center gap-1 whitespace-nowrap">
                  <Hash className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>{UI_TEXT.cadastralLegendTitle[lang]}</span>
                </span>
                <span className="text-[10px] font-mono font-semibold text-sky-700 tabular-nums">
                  {
                    (activeCadastralQuarter === 'all'
                      ? MOGOK_CADASTRAL_PARCELS
                      : MOGOK_CADASTRAL_PARCELS.filter(
                          (p) => p.quarterCode === activeCadastralQuarter
                        )
                    ).length
                  }{' '}
                  lots
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleJumpCadastralQuarter('all')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    activeCadastralQuarter === 'all'
                      ? 'bg-sky-700 text-white'
                      : 'bg-sky-50 text-sky-800 hover:bg-sky-100'
                  }`}
                >
                  {UI_TEXT.cadastralAllQuarters[lang]}
                </button>
                {(['MYM', 'MTD', 'MLK', 'HSC', 'KYP'] as const).map((qCode) => (
                  <button
                    key={qCode}
                    type="button"
                    onClick={() =>
                      handleJumpCadastralQuarter(
                        activeCadastralQuarter === qCode ? 'all' : qCode
                      )
                    }
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer whitespace-nowrap ${
                      activeCadastralQuarter === qCode
                        ? 'bg-sky-700 text-white'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-sky-50'
                    }`}
                  >
                    {CADASTRAL_QUARTER_LABELS[qCode][lang]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Survey Lots, Zoning, Measure, Layer, Zoom & My Location Controls */}
      <div
        className={`fixed right-3 sm:right-5 z-[450] flex flex-col items-end gap-2.5 transition-all duration-200 ${
          hasBottomPanel ? 'bottom-[260px] sm:bottom-6' : 'bottom-6'
        }`}
      >
        {/* Cadastral Survey Lot Numbering Overlay Toggle */}
        <button
          type="button"
          onClick={onToggleCadastralOverlay}
          className={`min-h-[44px] px-3 py-2 border rounded-2xl shadow-lg flex items-center gap-2 text-xs font-semibold transition cursor-pointer ${
            showCadastralOverlay
              ? 'bg-sky-600 text-white border-sky-400/80'
              : 'bg-white/85 backdrop-blur-md hover:bg-white text-slate-800 border-white/70'
          }`}
          title={UI_TEXT.cadastralToggle[lang]}
        >
          <Hash
            className={`w-4 h-4 shrink-0 ${
              showCadastralOverlay ? 'text-white' : 'text-sky-600'
            }`}
          />
          <span className="whitespace-nowrap">{UI_TEXT.cadastralToggle[lang]}</span>
        </button>

        {/* Land Zoning Overlay Toggle */}
        <button
          type="button"
          onClick={onToggleZoning}
          className={`min-h-[44px] px-3 py-2 border rounded-2xl shadow-lg flex items-center gap-2 text-xs font-semibold transition cursor-pointer ${
            showZoning
              ? 'bg-emerald-600 text-white border-emerald-400/80'
              : 'bg-white/85 backdrop-blur-md hover:bg-white text-slate-800 border-white/70'
          }`}
          title={UI_TEXT.zoningToggle[lang]}
        >
          <Grid2x2
            className={`w-4 h-4 shrink-0 ${showZoning ? 'text-white' : 'text-emerald-600'}`}
          />
          <span className="whitespace-nowrap">{UI_TEXT.zoningToggle[lang]}</span>
        </button>

        {/* Area Measurement Tool Toggle */}
        <button
          type="button"
          onClick={onToggleMeasure}
          className={`min-h-[44px] px-3 py-2 border rounded-2xl shadow-lg flex items-center gap-2 text-xs font-semibold transition cursor-pointer ${
            isMeasuring
              ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white border-white/80'
              : 'bg-white/85 backdrop-blur-md hover:bg-white text-slate-800 border-white/70'
          }`}
          title={UI_TEXT.measureArea[lang]}
        >
          <Ruler
            className={`w-4 h-4 shrink-0 ${isMeasuring ? 'text-white' : 'text-purple-600'}`}
          />
          <span className="whitespace-nowrap">{UI_TEXT.measureArea[lang]}</span>
        </button>

        {/* Satellite / Street Layer Switch */}
        <button
          type="button"
          onClick={onToggleLayerMode}
          className="min-h-[44px] px-3 py-2 bg-white/85 backdrop-blur-md hover:bg-white text-slate-800 border border-white/70 rounded-2xl shadow-lg flex items-center gap-2 text-xs font-semibold transition cursor-pointer"
          title={
            layerMode === 'satellite' ? UI_TEXT.streetMap[lang] : UI_TEXT.satelliteLabels[lang]
          }
        >
          <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
          <span className="whitespace-nowrap">
            {layerMode === 'satellite'
              ? UI_TEXT.satelliteLabels[lang]
              : UI_TEXT.streetMap[lang]}
          </span>
        </button>

        {/* Zoom Controls (+ / -) */}
        <div className="bg-white/85 backdrop-blur-md border border-white/70 rounded-2xl shadow-lg flex flex-col overflow-hidden">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="w-11 h-11 flex items-center justify-center text-slate-700 hover:bg-white hover:text-indigo-600 transition cursor-pointer border-b border-slate-200/70"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="w-11 h-11 flex items-center justify-center text-slate-700 hover:bg-white hover:text-indigo-600 transition cursor-pointer"
          >
            <Minus className="w-5 h-5" />
          </button>
        </div>

        {/* My Location Button */}
        <button
          type="button"
          onClick={handleCenterOnUser}
          disabled={isLocating}
          aria-label={UI_TEXT.myLocation[lang]}
          title={UI_TEXT.myLocation[lang]}
          className={`w-11 h-11 rounded-2xl border shadow-lg flex items-center justify-center transition cursor-pointer ${
            userLocation
              ? 'bg-blue-600 text-white border-blue-500 hover:bg-blue-700'
              : 'bg-white/85 backdrop-blur-md text-slate-700 border-white/70 hover:bg-white hover:text-blue-600'
          }`}
        >
          {isLocating ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <LocateFixed className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
}
