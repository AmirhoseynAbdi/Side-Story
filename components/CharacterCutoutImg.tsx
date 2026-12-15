import React, { useEffect, useState } from 'react';
import { stripUniformEdgeBackgroundPixels } from '../services/cardVisualService';

interface CharacterCutoutImgProps {
  src: string;
  alt: string;
  className?: string;
  'data-testid'?: string;
}

const cutoutCache = new Map<string, string>();

/**
 * Renders a character portrait PNG cleanly without a solid exterior backdrop:
 * - Already-transparent PNGs pass through untouched.
 * - Built-in pixel portraits baked on solid #000000 automatically have their
 *   exterior background stripped via edge-connected flood fill (cached once per URL)
 *   so the character stands directly in front of the card's location background.
 */
export const CharacterCutoutImg: React.FC<CharacterCutoutImgProps> = ({
  src,
  alt,
  className = '',
  'data-testid': dataTestId,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => cutoutCache.get(src) || src);

  useEffect(() => {
    if (!src) {
      setResolvedSrc('');
      return;
    }

    const cached = cutoutCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    // Inline SVGs and non-raster data URIs pass through directly
    if (src.startsWith('data:image/svg+xml')) {
      cutoutCache.set(src, src);
      setResolvedSrc(src);
      return;
    }

    let cancelled = false;
    setResolvedSrc(src);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const rawW = img.naturalWidth || img.width;
        const rawH = img.naturalHeight || img.height;
        if (!rawW || !rawH) return;

        // Probe corner alpha at native resolution first: already-transparent 16-bit pixel-art
        // PNGs (e.g. 512x512 nearest-neighbor sprites) pass through untouched without blurring.
        const probeCanvas = document.createElement('canvas');
        probeCanvas.width = rawW;
        probeCanvas.height = rawH;
        const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
        if (!probeCtx) return;
        probeCtx.imageSmoothingEnabled = false;
        probeCtx.drawImage(img, 0, 0, rawW, rawH);

        const cornerAlpha = (cx: number, cy: number) => probeCtx.getImageData(cx, cy, 1, 1).data[3];
        const alreadyTransparent =
          cornerAlpha(0, 0) < 230 ||
          cornerAlpha(rawW - 1, 0) < 230 ||
          cornerAlpha(0, rawH - 1) < 230 ||
          cornerAlpha(rawW - 1, rawH - 1) < 230;

        if (alreadyTransparent) {
          cutoutCache.set(src, src);
          if (!cancelled) setResolvedSrc(src);
          return;
        }

        // Solid-background raster portrait: snap to crisp 16-bit pixel grid (nearest-neighbor)
        // and strip exterior uniform background via edge-connected flood fill.
        const maxPixelDim = 160;
        const scale = Math.max(rawW, rawH) > maxPixelDim ? maxPixelDim / Math.max(rawW, rawH) : 1;
        const w = Math.max(32, Math.round(rawW * scale));
        const h = Math.max(32, Math.round(rawH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const result = stripUniformEdgeBackgroundPixels(imageData.data, w, h, 30);

        if (result.modified || scale < 1) {
          ctx.putImageData(imageData, 0, 0);
          const dataUrl = canvas.toDataURL('image/png');
          cutoutCache.set(src, dataUrl);
          if (!cancelled) setResolvedSrc(dataUrl);
        } else {
          cutoutCache.set(src, src);
        }
      } catch {
        // Cross-origin image without CORS headers: keep original image gracefully
        cutoutCache.set(src, src);
      }
    };
    img.onerror = () => {
      if (!cancelled) setResolvedSrc(src);
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      data-testid={dataTestId}
      draggable={false}
      referrerPolicy="no-referrer"
      className={className}
      style={{
        imageRendering: 'pixelated',
        filter: 'drop-shadow(0 12px 18px rgba(0, 0, 0, 0.72)) drop-shadow(0 2px 5px rgba(0, 0, 0, 0.65))',
      }}
    />
  );
};
