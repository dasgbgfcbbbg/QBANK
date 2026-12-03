import React, { useEffect, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, X, ImageOff } from 'lucide-react';
import { resolvePackImageUrl } from '../utils/imagePackLoader';

interface QuestionImageViewerProps {
  imageUrls: string[];
  altPrefix: string;
  compact?: boolean;
}

export const QuestionImageViewer: React.FC<QuestionImageViewerProps> = ({
  imageUrls,
  altPrefix,
  compact = false,
}) => {
  const [zoom, setZoom] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [resolvedUrls, setResolvedUrls] = useState<Record<number, string>>({});
  const [brokenIndices, setBrokenIndices] = useState<Record<number, boolean>>({});

  const urlsKey = imageUrls?.join('|') ?? '';

  useEffect(() => {
    let cancelled = false;
    setResolvedUrls({});
    setBrokenIndices({});

    if (!imageUrls || imageUrls.length === 0) return;

    imageUrls.forEach((url, idx) => {
      resolvePackImageUrl(url)
        .then((blobUrl) => {
          if (!cancelled) {
            setResolvedUrls((prev) => ({ ...prev, [idx]: blobUrl }));
          }
        })
        .catch(() => {
          if (!cancelled) {
            setBrokenIndices((prev) => ({ ...prev, [idx]: true }));
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [urlsKey]);

  const zoomIn = () => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
  const zoomOut = () => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))));
  const resetZoom = () => setZoom(1);

  if (!imageUrls || imageUrls.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#191F2D] p-8 text-center text-sm text-[#9299AA]">
        <ImageOff className="h-6 w-6 text-[#9299AA]" />
        <p>No original PDF image attached to this item.</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-white/[0.08] bg-[#191F2D]/70 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-3.5 py-2 bg-[#131722]">
          <span className="text-xs text-[#9299AA] font-mono-num">
            Original PDF Scan {imageUrls.length > 1 ? `(${imageUrls.length} parts)` : ''} · {Math.round(zoom * 100)}%
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={zoomOut}
              disabled={zoom <= 0.75}
              title="Zoom out"
              className="rounded-md p-1.5 text-[#9299AA] hover:bg-white/[0.06] hover:text-[#F4F5FA] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              title="Reset zoom"
              className="rounded-md p-1.5 text-[#9299AA] hover:bg-white/[0.06] hover:text-[#F4F5FA] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={zoomIn}
              disabled={zoom >= 2.5}
              title="Zoom in"
              className="rounded-md p-1.5 text-[#9299AA] hover:bg-white/[0.06] hover:text-[#F4F5FA] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              title="Expand image"
              className="ml-1 rounded-md p-1.5 text-[#9299AA] hover:bg-white/[0.06] hover:text-[#F4F5FA] transition-colors cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          className={`overflow-auto bg-white p-3 ${
            compact ? 'max-h-[400px]' : 'max-h-[620px]'
          }`}
        >
          <div
            className="flex flex-col items-center gap-2 mx-auto transition-transform duration-150 origin-top-left"
            style={{ width: `${Math.round(zoom * 100)}%`, maxWidth: zoom === 1 ? '100%' : 'none' }}
          >
            {imageUrls.map((url, idx) => {
              const src = resolvedUrls[idx];
              if (brokenIndices[idx]) {
                return (
                  <div
                    key={url}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-100 p-6 text-xs text-slate-600"
                  >
                    <ImageOff className="h-4 w-4" />
                    <span>Image unavailable offline ({url})</span>
                  </div>
                );
              }
              if (!src) {
                return (
                  <div
                    key={url}
                    className="w-full h-36 rounded border border-slate-200 bg-slate-100 animate-pulse"
                  />
                );
              }
              return (
                <img
                  key={url}
                  src={src}
                  alt={`${altPrefix} part ${idx + 1}`}
                  onError={() => setBrokenIndices((prev) => ({ ...prev, [idx]: true }))}
                  className="w-full h-auto rounded border border-slate-200 select-none"
                />
              );
            })}
          </div>
        </div>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded question image"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-sm font-medium text-[#F4F5FA]">{altPrefix} — Full Resolution</span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="rounded-lg bg-[#191F2D] px-3 py-1.5 text-xs font-medium text-[#F4F5FA] hover:bg-[#232B3E] flex items-center gap-1.5 cursor-pointer"
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>
          <div className="flex-1 overflow-auto py-4">
            <div className="mx-auto max-w-5xl flex flex-col gap-3 bg-white p-4 rounded-xl">
              {imageUrls.map((url, idx) =>
                resolvedUrls[idx] ? (
                  <img
                    key={url}
                    src={resolvedUrls[idx]}
                    alt={`${altPrefix} enlarged ${idx + 1}`}
                    className="w-full h-auto"
                  />
                ) : null
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
