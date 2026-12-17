import { useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  X,
} from 'lucide-react';
import { UI_TEXT, type Language } from '../data/locations';
import { compressImageFile } from '../utils/photoHelper';

interface SitePhotoGalleryProps {
  photos: string[];
  lang: Language;
  onChangePhotos: (nextPhotos: string[]) => void;
}

export function SitePhotoGallery({
  photos,
  lang,
  onChangePhotos,
}: SitePhotoGalleryProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessing(true);
    try {
      const selected = Array.from(files).slice(0, 6);
      const compressed = await Promise.all(
        selected.map((file) => compressImageFile(file))
      );
      onChangePhotos([...photos, ...compressed].slice(0, 8));
    } catch {
      // Skip invalid image files cleanly
    } finally {
      setIsProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleRemove = (index: number) => {
    const next = photos.filter((_, idx) => idx !== index);
    onChangePhotos(next);
    if (lightboxIndex !== null) {
      if (next.length === 0) setLightboxIndex(null);
      else if (lightboxIndex >= next.length) setLightboxIndex(next.length - 1);
    }
  };

  return (
    <div className="mt-3 rounded-xl bg-slate-50/90 border border-slate-200/90 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <Camera className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span>
            {UI_TEXT.sitePhotosLabel[lang]} ({photos.length})
          </span>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isProcessing}
          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-200 text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
        >
          {isProcessing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5" />
          )}
          <span>{UI_TEXT.addPhotosBtn[lang]}</span>
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFilesSelected(e.target.files)}
        />
      </div>

      {photos.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-2 w-full py-2.5 px-3 rounded-lg border border-dashed border-slate-300 hover:border-indigo-400 hover:bg-white/70 text-[11px] text-slate-500 text-center transition cursor-pointer"
        >
          {UI_TEXT.noPhotosHint[lang]}
        </button>
      ) : (
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {photos.map((src, idx) => (
            <div
              key={`${idx}-${src.slice(0, 24)}`}
              className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 group"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="w-full h-full cursor-pointer block"
                aria-label={`View site photo ${idx + 1}`}
              >
                <img
                  src={src}
                  alt={`Site ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </button>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove site photo ${idx + 1}`}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox Viewer */}
      {lightboxIndex !== null && photos[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={UI_TEXT.sitePhotosLabel[lang]}
          className="fixed inset-0 z-[760] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-3xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label={UI_TEXT.close[lang]}
              className="self-end mb-2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative w-full flex items-center justify-center">
              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length)
                  }
                  aria-label="Previous photo"
                  className="absolute left-2 w-10 h-10 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={photos[lightboxIndex]}
                alt={`Site photo ${lightboxIndex + 1}`}
                className="max-h-[76vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/15"
              />

              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % photos.length)
                  }
                  aria-label="Next photo"
                  className="absolute right-2 w-10 h-10 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="mt-2.5 text-xs font-mono text-white/80">
              {lightboxIndex + 1} / {photos.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
