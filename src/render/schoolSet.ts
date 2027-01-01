import { FLOOR } from '../sim/rooms';
import { cheers, LADLE, taskOf } from '../sim/scenes/school';
import { FOE, type Hero } from '../sim/state';
import type { World } from '../sim/world';
import type { Flat } from './blocks/flat';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** Where she stands, out of everybody's way. */
const COOK = 46;
const GOLD = 0xffd34d;
const HEROES = [0xff7a2f, 0xff3b4e, 0xa066ff, 0x3bd671] as const;

/** A light from the ceiling down to where it happens. */
function light(to: Flat, x: number, y: number, t: number): void {
  const breath = 0.5 + 0.5 * Math.sin(t * 0.09);
  for (let n = 0; n < 4; n++) to.box(x - 26 + n * 5, 0, 52 - n * 10, y, GOLD, 0.05 + breath * 0.03);
  const wide = 30 + breath * 5;
  to.box(x - wide, y - 1, wide * 2, 4, GOLD, 0.55 + breath * 0.35);
  to.box(x - wide + 5, y, wide * 2 - 10, 2, 0xfff6d8, 0.9);
}

/** Behind everybody: diplomas on the wall, the chain of the lantern, the light and the red spot. `hung` has a bit for every hero who passed. */
export function schoolBack(to: Flat, w: World, hung: number): void {
  const t = w.run.tick;
  HEROES.forEach((color, n) => {
    const x = 168 + n * 30;
    if (!((hung >> n) & 1)) return;
    to.block(x, 62, 22, 17, 0xfff6d8, 0xffffff, 0x6b3620);
    to.box(x + 4, 67, 14, 1, 0x8a5a3c);
    to.box(x + 4, 70, 10, 1, 0x8a5a3c);
    to.disc(x + 17, 75, 2, color);
  });
  for (const f of w.foes) if (f.kind === FOE.lantern) to.box(f.x - 1, 0, 2, f.rest ? 40 : f.y - 78, 0x3a2030);
  const at = cheers(w) ? null : taskOf(w)?.at?.(w, w.heroes[0] as Hero);
  if (at) light(to, at.x, at.y, t);
  const { b, c } = w.run;
  if (taskOf(w)?.id !== 'red' || !b || b > LADLE.warn + 4 || cheers(w)) return;
  const u = Math.min(1, b / LADLE.warn);
  const flash = b % (u > 0.6 ? 8 : 16) < (u > 0.6 ? 4 : 8);
  to.box(c - LADLE.half, 0, LADLE.half * 2, FLOOR, 0xff2a3c, 0.1 + (flash ? 0.07 : 0));
  to.box(c - LADLE.half, FLOOR - 2, LADLE.half * 2, 6, flash ? 0xff8a6a : 0xff2a3c, 0.95);
  // its shadow grows until it is there
  to.box(c - 24 * u, FLOOR - 1, 48 * u, 4, 0x120a20, 0.7);
}

/** In front of them: a very large ladle. */
export function schoolFront(to: Flat, w: World): void {
  const { b, c } = w.run;
  if (taskOf(w)?.id !== 'red' || b < 20) return;
  const gone = Math.max(0, b - LADLE.warn - 14);
  const y =
    b < LADLE.warn - 6 ? 34 + Math.sin(b * 0.2) * 3 : b < LADLE.warn ? 34 + ((b - LADLE.warn + 6) / 6) * (FLOOR - 34) : FLOOR - gone * 14;
  to.block(c - 4, y - 190, 8, 170, 0x9aa6c0, 0xdce6f2);
  for (let n = 0; n < 9; n++) {
    const half = Math.round(Math.sqrt(1 - (n / 9) ** 2) * 27);
    to.box(c - half - 1, y - 20 + n * 2, half * 2 + 2, 3, 0x120a20);
    to.box(c - half, y - 20 + n * 2, half * 2, 2, n ? (n > 5 ? 0x66708c : 0x9aa6c0) : 0xffffff);
  }
}

/** The cook has seen many heroes. She points at what matters. */
export function theTeacher(w: World, put: Put, clip: ClipOf): void {
  const happy = cheers(w);
  put('cook', frameAt(clip('cook', 'stand'), w.run.tick), COOK, FLOOR - (happy ? Math.abs(Math.sin(happy * 0.26)) * 9 : 0), { face: 1 });
}
