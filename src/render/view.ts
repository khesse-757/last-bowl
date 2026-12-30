export const WORLD = { height: 270, minWidth: 480, maxWidth: 640, widest: 860 } as const;

export interface View {
  /** Device pixels per CSS pixel the canvas is drawn at. */
  resolution: number;
  /** Whole canvas pixels per world pixel. */
  scale: number;
  /** World width in pixels. The height is always 270. */
  width: number;
  /** Letterbox offset in canvas pixels. */
  x: number;
  y: number;
}

/**
 * Whole number scaling. Wide phones see more scenery. When the screen has so few pixels that whole steps would waste
 * more than a tenth of it, the canvas is drawn larger and the browser shrinks it evenly.
 */
export function fitView(cssWidth: number, cssHeight: number, dpr: number, wide = false): View {
  let best: View | undefined;
  let bestUsed = 0;
  for (const boost of [1, 2, 3, 4]) {
    const resolution = dpr * boost;
    const w = Math.floor(cssWidth * resolution);
    const h = Math.floor(cssHeight * resolution);
    if (best && Math.max(w, h) > 4096) break;
    const scale = Math.max(1, Math.floor(Math.min(h / WORLD.height, w / WORLD.minWidth)));
    const width = Math.max(WORLD.minWidth, Math.min(WORLD.maxWidth, Math.floor(w / scale)));
    const used = Math.max((scale * WORLD.height) / h, (scale * WORLD.minWidth) / w);
    // a bigger canvas costs memory, so it has to earn its place
    if (best && used < bestUsed + 0.02) continue;
    best = { resolution, scale, width, x: Math.floor((w - width * scale) / 2), y: Math.floor((h - WORLD.height * scale) / 2) };
    bestUsed = used;
    if (used >= 0.9) break;
  }
  if (wide && best && best.scale > 1) return widen(best, Math.floor(cssWidth * best.resolution), Math.floor(cssHeight * best.resolution));
  return best as View;
}

/** `?wide`: the same picture one whole step smaller, with more street on both sides. Kept to compare. */
function widen(v: View, w: number, h: number): View {
  const scale = v.scale - 1;
  const width = Math.min(WORLD.widest, Math.floor(w / scale));
  return { ...v, scale, width, x: Math.floor((w - width * scale) / 2), y: Math.floor((h - WORLD.height * scale) / 2) };
}
