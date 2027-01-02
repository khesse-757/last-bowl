import { HERO_SIZE } from '../body';
import { ACT, type Hero } from '../state';
import type { World } from '../world';
import { SIGNS } from './rushCourse';

/** How long the rope is, how far it goes to both sides, and how long one swing takes, in steps. */
const ROPE = 34;
const WIDE = { from: -0.95, to: 1.05 } as const;
export const SWING_TIME = 34;
/** How he leaves it. */
const FLIES = { x: 3.1, y: -5.6 } as const;
const handsOf = (h: Hero): number => (HERO_SIZE[h.kind] ?? HERO_SIZE[3]).high - 4;

/** Where the end of the rope is, `t` steps into a swing. */
export function ropeAt(n: number, t: number): { x: number; y: number } {
  const s = SIGNS[n] ?? SIGNS[0];
  const u = Math.min(1, t / SWING_TIME);
  const a = WIDE.from + (WIDE.to - WIDE.from) * (0.5 - 0.5 * Math.cos(u * Math.PI));
  return { x: s.x + Math.sin(a) * ROPE, y: s.y + Math.cos(a) * ROPE };
}

/** In the air with his hands near one: he has it. */
export function grabs(w: World, i: number): void {
  const h = w.heroes[i]!;
  if (h.act !== ACT.free || h.grounded || h.grabT) return;
  const n = SIGNS.findIndex((s) => Math.abs(h.x - s.x + 8) < 34 && h.y - handsOf(h) < s.y + ROPE + 20 && h.y > s.y + ROPE - 6);
  if (n < 0) return;
  Object.assign(h, {
    act: ACT.ride,
    t: 0,
    ride: n + 1,
    combo: 0,
    vx: 0,
    vy: 0,
    crouch: 0,
    airUsed: 0,
    face: 1,
    fly: 0,
    canCut: 0,
    jumpBuf: 0,
  });
  w.emit('swing', SIGNS[n]!.x, SIGNS[n]!.y, i, n);
}

/** Hanging on. Jump lets go early. */
export function swing(w: World, i: number): void {
  const h = w.heroes[i]!;
  const at = ropeAt(h.ride - 1, h.t);
  // his hands get there first, and he follows
  h.x += (at.x - h.x) * 0.5;
  h.y += (at.y + handsOf(h) - h.y) * 0.5;
  h.vx = h.vy = 0;
  if (h.t < SWING_TIME && !(h.jumpBuf && h.t > 12)) return;
  Object.assign(h, { act: ACT.free, t: 0, ride: 0, vx: FLIES.x, vy: FLIES.y, grabT: 26, jumpBuf: 0, airUsed: 0, landT: 255 });
  w.emit('jump', h.x, h.y, i);
}
