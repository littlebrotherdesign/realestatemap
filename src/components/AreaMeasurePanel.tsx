import { useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Calculator,
  ChevronDown,
  ChevronUp,
  FileJson,
  FileText,
  GitCompareArrows,
  Loader2,
  Magnet,
  MapPin,
  Ruler,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { UI_TEXT, type Language } from '../data/locations';
import { calculatePolygonMetrics } from '../utils/geometry';
import {
  exportMeasurementAsJson,
  exportMeasurementAsPdf,
  type CurrencyMode,
  type RateUnit,
  type SavedMeasurement,
} from '../utils/measurementExport';
import { AiValuationCard } from './AiValuationCard';
import { PriceTrendChart } from './PriceTrendChart';
import { SitePhotoGallery } from './SitePhotoGallery';

interface AreaMeasurePanelProps {
  isActive: boolean;
  points: [number, number][];
  lang: Language;
  savedMeasurements: SavedMeasurement[];
  onSaveMeasurement: (record: SavedMeasurement) => void;
  onLoadSavedMeasurement: (record: SavedMeasurement) => void;
  onDeleteSavedMeasurement: (id: string) => void;
  onUpdateSavedParcelPhotos: (parcelId: string, photos: string[]) => void;
  onOpenParcelSheet: (record: SavedMeasurement) => void;
  onOpenCompare: () => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  lastSnapKind: 'vertex' | 'edge' | null;
  onUndo: () => void;
  onClear: () => void;
  onClose: () => void;
}

export function AreaMeasurePanel({
  isActive,
  points,
  lang,
  savedMeasurements,
  onSaveMeasurement,
  onLoadSavedMeasurement,
  onDeleteSavedMeasurement,
  onUpdateSavedParcelPhotos,
  onOpenParcelSheet,
  onOpenCompare,
  snapEnabled,
  onToggleSnap,
  lastSnapKind,
  onUndo,
  onClear,
  onClose,
}: AreaMeasurePanelProps) {
  const [plotName, setPlotName] = useState('');
  const [rateInput, setRateInput] = useState('1.5');
  const [rateUnit, setRateUnit] = useState<RateUnit>('sqFt');
  const [currency, setCurrency] = useState<CurrencyMode>('MMK_LAKH');
  const [draftPhotos, setDraftPhotos] = useState<string[]>([]);
  const [activeLoadedId, setActiveLoadedId] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [showSavedList, setShowSavedList] = useState(false);

  if (!isActive) return null;

  const metrics = calculatePolygonMetrics(points);
  const hasPolygon = points.length >= 3;

  const formattedSqFt = metrics.areaSqFeet.toLocaleString('en-US', {
    maximumFractionDigits: metrics.areaSqFeet >= 100 ? 0 : 1,
  });
  const formattedAcres = metrics.areaAcres.toLocaleString('en-US', {
    minimumFractionDigits: metrics.areaAcres < 0.01 && metrics.areaAcres > 0 ? 4 : 2,
    maximumFractionDigits: metrics.areaAcres < 0.1 ? 4 : 2,
  });
  const formattedPerimeterFt = metrics.perimeterFeet.toLocaleString('en-US', {
    maximumFractionDigits: 0,
  });
  const formattedSqM = metrics.areaSqMeters.toLocaleString('en-US', {
    maximumFractionDigits: 0,
  });

  const parsedRate = Number.parseFloat(rateInput);
  const validRate = Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : 0;
  const activeAreaValue = rateUnit === 'sqFt' ? metrics.areaSqFeet : metrics.areaAcres;
  const estimatedAmount = activeAreaValue * validRate;

  const formattedEstimatedPrimary =
    currency === 'USD'
      ? `$${estimatedAmount.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
      : `${estimatedAmount.toLocaleString('en-US', {
          maximumFractionDigits: estimatedAmount >= 100 ? 0 : 1,
        })} ${UI_TEXT.lakhsUnit[lang]}`;

  const totalKyat = estimatedAmount * 100_000;
  const formattedEquivalentKyat =
    currency === 'MMK_LAKH' && validRate > 0
      ? totalKyat >= 1_000_000_000
        ? `${(totalKyat / 1_000_000_000).toLocaleString('en-US', {
            maximumFractionDigits: 2,
          })}B MMK`
        : `${totalKyat.toLocaleString('en-US', { maximumFractionDigits: 0 })} MMK`
      : null;

  const buildCurrentRecord = (): SavedMeasurement => {
    const defaultName =
      lang === 'my'
        ? `မိုးကုတ်မြေကွက် #${savedMeasurements.length + 1}`
        : `Mogok Parcel #${savedMeasurements.length + 1}`;
    return {
      id: `parcel_${Date.now()}`,
      name: plotName.trim() || defaultName,
      createdAt: new Date().toISOString(),
      points: points.map(([lat, lng]) => [lat, lng]),
      metrics,
      pricing: {
        unitPrice: validRate,
        rateUnit,
        currency,
        estimatedTotal: estimatedAmount,
        estimatedMmk: currency === 'MMK_LAKH' && validRate > 0 ? totalKyat : null,
      },
      photos: draftPhotos,
    };
  };

  const handleSaveCurrent = () => {
    if (!hasPolygon) return;
    const record = buildCurrentRecord();
    onSaveMeasurement(record);
    setActiveLoadedId(record.id);
    setJustSaved(true);
    setShowSavedList(true);
    window.setTimeout(() => setJustSaved(false), 2000);
  };

  const handleExportPdf = async (record: SavedMeasurement) => {
    setIsExportingPdf(true);
    try {
      await exportMeasurementAsPdf(record, lang);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleLoadItem = (item: SavedMeasurement) => {
    setPlotName(item.name);
    setRateInput(item.pricing.unitPrice > 0 ? String(item.pricing.unitPrice) : '0');
    setRateUnit(item.pricing.rateUnit);
    setCurrency(item.pricing.currency);
    setDraftPhotos(item.photos ?? []);
    setActiveLoadedId(item.id);
    onLoadSavedMeasurement(item);
  };

  const handleChangeDraftPhotos = (nextPhotos: string[]) => {
    setDraftPhotos(nextPhotos);
    if (activeLoadedId && savedMeasurements.some((m) => m.id === activeLoadedId)) {
      onUpdateSavedParcelPhotos(activeLoadedId, nextPhotos);
    }
  };

  return (
    <section
      aria-label={UI_TEXT.measureTitle[lang]}
      className="fixed bottom-0 left-0 right-0 sm:bottom-5 sm:left-5 sm:right-auto sm:w-[430px] z-[550]"
    >
      <div className="bg-white/95 backdrop-blur-md border-t sm:border border-slate-200/90 rounded-t-3xl sm:rounded-2xl shadow-2xl p-4 sm:p-5 animate-sheet-up max-h-[75vh] overflow-y-auto">
        {/* Mobile Handle Bar */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-3" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Ruler className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
                {UI_TEXT.measureTitle[lang]}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {points.length} {UI_TEXT.pointsLabel[lang]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={UI_TEXT.close[lang]}
            className="w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Boundary Snapping Toggle */}
        <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-50/80 border border-sky-200/80">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
              <Magnet className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="truncate">{UI_TEXT.snapToggleLabel[lang]}</span>
              {snapEnabled && lastSnapKind && (
                <span className="px-1.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-semibold whitespace-nowrap">
                  {lastSnapKind === 'vertex'
                    ? UI_TEXT.snappedVertexBadge[lang]
                    : UI_TEXT.snappedEdgeBadge[lang]}
                </span>
              )}
            </div>
            <p className="text-[10px] text-sky-700/90 mt-0.5 leading-snug">
              {UI_TEXT.snapActiveHint[lang]}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={snapEnabled}
            onClick={onToggleSnap}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              snapEnabled ? 'bg-sky-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                snapEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Instruction or Live Area Metrics + Price Estimator + Save/Export */}
        {!hasPolygon ? (
          <div className="mt-3 px-3.5 py-3 rounded-xl bg-indigo-50/80 border border-indigo-100 text-xs text-indigo-900 leading-relaxed">
            {points.length === 0
              ? UI_TEXT.measureHintEmpty[lang]
              : UI_TEXT.measureHintNeedMore[lang]}
          </div>
        ) : (
          <>
            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-purple-50/80 border border-purple-100 px-3.5 py-2.5">
                <span className="block text-[11px] font-semibold text-purple-700">
                  {UI_TEXT.squareFeetLabel[lang]}
                </span>
                <span className="mt-0.5 block text-lg font-bold text-slate-900 font-mono tabular-nums">
                  {formattedSqFt}
                </span>
                <span className="block text-[11px] text-slate-500 font-mono tabular-nums">
                  {formattedSqM} m²
                </span>
              </div>

              <div className="rounded-xl bg-blue-50/80 border border-blue-100 px-3.5 py-2.5">
                <span className="block text-[11px] font-semibold text-blue-700">
                  {UI_TEXT.acresLabel[lang]}
                </span>
                <span className="mt-0.5 block text-lg font-bold text-slate-900 font-mono tabular-nums">
                  {formattedAcres}
                </span>
                <span className="block text-[11px] text-slate-500 font-mono tabular-nums">
                  {UI_TEXT.perimeterLabel[lang]}: {formattedPerimeterFt} ft
                </span>
              </div>
            </div>

            {/* Real Estate Price Estimation Calculator */}
            <div className="mt-3 rounded-xl bg-slate-50/90 border border-slate-200/90 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Calculator className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>{UI_TEXT.priceEstimatorTitle[lang]}</span>
                </div>

                {/* Currency Switcher */}
                <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCurrency('MMK_LAKH')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                      currency === 'MMK_LAKH'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {UI_TEXT.currencyLakh[lang]}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency('USD')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                      currency === 'USD'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {UI_TEXT.currencyUsd[lang]}
                  </button>
                </div>
              </div>

              {/* Rate Input + Unit Selector */}
              <div className="mt-2.5 flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={rateInput}
                    onChange={(e) => setRateInput(e.target.value)}
                    aria-label={UI_TEXT.rateInputLabel[lang]}
                    placeholder={rateUnit === 'sqFt' ? '1.5' : '1500'}
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white text-sm font-mono font-semibold text-slate-900 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => setRateUnit('sqFt')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      rateUnit === 'sqFt'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {UI_TEXT.perSqFt[lang]}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRateUnit('acre')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      rateUnit === 'acre'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {UI_TEXT.perAcre[lang]}
                  </button>
                </div>
              </div>

              {/* Estimated Value Output */}
              <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  {UI_TEXT.estimatedTotal[lang]}
                </span>
                <div className="text-right">
                  <span className="block text-base font-bold text-indigo-700 font-mono tabular-nums">
                    {formattedEstimatedPrimary}
                  </span>
                  {formattedEquivalentKyat && (
                    <span className="block text-[11px] text-slate-500 font-mono tabular-nums">
                      ≈ {formattedEquivalentKyat}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* AI Valuation Assistant */}
            <AiValuationCard
              points={points}
              metrics={metrics}
              lang={lang}
              onApplyAiRate={(ratePerSqFtLakhs) => {
                setCurrency('MMK_LAKH');
                setRateUnit('sqFt');
                setRateInput(String(Number(ratePerSqFtLakhs.toFixed(2))));
              }}
            />

            {/* Site Photos Attachment & Lightbox */}
            <SitePhotoGallery
              photos={draftPhotos}
              lang={lang}
              onChangePhotos={handleChangeDraftPhotos}
            />

            {/* Historical Land Appreciation Trend Chart */}
            <PriceTrendChart
              currentEstimatedTotal={estimatedAmount}
              currency={currency}
              lang={lang}
            />

            {/* Save & Export Bar */}
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={plotName}
                  onChange={(e) => setPlotName(e.target.value)}
                  placeholder={UI_TEXT.plotNamePlaceholder[lang]}
                  className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 bg-white text-xs text-slate-900 placeholder:text-slate-400 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={handleSaveCurrent}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
                    justSaved
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {justSaved ? (
                    <BookmarkCheck className="w-4 h-4" />
                  ) : (
                    <BookmarkPlus className="w-4 h-4" />
                  )}
                  <span>
                    {justSaved ? UI_TEXT.savedBadge[lang] : UI_TEXT.saveMeasurement[lang]}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleExportPdf(buildCurrentRecord())}
                  disabled={isExportingPdf}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  <span>{UI_TEXT.exportPdf[lang]}</span>
                </button>

                <button
                  type="button"
                  onClick={() => exportMeasurementAsJson(buildCurrentRecord())}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200/80 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <FileJson className="w-4 h-4" />
                  <span>{UI_TEXT.exportJson[lang]}</span>
                </button>
              </div>
            </div>

            <p className="mt-2 text-[11px] text-slate-500">
              {UI_TEXT.measureHintDrag[lang]}
            </p>
          </>
        )}

        {/* Saved Parcels History List */}
        {savedMeasurements.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-200/80">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowSavedList((v) => !v)}
                className="flex-1 flex items-center justify-between text-xs font-bold text-slate-700 hover:text-indigo-700 py-1 cursor-pointer"
              >
                <span>
                  {UI_TEXT.savedListTitle[lang]} ({savedMeasurements.length})
                </span>
                {showSavedList ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {savedMeasurements.length >= 2 && (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <GitCompareArrows className="w-3.5 h-3.5" />
                  <span>{UI_TEXT.compareParcels[lang]}</span>
                </button>
              )}
            </div>

            {showSavedList && (
              <ul className="mt-2 space-y-2 max-h-44 overflow-y-auto pr-0.5">
                {savedMeasurements.map((item) => {
                  const estDisplay =
                    item.pricing.currency === 'USD'
                      ? `$${item.pricing.estimatedTotal.toLocaleString('en-US', {
                          maximumFractionDigits: 0,
                        })}`
                      : `${item.pricing.estimatedTotal.toLocaleString('en-US', {
                          maximumFractionDigits: 1,
                        })} ${UI_TEXT.lakhsUnit[lang]}`;

                  return (
                    <li
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadItem(item)}
                        className="min-w-0 flex-1 text-left cursor-pointer group"
                        title={UI_TEXT.loadOnMap[lang]}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 group-hover:text-indigo-700 truncate">
                          <MapPin className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          <span className="truncate">{item.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5 truncate">
                          {item.metrics.areaSqFeet.toLocaleString('en-US', {
                            maximumFractionDigits: 0,
                          })}{' '}
                          sq ft · {estDisplay}
                          {item.photos && item.photos.length > 0
                            ? ` · ${item.photos.length} ${UI_TEXT.photosCount[lang]}`
                            : ''}
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenParcelSheet(item)}
                          aria-label={UI_TEXT.viewOnMap[lang]}
                          title={UI_TEXT.viewOnMap[lang]}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-emerald-600 hover:bg-emerald-50 flex items-center justify-center cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportPdf(item)}
                          aria-label={UI_TEXT.exportPdf[lang]}
                          title={UI_TEXT.exportPdf[lang]}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-indigo-600 hover:bg-indigo-50 flex items-center justify-center cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => exportMeasurementAsJson(item)}
                          aria-label={UI_TEXT.exportJson[lang]}
                          title={UI_TEXT.exportJson[lang]}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-purple-600 hover:bg-purple-50 flex items-center justify-center cursor-pointer"
                        >
                          <FileJson className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedMeasurement(item.id)}
                          aria-label="Delete saved parcel"
                          className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Controls */}
        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={points.length === 0}
            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
            <span>{UI_TEXT.undo[lang]}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDraftPhotos([]);
              setActiveLoadedId(null);
              onClear();
            }}
            disabled={points.length === 0}
            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{UI_TEXT.clear[lang]}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            {UI_TEXT.close[lang]}
          </button>
        </div>
      </div>
    </section>
  );
}
