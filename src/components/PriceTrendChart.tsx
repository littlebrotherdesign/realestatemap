import { TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { UI_TEXT, type Language } from '../data/locations';
import type { CurrencyMode } from '../utils/measurementExport';

interface PriceTrendChartProps {
  currentEstimatedTotal: number;
  currency: CurrencyMode;
  lang: Language;
}

const QUARTER_INDEX = [
  { quarter: 'Q1 25', factor: 0.78 },
  { quarter: 'Q2 25', factor: 0.81 },
  { quarter: 'Q3 25', factor: 0.84 },
  { quarter: 'Q4 25', factor: 0.88 },
  { quarter: 'Q1 26', factor: 0.91 },
  { quarter: 'Q2 26', factor: 0.94 },
  { quarter: 'Q3 26', factor: 0.97 },
  { quarter: 'Q4 26', factor: 1.0 },
] as const;

function formatCompactValue(value: number, currency: CurrencyMode): string {
  const prefix = currency === 'USD' ? '$' : '';
  if (value >= 1_000_000) {
    return `${prefix}${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${prefix}${(value / 1_000).toFixed(0)}k`;
  }
  return `${prefix}${value.toFixed(0)}`;
}

export function PriceTrendChart({
  currentEstimatedTotal,
  currency,
  lang,
}: PriceTrendChartProps) {
  if (!Number.isFinite(currentEstimatedTotal) || currentEstimatedTotal <= 0) {
    return null;
  }

  const data = QUARTER_INDEX.map((item) => ({
    quarter: item.quarter,
    value: Number((currentEstimatedTotal * item.factor).toFixed(1)),
  }));

  const growthPct = ((1 / QUARTER_INDEX[0].factor - 1) * 100).toFixed(1);

  return (
    <div className="mt-3 rounded-xl bg-white border border-slate-200/90 p-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">{UI_TEXT.trendChartTitle[lang]}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {UI_TEXT.trendChartSubtitle[lang]}
          </p>
        </div>

        <span className="shrink-0 text-[11px] font-bold font-mono tabular-nums text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
          +{growthPct}%
        </span>
      </div>

      <div className="w-full h-[136px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 6, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="mogokPriceGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="quarter"
              tick={{ fontSize: 10, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              interval={1}
            />
            <YAxis
              tickFormatter={(v: number) => formatCompactValue(v, currency)}
              tick={{ fontSize: 10, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
              width={48}
              domain={['dataMin * 0.92', 'dataMax * 1.03']}
            />
            <Tooltip
              formatter={(val: unknown) => {
                const num = typeof val === 'number' ? val : Number(val ?? 0);
                const formatted =
                  currency === 'USD'
                    ? `$${num.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
                    : `${num.toLocaleString('en-US', {
                        maximumFractionDigits: num >= 100 ? 0 : 1,
                      })} ${UI_TEXT.lakhsUnit[lang]}`;
                return [formatted, UI_TEXT.estimatedTotal[lang]];
              }}
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.96)',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                fontSize: '11px',
                boxShadow: '0 8px 20px -4px rgba(15, 23, 42, 0.14)',
              }}
              labelStyle={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#6d28d9"
              strokeWidth={2.25}
              fillOpacity={1}
              fill="url(#mogokPriceGrad)"
              activeDot={{ r: 4, fill: '#7c3aed', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
