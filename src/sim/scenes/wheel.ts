import { launch } from '../missiles';
import { FLOOR } from '../rooms';
import { MISSILE, MODE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { bump } from './cheese';
import { WALLS } from './finale';
import { type Goal } from './kit';

/** What the wheel does, in `bounces`: a roll with a trick in it, three hops, and a mouthful. */
export const WHEEL = { roll: 0, hops: 1, spit: 2 } as const;
const PLAN = [WHEEL.roll, WHEEL.hops, WHEEL.spit, WHEEL.roll, WHEEL.spit, WHEEL.hops] as const;
const PANTS = 125;
const [LEFT, RIGHT] = [WALLS.left + 26, WALLS.right - 26];

/** Quick and tricky, between two walls. `cling` counts walls or hops, `tag` is where it is in its plan. */
export function wheel(w: World, f: Foe): void {
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  const angry = f.hp < f.max / 2;
  if (f.mode === MODE.calm) {
    f.y = FLOOR;
    f.vx = 0;
    f.face = Math.sign((h?.x ?? f.x) - f.x) || f.face;
    if (f.rest-- > 0) return;
    f.bounces = PLAN[f.tag % PLAN.length] ?? 0;
    Object.assign(f, { mode: f.bounces === WHEEL.hops ? MODE.warnSlam : MODE.warn, t: 0, cling: 0, tag: f.tag + 1 });
    return w.emit('warn', f.x, f.y - 60, -1, 1);
  }
  if (f.mode === MODE.warn || f.mode === MODE.warnSlam) {
    if (f.t < (angry ? 34 : 44)) return;
    Object.assign(f, { mode: f.bounces === WHEEL.hops ? MODE.slam : MODE.act, t: 0 });
    if (f.bounces === WHEEL.hops) leap(f, h, angry);
    return;
  }
  if (f.mode === MODE.slam) {
    f.vy += 0.42;
    f.y += f.vy;
    f.x = Math.max(LEFT, Math.min(RIGHT, f.x + f.vx));
    if (f.vy > 0) bump(w, f, 16, 22, 40);
    if (f.y < FLOOR) return;
    f.y = FLOOR;
    w.emit('slam', f.x, f.y, -1, 2);
    if (++f.cling < (angry ? 4 : 3)) return leap(f, h, angry);
    return pant(w, f, 80);
  }
  if (f.mode === MODE.act) return f.bounces === WHEEL.spit ? spit(w, f, h, angry) : roll(w, f, h, angry);
  // knocked silly by something big, or done panting: either way it gets up again
  if (f.mode === MODE.dazed ? f.t > f.speed : f.t > 40) Object.assign(f, { mode: MODE.calm, rest: angry ? 18 : 34, t: 0, vx: 0 });
}

function pant(w: World, f: Foe, long = PANTS): void {
  Object.assign(f, { mode: MODE.dazed, t: 0, vx: 0, speed: long });
  w.emit('open', f.x, f.y - 40);
}

function leap(f: Foe, h: Hero | undefined, angry: boolean): void {
  const air = angry ? 38 : 44;
  const to = Math.max(LEFT, Math.min(RIGHT, h?.x ?? f.x));
  Object.assign(f, { vx: Math.max(-5, Math.min(5, (to - f.x) / air)), vy: -(0.42 * air) / 2, face: Math.sign(to - f.x) || f.face, t: 0 });
}

/** Across, off the wall, and back. Angry, it brakes in the middle and turns round, once. */
function roll(w: World, f: Foe, h: Hero | undefined, angry: boolean): void {
  f.vx = Math.max(-6.2, Math.min(6.2, f.vx + f.face * 0.34));
  f.x += f.vx;
  bump(w, f, 16, 21, 44);
  if (angry && f.t === 26 && f.cling === 0 && h && Math.sign(h.x - f.x) !== f.face) {
    Object.assign(f, { face: -f.face, vx: f.vx * 0.2 });
    return w.emit('stop', f.x, f.y, -1, 0, f.face);
  }
  if (f.x > LEFT && f.x < RIGHT) return;
  f.x = Math.max(LEFT, Math.min(RIGHT, f.x));
  w.emit('slam', f.x + f.face * 22, f.y - 14, -1, 2);
  if (++f.cling > 1) return pant(w, f);
  Object.assign(f, { face: -f.face, vx: -f.vx * 0.75 });
}

/** Chews, and lets go. Every ball can be sent back, and that hurts. */
function spit(w: World, f: Foe, h: Hero | undefined, angry: boolean): void {
  f.vx = 0;
  const many = angry ? 4 : 3;
  if (h) f.face = Math.sign(h.x - f.x) || f.face;
  if (f.t % 22 === 4 && f.t < many * 22) {
    launch(w, { kind: MISSILE.wheel, from: f.id, x: f.x + f.face * 20, y: f.y - 26, vx: f.face * (2.6 + (f.t % 3) * 0.5), vy: -3.4 });
    w.emit('lob', f.x, f.y - 26, -1, 0, f.face);
  }
  if (f.t > many * 22 + 10) pant(w, f, 90);
}

export function wheelGuide(h: Hero, f: Foe): Goal {
  const gap = f.x - h.x;
  const comes = gap * f.vx < 0;
  if (f.mode === MODE.act && f.bounces === WHEEL.roll && Math.abs(gap) < 104 && comes) return { x: h.x, y: h.y - 70, hurry: true };
  // under it while it is up, and out from where it lands
  if (f.mode === MODE.slam && Math.abs(f.x + f.vx * 14 - h.x) < 46) return { x: h.x + (gap > 0 ? -80 : 80), y: h.y, hurry: true };
  return { x: f.x - Math.sign(gap || 1) * 32, y: FLOOR, hit: true };
}
