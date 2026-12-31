import { FLOOR } from '../rooms';
import { ZONE } from '../state';
import type { World } from '../world';
import { up, zone } from './kit';

/** Steps of flight between two crumbs, and how far ahead of a flier the shadow lands. */
export const EVERY = 44;
const AHEAD = 18;

/** Who floats over a cheese gets a crumb: first its shadow, then the crumb. Turning round is enough to miss it. */
export function overFliers(w: World): void {
  for (const h of up(w)) {
    if (!h.fly || h.fuel % EVERY !== EVERY - 10 || h.y > FLOOR - 30) continue;
    zone(w, ZONE.hazard, h.x + h.vx * AHEAD, 30, 20, 16, { owner: 5, hp: 0, life: 150 });
  }
}
