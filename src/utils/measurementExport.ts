import { jsPDF } from 'jspdf';
import type { Language } from '../data/locations';
import type { PolygonMetrics } from './geometry';

export type RateUnit = 'sqFt' | 'acre';
export type CurrencyMode = 'MMK_LAKH' | 'USD';

export interface DeedBoundaryDescriptions {
  north: string;
  south: string;
  east: string;
  west: string;
}

export interface DeedRecord {
  ownerNames: string[];
  deedNumber?: string;
  deedType?: string;
  parcelLocationText?: string;
  recordedAreaText?: string;
  boundaryDescriptions?: DeedBoundaryDescriptions;
  scannedAt: string;
}

export interface SavedMeasurement {
  id: string;
  name: string;
  createdAt: string;
  points: [number, number][];
  metrics: PolygonMetrics;
  pricing: {
    unitPrice: number;
    rateUnit: RateUnit;
    currency: CurrencyMode;
    estimatedTotal: number;
    estimatedMmk: number | null;
  };
  photos?: string[];
  deedRecord?: DeedRecord;
}

const STORAGE_KEY = 'mogok_saved_measurements_v1';

export function loadSavedMeasurements(): SavedMeasurement[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedMeasurement[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedMeasurements(items: SavedMeasurement[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function sanitizeFileSlug(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'mogok-parcel';
}

export function exportMeasurementAsJson(record: SavedMeasurement): void {
  const ringLngLat =
    record.points.length >= 3
      ? [
          ...record.points.map(([lat, lng]) => [lng, lat]),
          [record.points[0][1], record.points[0][0]],
        ]
      : record.points.map(([lat, lng]) => [lng, lat]);

  const payload = {
    type: 'Feature',
    properties: {
      id: record.id,
      name: record.name,
      location: 'Mogok, Myanmar',
      createdAt: record.createdAt,
      area: {
        squareFeet: Number(record.metrics.areaSqFeet.toFixed(2)),
        acres: Number(record.metrics.areaAcres.toFixed(4)),
        squareMeters: Number(record.metrics.areaSqMeters.toFixed(2)),
      },
      perimeter: {
        feet: Number(record.metrics.perimeterFeet.toFixed(2)),
        meters: Number(record.metrics.perimeterMeters.toFixed(2)),
      },
      valuation: {
        unitPrice: record.pricing.unitPrice,
        rateUnit: record.pricing.rateUnit,
        currency: record.pricing.currency,
        estimatedTotal: Number(record.pricing.estimatedTotal.toFixed(2)),
        estimatedMmk:
          record.pricing.estimatedMmk !== null
            ? Math.round(record.pricing.estimatedMmk)
            : null,
      },
    },
    geometry: {
      type: 'Polygon',
      coordinates: [ringLngLat],
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFileSlug(record.name)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportMeasurementAsPdf(
  record: SavedMeasurement,
  lang: Language
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Render A4 high-DPI report onto offscreen canvas for crisp English & Myanmar Unicode glyphs
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fontSans = '"Plus Jakarta Sans", "Noto Sans Myanmar", sans-serif';
  const fontMono = '"JetBrains Mono", monospace';

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Header Banner
  const grad = ctx.createLinearGradient(0, 0, width, 200);
  grad.addColorStop(0, '#7c3aed');
  grad.addColorStop(1, '#2563eb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 210);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 42px ${fontSans}`;
  ctx.fillText(
    lang === 'my'
      ? 'မိုးကုတ်မြေပုံ · မြေဧရိယာနှင့် ခန့်မှန်းတန်ဖိုး မှတ်တမ်း'
      : 'Mogok Map · Land Area & Valuation Report',
    72,
    95
  );

  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = `500 24px ${fontSans}`;
  const formattedDate = new Date(record.createdAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  ctx.fillText(`${record.name}   ·   ${formattedDate}`, 72, 152);

  // Polygon Shape Preview Card
  const previewX = 72;
  const previewY = 250;
  const previewW = width - 144;
  const previewH = 380;

  drawRoundedRect(ctx, previewX, previewY, previewW, previewH, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = `600 22px ${fontSans}`;
  ctx.fillText(
    lang === 'my' ? 'တိုင်းတာထားသော မြေကွက်ပုံစံ (Polygon Outline)' : 'Measured Polygon Boundary',
    previewX + 32,
    previewY + 46
  );

  if (record.points.length >= 3) {
    const lats = record.points.map((p) => p[0]);
    const lngs = record.points.map((p) => p[1]);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const drawBoxX = previewX + 120;
    const drawBoxY = previewY + 78;
    const drawBoxW = previewW - 240;
    const drawBoxH = previewH - 115;

    const spanLat = Math.max(maxLat - minLat, 0.00001);
    const spanLng = Math.max(maxLng - minLng, 0.00001);
    const midLatRad = ((minLat + maxLat) / 2) * (Math.PI / 180);
    const adjSpanLng = spanLng * Math.cos(midLatRad);

    const scale = Math.min(drawBoxW / adjSpanLng, drawBoxH / spanLat);
    const polyW = adjSpanLng * scale;
    const polyH = spanLat * scale;
    const offsetX = drawBoxX + (drawBoxW - polyW) / 2;
    const offsetY = drawBoxY + (drawBoxH - polyH) / 2;

    const mapped = record.points.map(([lat, lng]) => ({
      x: offsetX + (lng - minLng) * Math.cos(midLatRad) * scale,
      y: offsetY + (maxLat - lat) * scale,
    }));

    ctx.beginPath();
    mapped.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(124, 58, 237, 0.22)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#6d28d9';
    ctx.stroke();

    mapped.forEach((pt, idx) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? '#7c3aed' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#5b21b6';
      ctx.stroke();
    });
  }

  // Area & Perimeter Metric Cards
  const cardTop = 670;
  const colGap = 28;
  const cardW = (width - 144 - colGap) / 2;
  const cardH = 175;

  // Card 1: Square Feet
  drawRoundedRect(ctx, 72, cardTop, cardW, cardH, 20);
  ctx.fillStyle = '#faf5ff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e9d5ff';
  ctx.stroke();

  ctx.fillStyle = '#7e22ce';
  ctx.font = `600 22px ${fontSans}`;
  ctx.fillText(lang === 'my' ? 'စတုရန်းပေ (Square Feet)' : 'Square Feet', 102, cardTop + 50);

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 44px ${fontMono}`;
  ctx.fillText(
    `${record.metrics.areaSqFeet.toLocaleString('en-US', { maximumFractionDigits: 1 })} sq ft`,
    102,
    cardTop + 112
  );

  ctx.fillStyle = '#64748b';
  ctx.font = `500 20px ${fontMono}`;
  ctx.fillText(
    `${record.metrics.areaSqMeters.toLocaleString('en-US', { maximumFractionDigits: 0 })} m²`,
    102,
    cardTop + 148
  );

  // Card 2: Acres & Perimeter
  const card2X = 72 + cardW + colGap;
  drawRoundedRect(ctx, card2X, cardTop, cardW, cardH, 20);
  ctx.fillStyle = '#eff6ff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#bfdbfe';
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = `600 22px ${fontSans}`;
  ctx.fillText(lang === 'my' ? 'ဧက (Acres)' : 'Acres', card2X + 30, cardTop + 50);

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 44px ${fontMono}`;
  ctx.fillText(
    `${record.metrics.areaAcres.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    })} ac`,
    card2X + 30,
    cardTop + 112
  );

  ctx.fillStyle = '#64748b';
  ctx.font = `500 20px ${fontMono}`;
  ctx.fillText(
    `${lang === 'my' ? 'ပတ်လည်အနား' : 'Perimeter'}: ${record.metrics.perimeterFeet.toLocaleString(
      'en-US',
      { maximumFractionDigits: 0 }
    )} ft`,
    card2X + 30,
    cardTop + 148
  );

  // Valuation Summary Box
  const valY = 880;
  const valH = 210;
  drawRoundedRect(ctx, 72, valY, width - 144, valH, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = `700 26px ${fontSans}`;
  ctx.fillText(
    lang === 'my' ? 'အိမ်ခြံမြေ ခန့်မှန်းတန်ဖိုး တွက်ချက်မှု' : 'Real Estate Price Estimation',
    102,
    valY + 52
  );

  const unitLabel =
    record.pricing.rateUnit === 'sqFt'
      ? lang === 'my'
        ? '၁ စတုရန်းပေ နှုန်း'
        : 'per sq ft'
      : lang === 'my'
        ? '၁ ဧက နှုန်း'
        : 'per acre';

  const currLabel =
    record.pricing.currency === 'USD'
      ? 'USD'
      : lang === 'my'
        ? 'သိန်း (ကျပ်)'
        : 'Lakhs (MMK)';

  ctx.fillStyle = '#475569';
  ctx.font = `500 22px ${fontSans}`;
  ctx.fillText(
    `${lang === 'my' ? 'သတ်မှတ်နှုန်းထား' : 'Unit Rate'}: ${record.pricing.unitPrice.toLocaleString(
      'en-US'
    )} ${currLabel} (${unitLabel})`,
    102,
    valY + 100
  );

  const estText =
    record.pricing.currency === 'USD'
      ? `$${record.pricing.estimatedTotal.toLocaleString('en-US', {
          maximumFractionDigits: 0,
        })} USD`
      : `${record.pricing.estimatedTotal.toLocaleString('en-US', {
          maximumFractionDigits: 1,
        })} ${lang === 'my' ? 'သိန်း' : 'Lakhs MMK'}`;

  ctx.fillStyle = '#4338ca';
  ctx.font = `700 40px ${fontMono}`;
  ctx.fillText(estText, 102, valY + 160);

  if (record.pricing.estimatedMmk !== null && record.pricing.estimatedMmk > 0) {
    ctx.fillStyle = '#64748b';
    ctx.font = `500 22px ${fontMono}`;
    ctx.fillText(
      `≈ ${record.pricing.estimatedMmk.toLocaleString('en-US', {
        maximumFractionDigits: 0,
      })} MMK`,
      102,
      valY + 192
    );
  }

  // Vertex Coordinates List
  const listY = 1130;
  ctx.fillStyle = '#1e293b';
  ctx.font = `700 24px ${fontSans}`;
  ctx.fillText(
    lang === 'my' ? 'ထောင့်အမှတ် တည်နေရာများ (Coordinates)' : 'Polygon Vertex Coordinates',
    72,
    listY
  );

  ctx.font = `500 20px ${fontMono}`;
  ctx.fillStyle = '#475569';
  record.points.slice(0, 14).forEach(([lat, lng], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 72 + col * 560;
    const y = listY + 46 + row * 40;
    ctx.fillText(`#${idx + 1}: ${lat.toFixed(6)}, ${lng.toFixed(6)}`, x, y);
  });

  // Footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 18px ${fontSans}`;
  ctx.fillText('Generated by Mogok Map · Satellite Explorer', 72, height - 56);

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
  pdf.save(`${sanitizeFileSlug(record.name)}.pdf`);
}
