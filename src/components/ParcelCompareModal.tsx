import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, GitCompareArrows, MapPin, X } from 'lucide-react';
import { UI_TEXT, type Language } from '../data/locations';
import type { SavedMeasurement } from '../utils/measurementExport';

interface ParcelCompareModalProps {
  isOpen: boolean;
  lang: Language;
  savedMeasurements: SavedMeasurement[];
  onLoadParcel: (parcel: SavedMeasurement) => void;
  onClose: () => void;
}

function buildSvgPoints(
  points: [number, number][],
  maxSpanLat: number,
  maxSpanAdjLng: number
): string {
  if (points.length < 3) return '';
  const lats = points.map((p) => p[0]);
  const lngs = points.map((p) => p[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const midLatRad = ((minLat + maxLat) / 2) * (Math.PI / 180);
  const spanLat = Math.max(maxLat - minLat, 0.00001);
  const spanAdjLng = Math.max((maxLng - minLng) * Math.cos(midLatRad), 0.00001);

  const boxW = 128;
  const boxH = 82;
  const pad = 10;
  const drawW = boxW - pad * 2;
  const drawH = boxH - pad * 2;

  const scale = Math.min(drawW / maxSpanAdjLng, drawH / maxSpanLat);
  const polyW = spanAdjLng * scale;
  const polyH = spanLat * scale;
  const offsetX = (boxW - polyW) / 2;
  const offsetY = (boxH - polyH) / 2;

  return points
    .map(([lat, lng]) => {
      const x = offsetX + (lng - minLng) * Math.cos(midLatRad) * scale;
      const y = offsetY + (maxLat - lat) * scale;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function getBoundingSpan(points: [number, number][]): {
  spanLat: number;
  spanAdjLng: number;
} {
  if (points.length < 2) return { spanLat: 0.0001, spanAdjLng: 0.0001 };
  const lats = points.map((p) => p[0]);
  const lngs = points.map((p) => p[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const midLatRad = ((minLat + maxLat) / 2) * (Math.PI / 180);
  return {
    spanLat: Math.max(maxLat - minLat, 0.00001),
    spanAdjLng: Math.max((maxLng - minLng) * Math.cos(midLatRad), 0.00001),
  };
}

function formatEstimate(parcel: SavedMeasurement, lang: Language): string {
  if (parcel.pricing.currency === 'USD') {
    return `$${parcel.pricing.estimatedTotal.toLocaleString('en-US', {
      maximumFractionDigits: 0,
    })}`;
  }
  return `${parcel.pricing.estimatedTotal.toLocaleString('en-US', {
    maximumFractionDigits: parcel.pricing.estimatedTotal >= 100 ? 0 : 1,
  })} ${UI_TEXT.lakhsUnit[lang]}`;
}

function formatDeltaNumber(
  a: number,
  b: number,
  decimals: number,
  unitSuffix: string
): string {
  const diff = a - b;
  const sign = diff > 0 ? '+' : '';
  const pct = b > 0 ? ((diff / b) * 100).toFixed(1) : null;
  const numStr = diff.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return pct !== null
    ? `${sign}${numStr} ${unitSuffix} (${diff > 0 ? '+' : ''}${pct}%)`
    : `${sign}${numStr} ${unitSuffix}`;
}

export function ParcelCompareModal({
  isOpen,
  lang,
  savedMeasurements,
  onLoadParcel,
  onClose,
}: ParcelCompareModalProps) {
  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');

  useEffect(() => {
    if (!isOpen || savedMeasurements.length < 2) return;
    if (!savedMeasurements.some((m) => m.id === leftId)) {
      setLeftId(savedMeasurements[0].id);
    }
    if (!savedMeasurements.some((m) => m.id === rightId)) {
      setRightId(savedMeasurements[1].id);
    }
  }, [isOpen, savedMeasurements, leftId, rightId]);

  const parcelA = useMemo(
    () => savedMeasurements.find((m) => m.id === leftId) ?? savedMeasurements[0] ?? null,
    [savedMeasurements, leftId]
  );
  const parcelB = useMemo(
    () => savedMeasurements.find((m) => m.id === rightId) ?? savedMeasurements[1] ?? null,
    [savedMeasurements, rightId]
  );

  if (!isOpen || !parcelA || !parcelB) return null;

  const spanA = getBoundingSpan(parcelA.points);
  const spanB = getBoundingSpan(parcelB.points);
  const maxSpanLat = Math.max(spanA.spanLat, spanB.spanLat);
  const maxSpanAdjLng = Math.max(spanA.spanAdjLng, spanB.spanAdjLng);

  const svgPointsA = buildSvgPoints(parcelA.points, maxSpanLat, maxSpanAdjLng);
  const svgPointsB = buildSvgPoints(parcelB.points, maxSpanLat, maxSpanAdjLng);

  const sameCurrency = parcelA.pricing.currency === parcelB.pricing.currency;
  const effRateA =
    parcelA.metrics.areaSqFeet > 0
      ? parcelA.pricing.estimatedTotal / parcelA.metrics.areaSqFeet
      : 0;
  const effRateB =
    parcelB.metrics.areaSqFeet > 0
      ? parcelB.pricing.estimatedTotal / parcelB.metrics.areaSqFeet
      : 0;

  const handleSwap = () => {
    setLeftId(parcelB.id);
    setRightId(parcelA.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={UI_TEXT.compareTitle[lang]}
      className="fixed inset-0 z-[720] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white/95 backdrop-blur-md border border-slate-200 rounded-3xl shadow-2xl p-4 sm:p-6 animate-sheet-up max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <GitCompareArrows className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {UI_TEXT.compareTitle[lang]}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {UI_TEXT.compareSubtitle[lang]}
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

        {/* Parcel Selectors + Swap */}
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div className="min-w-0">
            <label className="block text-[11px] font-bold text-purple-700 mb-1">
              {UI_TEXT.parcelA[lang]}
            </label>
            <select
              value={parcelA.id}
              onChange={(e) => setLeftId(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-purple-50/70 border border-purple-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              {savedMeasurements.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap parcels"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <label className="block text-[11px] font-bold text-blue-700 mb-1">
              {UI_TEXT.parcelB[lang]}
            </label>
            <select
              value={parcelB.id}
              onChange={(e) => setRightId(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {savedMeasurements.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Relative Scale Polygon Preview */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-purple-50/60 border border-purple-100 p-3 flex flex-col items-center">
            <svg viewBox="0 0 128 82" className="w-full max-w-[140px] h-[82px]">
              {svgPointsA && (
                <polygon
                  points={svgPointsA}
                  fill="#8b5cf6"
                  fillOpacity="0.28"
                  stroke="#7c3aed"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              )}
            </svg>
            <button
              type="button"
              onClick={() => {
                onLoadParcel(parcelA);
                onClose();
              }}
              className="mt-1.5 text-[11px] font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
            >
              <MapPin className="w-3 h-3" />
              <span>{UI_TEXT.viewOnMap[lang]}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-blue-50/60 border border-blue-100 p-3 flex flex-col items-center">
            <svg viewBox="0 0 128 82" className="w-full max-w-[140px] h-[82px]">
              {svgPointsB && (
                <polygon
                  points={svgPointsB}
                  fill="#3b82f6"
                  fillOpacity="0.28"
                  stroke="#2563eb"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              )}
            </svg>
            <button
              type="button"
              onClick={() => {
                onLoadParcel(parcelB);
                onClose();
              }}
              className="mt-1.5 text-[11px] font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1 cursor-pointer"
            >
              <MapPin className="w-3 h-3" />
              <span>{UI_TEXT.viewOnMap[lang]}</span>
            </button>
          </div>
        </div>

        {/* Side-by-Side Metrics Comparison Rows */}
        <div className="mt-4 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/90 bg-slate-50/60 overflow-hidden">
          {/* Square Feet */}
          <div className="p-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 mb-1">
              <span>{UI_TEXT.squareFeetLabel[lang]}</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatDeltaNumber(
                  parcelA.metrics.areaSqFeet,
                  parcelB.metrics.areaSqFeet,
                  0,
                  'sq ft'
                )}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="text-sm font-bold text-slate-900">
                {parcelA.metrics.areaSqFeet.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                sq ft
              </div>
              <div className="text-sm font-bold text-slate-900 text-right">
                {parcelB.metrics.areaSqFeet.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                sq ft
              </div>
            </div>
          </div>

          {/* Acres */}
          <div className="p-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 mb-1">
              <span>{UI_TEXT.acresLabel[lang]}</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatDeltaNumber(
                  parcelA.metrics.areaAcres,
                  parcelB.metrics.areaAcres,
                  3,
                  'ac'
                )}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="text-sm font-bold text-slate-900">
                {parcelA.metrics.areaAcres.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 4,
                })}{' '}
                ac
              </div>
              <div className="text-sm font-bold text-slate-900 text-right">
                {parcelB.metrics.areaAcres.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 4,
                })}{' '}
                ac
              </div>
            </div>
          </div>

          {/* Perimeter */}
          <div className="p-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 mb-1">
              <span>{UI_TEXT.perimeterLabel[lang]}</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatDeltaNumber(
                  parcelA.metrics.perimeterFeet,
                  parcelB.metrics.perimeterFeet,
                  0,
                  'ft'
                )}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="text-sm font-semibold text-slate-800">
                {parcelA.metrics.perimeterFeet.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                ft
              </div>
              <div className="text-sm font-semibold text-slate-800 text-right">
                {parcelB.metrics.perimeterFeet.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                ft
              </div>
            </div>
          </div>

          {/* Unit Rate */}
          <div className="p-3">
            <div className="text-[11px] font-semibold text-slate-500 mb-1">
              {UI_TEXT.rateInputLabel[lang]}
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums text-xs font-semibold text-slate-700">
              <div>
                {parcelA.pricing.currency === 'USD' ? '$' : ''}
                {parcelA.pricing.unitPrice.toLocaleString('en-US')}{' '}
                {parcelA.pricing.currency === 'MMK_LAKH'
                  ? UI_TEXT.lakhsUnit[lang]
                  : 'USD'}{' '}
                {parcelA.pricing.rateUnit === 'sqFt'
                  ? UI_TEXT.perSqFt[lang]
                  : UI_TEXT.perAcre[lang]}
              </div>
              <div className="text-right">
                {parcelB.pricing.currency === 'USD' ? '$' : ''}
                {parcelB.pricing.unitPrice.toLocaleString('en-US')}{' '}
                {parcelB.pricing.currency === 'MMK_LAKH'
                  ? UI_TEXT.lakhsUnit[lang]
                  : 'USD'}{' '}
                {parcelB.pricing.rateUnit === 'sqFt'
                  ? UI_TEXT.perSqFt[lang]
                  : UI_TEXT.perAcre[lang]}
              </div>
            </div>
          </div>

          {/* Effective Rate / Sq Ft */}
          <div className="p-3">
            <div className="text-[11px] font-semibold text-slate-500 mb-1">
              {UI_TEXT.effectivePerSqFt[lang]}
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums text-xs font-semibold text-slate-800">
              <div>
                {parcelA.pricing.currency === 'USD'
                  ? `$${effRateA.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
                  : `${effRateA.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${
                      UI_TEXT.lakhsUnit[lang]
                    }`}
              </div>
              <div className="text-right">
                {parcelB.pricing.currency === 'USD'
                  ? `$${effRateB.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
                  : `${effRateB.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${
                      UI_TEXT.lakhsUnit[lang]
                    }`}
              </div>
            </div>
          </div>

          {/* Estimated Total Value */}
          <div className="p-3.5 bg-white">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 mb-1">
              <span>{UI_TEXT.estimatedTotal[lang]}</span>
              {sameCurrency ? (
                <span className="font-mono tabular-nums text-indigo-700">
                  {formatDeltaNumber(
                    parcelA.pricing.estimatedTotal,
                    parcelB.pricing.estimatedTotal,
                    parcelA.pricing.currency === 'USD' ? 0 : 1,
                    parcelA.pricing.currency === 'USD' ? 'USD' : UI_TEXT.lakhsUnit[lang]
                  )}
                </span>
              ) : (
                <span className="text-[10px] text-amber-700">
                  {UI_TEXT.mixedCurrenciesNote[lang]}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="text-base font-bold text-purple-700">
                {formatEstimate(parcelA, lang)}
              </div>
              <div className="text-base font-bold text-blue-700 text-right">
                {formatEstimate(parcelB, lang)}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            {UI_TEXT.close[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}
