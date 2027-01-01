import { APART } from './bowls';
import { isBoss } from './combat';
import { MODE, ZONE, type Foe, type Zone } from './state';
import type { World } from './world';

/**
 * Friends on other devices hear about some warnings a little late: those that somebody else set off. So with friends far away every warning of a
 * boss takes this much longer, a third of a second, and nobody gets less of it than somebody who plays alone.
 */
export const LONGER = 20;
/** Its clock stands still every other step, for twice that long. It starts late enough that nothing happens twice. */
const holds = (w: World, t: number, from: number): boolean =>
  (w.run.robots & APART) > 0 && w.run.tick % 2 === 1 && t >= from && t < from + LONGER;

export const holdsFoe = (w: World, f: Foe): boolean => (f.mode === MODE.warn || f.mode === MODE.warnSlam) && isBoss(f) && holds(w, f.t, 4);
/** A slam from the sky begins in the middle of its clock. */
export const holdsZone = (w: World, z: Zone): boolean =>
  ((z.kind === ZONE.beam || z.kind === ZONE.clap) && holds(w, z.t, 4)) || (z.kind === ZONE.sky && holds(w, z.t, 64));
