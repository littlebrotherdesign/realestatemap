import { useCallback, useMemo, useState } from 'react';
import { AddPropertyModal } from './components/AddPropertyModal';
import { AreaMeasurePanel } from './components/AreaMeasurePanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingTopBar, type PropertyFilterState } from './components/FloatingTopBar';
import { LocationBottomSheet, type RouteSummary } from './components/LocationBottomSheet';
import { ParcelCompareModal } from './components/ParcelCompareModal';
import { SatelliteMap, type MapLayerMode } from './components/SatelliteMap';
import { Terrain3DView } from './components/Terrain3DView';
import { ZoningSettingsModal } from './components/ZoningSettingsModal';
import {
  MOGOK_CADASTRAL_PARCELS,
  type CadastralParcel,
  type CadastralQuarterCode,
} from './data/cadastral';
import {
  CITY_CENTER,
  INITIAL_ZOOM,
  SAMPLE_LOCATIONS,
  UI_TEXT,
  type Language,
  type LocationCategory,
  type MapLocation,
} from './data/locations';
import {
  LAND_TITLE_LABELS,
  SAMPLE_PROPERTIES,
  loadAgentProperties,
  persistAgentProperties,
  type MogokNeighborhood,
  type RealEstateProperty,
} from './data/properties';
import {
  DEFAULT_ZONING_COLORS,
  loadZoningColors,
  persistZoningColors,
  type ZoneType,
  type ZoningColorConfig,
} from './data/zoning';
import { calculatePolygonMetrics } from './utils/geometry';
import {
  loadSavedMeasurements,
  persistSavedMeasurements,
  type DeedRecord,
  type SavedMeasurement,
} from './utils/measurementExport';

function approxDistanceKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function getInitialDeepLinkedPropertyId(): string | null {
  try {
    const id = new URLSearchParams(window.location.search).get('property');
    return id && id.trim() ? id.trim() : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [selectedCategory, setSelectedCategory] = useState<LocationCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [initialPropertyId] = useState<string | null>(() => getInitialDeepLinkedPropertyId());
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(() =>
    initialPropertyId ? null : (SAMPLE_LOCATIONS[0]?.id ?? null)
  );
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(initialPropertyId);
  const [flyToTrigger, setFlyToTrigger] = useState(0);
  const [flyToTarget, setFlyToTarget] = useState<{
    center: [number, number];
    zoom: number;
    trigger: number;
  } | null>(null);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('satellite');

  const [agentProperties, setAgentProperties] = useState<RealEstateProperty[]>(() =>
    loadAgentProperties()
  );
  const [soldStatusOverrides, setSoldStatusOverrides] = useState<Record<string, 'sale' | 'sold'>>(
    {}
  );
  const [propertyFilters, setPropertyFilters] = useState<PropertyFilterState>({
    listingType: 'all',
    titleType: 'all',
    minPriceLakhs: '',
    maxPriceLakhs: '',
    minAreaSqFt: '',
    maxAreaSqFt: '',
  });
  const [activeNeighborhoodId, setActiveNeighborhoodId] = useState<string | 'all'>('all');
  const [isAddPropertyOpen, setIsAddPropertyOpen] = useState(false);
  const [isPickingPropertyPin, setIsPickingPropertyPin] = useState(false);
  const [pickedPropertyCoord, setPickedPropertyCoord] = useState<[number, number] | null>(null);

  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [isRouting, setIsRouting] = useState(false);

  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<[number, number][]>([]);
  const [measureFitTrigger, setMeasureFitTrigger] = useState(0);
  const [savedMeasurements, setSavedMeasurements] = useState<SavedMeasurement[]>(() =>
    loadSavedMeasurements()
  );
  const [showZoning, setShowZoning] = useState(false);
  const [activeZoneFilter, setActiveZoneFilter] = useState<ZoneType | 'all'>('all');
  const [zoneColors, setZoneColors] = useState<ZoningColorConfig>(() => loadZoningColors());
  const [isZoningSettingsOpen, setIsZoningSettingsOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [selectedSavedParcelId, setSelectedSavedParcelId] = useState<string | null>(null);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [lastSnapKind, setLastSnapKind] = useState<'vertex' | 'edge' | null>(null);
  const [is3DTerrain, setIs3DTerrain] = useState(false);
  const [mapBearingDeg, setMapBearingDeg] = useState(0);
  const [resetNorthTrigger, setResetNorthTrigger] = useState(0);
  const [showCadastralOverlay, setShowCadastralOverlay] = useState(false);
  const [activeCadastralQuarter, setActiveCadastralQuarter] = useState<
    CadastralQuarterCode | 'all'
  >('all');
  const [selectedCadastralId, setSelectedCadastralId] = useState<string | null>(null);

  const allProperties = useMemo(() => {
    const merged = [...agentProperties, ...SAMPLE_PROPERTIES];
    return merged.map((prop) => {
      const override = soldStatusOverrides[prop.id];
      return override ? { ...prop, listingType: override } : prop;
    });
  }, [agentProperties, soldStatusOverrides]);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SAMPLE_LOCATIONS.filter((loc) => {
      const categoryMatch =
        selectedCategory === 'all' || loc.category === selectedCategory;
      if (!categoryMatch) return false;
      if (!q) return true;
      return (
        loc.name.en.toLowerCase().includes(q) ||
        loc.name.my.toLowerCase().includes(q) ||
        loc.address.en.toLowerCase().includes(q) ||
        loc.address.my.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minPrice = propertyFilters.minPriceLakhs.trim()
      ? Number(propertyFilters.minPriceLakhs)
      : null;
    const maxPrice = propertyFilters.maxPriceLakhs.trim()
      ? Number(propertyFilters.maxPriceLakhs)
      : null;
    const minArea = propertyFilters.minAreaSqFt.trim()
      ? Number(propertyFilters.minAreaSqFt)
      : null;
    const maxArea = propertyFilters.maxAreaSqFt.trim()
      ? Number(propertyFilters.maxAreaSqFt)
      : null;

    return allProperties.filter((prop) => {
      if (
        propertyFilters.listingType !== 'all' &&
        prop.listingType !== propertyFilters.listingType
      ) {
        return false;
      }
      if (
        propertyFilters.titleType !== 'all' &&
        prop.titleType !== propertyFilters.titleType
      ) {
        return false;
      }
      if (minPrice !== null && !Number.isNaN(minPrice) && prop.priceLakhs < minPrice) {
        return false;
      }
      if (maxPrice !== null && !Number.isNaN(maxPrice) && prop.priceLakhs > maxPrice) {
        return false;
      }
      if (minArea !== null && !Number.isNaN(minArea) && prop.areaSqFt < minArea) {
        return false;
      }
      if (maxArea !== null && !Number.isNaN(maxArea) && prop.areaSqFt > maxArea) {
        return false;
      }
      if (activeNeighborhoodId !== 'all' && prop.neighborhood !== activeNeighborhoodId) {
        return false;
      }
      if (!q) return true;
      return (
        prop.title.en.toLowerCase().includes(q) ||
        prop.title.my.toLowerCase().includes(q) ||
        prop.address.en.toLowerCase().includes(q) ||
        prop.address.my.toLowerCase().includes(q) ||
        LAND_TITLE_LABELS[prop.titleType].en.toLowerCase().includes(q) ||
        LAND_TITLE_LABELS[prop.titleType].my.toLowerCase().includes(q)
      );
    });
  }, [allProperties, searchQuery, propertyFilters, activeNeighborhoodId]);

  const selectedLocation = useMemo(
    () => SAMPLE_LOCATIONS.find((loc) => loc.id === selectedLocationId) ?? null,
    [selectedLocationId]
  );

  const selectedProperty = useMemo(
    () => allProperties.find((p) => p.id === selectedPropertyId) ?? null,
    [allProperties, selectedPropertyId]
  );

  const selectedSavedParcel = useMemo(
    () => savedMeasurements.find((p) => p.id === selectedSavedParcelId) ?? null,
    [savedMeasurements, selectedSavedParcelId]
  );

  const selectedCadastralParcel = useMemo(
    () => MOGOK_CADASTRAL_PARCELS.find((p) => p.id === selectedCadastralId) ?? null,
    [selectedCadastralId]
  );

  const handleSelectLocation = useCallback((loc: MapLocation) => {
    setIsMeasuring(false);
    setSelectedPropertyId(null);
    setSelectedSavedParcelId(null);
    setSelectedCadastralId(null);
    setSelectedLocationId(loc.id);
    setFlyToTrigger((n) => n + 1);
    setRouteCoords(null);
    setRouteSummary(null);
  }, []);

  const handleSelectProperty = useCallback((prop: RealEstateProperty) => {
    setIsMeasuring(false);
    setSelectedLocationId(null);
    setSelectedSavedParcelId(null);
    setSelectedCadastralId(null);
    setSelectedPropertyId(prop.id);
    setFlyToTrigger((n) => n + 1);
    setRouteCoords(null);
    setRouteSummary(null);
  }, []);

  const handlePickSearchLocation = useCallback((loc: MapLocation) => {
    setIsMeasuring(false);
    setSelectedPropertyId(null);
    setSelectedSavedParcelId(null);
    setSelectedCadastralId(null);
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedLocationId(loc.id);
    setFlyToTrigger((n) => n + 1);
    setRouteCoords(null);
    setRouteSummary(null);
  }, []);

  const handlePickSearchProperty = useCallback((prop: RealEstateProperty) => {
    setIsMeasuring(false);
    setSelectedLocationId(null);
    setSelectedSavedParcelId(null);
    setSelectedCadastralId(null);
    setSearchQuery('');
    setActiveNeighborhoodId('all');
    setSelectedPropertyId(prop.id);
    setFlyToTrigger((n) => n + 1);
    setRouteCoords(null);
    setRouteSummary(null);
  }, []);

  const handleJumpNeighborhood = useCallback((nb: MogokNeighborhood | null) => {
    if (!nb) {
      setActiveNeighborhoodId('all');
      setFlyToTarget((prev) => ({
        center: CITY_CENTER,
        zoom: INITIAL_ZOOM,
        trigger: (prev?.trigger ?? 0) + 1,
      }));
      return;
    }
    setActiveNeighborhoodId(nb.id);
    setFlyToTarget((prev) => ({
      center: nb.center,
      zoom: nb.zoom,
      trigger: (prev?.trigger ?? 0) + 1,
    }));
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedLocationId(null);
    setSelectedPropertyId(null);
    setSelectedSavedParcelId(null);
    setSelectedCadastralId(null);
    setRouteCoords(null);
    setRouteSummary(null);
  }, []);

  const handleToggle3DTerrain = useCallback(() => {
    setIs3DTerrain((prev) => {
      const next = !prev;
      if (next) {
        setIsMeasuring(false);
        setIsPickingPropertyPin(false);
        setSelectedPropertyId(null);
        setSelectedSavedParcelId(null);
        setSelectedCadastralId(null);
      } else {
        setMapBearingDeg(0);
      }
      return next;
    });
  }, []);

  const handleToggleMeasure = useCallback(() => {
    setIsMeasuring((prev) => {
      const next = !prev;
      if (next) {
        setIsPickingPropertyPin(false);
        setSelectedLocationId(null);
        setSelectedPropertyId(null);
        setSelectedSavedParcelId(null);
        setSelectedCadastralId(null);
        setRouteCoords(null);
        setRouteSummary(null);
      }
      return next;
    });
  }, []);

  const handleAddMeasurePoint = useCallback((point: [number, number]) => {
    setMeasurePoints((prev) => [...prev, point]);
  }, []);

  const handleUpdateMeasurePoint = useCallback(
    (index: number, point: [number, number]) => {
      setMeasurePoints((prev) => prev.map((pt, i) => (i === index ? point : pt)));
    },
    []
  );

  const handleUndoMeasurePoint = useCallback(() => {
    setMeasurePoints((prev) => prev.slice(0, -1));
  }, []);

  const handleClearMeasure = useCallback(() => {
    setMeasurePoints([]);
  }, []);

  const handleCloseMeasure = useCallback(() => {
    setIsMeasuring(false);
  }, []);

  const handleSaveMeasurement = useCallback((record: SavedMeasurement) => {
    setSavedMeasurements((prev) => {
      const next = [record, ...prev];
      persistSavedMeasurements(next);
      return next;
    });
  }, []);

  const handleLoadSavedMeasurement = useCallback((record: SavedMeasurement) => {
    setMeasurePoints(record.points);
    setMeasureFitTrigger((n) => n + 1);
  }, []);

  const handleDeleteSavedMeasurement = useCallback((id: string) => {
    setSavedMeasurements((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistSavedMeasurements(next);
      return next;
    });
    setSelectedSavedParcelId((curr) => (curr === id ? null : curr));
  }, []);

  const handleUpdateSavedParcelPhotos = useCallback(
    (parcelId: string, photos: string[]) => {
      setSavedMeasurements((prev) => {
        const next = prev.map((item) =>
          item.id === parcelId ? { ...item, photos } : item
        );
        persistSavedMeasurements(next);
        return next;
      });
    },
    []
  );

  const handleUpdateSavedParcelDeed = useCallback(
    (parcelId: string, deedRecord: DeedRecord) => {
      setSavedMeasurements((prev) => {
        const next = prev.map((item) =>
          item.id === parcelId ? { ...item, deedRecord } : item
        );
        persistSavedMeasurements(next);
        return next;
      });
    },
    []
  );

  const handleApplyScannedDeedBoundary = useCallback(
    (
      points: [number, number][],
      deedRecord: DeedRecord,
      suggestedName: string,
      targetParcelId?: string
    ) => {
      if (points.length < 3) return;
      const metrics = calculatePolygonMetrics(points);

      if (targetParcelId) {
        setSavedMeasurements((prev) => {
          const next = prev.map((item) => {
            if (item.id !== targetParcelId) return item;
            const areaVal =
              item.pricing.rateUnit === 'sqFt'
                ? metrics.areaSqFeet
                : metrics.areaAcres;
            const estimatedTotal = areaVal * item.pricing.unitPrice;
            const estimatedMmk =
              item.pricing.currency === 'MMK_LAKH'
                ? estimatedTotal * 100_000
                : null;
            return {
              ...item,
              points,
              metrics,
              pricing: {
                ...item.pricing,
                estimatedTotal,
                estimatedMmk,
              },
              deedRecord,
            };
          });
          persistSavedMeasurements(next);
          return next;
        });
        setMeasurePoints(points);
        setMeasureFitTrigger((n) => n + 1);
        setSelectedSavedParcelId(targetParcelId);
        return;
      }

      const defaultUnitPrice = 1.5;
      const estimatedTotal = metrics.areaSqFeet * defaultUnitPrice;
      const newRecord: SavedMeasurement = {
        id: `deed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: suggestedName,
        createdAt: new Date().toISOString(),
        points,
        metrics,
        pricing: {
          unitPrice: defaultUnitPrice,
          rateUnit: 'sqFt',
          currency: 'MMK_LAKH',
          estimatedTotal,
          estimatedMmk: estimatedTotal * 100_000,
        },
        deedRecord,
      };

      setSavedMeasurements((prev) => {
        const next = [newRecord, ...prev];
        persistSavedMeasurements(next);
        return next;
      });
      setSelectedLocationId(null);
      setRouteCoords(null);
      setRouteSummary(null);
      setIsMeasuring(false);
      setMeasurePoints(points);
      setMeasureFitTrigger((n) => n + 1);
      setSelectedSavedParcelId(newRecord.id);
    },
    []
  );

  const handleSelectSavedParcel = useCallback((parcel: SavedMeasurement) => {
    setIsMeasuring(false);
    setSelectedLocationId(null);
    setSelectedPropertyId(null);
    setSelectedCadastralId(null);
    setRouteCoords(null);
    setRouteSummary(null);
    setSelectedSavedParcelId(parcel.id);
  }, []);

  const handleSelectCadastralParcel = useCallback((parcel: CadastralParcel) => {
    setIsMeasuring(false);
    setSelectedLocationId(null);
    setSelectedPropertyId(null);
    setSelectedSavedParcelId(null);
    setRouteCoords(null);
    setRouteSummary(null);
    setSelectedCadastralId(parcel.id);
  }, []);

  const handleMeasureCadastralParcel = useCallback((parcel: CadastralParcel) => {
    setSelectedCadastralId(null);
    setSelectedSavedParcelId(null);
    setSelectedPropertyId(null);
    setSelectedLocationId(null);
    setMeasurePoints(parcel.polygon);
    setMeasureFitTrigger((n) => n + 1);
    setIsMeasuring(true);
  }, []);

  const handleMeasurePropertyPolygon = useCallback((property: RealEstateProperty) => {
    setSelectedPropertyId(null);
    setSelectedCadastralId(null);
    setSelectedSavedParcelId(null);
    setSelectedLocationId(null);
    setMeasurePoints(property.polygon);
    setMeasureFitTrigger((n) => n + 1);
    setIsMeasuring(true);
  }, []);

  const handleSaveAgentProperty = useCallback((newProp: RealEstateProperty) => {
    setAgentProperties((prev) => {
      const next = [newProp, ...prev];
      persistAgentProperties(next);
      return next;
    });
    setIsAddPropertyOpen(false);
    setIsPickingPropertyPin(false);
    setPickedPropertyCoord(null);
    setSelectedLocationId(null);
    setSelectedSavedParcelId(null);
    setSelectedCadastralId(null);
    setSelectedPropertyId(newProp.id);
    setFlyToTrigger((n) => n + 1);
  }, []);

  const handleTogglePropertySold = useCallback(
    (propertyId: string) => {
      const isAgentAdded = agentProperties.some((p) => p.id === propertyId);
      if (isAgentAdded) {
        setAgentProperties((prev) => {
          const next = prev.map((p) =>
            p.id === propertyId
              ? { ...p, listingType: p.listingType === 'sold' ? ('sale' as const) : ('sold' as const) }
              : p
          );
          persistAgentProperties(next);
          return next;
        });
        return;
      }
      setSoldStatusOverrides((prev) => {
        const current =
          prev[propertyId] ??
          SAMPLE_PROPERTIES.find((p) => p.id === propertyId)?.listingType ??
          'sale';
        return {
          ...prev,
          [propertyId]: current === 'sold' ? 'sale' : 'sold',
        };
      });
    },
    [agentProperties]
  );

  const handleDeleteAgentProperty = useCallback((propertyId: string) => {
    setAgentProperties((prev) => {
      const next = prev.filter((p) => p.id !== propertyId);
      persistAgentProperties(next);
      return next;
    });
    setSelectedPropertyId((curr) => (curr === propertyId ? null : curr));
  }, []);

  const handleOpenParcelSheetFromMeasure = useCallback((parcel: SavedMeasurement) => {
    setIsMeasuring(false);
    setSelectedLocationId(null);
    setSelectedCadastralId(null);
    setMeasurePoints(parcel.points);
    setMeasureFitTrigger((n) => n + 1);
    setSelectedSavedParcelId(parcel.id);
  }, []);

  const handleEditParcelInMeasure = useCallback((parcel: SavedMeasurement) => {
    setSelectedSavedParcelId(null);
    setSelectedCadastralId(null);
    setSelectedLocationId(null);
    setMeasurePoints(parcel.points);
    setMeasureFitTrigger((n) => n + 1);
    setIsMeasuring(true);
  }, []);

  const handleChangeZoneColor = useCallback((zoneType: ZoneType, color: string) => {
    setZoneColors((prev) => {
      const next = { ...prev, [zoneType]: color };
      persistZoningColors(next);
      return next;
    });
    setShowZoning(true);
  }, []);

  const handleResetZoneColors = useCallback(() => {
    const next = { ...DEFAULT_ZONING_COLORS };
    setZoneColors(next);
    persistZoningColors(next);
  }, []);

  const handleRequestMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError(UI_TEXT.locatingError[lang]);
      window.setTimeout(() => setLocationError(null), 3500);
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setLocationError(UI_TEXT.locatingError[lang]);
        window.setTimeout(() => setLocationError(null), 3500);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }, [lang]);

  const handleRequestDirections = useCallback(
    async (destination: MapLocation) => {
      setIs3DTerrain(false);
      const origin = userLocation ?? CITY_CENTER;
      setIsRouting(true);

      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${origin[1]},${origin[0]};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (res.ok) {
          const data = (await res.json()) as {
            routes?: Array<{
              distance: number;
              duration: number;
              geometry: { coordinates: [number, number][] };
            }>;
          };
          const best = data.routes?.[0];
          if (best && best.geometry?.coordinates?.length >= 2) {
            setRouteCoords(best.geometry.coordinates.map(([lng, lat]) => [lat, lng]));
            setRouteSummary({
              distanceKm: best.distance / 1000,
              durationMin: best.duration / 60,
            });
            setIsRouting(false);
            return;
          }
        }
      } catch {
        // Fallback smoothly to geodesic line below if offline/blocked
      }

      const fallbackDist = approxDistanceKm(origin, [destination.lat, destination.lng]);
      setRouteCoords([origin, [destination.lat, destination.lng]]);
      setRouteSummary({
        distanceKm: fallbackDist,
        durationMin: Math.max(2, fallbackDist * 3),
      });
      setIsRouting(false);
    },
    [userLocation]
  );

  return (
    <ErrorBoundary>
      <main className="relative w-full h-full overflow-hidden bg-slate-900">
        {is3DTerrain ? (
          <Terrain3DView
            locations={filteredLocations}
            selectedLocation={selectedLocation}
            lang={lang}
            onSelectLocation={handleSelectLocation}
            showZoning={showZoning}
            onToggleZoning={() => setShowZoning((prev) => !prev)}
            activeZoneFilter={activeZoneFilter}
            zoneColors={zoneColors}
            savedMeasurements={savedMeasurements}
            measurePoints={measurePoints}
            onExit3D={() => {
              setIs3DTerrain(false);
              setMapBearingDeg(0);
            }}
            onBearingChange={setMapBearingDeg}
            resetNorthTrigger={resetNorthTrigger}
          />
        ) : (
          <SatelliteMap
            locations={filteredLocations}
            properties={filteredProperties}
            selectedLocation={selectedLocation}
            selectedProperty={selectedProperty}
            lang={lang}
            layerMode={layerMode}
            onToggleLayerMode={() =>
              setLayerMode((prev) => (prev === 'satellite' ? 'street' : 'satellite'))
            }
            onSelectLocation={handleSelectLocation}
            onSelectProperty={handleSelectProperty}
            onClearSelection={handleClearSelection}
            userLocation={userLocation}
            isLocating={isLocating}
            onRequestMyLocation={handleRequestMyLocation}
            locationError={locationError}
            routeCoords={routeCoords}
            flyToTrigger={flyToTrigger}
            flyToTarget={flyToTarget}
            isMeasuring={isMeasuring}
            onToggleMeasure={handleToggleMeasure}
            measurePoints={measurePoints}
            onAddMeasurePoint={handleAddMeasurePoint}
            onUpdateMeasurePoint={handleUpdateMeasurePoint}
            measureFitTrigger={measureFitTrigger}
            showZoning={showZoning}
            onToggleZoning={() => setShowZoning((prev) => !prev)}
            activeZoneFilter={activeZoneFilter}
            onChangeZoneFilter={setActiveZoneFilter}
            zoneColors={zoneColors}
            onOpenZoningSettings={() => setIsZoningSettingsOpen(true)}
            savedMeasurements={savedMeasurements}
            selectedSavedParcelId={selectedSavedParcelId}
            onSelectSavedParcel={handleSelectSavedParcel}
            snapEnabled={snapEnabled}
            onLastSnapChange={setLastSnapKind}
            showCadastralOverlay={showCadastralOverlay}
            onToggleCadastralOverlay={() =>
              setShowCadastralOverlay((prev) => {
                if (prev) setSelectedCadastralId(null);
                return !prev;
              })
            }
            activeCadastralQuarter={activeCadastralQuarter}
            onChangeCadastralQuarter={setActiveCadastralQuarter}
            selectedCadastralId={selectedCadastralId}
            onSelectCadastralParcel={handleSelectCadastralParcel}
            resetNorthTrigger={resetNorthTrigger}
            isPickingPropertyPin={isPickingPropertyPin}
            onOpenAddProperty={() => {
              setPickedPropertyCoord(userLocation ?? CITY_CENTER);
              setIsAddPropertyOpen(true);
            }}
            onPickPropertyCoord={(coord) => {
              setPickedPropertyCoord(coord);
              setIsPickingPropertyPin(false);
              setIsAddPropertyOpen(true);
            }}
            onCancelPickPropertyPin={() => {
              setIsPickingPropertyPin(false);
              setIsAddPropertyOpen(true);
            }}
          />
        )}

        <FloatingTopBar
          lang={lang}
          onChangeLang={setLang}
          searchQuery={searchQuery}
          onChangeSearch={setSearchQuery}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          allLocations={SAMPLE_LOCATIONS}
          allProperties={allProperties}
          filteredPropertyCount={filteredProperties.length}
          onPickSearchLocation={handlePickSearchLocation}
          onPickSearchProperty={handlePickSearchProperty}
          propertyFilters={propertyFilters}
          onChangePropertyFilters={setPropertyFilters}
          onJumpNeighborhood={handleJumpNeighborhood}
          activeNeighborhoodId={activeNeighborhoodId}
          onOpenSettings={() => setIsZoningSettingsOpen(true)}
          is3DTerrain={is3DTerrain}
          onToggle3DTerrain={handleToggle3DTerrain}
          bearingDeg={is3DTerrain ? mapBearingDeg : 0}
          onResetNorth={() => setResetNorthTrigger((n) => n + 1)}
        />

        {!isMeasuring && !isPickingPropertyPin && (
          <LocationBottomSheet
            location={selectedLocation}
            selectedProperty={selectedProperty}
            selectedSavedParcel={selectedSavedParcel}
            selectedCadastralParcel={selectedCadastralParcel}
            lang={lang}
            userLocation={userLocation}
            onClose={handleClearSelection}
            onRequestDirections={handleRequestDirections}
            onClearRoute={() => {
              setRouteCoords(null);
              setRouteSummary(null);
            }}
            isRouting={isRouting}
            routeSummary={routeSummary}
            onUpdateSavedParcelPhotos={handleUpdateSavedParcelPhotos}
            onUpdateSavedParcelDeed={handleUpdateSavedParcelDeed}
            onApplyScannedDeedBoundary={handleApplyScannedDeedBoundary}
            onEditParcelInMeasure={handleEditParcelInMeasure}
            onMeasureCadastralParcel={handleMeasureCadastralParcel}
            onSelectNearbyLandmark={handleSelectLocation}
            onMeasurePropertyPolygon={handleMeasurePropertyPolygon}
            onTogglePropertySold={handleTogglePropertySold}
            onDeleteAgentProperty={handleDeleteAgentProperty}
          />
        )}

        <AddPropertyModal
          isOpen={isAddPropertyOpen}
          lang={lang}
          pickedCoords={pickedPropertyCoord}
          userLocation={userLocation}
          onStartPickOnMap={() => {
            setIsAddPropertyOpen(false);
            setIsPickingPropertyPin(true);
          }}
          onUseMyGps={() => {
            handleRequestMyLocation();
          }}
          onSaveProperty={handleSaveAgentProperty}
          onClose={() => {
            setIsAddPropertyOpen(false);
            setIsPickingPropertyPin(false);
          }}
        />

        <AreaMeasurePanel
          isActive={isMeasuring}
          points={measurePoints}
          lang={lang}
          savedMeasurements={savedMeasurements}
          onSaveMeasurement={handleSaveMeasurement}
          onLoadSavedMeasurement={handleLoadSavedMeasurement}
          onDeleteSavedMeasurement={handleDeleteSavedMeasurement}
          onUpdateSavedParcelPhotos={handleUpdateSavedParcelPhotos}
          onOpenParcelSheet={handleOpenParcelSheetFromMeasure}
          onOpenCompare={() => setIsCompareOpen(true)}
          snapEnabled={snapEnabled}
          onToggleSnap={() => {
            setSnapEnabled((prev) => !prev);
            setLastSnapKind(null);
          }}
          lastSnapKind={lastSnapKind}
          onUndo={() => {
            setLastSnapKind(null);
            handleUndoMeasurePoint();
          }}
          onClear={() => {
            setLastSnapKind(null);
            handleClearMeasure();
          }}
          onClose={handleCloseMeasure}
        />

        <ParcelCompareModal
          isOpen={isCompareOpen}
          lang={lang}
          savedMeasurements={savedMeasurements}
          onLoadParcel={handleLoadSavedMeasurement}
          onClose={() => setIsCompareOpen(false)}
        />

        <ZoningSettingsModal
          isOpen={isZoningSettingsOpen}
          lang={lang}
          zoneColors={zoneColors}
          showZoning={showZoning}
          onToggleShowZoning={() => setShowZoning((prev) => !prev)}
          onChangeColor={handleChangeZoneColor}
          onResetColors={handleResetZoneColors}
          onClose={() => setIsZoningSettingsOpen(false)}
        />
      </main>
    </ErrorBoundary>
  );
}
