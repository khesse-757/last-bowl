import { FOE_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { dirX, dirY } from './input';
import { FLOOR } from './rooms';
import { HERO, SHOT, ZONE, type Foe, type Hero, type Shot } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** Fires in one of eight directions when the last shot has cooled down. */
export function shoot(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  const wall = h.kind === HERO.jarl;
  const every = steps(wall ? w.tune.bricks.everyMs : w.tune.cards.everyMs);
  // shootT also keeps the arm up for a moment, so it counts from a little higher
  if (h.shootT > 10) return;
  h.shootBuf = 0;
  h.shootT = every + 10;
  const up = dirY(bits);
  const side = dirX(bits) || (up ? 0 : h.face);
  // aiming down only makes sense in the air
  const aimY = up > 0 && h.grounded ? 0 : up;
  const angle = Math.atan2(aimY, aimY ? side : h.face);
  const [x, y] = [h.x + Math.cos(angle) * 20, h.y - (h.crouch ? 13 : 24) + Math.sin(angle) * 18];
  const low = h.crouch ? 1 : 0;
  if (wall) {
    const b = w.tune.bricks;
    const count = Math.round(b.count);
    for (let n = 0; n < count; n++) {
      const a = angle + (((n - (count - 1) / 2) / count) * b.spreadDeg * Math.PI) / 180;
      const v = pps(b.speed) * w.rng.range(0.86, 1.08);
      add(w, SHOT.brick, i, x, y, Math.cos(a) * v, Math.sin(a) * v * (low ? 0.35 : 1) - 0.5, 0, low);
    }
    if (h.grounded && !low) h.vx -= Math.cos(angle) * pps(b.kick);
  } else {
    const v = pps(w.tune.cards.speed);
    add(w, SHOT.card, i, x, y, Math.cos(angle) * v, Math.sin(angle) * v, w.rng.int(1, 20), low);
  }
  w.emit('shoot', x, y, i, h.kind, h.face);
}

function add(w: World, kind: number, owner: number, x: number, y: number, vx: number, vy: number, roll: number, low: number): void {
  if (w.shots.length >= 48) w.shots.shift();
  w.shots.push({ id: w.id(), kind, owner, x, y, vx, vy, t: 0, roll, look: w.rng.int(0, 3), low });
}

export function stepShots(w: World): void {
  const life = [steps(w.tune.bricks.lifeMs), steps(w.tune.cards.lifeMs)];
  w.shots = w.shots.filter((s) => {
    s.t++;
    if (s.kind === SHOT.brick) s.vy += w.tune.bricks.drop / 3600;
    else home(w, s);
    s.x += s.vx;
    s.y += s.vy;
    if (s.y > FLOOR) {
      if (s.kind === SHOT.card) return false;
      s.y = FLOOR;
      s.vy *= -0.4;
      s.vx *= 0.7;
    }
    if (s.t > (life[s.kind] ?? 60) || s.x < -20 || s.x > w.room.width + 20) return false;
    if (blocked(w, s)) return false;
    return !strike(w, s);
  });
}

/** Low cards stay low. The rest go for the chest. */
const aimAt = (s: Shot, f: Foe): number => f.y - (s.low ? 12 : (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).high * 0.55);

/** Cards lean toward the closest foe in front of them. */
function home(w: World, s: Shot): void {
  if (s.t < 5) return;
  let best: Foe | undefined;
  let near = 210;
  for (const f of w.foes) {
    const [dx, dy] = [f.x - s.x, aimAt(s, f) - s.y];
    const d = Math.hypot(dx, dy) * (dx * s.vx + dy * s.vy < 0 ? 2.2 : 1);
    if (alive(f) && d < near) [best, near] = [f, d];
  }
  if (!best) return;
  const v = pps(w.tune.cards.speed);
  const a = Math.atan2(aimAt(s, best) - s.y, best.x - s.x);
  const k = Math.min(0.5, w.tune.cards.homing * (1 + s.t * 0.03));
  s.vx += (Math.cos(a) * v - s.vx) * k;
  s.vy += (Math.sin(a) * v - s.vy) * k;
  const fix = v / (Math.hypot(s.vx, s.vy) || 1);
  s.vx *= fix;
  s.vy *= fix;
}

function blocked(w: World, s: Shot): boolean {
  for (const z of w.zones) {
    if (z.kind !== ZONE.scent || z.t < 4 || Math.abs(z.x - s.x) > z.w / 2 || s.y < z.y - z.h || s.low) continue;
    w.emit('blocked', s.x, s.y, s.owner);
    return true;
  }
  return false;
}

function strike(w: World, s: Shot): boolean {
  for (const f of w.foes) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    if (!alive(f) || Math.abs(f.x - s.x) > size.half + 4 || s.y > f.y + 2 || s.y < f.y - size.high - 4) continue;
    const dir = Math.sign(s.vx) || 1;
    if (s.kind === SHOT.brick) {
      const { damage, push, freezeMs } = w.tune.bricks;
      hitFoe(w, f, { damage, dir, push, lift: 0, stunMs: w.tune.bricks.stunMs, freezeMs, who: s.owner, from: 'shot' });
      return true;
    }
    const c = w.tune.cards;
    const crit = s.roll === 20;
    const damage = s.roll === 1 ? 1 : crit ? c.damage * c.critTimes : c.damage * (0.7 + s.roll * 0.03);
    w.emit('cardhit', s.x, s.y, s.owner, s.roll, dir);
    if (crit) {
      w.fog.punch(f.x, f.y - 16, 90, 1);
      w.emit('nat20', f.x, f.y - size.high * 0.6, s.owner, 20, dir);
    }
    w.emit('roll', f.x, f.y - size.high - 6, s.owner, s.roll, dir);
    hitFoe(w, f, {
      damage, dir, who: s.owner, from: 'shot', push: crit ? 160 : c.push, lift: crit ? 180 : 0, stunMs: crit ? 700 : 90,
      freezeMs: crit ? c.critFreezeMs : c.freezeMs, shake: crit ? c.critShake : 0,
    }); // prettier-ignore
    return true;
  }
  return false;
}
