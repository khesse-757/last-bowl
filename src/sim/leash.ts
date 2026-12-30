import type { Hero } from './state';
import type { World } from './world';

/** Leaves 40 pixels on both sides of the narrowest screen. */
export const LEASH = 400;

const sharing = (w: World): Hero[] => w.heroes.filter((h, i) => h.on && (w.run.people >> i) & 1);

/** People who share a screen cannot walk out of it. The one who runs ahead has to wait. True when he was held back. */
export function leash(w: World, i: number): boolean {
  const h = w.heroes[i];
  if (!h || !((w.run.people >> i) & 1)) return false;
  const { x } = h;
  for (const o of sharing(w)) if (o !== h && Math.abs(h.x - o.x) > LEASH) h.x = o.x + Math.sign(h.x - o.x) * LEASH;
  return h.x !== x;
}
