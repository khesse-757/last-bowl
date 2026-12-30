/** One clip of a sheet: which drawings, and how many twelfths of a second each is held. */
export interface Clip {
  frames: readonly number[];
  holds: readonly number[];
  /** The drawing where an attack connects. */
  hit?: number;
}

export interface SheetInfo {
  w: number;
  h: number;
  cols: number;
  footX: number;
  footY: number;
  clips: Readonly<Record<string, Clip>>;
  /** For SPIDER: where his ball is in each drawing, ahead and up from his feet, and how far it has turned. */
  balls?: readonly (readonly number[])[];
  /** For heroes: x and y of each hand in each drawing, one after the other, for the glow of Chili Oil. */
  hands?: readonly (readonly number[])[];
}

/** Sim steps per drawing: 60 steps and 12 drawings a second. */
const STEPS = 5;

const total = (holds: readonly number[]): number => holds.reduce((a, b) => a + b, 0);

function at(clip: Clip, from: number, to: number, share: number): number {
  const holds = clip.holds.slice(from, to);
  let left = share * total(holds);
  let i = 0;
  while (i < holds.length - 1 && left >= (holds[i] as number)) left -= holds[i++] as number;
  return clip.frames[from + i] ?? clip.frames[0] ?? 0;
}

/** The drawing after `t` steps, looping or holding the last one. */
export function frameAt(clip: Clip, t: number, loop = true): number {
  const length = total(clip.holds) * STEPS;
  const share = loop ? (((t % length) + length) % length) / length : Math.min(t / length, 0.9999);
  return at(clip, 0, clip.holds.length, share);
}

/** Spreads a clip over a length of time given by the tuning. */
export function frameOver(clip: Clip, t: number, length: number): number {
  return at(clip, 0, clip.holds.length, Math.min(0.9999, t / Math.max(1, length)));
}

/** Attack drawings: wind up before the hit, impact and follow through after it, whatever the tuning says. */
export function attackFrame(clip: Clip, t: number, start: number, rest: number): number {
  const hit = clip.hit ?? 1;
  if (t < start) return at(clip, 0, hit, t / Math.max(1, start));
  return at(clip, hit, clip.holds.length, Math.min(0.9999, (t - start) / Math.max(1, rest)));
}
