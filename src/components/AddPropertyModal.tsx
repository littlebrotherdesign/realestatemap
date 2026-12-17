import { useEffect, useState } from 'react';
import {
  Crosshair,
  LocateFixed,
  MapPin,
  Save,
  X,
} from 'lucide-react';
import { CITY_CENTER, UI_TEXT, type Language } from '../data/locations';
import {
  LAND_TITLE_LABELS,
  LISTING_TYPE_LABELS,
  MOGOK_NEIGHBORHOODS,
  buildRectPolygonFromSize,
  type LandTitleType,
  type ListingType,
  type MogokNeighborhoodId,
  type RealEstateProperty,
} from '../data/properties';
import { PROPERTY_IMAGES } from '../data/propertyPhotos';

interface AddPropertyModalProps {
  isOpen: boolean;
  lang: Language;
  pickedCoords: [number, number] | null;
  userLocation: [number, number] | null;
  onStartPickOnMap: () => void;
  onUseMyGps: () => void;
  onSaveProperty: (property: RealEstateProperty) => void;
  onClose: () => void;
}

export function AddPropertyModal({
  isOpen,
  lang,
  pickedCoords,
  userLocation,
  onStartPickOnMap,
  onUseMyGps,
  onSaveProperty,
  onClose,
}: AddPropertyModalProps) {
  const [title, setTitle] = useState('');
  const [listingType, setListingType] = useState<ListingType>('sale');
  const [titleType, setTitleType] = useState<LandTitleType>('freehold');
  const [priceLakhs, setPriceLakhs] = useState('850');
  const [widthFt, setWidthFt] = useState('40');
  const [lengthFt, setLengthFt] = useState('60');
  const [neighborhood, setNeighborhood] = useState<MogokNeighborhoodId>('myoma');
  const [phone, setPhone] = useState('+959402551801');
  const [notes, setNotes] = useState('');
  const [coords, setCoords] = useState<[number, number]>(pickedCoords ?? userLocation ?? CITY_CENTER);

  useEffect(() => {
    if (pickedCoords) {
      setCoords(pickedCoords);
    }
  }, [pickedCoords]);

  useEffect(() => {
    if (isOpen && !pickedCoords && userLocation) {
      setCoords(userLocation);
    }
  }, [isOpen, pickedCoords, userLocation]);

  if (!isOpen) return null;

  const parsedWidth = Math.max(10, Number(widthFt) || 40);
  const parsedLength = Math.max(10, Number(lengthFt) || 60);
  const computedSqFt = Math.round(parsedWidth * parsedLength);
  const computedAcres = computedSqFt / 43560;
  const parsedPrice = Math.max(1, Number(priceLakhs) || 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle =
      title.trim() ||
      (lang === 'my'
        ? `${MOGOK_NEIGHBORHOODS.find((n) => n.id === neighborhood)?.label.my ?? 'မိုးကုတ်'} အိမ်ခြံမြေ`
        : `${MOGOK_NEIGHBORHOODS.find((n) => n.id === neighborhood)?.label.en ?? 'Mogok'} Property`);

    const nb = MOGOK_NEIGHBORHOODS.find((n) => n.id === neighborhood) ?? MOGOK_NEIGHBORHOODS[0];
    const polygon = buildRectPolygonFromSize(coords[0], coords[1], parsedWidth, parsedLength);

    const defaultPhotos =
      listingType === 'rent'
        ? [PROPERTY_IMAGES.shophouse, PROPERTY_IMAGES.villa]
        : titleType === 'farmland'
          ? [PROPERTY_IMAGES.highlandEstate, PROPERTY_IMAGES.lakesidePlot]
          : [PROPERTY_IMAGES.lakesidePlot, PROPERTY_IMAGES.villa];

    const newProp: RealEstateProperty = {
      id: `agent-prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lat: coords[0],
      lng: coords[1],
      polygon,
      listingType,
      titleType,
      neighborhood,
      priceLakhs: parsedPrice,
      widthFt: parsedWidth,
      lengthFt: parsedLength,
      areaSqFt: computedSqFt,
      areaAcres: computedAcres,
      title: {
        en: cleanTitle,
        my: cleanTitle,
      },
      address: {
        en: `${nb.label.en}, Mogok`,
        my: `${nb.label.my}၊ မိုးကုတ်`,
      },
      description: {
        en:
          notes.trim() ||
          `${parsedWidth}×${parsedLength} ft (${computedSqFt.toLocaleString()} sq ft) ${LAND_TITLE_LABELS[titleType].en} listing in ${nb.label.en}.`,
        my:
          notes.trim() ||
          `${nb.label.my}ရှိ ${parsedWidth}×${parsedLength} ပေ (${computedSqFt.toLocaleString()} စတုရန်းပေ) ${LAND_TITLE_LABELS[titleType].my} အိမ်ခြံမြေ။`,
      },
      photos: defaultPhotos,
      agentName: lang === 'my' ? 'မြေပုံအကျိုးဆောင် (Offline)' : 'Field Agent (Offline Pin)',
      agentPhone: phone.trim() || '+959402551801',
      viberPhone: phone.trim() || '+959402551801',
      telegramHandle: 'mogokestatemap',
      isUserAdded: true,
      createdAt: new Date().toISOString(),
    };

    onSaveProperty(newProp);
    setTitle('');
    setNotes('');
  };

  return (
    <div
      className="fixed inset-0 z-[720] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={UI_TEXT.addPropertyTitle[lang]}
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[88vh] overflow-y-auto animate-sheet-up">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />

        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {UI_TEXT.addPropertyTitle[lang]}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {UI_TEXT.addPropertySubtitle[lang]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={UI_TEXT.cancelBtn[lang]}
            className="w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Location Pin Selector */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-mono tabular-nums">
                  {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
                </span>
              </div>
              <span className="text-[11px] font-medium text-emerald-700">
                {UI_TEXT.offlineSavedBadge[lang]}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-slate-800 border border-slate-200 hover:border-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Crosshair className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{UI_TEXT.pickOnMapBtn[lang]}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onUseMyGps();
                  if (userLocation) setCoords(userLocation);
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-blue-50 text-slate-800 border border-slate-200 hover:border-blue-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <LocateFixed className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{UI_TEXT.useMyGpsBtn[lang]}</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {UI_TEXT.propTitleLabel[lang]}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={UI_TEXT.propTitlePlaceholder[lang]}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Listing Type + Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {UI_TEXT.listingTypeLabel[lang]}
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                {(['sale', 'rent'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setListingType(type)}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      listingType === type
                        ? type === 'sale'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-orange-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {LISTING_TYPE_LABELS[type][lang]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {UI_TEXT.propPriceLabel[lang]}
              </label>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={priceLakhs}
                onChange={(e) => setPriceLakhs(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Land Title & Neighborhood */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {UI_TEXT.landTitleLabel[lang]}
              </label>
              <select
                value={titleType}
                onChange={(e) => setTitleType(e.target.value as LandTitleType)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
              >
                {(['freehold', 'grant', 'permit', 'farmland'] as const).map((t) => (
                  <option key={t} value={t}>
                    {LAND_TITLE_LABELS[t][lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {UI_TEXT.propNeighborhood[lang]}
              </label>
              <select
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value as MogokNeighborhoodId)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
              >
                {MOGOK_NEIGHBORHOODS.map((nb) => (
                  <option key={nb.id} value={nb.id}>
                    {nb.label[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dimensions & Phone */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {UI_TEXT.propWidthFt[lang]}
              </label>
              <input
                type="number"
                min="10"
                value={widthFt}
                onChange={(e) => setWidthFt(e.target.value)}
                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-mono tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {UI_TEXT.propLengthFt[lang]}
              </label>
              <input
                type="number"
                min="10"
                value={lengthFt}
                onChange={(e) => setLengthFt(e.target.value)}
                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-mono tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {UI_TEXT.propPhone[lang]}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-900"
              />
            </div>
          </div>

          <div className="text-xs text-slate-600 font-mono tabular-nums bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70">
            {computedSqFt.toLocaleString()} {UI_TEXT.unitSqFt[lang]} · {computedAcres.toFixed(3)}{' '}
            {UI_TEXT.unitAcres[lang]}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {UI_TEXT.propNotes[lang]}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={UI_TEXT.propNotesPlaceholder[lang]}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Submit */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              {UI_TEXT.cancelBtn[lang]}
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Save className="w-4 h-4" />
              <span>{UI_TEXT.savePropertyBtn[lang]}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
