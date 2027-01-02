import type { World } from '../world';

/** Every machine takes exactly this long, whatever anybody does. */
export const MINUTE = 60 * 60;
const KEYS = ['g0', 'g1', 'g2', 'g3'] as const;

/** One bit for everything there is to get in this minute, so a friend's device knows all of it too. */
export const got = (w: World, n: number): boolean => ((w.run[KEYS[n >> 5]!] >>> (n & 31)) & 1) === 1;
export function take(w: World, n: number): void {
  const key = KEYS[n >> 5]!;
  w.run[key] = (w.run[key] | (1 << (n & 31))) >>> 0;
}
/** How many of the first `of` somebody has. */
export const taken = (w: World, of: number): number => Array.from({ length: of }, (_, n) => +got(w, n)).reduce((a, b) => a + b, 0);
export const clean = (w: World): void => void Object.assign(w.run, { g0: 0, g1: 0, g2: 0, g3: 0 });
