import { toward } from '../body';
import { MODE, type Foe, type Hero } from '../state';
import { pps, steps } from '../tuning';
import { mayAttack } from '../turns';
import type { World } from '../world';

export type Brain = (w: World, f: Foe, hero: Hero, slot: number, pace: number) => void;

/** On to the next thing, with a fresh clock. */
export function go(f: Foe, mode: number): void {
  f.mode = mode;
  f.t = 0;
}

/** Done for now. */
export function rest(w: World, f: Foe, ms: number): void {
  go(f, MODE.calm);
  f.rest = steps(ms) + w.rng.int(0, 30);
}

/** True once the warning has been long enough. Never shorter than the tuning says, only longer. */
export const warned = (f: Foe, ms: number, pace: number): boolean => f.t >= steps(ms) / Math.min(1, pace);

/** Starts a warning if it is his turn. */
export function warnIf(w: World, f: Foe, ok: boolean, high: number, mode: number = MODE.warn): boolean {
  if (!ok || f.rest > 0 || !mayAttack(w)) return false;
  go(f, mode);
  w.emit('warn', f.x, f.y - high, -1, 0);
  w.emit('windup', f.x, f.y - high, -1, f.kind);
  return true;
}

/** Walks to a distance from the hero and keeps it. */
export function keepAway(f: Foe, dx: number, near: number, far: number, speed: number): void {
  const d = Math.abs(dx);
  f.face = Math.sign(dx) || f.face;
  f.vx = toward(f.vx, d > far ? f.face * pps(speed) : d < near ? -f.face * pps(speed) : 0, 0.14);
}
