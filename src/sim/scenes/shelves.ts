import { ZONE, type Zone } from '../state';
import type { World } from '../world';
import { zone, zonesOf } from './kit';
import { SHELVES } from './rooms';

/** Owner number of a shelf that gets hot. */
export const SHELF = 11;
/** Steps of one round: cold, then red for a while, then gone, then back. The two of them take turns. */
export const HOT = { cold: 50, glow: 60, gone: 70 } as const;
const ROUND = HOT.cold + HOT.glow + HOT.gone;

export function putShelves(w: World): void {
  for (const s of SHELVES) zone(w, ZONE.plat, s.x, s.y, s.w, s.w, { owner: SHELF });
}

const clock = (w: World, n: number): number => (w.run.partT + (n * ROUND) / 2) % ROUND;

/** 0 while it is cold, up to 1 while it glows, 2 when it is gone. `hp` holds it, so the drawing knows. */
export const heatOf = (z: Zone): number => z.hp;

/** Steam gets into the shelves. Nobody camps up there. */
export function hotShelves(w: World): void {
  zonesOf(w, ZONE.plat, SHELF).forEach((z, n) => {
    const t = clock(w, n);
    const was = z.hp;
    z.hp = t < HOT.cold ? 0 : t < HOT.cold + HOT.glow ? (t - HOT.cold + 1) / (HOT.glow + 1) : 2;
    z.w = z.hp === 2 ? 0 : z.h;
    if (was < 2 && z.hp === 2) w.emit('shelf', z.x, z.y, -1, 1);
    if (!was && z.hp) w.emit('shelf', z.x, z.y, -1, 0);
  });
}
