import { useRef, useState } from 'react';
import {
  Check,
  Compass,
  FileText,
  Loader2,
  MapPin,
  ScanLine,
  Upload,
  UserCheck,
} from 'lucide-react';
import { UI_TEXT, type Language } from '../data/locations';
import type { DeedRecord } from '../utils/measurementExport';
import { compressImageFile } from '../utils/photoHelper';

interface ScanDeedApiResponse {
  result?: {
    ownerNames: string[];
    deedNumber: string;
    deedType: string;
    parcelLocationText: string;
    recordedAreaText: string;
    boundaryDescriptions: {
      north: string;
      south: string;
      east: string;
      west: string;
    };
    extractedCoordinates: Array<{ lat: number; lng: number }>;
    estimatedWidthFeet: number;
    estimatedLengthFeet: number;
    confidenceNotes: string;
  };
  error?: string;
}

interface DeedScannerPanelProps {
  lang: Language;
  referenceCenter: [number, number];
  existingDeed?: DeedRecord;
  isSavedParcel: boolean;
  onSaveDeedToParcel?: (deed: DeedRecord) => void;
  onApplyBoundaryPolygon: (
    points: [number, number][],
    deed: DeedRecord,
    suggestedName: string
  ) => void;
}

function buildRectangleAroundCenter(
  center: [number, number],
  widthFeet: number,
  lengthFeet: number
): [number, number][] {
  const clampedW = Math.min(3000, Math.max(12, widthFeet));
  const clampedL = Math.min(3000, Math.max(12, lengthFeet));
  const halfWidthM = (clampedW * 0.3048) / 2;
  const halfLengthM = (clampedL * 0.3048) / 2;

  const dLat = halfLengthM / 111320;
  const dLng =
    halfWidthM / (111320 * Math.cos((center[0] * Math.PI) / 180));

  return [
    [center[0] + dLat, center[1] - dLng],
    [center[0] + dLat, center[1] + dLng],
    [center[0] - dLat, center[1] + dLng],
    [center[0] - dLat, center[1] - dLng],
  ];
}

async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Unable to read document file.'));
    };
    reader.onerror = () => reject(new Error('Unable to read document file.'));
    reader.readAsDataURL(file);
  });
}

export function DeedScannerPanel({
  lang,
  referenceCenter,
  existingDeed,
  isSavedParcel,
  onSaveDeedToParcel,
  onApplyBoundaryPolygon,
}: DeedScannerPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState<ScanDeedApiResponse['result'] | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsScanning(true);
    setError(null);
    setSavedNotice(false);

    try {
      let dataUrl: string;
      let mimeType = file.type;

      if (file.type === 'application/pdf') {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(
            lang === 'my'
              ? 'PDF ဖိုင်အရွယ်အစား 5 MB ထက် မကျော်ရပါ။'
              : 'PDF document must be 5 MB or smaller.'
          );
        }
        dataUrl = await readFileAsDataUrl(file);
      } else {
        dataUrl = await compressImageFile(file, 1600, 0.88);
        mimeType = 'image/jpeg';
      }

      const res = await fetch('/api/scan-deed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileDataBase64: dataUrl,
          mimeType,
          lang,
          referenceCenter,
        }),
      });

      const payload = (await res.json()) as ScanDeedApiResponse;
      if (!res.ok || !payload.result) {
        throw new Error(payload.error || 'Failed to extract land deed details.');
      }

      setScanned(payload.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan deed.');
    } finally {
      setIsScanning(false);
    }
  };

  const toDeedRecord = (
    res: NonNullable<ScanDeedApiResponse['result']>
  ): DeedRecord => ({
    ownerNames: res.ownerNames.filter((n) => n.trim().length > 0),
    deedNumber: res.deedNumber.trim() || undefined,
    deedType: res.deedType.trim() || undefined,
    parcelLocationText: res.parcelLocationText.trim() || undefined,
    recordedAreaText: res.recordedAreaText.trim() || undefined,
    boundaryDescriptions: res.boundaryDescriptions,
    scannedAt: new Date().toISOString(),
  });

  const derivePolygonFromScan = (
    res: NonNullable<ScanDeedApiResponse['result']>
  ): [number, number][] | null => {
    const validGps = (res.extractedCoordinates || []).filter(
      (c) =>
        typeof c.lat === 'number' &&
        typeof c.lng === 'number' &&
        Number.isFinite(c.lat) &&
        Number.isFinite(c.lng) &&
        c.lat >= 9 &&
        c.lat <= 29 &&
        c.lng >= 92 &&
        c.lng <= 102
    );

    if (validGps.length >= 3) {
      return validGps.map((c) => [c.lat, c.lng]);
    }

    if (res.estimatedWidthFeet > 0 && res.estimatedLengthFeet > 0) {
      return buildRectangleAroundCenter(
        referenceCenter,
        res.estimatedWidthFeet,
        res.estimatedLengthFeet
      );
    }

    return null;
  };

  const activeDeedToDisplay: DeedRecord | null = scanned
    ? toDeedRecord(scanned)
    : existingDeed ?? null;

  const derivedPolygon = scanned ? derivePolygonFromScan(scanned) : null;

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/75 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <ScanLine className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>{UI_TEXT.deedScannerTitle[lang]}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            {UI_TEXT.deedScannerSubtitle[lang]}
          </p>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isScanning}
          className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {isScanning ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{UI_TEXT.deedScanningBtn[lang]}</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5" />
              <span>{UI_TEXT.deedUploadBtn[lang]}</span>
            </>
          )}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {error && (
        <div className="mt-2 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-2 text-[11px] font-medium text-rose-700">
          {error}
        </div>
      )}

      {activeDeedToDisplay && (
        <div className="mt-2.5 rounded-lg bg-white border border-slate-200/90 p-2.5 space-y-2">
          {/* Owner Names */}
          <div>
            <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
              <UserCheck className="w-3 h-3 text-emerald-600" />
              <span>{UI_TEXT.deedOwnersLabel[lang]}</span>
            </span>
            {activeDeedToDisplay.ownerNames.length > 0 ? (
              <div className="mt-0.5 text-xs font-bold text-slate-900">
                {activeDeedToDisplay.ownerNames.join(' · ')}
              </div>
            ) : (
              <div className="mt-0.5 text-[11px] text-slate-400">—</div>
            )}
          </div>

          {/* Deed Reference & Recorded Area */}
          {(activeDeedToDisplay.deedNumber ||
            activeDeedToDisplay.deedType ||
            activeDeedToDisplay.recordedAreaText) && (
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">
                  {UI_TEXT.deedRefLabel[lang]}
                </span>
                <span className="block font-semibold text-slate-800 truncate">
                  {[activeDeedToDisplay.deedType, activeDeedToDisplay.deedNumber]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">
                  {UI_TEXT.deedAreaLabel[lang]}
                </span>
                <span className="block font-mono font-semibold text-slate-800 tabular-nums truncate">
                  {activeDeedToDisplay.recordedAreaText || '—'}
                </span>
              </div>
            </div>
          )}

          {activeDeedToDisplay.parcelLocationText && (
            <div className="flex items-start gap-1 text-[11px] text-slate-600">
              <FileText className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
              <span className="leading-snug">
                {activeDeedToDisplay.parcelLocationText}
              </span>
            </div>
          )}

          {/* 4-Side Cardinal Boundaries */}
          {activeDeedToDisplay.boundaryDescriptions && (
            <div>
              <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500 mb-1">
                <Compass className="w-3 h-3 text-indigo-500" />
                <span>{UI_TEXT.deedBoundariesLabel[lang]}</span>
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                {(
                  [
                    {
                      k: UI_TEXT.deedNorth[lang],
                      v: activeDeedToDisplay.boundaryDescriptions.north,
                    },
                    {
                      k: UI_TEXT.deedSouth[lang],
                      v: activeDeedToDisplay.boundaryDescriptions.south,
                    },
                    {
                      k: UI_TEXT.deedEast[lang],
                      v: activeDeedToDisplay.boundaryDescriptions.east,
                    },
                    {
                      k: UI_TEXT.deedWest[lang],
                      v: activeDeedToDisplay.boundaryDescriptions.west,
                    },
                  ] as const
                ).map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded bg-slate-50 border border-slate-100 px-2 py-1 truncate"
                    title={item.v || '—'}
                  >
                    <span className="font-bold text-indigo-700">{item.k}: </span>
                    <span className="text-slate-700">{item.v || '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {scanned?.confidenceNotes && (
            <p className="text-[10px] text-slate-500 leading-snug">
              {scanned.confidenceNotes}
            </p>
          )}

          {/* Action Buttons after scanning */}
          {scanned && (
            <div className="pt-1 flex flex-wrap items-center gap-1.5">
              {isSavedParcel && onSaveDeedToParcel && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveDeedToParcel(toDeedRecord(scanned));
                    setSavedNotice(true);
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {savedNotice
                      ? UI_TEXT.deedSavedNotice[lang]
                      : UI_TEXT.deedSaveRecordBtn[lang]}
                  </span>
                </button>
              )}

              {derivedPolygon && (
                <button
                  type="button"
                  onClick={() => {
                    const deed = toDeedRecord(scanned);
                    const suggestedName =
                      deed.ownerNames[0] ||
                      deed.deedNumber ||
                      deed.parcelLocationText ||
                      'Scanned Deed Parcel';
                    onApplyBoundaryPolygon(derivedPolygon, deed, suggestedName);
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{UI_TEXT.deedApplyBoundaryBtn[lang]}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
