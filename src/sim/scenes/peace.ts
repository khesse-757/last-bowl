import { ACT, ZONE } from '../state';
import type { World } from '../world';

/** It is won. Nobody can be hurt any more, and nobody stays on the ground, so a won fight never ends in GAME OVER. */
export function peace(w: World): void {
  w.missiles = [];
  w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
  for (const h of w.heroes) {
    if (!h.on) continue;
    h.safe = Math.max(h.safe, 4);
    if (h.act === ACT.down || h.act === ACT.hurt) Object.assign(h, { act: ACT.getUp, t: 0, hp: Math.max(h.hp, 40) });
  }
}
