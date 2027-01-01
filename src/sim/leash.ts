import type { Hero } from './state';
import type { World } from './world';

/** Leaves 40 pixels on both sides of the narrowest screen. */
export const LEASH = 400;

/** Everybody at the same screen as `i`. Online two devices can have two people each, so there is room for a second pair. */
const screenOf = (w: World, i: number): number => [w.run.people & 15, w.run.people >> 4].find((mask) => (mask >> i) & 1) ?? 0;
const sharing = (w: World, mask: number): Hero[] => w.heroes.filter((h, i) => h.on && (mask >> i) & 1);

/** People who share a screen cannot walk out of it. The one who runs ahead has to wait. True when he was held back. */
export function leash(w: World, i: number): boolean {
  const h = w.heroes[i];
  const mask = screenOf(w, i);
  if (!h || !mask) return false;
  const { x } = h;
  for (const o of sharing(w, mask)) if (o !== h && Math.abs(h.x - o.x) > LEASH) h.x = o.x + Math.sign(h.x - o.x) * LEASH;
  return h.x !== x;
}
