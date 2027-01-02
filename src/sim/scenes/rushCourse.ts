import type { Platform } from '../rooms';

/** Rooftop Rush is one long street of roofs. Everything in it is here: where you run, and a hundred lanterns that show you how. */

/** Pixels a step, and how long each pace lasts. A little faster every twenty seconds. */
export const PACE = [1.7, 1.9, 2.1] as const;
const LEG = 20 * 60;
/** What is always in the picture, on the smallest phone as well. */
export const SEEN = 480;

/** The left side of the picture after `t` steps. Nobody and nothing can stop it. */
export function edgeAt(t: number): number {
  let x = 0;
  PACE.forEach((v, n) => (x += v * Math.max(0, Math.min(LEG, t - n * LEG))));
  return x;
}
/** When the left side of the picture gets there. */
export function timeAt(x: number): number {
  let t = 0;
  for (const v of PACE) {
    const long = Math.min(LEG, x / v);
    t += long;
    x -= long * v;
    if (x <= 0) break;
  }
  return t;
}

const roof = (x: number, to: number, y: number): Platform => ({ x, y, w: to - x, look: 'tiles' });
export const ROOFS: readonly Platform[] = [
  // the first twenty seconds: run, jump, smash, swing, bounce
  roof(0, 500, 190), roof(566, 880, 190), roof(946, 1196, 176), roof(1400, 1640, 190), roof(1850, 2060, 176),
  // up a wall, through the air, over the gap with the crane
  roof(2060, 2190, 176), roof(2214, 2274, 140), roof(2300, 2360, 104), roof(2440, 2740, 190), roof(2806, 3050, 176), roof(3330, 3560, 176),
  roof(3626, 3760, 150), roof(3626, 3900, 206), roof(3966, 4250, 190),
  // three signs, four small roofs, and a balloon
  roof(4640, 4800, 176), roof(4866, 4940, 176), roof(5006, 5080, 150), roof(5146, 5220, 176), roof(5286, 5360, 150), roof(5426, 5720, 190),
  roof(5960, 6170, 176), roof(6230, 6380, 190), roof(6810, 7480, 190),
]; // prettier-ignore

/** A sign on a pole. Whoever touches it in the air swings once and flies on. `y` is where it hangs from. */
export const SIGNS = [
  { x: 1298, y: 82 }, { x: 4330, y: 88 }, { x: 4444, y: 80 }, { x: 4558, y: 88 },
] as const; // prettier-ignore
/** Washing lines. `hp` is how hard they throw. */
export const LINES = [
  { x: 1745, y: 204, w: 104, hp: 8.6 },
  { x: 5800, y: 210, w: 84, hp: 8.2 },
  { x: 5895, y: 196, w: 70, hp: 7.6 },
] as const;
/** What stands in the way. */
export const BOXES = [
  { x: 720, y: 190 },
  { x: 2950, y: 176 },
  { x: 6120, y: 176 },
] as const;
/** It hangs between two roofs and goes back and forth. */
export const CRANE = { from: 3110, to: 3270, y: 176, w: 84, every: 210 } as const;
/** The basket of a balloon. It goes with the picture, so whoever stands in it can look around. */
export const BALLOON = { x: 6434, w: 96, y: 190, up: 62, to: 6752 } as const;
/** The last one. */
export const GOLD = { x: 6985, y: 132 } as const;

export interface Spot {
  x: number;
  y: number;
  /** The other half of a pair: take one, and the other goes out. */
  or?: { x: number; y: number };
}
/** A pattern: how many, and where each of them hangs. */
type Pattern = readonly Spot[];
const make = (n: number, at: (u: number, i: number) => Spot): Pattern =>
  Array.from({ length: n }, (_, i) => at(n > 1 ? i / (n - 1) : 0, i));
/** The height of a chest above a roof. */
const CHEST = 24;
const line = (n: number, x: number, to: number, y: number): Pattern => make(n, (u) => ({ x: x + (to - x) * u, y: y - CHEST }));
/** The way a jump goes, from one roof to the next. */
const arc = (n: number, x: number, to: number, y: number, high: number, end = y): Pattern =>
  make(n, (u) => ({ x: x + (to - x) * u, y: y + (end - y) * u - CHEST - high * 4 * u * (1 - u) }));
const wave = (n: number, x: number, to: number, y: number, high: number, turns: number): Pattern =>
  make(n, (u) => ({ x: x + (to - x) * u, y: y - CHEST - high * (0.5 - 0.5 * Math.cos(u * turns * Math.PI * 2)) }));
const spiral = (n: number, x: number, y: number, r: number): Pattern =>
  make(n, (u) => ({
    x: x + Math.cos(-2.6 + u * 8) * r * (0.35 + 0.65 * (1 - u)),
    y: y + Math.sin(-2.6 + u * 8) * r * (0.35 + 0.65 * (1 - u)),
  }));
const split = (high: Pattern, low: Pattern): Pattern => high.map((s, i) => ({ ...s, or: low[i] }));

/** In the order you meet them. A hundred in all. */
export const PATTERNS: readonly Pattern[] = [
  line(4, 300, 420, 190),
  arc(6, 490, 590, 190, 56),
  arc(5, 675, 765, 190, 58),
  arc(5, 868, 966, 190, 50, 176),
  arc(5, 1210, 1380, 142, -6, 130),
  arc(6, 1690, 1830, 190, 78, 176),
  // 31
  make(6, (_, i) => ({ x: 2160 + i * 38, y: 150 - i * 15 })),
  spiral(8, 2590, 96, 40),
  arc(5, 2730, 2826, 190, 56, 176),
  line(4, 3130, 3250, 176),
  split(line(5, 3650, 3750, 150), line(5, 3650, 3750, 206)),
  arc(5, 3890, 3985, 206, 50, 190),
  // 64
  arc(7, 4270, 4620, 142, 0, 142),
  wave(9, 4880, 5410, 176, 62, 4),
  arc(6, 5750, 5935, 180, 84, 150),
  split(arc(4, 6010, 6090, 176, 92), line(4, 6010, 6090, 176)),
  make(8, (u, i) => ({ x: 6490 + u * 280, y: i % 2 ? 50 : 126 })),
  line(2, 6850, 6890, 190),
]; // prettier-ignore

export const SPOTS: readonly Spot[] = PATTERNS.flat();
/** Which pattern each of them belongs to, and where a pattern begins. */
export const FROM: readonly number[] = PATTERNS.map((_, n) => PATTERNS.slice(0, n).reduce((a, p) => a + p.length, 0));
export const patternOf = (n: number): number => FROM.filter((from) => from <= n).length - 1;
/** Nobody stands down there. */
export const DEEP = 294;
