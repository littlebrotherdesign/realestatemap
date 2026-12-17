import { Palette, RotateCcw, X } from 'lucide-react';
import { UI_TEXT, type Language } from '../data/locations';
import {
  DEFAULT_ZONING_COLORS,
  ZONE_STYLE,
  ZONING_COLOR_PRESETS,
  type ZoneType,
  type ZoningColorConfig,
} from '../data/zoning';

interface ZoningSettingsModalProps {
  isOpen: boolean;
  lang: Language;
  zoneColors: ZoningColorConfig;
  showZoning: boolean;
  onToggleShowZoning: () => void;
  onChangeColor: (zoneType: ZoneType, color: string) => void;
  onResetColors: () => void;
  onClose: () => void;
}

const ZONE_TYPES: ZoneType[] = ['commercial', 'residential', 'mining'];

export function ZoningSettingsModal({
  isOpen,
  lang,
  zoneColors,
  showZoning,
  onToggleShowZoning,
  onChangeColor,
  onResetColors,
  onClose,
}: ZoningSettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={UI_TEXT.zoningSettingsTitle[lang]}
      className="fixed inset-0 z-[700] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white/95 backdrop-blur-md border border-slate-200 rounded-3xl shadow-2xl p-5 sm:p-6 animate-sheet-up max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {UI_TEXT.zoningSettingsTitle[lang]}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {UI_TEXT.zoningSettingsSubtitle[lang]}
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

        {/* Toggle Zoning Overlay Visibility */}
        <label className="mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/90 cursor-pointer">
          <span className="text-xs font-semibold text-slate-800">
            {UI_TEXT.showZoningLabel[lang]}
          </span>
          <input
            type="checkbox"
            checked={showZoning}
            onChange={onToggleShowZoning}
            className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
          />
        </label>

        {/* Zone Color Pickers */}
        <div className="mt-4 space-y-3">
          {ZONE_TYPES.map((zoneType) => {
            const currentHex = zoneColors[zoneType];
            const zoneLabel = ZONE_STYLE[zoneType].label[lang];

            return (
              <div
                key={zoneType}
                className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <svg
                      className="w-4 h-4 shrink-0"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <circle
                        cx="8"
                        cy="8"
                        r="7"
                        fill={currentHex}
                        fillOpacity="0.35"
                        stroke={currentHex}
                        strokeWidth="2"
                      />
                    </svg>
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {zoneLabel}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono font-semibold uppercase text-slate-500 tabular-nums">
                    {currentHex}
                  </span>
                </div>

                {/* Preset Color Swatches + Custom Color Input */}
                <div className="flex flex-wrap items-center gap-2">
                  {ZONING_COLOR_PRESETS.map((preset) => {
                    const isSelected = currentHex.toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onChangeColor(zoneType, preset)}
                        aria-label={`${zoneLabel} ${preset}`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                            : 'hover:scale-105'
                        }`}
                      >
                        <svg className="w-7 h-7" viewBox="0 0 28 28" aria-hidden="true">
                          <circle
                            cx="14"
                            cy="14"
                            r="12"
                            fill={preset}
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                        </svg>
                      </button>
                    );
                  })}

                  {/* Native Custom Color Picker */}
                  <label className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 cursor-pointer text-[11px] font-semibold text-slate-700">
                    <span>{UI_TEXT.customColor[lang]}</span>
                    <input
                      type="color"
                      value={currentHex}
                      onChange={(e) => onChangeColor(zoneType, e.target.value)}
                      aria-label={`${zoneLabel} custom color`}
                      className="w-6 h-6 p-0 border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onResetColors}
            disabled={
              zoneColors.commercial === DEFAULT_ZONING_COLORS.commercial &&
              zoneColors.residential === DEFAULT_ZONING_COLORS.residential &&
              zoneColors.mining === DEFAULT_ZONING_COLORS.mining
            }
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{UI_TEXT.resetDefaults[lang]}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            {UI_TEXT.close[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}
