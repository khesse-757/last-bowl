import { frameAt, type Clip } from '../render/clips';
import type { Sheet } from '../render/sheet';

/** One sprite in a move card. Clips play one after the other, then it disappears unless it stays. */
export interface Layer {
  sheet: string;
  clips: readonly string[];
  x?: number;
  y?: number;
  /** Steps before it shows up. */
  from?: number;
  face?: number;
  /** Keeps looping until the card starts over. */
  stay?: boolean;
  /** Pixels to the right per step. */
  vx?: number;
  /** Height of a hop that lasts as long as its clips. */
  hop?: number;
}

export interface Scene {
  layers: readonly Layer[];
  /** The picture follows him up: [step, pixels] pairs with straight lines between them. */
  pan?: readonly (readonly [number, number])[];
}

export const act = (sheet: string, clips: readonly string[], more: readonly Layer[] = []): Scene => ({
  layers: [{ sheet, clips }, ...more],
});
export const air = (sheet: string, clip: string, hop: number, more: readonly Layer[] = []): Scene => ({
  layers: [...more, { sheet, clips: ['crouch', clip, 'jump', 'land'], hop }],
});
export const beside = (sheet: string, clips: readonly string[], x: number, from: number, stay = false): Layer[] => [
  { sheet, clips, x, from, stay },
];
/** One of INK's shots: size 0 to 2. */
export const blasting = (size: number, from: number, y = -20): Layer => ({
  sheet: 'blast',
  clips: Array<string>(5).fill(`size${size}`),
  x: 34,
  y,
  from,
  vx: 4.6,
});
export const flying = (clip: string, vx: number, y = -24): Layer[] =>
  [4, 34].map((from) => ({ sheet: 'fx', clips: [clip, clip, clip, clip], x: 24, y, from, vx, stay: true }));

type Sheets = Readonly<Record<string, Sheet>>;
const clipOf = (sheets: Sheets, l: Layer, name: string): Clip => sheets[l.sheet]?.info.clips[name] ?? { frames: [0], holds: [1] };
/** Signatures are drawn in steps of two, everything else in twelfths of a second. */
const rate = (l: Layer): number => (l.sheet.endsWith('sign') && l.clips[0] === 'sign' ? 2 : 5);
const lengthOf = (c: Clip, l: Layer): number => c.holds.reduce((a, b) => a + b, 0) * rate(l);
const layerLength = (sheets: Sheets, l: Layer): number => l.clips.reduce((n, c) => n + lengthOf(clipOf(sheets, l, c), l), 0);

/** Steps until the whole card starts over: the longest actor, plus a breath. */
export const sceneLength = (sheets: Sheets, s: Scene): number =>
  Math.max(...s.layers.filter((l) => !l.stay).map((l) => (l.from ?? 0) + layerLength(sheets, l))) + 14;

function panAt(s: Scene, t: number): number {
  const keys = s.pan ?? [];
  const n = keys.findIndex(([at]) => at > t);
  const [a, b] = [keys[n - 1], keys[n]];
  if (!a || !b) return 0;
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
}

/** Draws one moment of a card. `x` and `y` are where the feet go. */
export function drawScene(g: CanvasRenderingContext2D, sheets: Sheets, s: Scene, time: number, x: number, y: number): void {
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  const t = time % sceneLength(sheets, s);
  const pan = panAt(s, t);
  for (const l of s.layers) {
    const sheet = sheets[l.sheet];
    const local = t - (l.from ?? 0);
    if (!sheet || local < 0) continue;
    const total = layerLength(sheets, l);
    const actor = l === s.layers.find((o) => !o.stay && !o.from);
    // the hero waits in his last drawing, sparks and bangs just end
    if (local >= total && !l.stay && !actor && l.sheet !== 'wall' && l.sheet !== 'table') continue;
    let left = l.stay ? local % total : Math.min(local, total - 1);
    let n = 0;
    while (n < l.clips.length - 1 && left >= lengthOf(clipOf(sheets, l, l.clips[n] ?? ''), l))
      left -= lengthOf(clipOf(sheets, l, l.clips[n++] ?? ''), l);
    const frame = frameAt(clipOf(sheets, l, l.clips[n] ?? ''), (left * 5) / rate(l));
    const u = Math.min(1, local / total);
    const up = l.hop ? Math.sin(Math.PI * Math.max(0, Math.min(1, (u - 0.15) / 0.65))) * l.hop : 0;
    const texture = sheet.color[frame];
    const image = texture?.source.resource as CanvasImageSource | undefined;
    if (!texture || !image) continue;
    const { w, h, footX, footY } = sheet.info;
    const f = texture.frame;
    g.save();
    g.translate(Math.round(x + (l.x ?? 0) + (l.vx ?? 0) * local), Math.round(y + (l.y ?? 0) - up + pan));
    if (l.face === -1) g.scale(-1, 1);
    g.drawImage(image, f.x, f.y, w, h, -footX, -footY, w, h);
    g.restore();
  }
}
