import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Gem,
  Loader2,
  Route,
  Sparkles,
} from 'lucide-react';
import { UI_TEXT, type Language } from '../data/locations';
import type { PolygonMetrics } from '../utils/geometry';

interface AiValuationResult {
  estimatedPricePerSqFtLakhs: number;
  estimatedTotalLakhs: number;
  estimatedTotalUsd: number;
  valuationTier: string;
  miningProximityScore: number;
  roadAccessScore: number;
  miningSummary: string;
  roadAccessSummary: string;
  rationale: string;
}

interface SpatialContext {
  nearestMiningName: string;
  nearestMiningKm: number;
  nearestHubName: string;
  nearestHubKm: number;
  nearestRoadMeters: number | null;
  detectedZone: string | null;
}

interface AiValuationCardProps {
  points: [number, number][];
  metrics: PolygonMetrics;
  lang: Language;
  onApplyAiRate: (ratePerSqFtLakhs: number) => void;
}

export function AiValuationCard({
  points,
  metrics,
  lang,
  onApplyAiRate,
}: AiValuationCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    valuation: AiValuationResult;
    spatialContext: SpatialContext;
  } | null>(null);
  const [appliedRate, setAppliedRate] = useState(false);

  // Clear stale AI output if polygon geometry changes
  const pointsSignature = points.map((p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join('|');
  useEffect(() => {
    setResult(null);
    setErrorMsg(null);
    setAppliedRate(false);
  }, [pointsSignature]);

  const handleAnalyze = async () => {
    if (points.length < 3) return;
    setIsLoading(true);
    setErrorMsg(null);
    setAppliedRate(false);

    try {
      const response = await fetch('/api/valuate-land', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          points,
          metrics: {
            areaSqFeet: metrics.areaSqFeet,
            areaAcres: metrics.areaAcres,
            perimeterFeet: metrics.perimeterFeet,
          },
          lang,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        valuation?: AiValuationResult;
        spatialContext?: SpatialContext;
      };

      if (!response.ok || !data.valuation || !data.spatialContext) {
        setErrorMsg(data.error || 'Unable to generate AI valuation.');
        setIsLoading(false);
        return;
      }

      setResult({
        valuation: data.valuation,
        spatialContext: data.spatialContext,
      });
    } catch {
      setErrorMsg('Network error while contacting the valuation service.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-3 rounded-xl bg-gradient-to-br from-indigo-50/90 via-purple-50/70 to-blue-50/80 border border-indigo-200/80 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
            <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
            <span className="truncate">{UI_TEXT.aiAssistantTitle[lang]}</span>
          </div>
          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
            {UI_TEXT.aiAssistantSubtitle[lang]}
          </p>
        </div>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={isLoading || points.length < 3}
          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-60 text-white text-[11px] font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{UI_TEXT.aiAnalyzingBtn[lang]}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{UI_TEXT.aiAnalyzeBtn[lang]}</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="mt-2.5 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <div className="mt-3 pt-3 border-t border-indigo-200/70 space-y-2.5">
          {/* Estimated AI Value & Tier */}
          <div className="flex items-center justify-between gap-2 bg-white/85 rounded-xl px-3 py-2.5 border border-indigo-100">
            <div className="min-w-0">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-purple-700">
                {result.valuation.valuationTier}
              </span>
              <div className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {result.valuation.estimatedTotalLakhs.toLocaleString('en-US', {
                  maximumFractionDigits: 1,
                })}{' '}
                {UI_TEXT.lakhsUnit[lang]}
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                ≈ $
                {result.valuation.estimatedTotalUsd.toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}{' '}
                USD · {result.valuation.estimatedPricePerSqFtLakhs.toFixed(2)}{' '}
                {UI_TEXT.lakhsUnit[lang]} {UI_TEXT.perSqFt[lang]}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onApplyAiRate(result.valuation.estimatedPricePerSqFtLakhs);
                setAppliedRate(true);
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap ${
                appliedRate
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-100 hover:bg-indigo-200 text-indigo-800'
              }`}
            >
              {appliedRate && <Check className="w-3.5 h-3.5" />}
              <span>
                {appliedRate ? UI_TEXT.aiAppliedRate[lang] : UI_TEXT.aiApplyRate[lang]}
              </span>
            </button>
          </div>

          {/* Mining Proximity & Road Access Scores */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white/85 rounded-xl px-2.5 py-2 border border-rose-100">
              <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-rose-700">
                <span className="flex items-center gap-1 truncate">
                  <Gem className="w-3 h-3 shrink-0" />
                  <span className="truncate">{UI_TEXT.aiMiningScore[lang]}</span>
                </span>
                <span className="font-mono font-bold tabular-nums">
                  {result.valuation.miningProximityScore}/10
                </span>
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">
                {result.spatialContext.nearestMiningKm} km ·{' '}
                {result.spatialContext.nearestMiningName}
              </div>
              <p className="text-[11px] text-slate-700 mt-1 leading-snug">
                {result.valuation.miningSummary}
              </p>
            </div>

            <div className="bg-white/85 rounded-xl px-2.5 py-2 border border-blue-100">
              <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-blue-700">
                <span className="flex items-center gap-1 truncate">
                  <Route className="w-3 h-3 shrink-0" />
                  <span className="truncate">{UI_TEXT.aiRoadScore[lang]}</span>
                </span>
                <span className="font-mono font-bold tabular-nums">
                  {result.valuation.roadAccessScore}/10
                </span>
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">
                {result.spatialContext.nearestRoadMeters !== null
                  ? `${result.spatialContext.nearestRoadMeters} m road`
                  : `${result.spatialContext.nearestHubKm} km hub`}
              </div>
              <p className="text-[11px] text-slate-700 mt-1 leading-snug">
                {result.valuation.roadAccessSummary}
              </p>
            </div>
          </div>

          {/* Market Rationale */}
          <p className="text-[11px] text-slate-700 leading-relaxed bg-white/75 rounded-lg px-2.5 py-2 border border-indigo-100/80">
            {result.valuation.rationale}
          </p>
        </div>
      )}
    </div>
  );
}
