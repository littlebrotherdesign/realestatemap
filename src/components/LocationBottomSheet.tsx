import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Hash,
  Home,
  Landmark,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  PencilRuler,
  Phone,
  Route,
  Ruler,
  Send,
  Share2,
  ShoppingBag,
  Trash2,
  Trees,
  Utensils,
  X,
} from 'lucide-react';
import type { CadastralParcel } from '../data/cadastral';
import {
  CATEGORY_LABELS,
  CITY_CENTER,
  SAMPLE_LOCATIONS,
  UI_TEXT,
  type Language,
  type MapLocation,
  type MarkerIconKind,
} from '../data/locations';
import {
  LAND_TITLE_LABELS,
  LISTING_TYPE_LABELS,
  formatPropertyShortPrice,
  type RealEstateProperty,
} from '../data/properties';
import { calculatePolygonMetrics } from '../utils/geometry';
import type { DeedRecord, SavedMeasurement } from '../utils/measurementExport';
import { DeedScannerPanel } from './DeedScannerPanel';
import { SitePhotoGallery } from './SitePhotoGallery';

export interface RouteSummary {
  distanceKm: number;
  durationMin: number;
}

type AreaDisplayUnit = 'sqFt' | 'dims' | 'acres';

interface LocationBottomSheetProps {
  location: MapLocation | null;
  selectedProperty: RealEstateProperty | null;
  selectedSavedParcel: SavedMeasurement | null;
  selectedCadastralParcel: CadastralParcel | null;
  lang: Language;
  userLocation: [number, number] | null;
  onClose: () => void;
  onRequestDirections: (location: MapLocation) => void;
  onClearRoute: () => void;
  isRouting: boolean;
  routeSummary: RouteSummary | null;
  onUpdateSavedParcelPhotos: (parcelId: string, photos: string[]) => void;
  onUpdateSavedParcelDeed: (parcelId: string, deed: DeedRecord) => void;
  onApplyScannedDeedBoundary: (
    points: [number, number][],
    deed: DeedRecord,
    suggestedName: string,
    targetParcelId?: string
  ) => void;
  onEditParcelInMeasure: (parcel: SavedMeasurement) => void;
  onMeasureCadastralParcel: (parcel: CadastralParcel) => void;
  onSelectNearbyLandmark: (loc: MapLocation) => void;
  onMeasurePropertyPolygon: (property: RealEstateProperty) => void;
  onTogglePropertySold: (propertyId: string) => void;
  onDeleteAgentProperty: (propertyId: string) => void;
}

function LocationBadgeIcon({ kind }: { kind: MarkerIconKind }) {
  switch (kind) {
    case 'landmark':
      return <Landmark className="w-5 h-5" />;
    case 'shop':
      return <ShoppingBag className="w-5 h-5" />;
    case 'building':
      return <Building2 className="w-5 h-5" />;
    case 'park':
      return <Trees className="w-5 h-5" />;
    case 'utensils':
      return <Utensils className="w-5 h-5" />;
    case 'briefcase':
    default:
      return <Briefcase className="w-5 h-5" />;
  }
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function LocationBottomSheet({
  location,
  selectedProperty,
  selectedSavedParcel,
  selectedCadastralParcel,
  lang,
  userLocation,
  onClose,
  onRequestDirections,
  onClearRoute,
  isRouting,
  routeSummary,
  onUpdateSavedParcelPhotos,
  onUpdateSavedParcelDeed,
  onApplyScannedDeedBoundary,
  onEditParcelInMeasure,
  onMeasureCadastralParcel,
  onSelectNearbyLandmark,
  onMeasurePropertyPolygon,
  onTogglePropertySold,
  onDeleteAgentProperty,
}: LocationBottomSheetProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [areaUnit, setAreaUnit] = useState<AreaDisplayUnit>('sqFt');
  const [copiedShare, setCopiedShare] = useState(false);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setPhotoIndex(0);
    setCopiedShare(false);
  }, [selectedProperty?.id]);

  const nearbyPois = useMemo(() => {
    if (!selectedProperty) return [];
    return SAMPLE_LOCATIONS.map((loc) => ({
      loc,
      distKm: haversineKm(selectedProperty.lat, selectedProperty.lng, loc.lat, loc.lng),
    }))
      .sort((a, b) => a.distKm - b.distKm)
      .slice(0, 4);
  }, [selectedProperty]);

  if (!location && !selectedProperty && !selectedSavedParcel && !selectedCadastralParcel) {
    return null;
  }

  if (selectedProperty) {
    const photos = selectedProperty.photos;
    const safeIdx = photos.length > 0 ? photoIndex % photos.length : 0;
    const activePhoto = photos[safeIdx] ?? '';
    const externalUrl = `https://www.openstreetmap.org/directions?to=${selectedProperty.lat}%2C${selectedProperty.lng}`;
    const viberClean = selectedProperty.viberPhone.replace(/[^+\d]/g, '');

    const areaValueText =
      areaUnit === 'sqFt'
        ? `${selectedProperty.areaSqFt.toLocaleString('en-US', { maximumFractionDigits: 0 })} ft²`
        : areaUnit === 'dims'
          ? `${selectedProperty.widthFt} × ${selectedProperty.lengthFt} ft`
          : `${selectedProperty.areaAcres.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} ac`;

    const statusBadgeClass =
      selectedProperty.listingType === 'sale'
        ? 'bg-emerald-600 text-white'
        : selectedProperty.listingType === 'rent'
          ? 'bg-gradient-to-r from-purple-600 to-orange-500 text-white'
          : 'bg-slate-600 text-white';

    const propertyAsRouteDest: MapLocation = {
      id: selectedProperty.id,
      lat: selectedProperty.lat,
      lng: selectedProperty.lng,
      category: 'downtown',
      colorTheme: selectedProperty.listingType === 'rent' ? 'purple' : 'blue',
      iconKind: 'building',
      name: selectedProperty.title,
      address: selectedProperty.address,
      description: selectedProperty.description,
    };

    const handleShareProperty = async () => {
      const url = new URL(window.location.href);
      url.searchParams.set('property', selectedProperty.id);
      const summaryText = `${selectedProperty.title[lang]} — ${formatPropertyShortPrice(
        selectedProperty.priceLakhs,
        selectedProperty.listingType,
        lang
      )} (${selectedProperty.lat.toFixed(5)}, ${selectedProperty.lng.toFixed(5)})\n${url.toString()}`;

      try {
        await navigator.clipboard.writeText(summaryText);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = summaryText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2600);
    };

    return (
      <section
        aria-label={selectedProperty.title[lang]}
        className="fixed bottom-0 left-0 right-0 sm:bottom-5 sm:left-5 sm:right-auto sm:w-[430px] z-[550]"
      >
        <div className="bg-white/95 backdrop-blur-md border-t sm:border border-slate-200/90 rounded-t-3xl sm:rounded-2xl shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[80vh] overflow-y-auto">
          <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-3" />

          {/* Swipeable Property Photo Carousel */}
          <div
            className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-slate-900 select-none"
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartXRef.current === null || photos.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
              const delta = endX - touchStartXRef.current;
              touchStartXRef.current = null;
              if (Math.abs(delta) < 35) return;
              setPhotoIndex((prev) =>
                delta < 0
                  ? (prev + 1) % photos.length
                  : (prev - 1 + photos.length) % photos.length
              );
            }}
          >
            {activePhoto && !failedImgs[activePhoto] ? (
              <img
                src={activePhoto}
                alt={selectedProperty.title[lang]}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImgs((prev) => ({ ...prev, [activePhoto]: true }))
                }
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-800 via-slate-800 to-indigo-900 flex flex-col items-center justify-center text-white/90 p-4 text-center">
                <Home className="w-8 h-8 mb-1.5 opacity-80" />
                <span className="text-xs font-semibold">{selectedProperty.title[lang]}</span>
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />

            {/* Top Carousel Bar: Status + Close */}
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
              <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm ${statusBadgeClass}`}>
                {LISTING_TYPE_LABELS[selectedProperty.listingType][lang]}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close property details"
                className="w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom Carousel Overlay: Price & Slide Controls */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 text-white">
              <div>
                <div className="text-lg font-extrabold tracking-tight tabular-nums leading-none">
                  {formatPropertyShortPrice(
                    selectedProperty.priceLakhs,
                    selectedProperty.listingType,
                    lang
                  )}
                </div>
                <div className="text-[11px] text-white/85 mt-1 font-medium">
                  {LAND_TITLE_LABELS[selectedProperty.titleType][lang]}
                </div>
              </div>

              {photos.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
                    }
                    aria-label="Previous photo"
                    className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 py-0.5 rounded-full bg-black/55 text-[10px] font-mono tabular-nums">
                    {safeIdx + 1}/{photos.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhotoIndex((prev) => (prev + 1) % photos.length)}
                    aria-label="Next photo"
                    className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Share Toast Banner */}
          {copiedShare && (
            <div className="mt-2.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-sm">
              <Check className="w-4 h-4 shrink-0" />
              <span>{UI_TEXT.copiedToast[lang]}</span>
            </div>
          )}

          {/* Property Title & Address */}
          <div className="mt-3">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{UI_TEXT.propertyDetailsBadge[lang]}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedProperty.agentName}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug mt-0.5">
              {selectedProperty.title[lang]}
            </h2>
            <div className="flex items-start gap-1.5 text-xs text-slate-600 mt-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{selectedProperty.address[lang]}</span>
            </div>
          </div>

          {/* Land Size with Interactive Unit Toggle (sq ft / ft×ft / acres) */}
          <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-[11px] font-semibold text-slate-500">
                  {UI_TEXT.landSizeLabel[lang]}
                </span>
                <span className="block text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                  {areaValueText}
                </span>
              </div>
              <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                {(
                  [
                    { id: 'sqFt', label: UI_TEXT.unitSqFt[lang] },
                    { id: 'dims', label: UI_TEXT.unitDimensions[lang] },
                    { id: 'acres', label: UI_TEXT.unitAcres[lang] },
                  ] as const
                ).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setAreaUnit(u.id)}
                    className={`min-h-[30px] px-2 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                      areaUnit === u.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              {selectedProperty.description[lang]}
            </p>
          </div>

          {/* Direct Agent Actions: Call / Viber / Telegram / Share Location */}
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            <a
              href={`tel:${selectedProperty.agentPhone}`}
              className="min-h-[42px] px-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex flex-col items-center justify-center gap-1 transition"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{UI_TEXT.callAgent[lang]}</span>
            </a>

            <a
              href={`viber://chat?number=${encodeURIComponent(viberClean)}`}
              className="min-h-[42px] px-2 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold flex flex-col items-center justify-center gap-1 transition"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{UI_TEXT.viberChat[lang]}</span>
            </a>

            <a
              href={`https://t.me/${selectedProperty.telegramHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-2 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold flex flex-col items-center justify-center gap-1 transition"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{UI_TEXT.telegramChat[lang]}</span>
            </a>

            <button
              type="button"
              onClick={handleShareProperty}
              className="min-h-[42px] px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold flex flex-col items-center justify-center gap-1 transition cursor-pointer"
            >
              <Share2 className="w-4 h-4 shrink-0 text-indigo-600" />
              <span className="whitespace-nowrap truncate max-w-full">
                {UI_TEXT.shareLocation[lang]}
              </span>
            </button>
          </div>

          {/* Nearby POIs (Calculated distance to nearest Mogok landmarks) */}
          <div className="mt-3.5 pt-3 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 mb-2">
              {UI_TEXT.nearbyPoisTitle[lang]}
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              {nearbyPois.map(({ loc, distKm }) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => onSelectNearbyLandmark(loc)}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50/70 border border-slate-200/70 text-left flex items-center justify-between gap-2 transition cursor-pointer"
                >
                  <span className="text-[11px] font-semibold text-slate-700 truncate">
                    {loc.name[lang]}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-indigo-700 tabular-nums shrink-0">
                    {distKm < 1
                      ? `${Math.round(distKm * 1000)} m`
                      : `${distKm.toFixed(1)} km`}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Active Route Summary */}
          {routeSummary && (
            <div className="mt-3 px-3 py-2 bg-indigo-50/90 border border-indigo-100 rounded-xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-800">
                <Route className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>{UI_TEXT.routePreview[lang]}:</span>
                <span className="font-mono tabular-nums">
                  {routeSummary.distanceKm.toFixed(1)} km · ~
                  {Math.max(1, Math.round(routeSummary.durationMin))} min
                </span>
              </div>
              <button
                type="button"
                onClick={onClearRoute}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline cursor-pointer whitespace-nowrap"
              >
                {UI_TEXT.clearRoute[lang]}
              </button>
            </div>
          )}

          {/* Preserved OCR Land Deed Scanner */}
          <DeedScannerPanel
            lang={lang}
            referenceCenter={[selectedProperty.lat, selectedProperty.lng]}
            isSavedParcel={false}
            onApplyBoundaryPolygon={(points, deed, suggestedName) =>
              onApplyScannedDeedBoundary(points, deed, suggestedName)
            }
          />

          {/* Secondary Utility & Agent Status Controls */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onMeasurePropertyPolygon(selectedProperty)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <PencilRuler className="w-3.5 h-3.5" />
              <span>{UI_TEXT.loadBoundaryToMeasure[lang]}</span>
            </button>

            <button
              type="button"
              onClick={() => onTogglePropertySold(selectedProperty.id)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              {selectedProperty.listingType === 'sold'
                ? UI_TEXT.relistForSale[lang]
                : UI_TEXT.markAsSold[lang]}
            </button>

            {selectedProperty.isUserAdded && (
              <button
                type="button"
                onClick={() => onDeleteAgentProperty(selectedProperty.id)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{UI_TEXT.deleteListing[lang]}</span>
              </button>
            )}
          </div>

          {/* Preserved Directions & Open Maps Buttons */}
          <div className="mt-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onRequestDirections(propertyAsRouteDest)}
              disabled={isRouting}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-70"
            >
              {isRouting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4" />
              )}
              <span>{UI_TEXT.directions[lang]}</span>
            </button>

            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <span>{UI_TEXT.openExternal[lang]}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>
    );
  }

  if (selectedCadastralParcel) {
    const pts = selectedCadastralParcel.polygon;
    const metrics = calculatePolygonMetrics(pts);
    const centroidLat =
      pts.length > 0 ? pts.reduce((s, p) => s + p[0], 0) / pts.length : CITY_CENTER[0];
    const centroidLng =
      pts.length > 0 ? pts.reduce((s, p) => s + p[1], 0) / pts.length : CITY_CENTER[1];
    const externalUrl = `https://www.openstreetmap.org/directions?to=${centroidLat}%2C${centroidLng}`;

    return (
      <section
        aria-label={selectedCadastralParcel.blockCode}
        className="fixed bottom-0 left-0 right-0 sm:bottom-5 sm:left-5 sm:right-auto sm:w-[420px] z-[550]"
      >
        <div className="bg-white/95 backdrop-blur-md border-t sm:border border-sky-200/90 rounded-t-3xl sm:rounded-2xl shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[75vh] overflow-y-auto">
          <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-3" />

          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-600 to-cyan-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Hash className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-sky-700">
                {UI_TEXT.cadastralBadge[lang]} · {selectedCadastralParcel.lotNumber}
              </span>
              <h2 className="text-lg font-bold text-slate-900 leading-snug mt-0.5 font-mono">
                {selectedCadastralParcel.blockCode}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {selectedCadastralParcel.quarter[lang]}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-slate-500">
                {UI_TEXT.cadastralKwinLabel[lang]}
              </span>
              <span className="block font-bold text-slate-800 mt-0.5 leading-snug">
                {selectedCadastralParcel.kwinNumber[lang]}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-slate-500">
                {UI_TEXT.cadastralClassLabel[lang]}
              </span>
              <span className="block font-bold text-slate-800 mt-0.5 leading-snug">
                {selectedCadastralParcel.landClass[lang]}
              </span>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-sky-50/80 border border-sky-100 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-sky-700">
                {UI_TEXT.squareFeetLabel[lang]}
              </span>
              <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {metrics.areaSqFeet.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                ft²
              </span>
            </div>
            <div className="rounded-xl bg-cyan-50/80 border border-cyan-100 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-cyan-700">
                {UI_TEXT.acresLabel[lang]}
              </span>
              <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {metrics.areaAcres.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 3,
                })}{' '}
                ac
              </span>
            </div>
            <div className="rounded-xl bg-indigo-50/80 border border-indigo-100 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-indigo-700">
                {UI_TEXT.perimeterLabel[lang]}
              </span>
              <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {metrics.perimeterFeet.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                ft
              </span>
            </div>
          </div>

          <DeedScannerPanel
            lang={lang}
            referenceCenter={[centroidLat, centroidLng]}
            isSavedParcel={false}
            onApplyBoundaryPolygon={(points, deed, suggestedName) =>
              onApplyScannedDeedBoundary(points, deed, suggestedName)
            }
          />

          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onMeasureCadastralParcel(selectedCadastralParcel)}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <PencilRuler className="w-4 h-4" />
              <span>{UI_TEXT.cadastralLoadIntoTool[lang]}</span>
            </button>

            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <span>{UI_TEXT.openExternal[lang]}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>
    );
  }

  if (selectedSavedParcel) {
    const pts = selectedSavedParcel.points;
    const centroidLat =
      pts.length > 0 ? pts.reduce((s, p) => s + p[0], 0) / pts.length : CITY_CENTER[0];
    const centroidLng =
      pts.length > 0 ? pts.reduce((s, p) => s + p[1], 0) / pts.length : CITY_CENTER[1];
    const externalParcelUrl = `https://www.openstreetmap.org/directions?to=${centroidLat}%2C${centroidLng}`;

    const estDisplay =
      selectedSavedParcel.pricing.currency === 'USD'
        ? `$${selectedSavedParcel.pricing.estimatedTotal.toLocaleString('en-US', {
            maximumFractionDigits: 0,
          })} USD`
        : `${selectedSavedParcel.pricing.estimatedTotal.toLocaleString('en-US', {
            maximumFractionDigits: 1,
          })} ${UI_TEXT.lakhsUnit[lang]}`;

    return (
      <section
        aria-label={selectedSavedParcel.name}
        className="fixed bottom-0 left-0 right-0 sm:bottom-5 sm:left-5 sm:right-auto sm:w-[420px] z-[550]"
      >
        <div className="bg-white/95 backdrop-blur-md border-t sm:border border-slate-200/90 rounded-t-3xl sm:rounded-2xl shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[75vh] overflow-y-auto">
          <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-3" />

          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Ruler className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-indigo-600">
                {UI_TEXT.savedParcelBadge[lang]} · {pts.length} {UI_TEXT.pointsLabel[lang]}
              </span>
              <h2 className="text-lg font-bold text-slate-900 leading-snug mt-0.5 truncate">
                {selectedSavedParcel.name}
              </h2>
              <p className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                {centroidLat.toFixed(5)}, {centroidLng.toFixed(5)}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Measurements & Valuation Summary */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-purple-50/80 border border-purple-100 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-purple-700">
                {UI_TEXT.squareFeetLabel[lang]}
              </span>
              <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {selectedSavedParcel.metrics.areaSqFeet.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                ft²
              </span>
            </div>

            <div className="rounded-xl bg-blue-50/80 border border-blue-100 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-blue-700">
                {UI_TEXT.acresLabel[lang]}
              </span>
              <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {selectedSavedParcel.metrics.areaAcres.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 3,
                })}{' '}
                ac
              </span>
            </div>

            <div className="rounded-xl bg-indigo-50/80 border border-indigo-100 px-2.5 py-2">
              <span className="block text-[10px] font-semibold text-indigo-700">
                {UI_TEXT.estimatedTotal[lang]}
              </span>
              <span className="block text-xs font-bold text-indigo-900 font-mono tabular-nums mt-0.5 truncate">
                {estDisplay}
              </span>
            </div>
          </div>

          {/* Site Photos Attachment & Lightbox */}
          <SitePhotoGallery
            photos={selectedSavedParcel.photos ?? []}
            lang={lang}
            onChangePhotos={(nextPhotos) =>
              onUpdateSavedParcelPhotos(selectedSavedParcel.id, nextPhotos)
            }
          />

          {/* OCR Land Deed Scanner */}
          <DeedScannerPanel
            lang={lang}
            referenceCenter={[centroidLat, centroidLng]}
            existingDeed={selectedSavedParcel.deedRecord}
            isSavedParcel={true}
            onSaveDeedToParcel={(deed) =>
              onUpdateSavedParcelDeed(selectedSavedParcel.id, deed)
            }
            onApplyBoundaryPolygon={(points, deed, suggestedName) =>
              onApplyScannedDeedBoundary(
                points,
                deed,
                suggestedName,
                selectedSavedParcel.id
              )
            }
          />

          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onEditParcelInMeasure(selectedSavedParcel)}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <PencilRuler className="w-4 h-4" />
              <span>{UI_TEXT.editInMeasure[lang]}</span>
            </button>

            <a
              href={externalParcelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <span>{UI_TEXT.openExternal[lang]}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>
    );
  }

  if (!location) return null;

  const origin = userLocation ?? CITY_CENTER;
  const approxDistanceKm = haversineKm(origin[0], origin[1], location.lat, location.lng);
  const otherLang: Language = lang === 'en' ? 'my' : 'en';
  const externalDirectionsUrl = `https://www.openstreetmap.org/directions?to=${location.lat}%2C${location.lng}`;

  return (
    <section
      aria-label={location.name[lang]}
      className="fixed bottom-0 left-0 right-0 sm:bottom-5 sm:left-5 sm:right-auto sm:w-[410px] z-[550]"
    >
      <div className="bg-white/95 backdrop-blur-md border-t sm:border border-slate-200/90 rounded-t-3xl sm:rounded-2xl shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[75vh] overflow-y-auto">
        {/* Mobile Handle Bar */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-3" />

        {/* Header Row */}
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0 ${
              location.colorTheme === 'purple' ? 'bg-purple-600' : 'bg-blue-600'
            }`}
          >
            <LocationBadgeIcon kind={location.iconKind} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600">
              <span>{CATEGORY_LABELS[location.category][lang]}</span>
              {location.hours && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-500 font-medium tabular-nums">
                    <Clock className="w-3 h-3" />
                    {location.hours}
                  </span>
                </>
              )}
            </div>

            <h2 className="text-lg font-bold text-slate-900 leading-snug mt-0.5">
              {location.name[lang]}
            </h2>
            <p className="text-xs text-slate-500 truncate">{location.name[otherLang]}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Address & Distance */}
        <div className="mt-3 flex items-start justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-start gap-1.5 min-w-0">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{location.address[lang]}</span>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-500 tabular-nums whitespace-nowrap pt-0.5">
            {approxDistanceKm.toFixed(1)} km {UI_TEXT.distanceAway[lang]}
          </span>
        </div>

        {/* Description */}
        <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">
          {location.description[lang]}
        </p>

        {/* Active Route Summary */}
        {routeSummary && (
          <div className="mt-3 px-3 py-2 bg-indigo-50/90 border border-indigo-100 rounded-xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-800">
              <Route className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{UI_TEXT.routePreview[lang]}:</span>
              <span className="font-mono tabular-nums">
                {routeSummary.distanceKm.toFixed(1)} km · ~{Math.max(1, Math.round(routeSummary.durationMin))} min
              </span>
            </div>
            <button
              type="button"
              onClick={onClearRoute}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline cursor-pointer whitespace-nowrap"
            >
              {UI_TEXT.clearRoute[lang]}
            </button>
          </div>
        )}

        {/* OCR Land Deed Scanner */}
        <DeedScannerPanel
          lang={lang}
          referenceCenter={[location.lat, location.lng]}
          isSavedParcel={false}
          onApplyBoundaryPolygon={(points, deed, suggestedName) =>
            onApplyScannedDeedBoundary(points, deed, suggestedName)
          }
        />

        {/* Action Buttons */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onRequestDirections(location)}
            disabled={isRouting}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-70"
          >
            {isRouting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Navigation className="w-4 h-4" />
            )}
            <span>{UI_TEXT.directions[lang]}</span>
          </button>

          <a
            href={externalDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <span>{UI_TEXT.openExternal[lang]}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
