import { alive } from './combat';
import { FOE } from './state';
import type { World } from './world';

/** Where they come out of on the street. Everything here is drawn, so nobody ever appears from nothing. */
export const DOOR = { manhole: 0, bin: 1, porch: 2, roof: 3, van: 4, sky: 5, side: 6 } as const;
export interface Door {
  kind: number;
  x: number;
  y: number;
  /** Which way they come out. */
  dir: number;
}
const FLOOR = 234;
export const DOORS: readonly Door[] = [
  { kind: DOOR.bin, x: 48, y: FLOOR, dir: 1 },
  { kind: DOOR.porch, x: 172, y: FLOOR, dir: 1 },
  { kind: DOOR.roof, x: 172, y: 128, dir: 1 },
  { kind: DOOR.manhole, x: 292, y: FLOOR, dir: 1 },
  { kind: DOOR.sky, x: 60, y: 20, dir: 1 },
  { kind: DOOR.sky, x: 480, y: 10, dir: -1 },
  { kind: DOOR.sky, x: 900, y: 20, dir: -1 },
  { kind: DOOR.van, x: 586, y: FLOOR - 10, dir: -1 },
  { kind: DOOR.manhole, x: 706, y: FLOOR, dir: -1 },
  { kind: DOOR.porch, x: 800, y: FLOOR, dir: -1 },
  { kind: DOOR.roof, x: 800, y: 128, dir: -1 },
  { kind: DOOR.bin, x: 916, y: FLOOR, dir: -1 },
];

const { manhole, bin, porch, roof, van, sky, side } = DOOR;
/** Who uses which. */
const FITS: Readonly<Record<number, readonly number[]>> = {
  [FOE.sock]: [manhole, roof, van, porch],
  [FOE.cologne]: [porch, van],
  [FOE.bug]: [roof, porch, manhole],
  [FOE.raccoon]: [bin, roof],
  [FOE.rat]: [manhole, bin],
  [FOE.duster]: [sky],
  [FOE.can]: [van, roof, bin],
  [FOE.flies]: [bin, manhole],
  [FOE.crop]: [sky],
  [FOE.washer]: [van],
  [FOE.cheese]: [side],
};

/** The next door for somebody: near the hero whose turn it is, not on top of him, and not where a crowd already stands. */
export function pickDoor(w: World, kind: number, n: number): number {
  const crew = w.heroes.filter((h) => h.on);
  const h = crew[n % Math.max(1, crew.length)];
  const fits = FITS[kind] ?? [manhole];
  let best = 0;
  let least = Infinity;
  DOORS.forEach((d, i) => {
    if (!fits.includes(d.kind)) return;
    const far = Math.abs(d.x - (h?.x ?? 480));
    const crowd = w.foes.filter((f) => alive(f) && Math.abs(f.x - d.x) < 90).length;
    // both sides get their turn
    const turn = Math.sign(d.x - (h?.x ?? 480)) === (n % 2 ? 1 : -1) ? 0 : 70;
    const score = (far < 80 ? 260 : far) + crowd * 50 + turn + w.rng.next() * 60;
    if (score < least) [least, best] = [score, i];
  });
  return best;
}
