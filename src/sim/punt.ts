import { FOE_SIZE } from './body';
import { aimAngle } from './aim';
import { TRIP, turnBack } from './ball';
import { alive, hitFoe, isBoss } from './combat';
import { BTN } from './input';
import { add, aimAt, shoot } from './shots';
import { FOE, SHOT, type Foe, type Hero, type Shot } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** What `heat` says while the ball is on its way from a punt. */
export const PUNTED = 4;
/** Steps from one knee to the other. */
export const KNEE = 16;

/** Up on his knee: past a tap, and not yet gone. */
export const juggles = (w: World, h: Hero): boolean => h.ammo > 0 && h.charge > steps(w.tune.punt.holdMs);
/** 0 to 1: how hard it glows. At 1 it is a cannon. */
export const glowOf = (w: World, h: Hero): number => Math.min(1, h.charge / steps(w.tune.punt.fullMs));

/** A tap kicks the ball. Hold it, and he flicks it up and juggles until it glows. */
export function kick(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  if (!h.ammo) {
    h.charge = 0;
    return;
  }
  // right when it comes back a press is a strike, and that one does not wait
  if (h.shootBuf && h.reloadT > 0) return shoot(w, i, bits);
  const full = steps(w.tune.punt.fullMs);
  if (bits & BTN.shoot) {
    h.charge = Math.min(255, h.charge + 1);
    h.shootBuf = 0;
    const up = h.charge - steps(w.tune.punt.holdMs);
    if (up > 0 && up % KNEE === 1) w.emit('knee', h.x + h.face * 12, h.y - 18, i, Math.round(glowOf(w, h) * 100), h.face);
    if (h.charge === full) w.emit('glows', h.x + h.face * 12, h.y - 24, i, 0, h.face);
    return;
  }
  if ((!h.charge && !h.shootBuf) || h.shootT > 10) return;
  const ready = h.charge >= full;
  h.charge = h.reloadT = 0;
  if (ready) punt(w, i, h, bits);
  else shoot(w, i, bits);
}

function punt(w: World, i: number, h: Hero, bits: number): void {
  const t = w.tune.punt;
  const high = !!(bits & BTN.up);
  const angle = high ? -Math.PI / 2 : aimAngle(w, i, bits);
  const [x, y] = [h.x + h.face * 16, h.y - (h.crouch ? 10 : 24)];
  Object.assign(h, { ammo: 0, heat: PUNTED, shootT: steps(t.restMs) + 10, shootBuf: 0 });
  const v = pps(t.speed);
  if (high) add(w, SHOT.ball, i, x, y, h.face * 1.4, -t.rise, t.through, 0, TRIP.meteor, 1);
  else add(w, SHOT.ball, i, x, y, Math.cos(angle) * v, Math.sin(angle) * v, t.through, h.crouch ? 1 : 0, TRIP.cannon, 1);
  if (h.grounded) h.vx = -h.face * 1.6;
  w.emit('punt', x, y, i, high ? 1 : 0, h.face);
  w.emit('shake', x, y, i, 4, h.face);
}

/** The way out of a punted ball. The meteor hangs for a blink, picks somebody, and comes down on him. */
export function stepPunt(w: World, s: Shot): void {
  const t = w.tune.punt;
  if (s.look === TRIP.cannon) {
    if (s.t > steps(t.outMs)) turnBack(s);
    return;
  }
  const rose = s.vy < 0;
  s.vy = Math.min(15, s.vy + (rose ? 0.44 : 0.9));
  if (rose && s.vy >= 0) {
    s.last = 0;
    s.t = 100;
    w.emit('meteor', s.x, s.y, s.owner);
  }
  if (rose) return;
  const f = below(w, s);
  if (f) s.vx = Math.max(-9, Math.min(9, (f.x - s.x) / Math.max(3, (aimAt(s, f) - s.y) / Math.max(4, s.vy))));
  if (s.t > 190) turnBack(s);
}

function below(w: World, s: Shot): Foe | undefined {
  let best: Foe | undefined;
  let near = w.tune.punt.seeks;
  for (const f of w.foes) {
    const d = Math.abs(f.x - s.x) + (isBoss(f) ? 0 : 20);
    if (alive(f) && f.y > s.y && f.kind !== FOE.lever && d < near) [best, near] = [f, d];
  }
  return best;
}

const force = (w: World, s: Shot, dir: number) => {
  const { push, lift, stunMs } = w.tune.punt;
  return { dir, push, lift, stunMs, who: s.owner, from: 'punt', above: s.look === TRIP.meteor } as const;
};

/** Small ones it goes straight through. Whatever is big stops it, and feels it. */
export function puntHit(w: World, s: Shot, f: Foe, dir: number): void {
  const t = w.tune.punt;
  const solid = isBoss(f) || f.kind >= FOE.lever;
  s.last = f.id;
  s.roll--;
  w.emit('punthit', s.x, s.y, s.owner, solid ? 1 : 0, dir);
  hitFoe(w, f, { ...force(w, s, dir), damage: t.damage, freezeMs: solid ? 90 : 50, shake: solid ? 5 : 3 });
  if (s.look === TRIP.meteor && s.vy > 0) return crater(w, s, f);
  if (!solid && s.roll > 0) return void (s.vy *= 0.2);
  Object.assign(s, { vx: -dir * 2.4, vy: -5 });
  turnBack(s);
}

/** Where the meteor comes down, everybody close gets some. */
export function crater(w: World, s: Shot, hit?: Foe): void {
  const t = w.tune.punt;
  for (const f of [...w.foes]) {
    const { half, high } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const dx = f.x - s.x;
    if (f === hit || !alive(f) || Math.abs(dx) > t.crater + half || s.y < f.y - high - 20 || s.y > f.y + 30) continue;
    hitFoe(w, f, { ...force(w, s, Math.sign(dx) || 1), damage: hit ? t.splash : t.damage * 0.8, freezeMs: 50, shake: 3 });
  }
  w.emit('crater', s.x, s.y, s.owner);
  Object.assign(s, { vx: 0, vy: -5 });
  turnBack(s);
}
