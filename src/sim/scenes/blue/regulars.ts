import { hitFoe } from '../../combat';
import { FLOOR } from '../../rooms';
import { FOE, PICKUP, TOPPING, ZONE } from '../../state';
import type { World } from '../../world';
import { fighters, say, things, zone, zonesOf } from '../kit';
import { putWok } from './beam';
import { GUEST, OWN } from './plan';

/** Who comes for which string, and with what. They are regulars, and dinner is late. */
export const WHO = { coo: 0, hog: 1, cook: 2, champ: 3 } as const;
/** Where Big Coo drops the wok. */
export const WOK_AT = 236;

/** The guest is a zone, so he fits in a snapshot: `owner` says who, `t` how long he has been here. */
export const guestsOf = (w: World) => zonesOf(w, ZONE.guest);
export function invite(w: World, who: number): void {
  if (guestsOf(w).some((z) => z.owner === who)) return;
  zone(w, ZONE.guest, 0, FLOOR, 0, 0, { owner: who, life: who === WHO.champ ? 60000 : GUEST.gone });
  w.emit('cheer', 380, 100, -1, who + 1);
  say(w, 66 + who);
}

export function regulars(w: World): void {
  for (const z of guestsOf(w)) {
    if (z.owner === WHO.hog && z.t > 34 && z.t < 130) {
      // straight through the wall, and through everybody who is not with us
      const x = 800 - (z.t - 34) * 9;
      for (const f of [...fighters(w)])
        if (Math.abs(f.x - x) < 46 && !f.freeze && f.kind < FOE.lever)
          hitFoe(w, f, { damage: 90, dir: -1, push: 320, lift: 260, stunMs: 700, shake: 3, who: -1, from: 'support' });
      if (z.t === 35) {
        w.emit('wallhole', 726, FLOOR - 40);
        w.emit('slam', 726, FLOOR, -1, 6);
      }
    }
    if (z.t !== GUEST.does) continue;
    if (z.owner === WHO.coo && !things(w, FOE.wok).length) {
      putWok(w, WOK_AT, 40, 0);
      w.emit('grunt', WOK_AT, 60);
    } else if (z.owner === WHO.cook) {
      w.heroes.forEach((h, i) => {
        if (!h.on) return;
        h.gas = 100;
        w.pickups.push({ id: w.id(), kind: PICKUP.food, sub: i % 4, x: 180 + i * 36, y: FLOOR - 120, vx: 0, vy: 0, t: 0, life: 900 });
      });
      // beans for everybody
      w.pickups.push({ id: w.id(), kind: PICKUP.topping, sub: TOPPING.garlic, x: 250, y: FLOOR - 90, vx: 0, vy: 0, t: 0, life: 900 });
    } else if (z.owner === WHO.champ) {
      zone(w, ZONE.plat, 470, FLOOR - 2, 116, 10, { owner: OWN.chin, hp: 0 });
      w.emit('slam', 470, FLOOR, -1, 4);
    }
  }
}
