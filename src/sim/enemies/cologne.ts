import { groundBelow, toward } from '../body';
import { lob } from '../missiles';
import { MISSILE, MODE, ZONE, type Foe, type Hero } from '../state';
import { pps, steps } from '../tuning';
import { mayAttack } from '../turns';
import type { World } from '../world';
import { hitWall, wallAhead } from '../zones';

/** Struts up, lifts the bottle for a good long look, then fills the air with it. */
export function cologne(w: World, f: Foe, hero: Hero, _slot: number, pace: number): void {
  const t = w.tune.cologne;
  const dx = hero.x - f.x;
  if (f.mode === MODE.warn) {
    f.vx = toward(f.vx, 0, 0.2);
    if (f.t < steps(t.warnMs) / Math.min(1, pace)) return;
    f.mode = MODE.act;
    f.t = 0;
    // next time he does it from over there
    f.tag = 1;
    const x = f.x + f.face * 36;
    const stopped = wallAhead(w, f.x, f.y, 34, f.face);
    if (!stopped) w.zones.push({ id: w.id(), kind: ZONE.scent, owner: 255, x, y: f.y, w: 34, h: 62, t: 0, life: steps(t.sprayMs), hp: 1 });
    else hitWall(w, stopped, 12);
    w.emit('spray', x, f.y - 30, -1, 0, f.face);
    return;
  }
  if (f.mode === MODE.warnSlam) {
    f.vx = toward(f.vx, 0, 0.2);
    f.face = Math.sign(dx) || f.face;
    if (f.t < steps(t.warnMs) / Math.min(1, pace)) return;
    lob(w, MISSILE.bottle, f.id, f.x + f.face * 14, f.y - 46, hero.x, groundBelow(w, hero.x, hero.y - 6), steps(t.bottleMs));
    w.emit('lob', f.x, f.y - 46, -1, 1, f.face);
    f.tag = 0;
    f.mode = MODE.act;
    f.t = 0;
    return;
  }
  if (f.mode === MODE.act) {
    if (f.t < 26) return;
    f.mode = MODE.calm;
    f.t = 0;
    f.rest = steps(t.restMs) + w.rng.int(0, 40);
    return;
  }
  f.face = Math.sign(dx) || f.face;
  const far = Math.abs(dx);
  // strolls in, gives ground when crowded, holds his pose in between
  const near = f.tag ? t.throwFrom * 1.25 : t.near;
  const want = far > near ? 1 : far < near * (f.tag ? 0.85 : 0.5) ? (f.tag ? -1.35 : -0.7) : 0;
  f.vx = toward(f.vx, f.face * want * pps(t.walk) * pace, 0.1);
  if (f.tag) {
    if (far > t.throwFrom && far < t.throwTo && f.rest <= 0 && f.grounded && mayAttack(w)) {
      f.mode = MODE.warnSlam;
      f.t = 0;
      w.emit('warn', f.x, f.y - 56, -1, 1);
    } else if (f.rest <= 0 && far < t.near * 0.7) f.tag = 0;
    return;
  }
  if (far < t.near * 1.25 && f.rest <= 0 && f.grounded && mayAttack(w)) {
    f.mode = MODE.warn;
    f.t = 0;
    w.emit('warn', f.x, f.y - 56);
  }
}
