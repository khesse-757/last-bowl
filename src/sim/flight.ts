import { FOE_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { BTN, dirX, dirY } from './input';
import { batBack } from './missiles';
import { gravityOf } from './jump';
import { statsOf } from './stats';
import { ACT, AIR, type Hero } from './state';
import { pps, steps, type Move } from './tuning';
import type { World } from './world';

export const fullTank = (w: World): number => steps(w.tune.fly.lastMs);

/** Steps between two taps of Down that make a dive. */
const TAPS = 16;
/** A fart under the cards lifts him for this long, then he floats on from there. */
const LIFTED = 20;

/**
 * COACH stands on his cards until he lands or runs out, with his thumbs free. The stick steers, holding Jump rises, and
 * a second tap of Down in a row is a dive. Returns true while he flies.
 */
export function stepFly(w: World, h: Hero, bits: number): boolean {
  if (!h.fly) return false;
  if (h.fuel <= 0 || h.grounded || h.act !== ACT.free) {
    h.fly = 0;
    return false;
  }
  const t = w.tune.fly;
  h.fuel--;
  const x = dirX(bits);
  const y = dirY(bits) || (bits & BTN.jump && !(bits & BTN.shoot) && !x ? -0.6 : 0);
  const v = pps(t.speed) / (x && y ? Math.SQRT2 : 1);
  h.vx += (x * v - h.vx) * t.grip;
  h.vy += (y * v - h.vy) * (h.boostT < LIFTED ? 0.07 : t.grip);
  // a small green trail, which bites nobody
  if (h.fuel % 9 === 0) w.gas.emit(h.x - h.face * 5, h.y + 5, -h.vx * 0.2, 0.5, h.kind, 0.34, w.heroes.indexOf(h), 0);
  return true;
}

/** Two quick taps of Down on the cards are as good as Smash. */
export function tapDown(h: Hero, pressed: number): void {
  if (h.tapT > 0) h.tapT--;
  if (!(pressed & BTN.down)) return;
  if (h.fly && h.tapT > 0) h.smashBuf = 5;
  h.tapT = TAPS;
}

/** The dive punch: a straight line down across the screen. Whoever is in the way sends him back up with some flight in the tank. */
export function stepDive(w: World, i: number, m: Move): void {
  const h = w.heroes[i] as Hero;
  const start = steps(m.startMs);
  h.crouch = 0;
  if (h.t < start) {
    h.vx *= 0.6;
    h.vy = -0.8;
    return;
  }
  if (h.grounded) {
    if (h.t > start + 2) w.emit('slam', h.x + h.face * 8, h.y, i, 1);
    Object.assign(h, { act: ACT.free, t: 0, combo: 0, vx: h.face * 1.5 });
    return;
  }
  if (h.t > start + steps(m.hitMs)) {
    Object.assign(h, { act: ACT.free, t: 0, combo: 0 });
    return;
  }
  const t = w.tune.fly;
  // Jump pulls him out of it, back onto the cards if there is any flight left. In a tower it also ends by itself after two floors
  const down = h.t - start;
  if ((h.jumpBuf && down > 3) || (w.room.top && down > steps(t.towerMs))) {
    Object.assign(h, {
      act: ACT.free,
      t: 0,
      combo: 0,
      vx: h.face * 1.2,
      vy: -1.5,
      airUsed: h.fuel > 0 ? h.airUsed & ~AIR.free : h.airUsed,
    });
    return;
  }
  h.vx = h.face * pps(t.diveX);
  h.vy = pps(t.diveY);
  h.safe = Math.max(h.safe, 3);
  let hit = batBack(w, i, h, m.reach + 10, m.high, 14);
  for (const f of [...w.foes]) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    if (f.hits & (1 << i) || !alive(f)) continue;
    if (Math.abs(f.x - h.x) > size.half + m.reach || f.y < h.y - m.high || f.y - size.high > h.y + 10) continue;
    f.hits |= 1 << i;
    hit = true;
    hitFoe(w, f, { ...m, dir: h.face, who: i, from: 'melee', above: true });
  }
  if (!hit) return;
  Object.assign(h, { act: ACT.free, t: 0, combo: 0, airUsed: h.airUsed & ~AIR.free, vx: h.face * 1.1, canCut: 0, safe: 16 });
  h.vy = -Math.sqrt(2 * gravityOf(statsOf(w.tune, h.kind)) * t.bounce);
  h.fuel = Math.max(h.fuel, Math.min(fullTank(w), h.fuel + steps(t.backMs)));
  w.emit('divehit', h.x + h.face * 14, h.y - 8, i, 0, h.face);
}
