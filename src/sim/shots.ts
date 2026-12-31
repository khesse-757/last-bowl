import { FOE_SIZE, floorAt } from './body';
import { alive, hitFoe } from './combat';
import { aimAngle, lean } from './aim';
import { blastSize, burst } from './ink';
import { bounceFloor, bounceOff, goesOut, stepBall, strike as strikeBall, TRIP, turnBack } from './ball';
import { crater, puntHit } from './punt';
import { shotDown } from './missiles';
import { blast } from './shotgun';
import { HERO, SHOT, ZONE, type Foe, type Hero, type Shot } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** The look of a card that bursts. */
export const BRIGHT = 4;

/** Steps between two shots of a hero. */
export const shotEvery = (w: World, kind: number): number =>
  steps([w.tune.bricks, w.tune.ball, w.tune.blast, w.tune.cards][kind]?.everyMs ?? 300);

/** Fires in one of eight directions when the last shot has cooled down. */
export function shoot(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  const every = shotEvery(w, h.kind);
  // shootT also keeps the arm up for a moment, so it counts from a little higher
  if (h.shootT > 10) return;
  // an empty barrel, or the ball is still out there
  if (h.kind === HERO.jarl ? h.reloadT > 0 && !h.ammo : h.kind === HERO.spider && !h.ammo) return;
  // holding the button never strikes a ball that has just come back, only a fresh press does
  if (h.kind === HERO.spider && !h.shootBuf && h.reloadT > 0) return;
  const fresh = h.shootBuf > 0;
  h.shootBuf = 0;
  h.shootT = every + 10;
  const angle = aimAngle(w, i, bits);
  const [x, y] = [h.x + Math.cos(angle) * 20, h.y - (h.crouch ? 13 : 24) + Math.sin(angle) * 18];
  const low = h.crouch ? 1 : 0;
  if (h.kind === HERO.jarl) {
    blast(w, i, h, x, y, angle);
  } else if (h.kind === HERO.spider) {
    const v = pps(w.tune.ball.speed);
    strikeBall(w, i, h, fresh);
    add(w, SHOT.ball, i, x, y, Math.cos(angle) * v, Math.sin(angle) * v - (low ? 0 : w.tune.ball.curl), w.tune.ball.bounces, low, TRIP.out);
  } else if (h.kind === HERO.ink) {
    const size = blastSize(w, h.charge);
    const v = pps(w.tune.blast.speed);
    add(w, SHOT.blast, i, x, y, Math.cos(angle) * v, Math.sin(angle) * v, size === 2 ? w.tune.blast.pierce : 1, low, size);
  } else {
    const v = pps(w.tune.cards.speed);
    h.ammo = (h.ammo + 1) % w.tune.cards.brightEvery;
    const look = h.ammo ? w.rng.int(0, 3) : BRIGHT;
    add(w, SHOT.card, i, x, y, Math.cos(angle) * v, Math.sin(angle) * v, w.rng.int(1, 20), low, look, w.tune.cards.through - 1);
  }
  w.emit('shoot', x, y, i, h.kind, h.face);
}

type Add = [
  w: World,
  kind: number,
  owner: number,
  x: number,
  y: number,
  vx: number,
  vy: number,
  roll: number,
  low: number,
  look?: number,
  left?: number,
];
/** Everything that flies out of a hero's hands or off his foot. */
export function add(...[w, kind, owner, x, y, vx, vy, roll, low, look = w.rng.int(0, 3), left = 0]: Add): void {
  if (w.shots.length >= 48) w.shots.shift();
  w.shots.push({ id: w.id(), kind, owner, x, y, vx, vy, t: 0, roll, look, low, last: 0, left });
}

export function stepShots(w: World): void {
  const life = [0, steps(w.tune.cards.lifeMs), 0, steps(w.tune.blast.lifeMs)];
  w.shots = w.shots.filter((s) => {
    s.t = Math.min(250, s.t + 1);
    const ball = s.kind === SHOT.ball;
    if (s.kind === SHOT.card) home(w, s);
    else if (ball && stepBall(w, s)) return false;
    else if (s.kind === SHOT.blast && !s.low) lean(w, s);
    s.x += s.vx;
    s.y += s.vy;
    const floor = floorAt(w, s.x);
    if (s.y > floor) {
      if (!ball) return false;
      bounceFloor(s, floor);
      if (s.look === TRIP.meteor) crater(w, s);
    }
    const gone = s.x < -20 || s.x > w.room.width + 20;
    if (ball) {
      // it hits people on the way out only, and nothing but SPIDER ever makes it go away
      if (gone || (s.look === TRIP.out && blocked(w, s))) turnBack(s);
      if (s.look >= TRIP.cannon) shotDown(w, s.x, s.y);
      if (s.look === TRIP.out && shotDown(w, s.x, s.y)) turnBack(s);
      if (goesOut(s)) strike(w, s);
      return true;
    }
    if (s.t > (life[s.kind] ?? 60) || gone || blocked(w, s) || shotDown(w, s.x, s.y)) return false;
    return !strike(w, s);
  });
}

/** Low cards stay low. The rest go for the chest. */
export const aimAt = (s: Shot, f: Foe): number => f.y - (s.low ? 12 : (FOE_SIZE[f.kind] ?? FOE_SIZE[1]).high * 0.55);

/** Cards lean toward the closest foe in front of them. */
function home(w: World, s: Shot): void {
  if (s.t < 5) return;
  let best: Foe | undefined;
  let near = 210;
  for (const f of w.foes) {
    const [dx, dy] = [f.x - s.x, aimAt(s, f) - s.y];
    const d = Math.hypot(dx, dy) * (dx * s.vx + dy * s.vy < 0 ? 2.2 : 1);
    // once through somebody it only goes on
    if (s.last && (f.id === s.last || dx * s.vx < 0)) continue;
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
    if (s.kind !== SHOT.blast && s.last === f.id) continue;
    const dir = Math.sign(s.vx) || 1;
    const flies = s.kind === SHOT.ball && s.look >= TRIP.cannon;
    if (s.kind === SHOT.ball && !flies) return (bounceOff(w, s, f, dir), false);
    if (s.kind === SHOT.blast || flies) {
      // it flies through people, so it only counts on the way in
      const before = Math.abs(f.x - f.vx - (s.x - s.vx));
      const under = flies && Math.abs(s.vy) > Math.abs(s.vx);
      if (s.t > 1 && before <= size.half + 4 && !under) continue;
      if (flies) {
        puntHit(w, s, f, dir);
        if (!goesOut(s)) return false;
        continue;
      }
      burst(w, s, f, dir);
      if (s.roll <= 0) return true;
      continue;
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
    if (s.look === BRIGHT) brightBurst(w, s, f);
    s.last = f.id;
    return s.left-- <= 0;
  }
  return false;
}

/** Every fifth card is a bright one: whoever stands close by gets some too. */
function brightBurst(w: World, s: Shot, hit: Foe): void {
  const c = w.tune.cards;
  s.left = 0;
  w.emit('bright', s.x, s.y, s.owner, 0, Math.sign(s.vx));
  for (const f of [...w.foes]) {
    const dx = f.x - s.x;
    if (f === hit || !alive(f) || Math.hypot(dx, f.y - 14 - s.y) > c.burstReach) continue;
    hitFoe(w, f, { damage: c.burst, dir: Math.sign(dx) || 1, push: 90, lift: 0, stunMs: 200, freezeMs: 30, who: s.owner, from: 'shot' });
  }
}
