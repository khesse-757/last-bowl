import { groundBelow } from '../body';
import { lob } from '../missiles';
import { MISSILE, MODE, PICKUP, type Foe } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { go, keepAway, rest, warned, warnIf, type Brain } from './kit';

const POCKETS = 6;

/** Compost Raccoon: eggs in an arc from a safe distance, and he helps himself to swirls. `tag` is how many he has on him. */
export const raccoon: Brain = (w, f, hero, _slot, pace) => {
  const t = w.tune.raccoon;
  const dx = hero.x - f.x;
  if (f.mode === MODE.warn) {
    f.vx *= 0.7;
    f.face = Math.sign(dx) || f.face;
    if (!warned(f, t.warnMs, pace)) return;
    go(f, MODE.act);
    // where you are going to be, a little
    const x = Math.max(8, Math.min(w.room.width - 8, hero.x + hero.vx * 14));
    lob(w, MISSILE.egg, f.id, f.x + f.face * 8, f.y - 30, x, groundBelow(w, x, hero.y - 6), steps(t.airMs));
    w.emit('lob', f.x, f.y - 30, -1, 0, f.face);
    return;
  }
  if (f.mode === MODE.act) {
    if (f.t > 18) rest(w, f, t.restMs);
    return;
  }
  if (steal(w, f, pace)) return;
  keepAway(f, dx, t.near * 0.55, t.near, t.run * pace);
  // over whatever is in the way
  if (f.grounded && f.t % 50 === 0 && hero.y < f.y - 30) Object.assign(f, { vy: -6.4, grounded: 0 });
  warnIf(w, f, f.grounded === 1 && Math.abs(dx) < t.near * 1.3, 38);
};

function steal(w: World, f: Foe, pace: number): boolean {
  if (f.tag >= POCKETS || f.rest < 20) return false;
  const loot = w.pickups.find((p) => p.kind === PICKUP.swirl && p.t >= 0 && Math.abs(p.x - f.x) < 150 && Math.abs(p.y - f.y) < 46);
  if (!loot) return false;
  f.face = Math.sign(loot.x - f.x) || f.face;
  f.vx = f.face * pps(w.tune.raccoon.run) * pace;
  if (Math.abs(loot.x - f.x) < 12) {
    w.pickups = w.pickups.filter((p) => p !== loot);
    f.tag++;
    w.emit('steal', f.x, f.y - 20, -1, f.tag);
  }
  return true;
}

/** Everything he took comes back out when he goes. */
export function spill(w: World, f: Foe): void {
  for (let n = 0; n < f.tag; n++)
    w.pickups.push({
      id: w.id(),
      kind: PICKUP.swirl,
      sub: 0,
      x: f.x + (n - f.tag / 2) * 14,
      y: f.y - 26 - (n % 2) * 12,
      vx: 0,
      vy: 0,
      t: 0,
      life: 900,
    });
  f.tag = 0;
}
