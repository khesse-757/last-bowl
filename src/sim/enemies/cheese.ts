import { FOE_SIZE, heroHigh, toward } from '../body';
import { hurtHero } from '../combat';
import { ACT, FOE, MODE, type Foe, type Hero } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { hitWall, wallAhead } from '../zones';
import { FOE_GRAVITY, spawnFoe } from './index';
import { touches } from './sock';

/** The Old Cheese: rocks back and rolls the whole street, or hops up and comes down hard. Dizzy after a crash. */
export function cheese(w: World, f: Foe, hero: Hero, _slot: number, pace: number): void {
  const t = f.kind === FOE.cheese ? w.tune.cheese : w.tune.halfCheese;
  const half = (FOE_SIZE[f.kind] ?? FOE_SIZE[3]).half;
  switch (f.mode) {
    case MODE.warn:
      // leans away from where it is about to go
      f.vx = f.t < 10 ? -f.face * 0.5 : 0;
      if (f.t < steps(t.warnMs) / Math.min(1, pace)) return;
      go(f, MODE.act);
      f.vx = f.face * pps(t.roll) * pace;
      return;
    case MODE.act:
      return roll(w, f, t, half, pace);
    case MODE.warnSlam:
      f.vx = 0;
      if (f.t < steps(t.warnMs) / Math.min(1, pace)) return;
      go(f, MODE.slam);
      f.vy = -Math.sqrt(2 * FOE_GRAVITY * t.slamHeight);
      f.vx = Math.max(-3.2, Math.min(3.2, (hero.x - f.x) / ((-2 * f.vy) / FOE_GRAVITY)));
      f.grounded = 0;
      w.emit('hop', f.x, f.y, -1, 3);
      return;
    case MODE.slam:
      if (!f.grounded || f.t < 4) return;
      return slam(w, f, t);
    case MODE.dazed:
      f.vx = toward(f.vx, 0, 0.1);
      if (f.t > steps(t.dazedMs)) {
        go(f, MODE.calm);
        f.rest = 20;
      }
      return;
    default:
      f.vx = toward(f.vx, 0, 0.12);
      f.face = Math.sign(hero.x - f.x) || f.face;
      // no attacks from off screen: it trundles into view first
      if (f.grounded && Math.abs(hero.x - f.x) > t.sight) {
        f.vx = f.face * pps(t.roll * 0.6) * pace;
        return;
      }
      if (f.rest > 0 || !f.grounded) return;
      go(f, w.rng.next() < 0.55 ? MODE.warn : MODE.warnSlam);
      w.emit('warn', f.x, f.y - half * 2 - 8, -1, 1);
  }
}

type Stats = World['tune']['cheese'];

function go(f: Foe, mode: number): void {
  f.mode = mode;
  f.t = 0;
}

function roll(w: World, f: Foe, t: Stats, half: number, pace: number): void {
  f.vx = f.face * pps(t.roll) * pace;
  w.heroes.forEach((h, i) => {
    if (h.on && h.act !== ACT.down && touches(w, f, h) && hurtHero(w, i, t.rollDamage, f.face, false, f.kind))
      w.emit('rollhit', h.x, h.y - 20, i);
  });
  const wall = wallAhead(w, f.x, f.y, half, f.vx);
  // the whole cheese goes straight through, a half only cracks it
  if (wall) hitWall(w, wall, f.kind === FOE.cheese ? wall.hp : w.tune.wall.cheeseHit);
  const edge = f.x <= half + 1 || f.x >= w.room.width - half - 1;
  if (!wall && !edge && f.t < 170) return;
  go(f, wall || edge ? MODE.dazed : MODE.calm);
  f.vx = -f.face * 1.6;
  f.vy = -3;
  f.grounded = 0;
  f.rest = steps(t.restMs);
  if (wall || edge) w.emit('slam', f.x + f.face * half, f.y - 10, -1, 2);
}

function slam(w: World, f: Foe, t: Stats): void {
  go(f, MODE.calm);
  f.vx = 0;
  f.rest = steps(t.restMs);
  w.emit('slam', f.x, f.y, -1, f.kind === FOE.cheese ? 3 : 2);
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    const high = heroHigh(w, h);
    const dx = h.x - f.x;
    const under = Math.abs(dx) < 24 && h.y - high < f.y;
    // the shock runs along the ground, so any jump clears it
    if (Math.abs(dx) < t.slamReach && Math.abs(h.y - f.y) < 10 && (h.grounded || under))
      hurtHero(w, i, t.slamDamage, Math.sign(dx) || 1, false, f.kind);
  });
}

/** Beaten once, it becomes two smaller problems. */
export function splitCheese(w: World, f: Foe): void {
  for (const side of [-1, 1]) {
    const half = spawnFoe(w, FOE.halfCheese, f.x + side * 14, f.y);
    half.max = half.hp = (w.tune.halfCheese.health * f.max) / w.tune.cheese.health;
    half.speed = f.speed;
    half.vx = side * 2.2;
    half.vy = -4.4;
    half.grounded = 0;
    half.face = side;
    half.rest = side > 0 ? 50 : 110;
  }
  w.emit('split', f.x, f.y - 24);
}
