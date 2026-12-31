import { toward } from './body';
import { alive, hitFoe } from './combat';
import { stepPunt } from './punt';
import { aimAt } from './shots';
import { ACT, SHOT, type Foe, type Hero, type Shot } from './state';
import { pps, steps } from './tuning';
import type { World } from './world';

/** Where the ball is on its trip. Lives in the shot's `look`. */
export const TRIP = { out: 0, back: 1, rolling: 2, cannon: 3, meteor: 4 } as const;
/** Still on its way to somebody. */
export const goesOut = (s: Shot): boolean => s.look !== TRIP.back && s.look !== TRIP.rolling;

const mine = (w: World, i: number): Shot | undefined => w.shots.find((s) => s.kind === SHOT.ball && s.owner === i);

/** The ball bends: it leaves high and comes back down, and leans a little toward whoever is next. */
function curl(w: World, s: Shot): void {
  const t = w.tune.ball;
  if (s.low) return;
  s.vy += t.curl / 16;
  const next = nearestFoe(w, s, t.range);
  if (!next || s.t < 6) return;
  s.vy = toward(s.vy, Math.max(-5, Math.min(5, (aimAt(s, next) - s.y) / 8)), 0.42);
}

function nearestFoe(w: World, s: Shot, range: number): Foe | undefined {
  let best: Foe | undefined;
  let near = range;
  for (const f of w.foes) {
    const back = (f.x - s.x) * s.vx < 0;
    // off a foe it may come back, but it would rather go on. Before that it only flies forward
    const d = Math.hypot(f.x - s.x, aimAt(s, f) - s.y) * (back ? 2.8 : 1);
    if (alive(f) && f.id !== s.last && !(back && !s.last) && d < near) [best, near] = [f, d];
  }
  return best;
}

export function turnBack(s: Shot): void {
  Object.assign(s, { look: TRIP.back, t: 0, low: 0 });
}

/** One step of the ball's trip. Returns true when it is back at his feet. */
export function stepBall(w: World, s: Shot): boolean {
  const h = w.heroes[s.owner] as Hero;
  const t = w.tune.ball;
  if (s.look >= TRIP.cannon) {
    stepPunt(w, s);
    return false;
  }
  if (s.look === TRIP.out) {
    curl(w, s);
    if (s.t > steps(t.outMs)) turnBack(s);
    return false;
  }
  const [dx, dy] = [h.x - s.x, h.y - 20 - s.y];
  const here = Math.abs(dx) < 24 && Math.abs(dy) < 36 && h.act !== ACT.down;
  if (s.look === TRIP.back) {
    const d = Math.hypot(dx, dy) || 1;
    // a punted one has further to go, and it is in no hurry
    const v = pps(t.backSpeed) * (s.left ? w.tune.punt.back : 1);
    // it aims at where he was when it turned, so he has to meet it
    const grip = s.t < 14 ? 0.2 : 0.012;
    s.vx += ((dx / d) * v - s.vx) * grip;
    s.vy += ((dy / d) * v - s.vy) * grip;
    // right in somebody's face it still needs a moment to come down
    if (here && s.t > 14) {
      h.ammo = 1;
      if (s.left) h.heat = 0;
      h.reloadT = steps(t.windowMs);
      w.emit('trap', s.x, s.y, s.owner, h.heat);
      return true;
    }
    if (s.t > steps(t.missMs) * (s.left ? 2 : 1)) Object.assign(s, { look: TRIP.rolling, t: 0 });
    return false;
  }
  s.vx = toward(s.vx, Math.sign(dx) * pps(t.rollSpeed) * (Math.abs(dx) > 260 ? 2 : 1), 0.25);
  s.vy += 0.3;
  if ((here && Math.abs(dx) < 16) || s.t > 170) {
    h.ammo = 1;
    h.heat = h.reloadT = 0;
    return true;
  }
  return false;
}

/** Hits one, then flies on to the next, and after two it comes home. */
export function bounceOff(w: World, s: Shot, f: Foe, dir: number): void {
  const t = w.tune.ball;
  const h = w.heroes[s.owner] as Hero;
  const damage = t.damage * (1 + h.heat * t.perStrike);
  hitFoe(w, f, {
    damage,
    dir,
    push: t.push,
    lift: 0,
    stunMs: t.stunMs,
    freezeMs: t.freezeMs + h.heat * 10,
    who: s.owner,
    from: 'shot',
    shake: h.heat,
    // off somebody else, or curling down over the top
    above: s.last > 0 || s.vy > 2.2,
  });
  s.last = f.id;
  s.t = 0;
  s.roll--;
  const next = s.roll > 0 ? nearestFoe(w, s, t.range) : undefined;
  w.emit('bounce', s.x, s.y, s.owner, s.roll, Math.sign(s.vx));
  if (!next) {
    s.vx = -dir * 1.5;
    s.vy = -3.2;
    return turnBack(s);
  }
  const v = pps(t.speed);
  const a = Math.atan2(aimAt(s, next) - s.y, next.x - s.x);
  s.vx = Math.cos(a) * v;
  s.vy = Math.sin(a) * v - (s.low ? 0 : t.curl * 0.6);
}

/** Struck again right when it comes back: a little harder. Three times, then it starts over. */
export function strike(w: World, i: number, h: Hero, fresh: boolean): void {
  h.heat = fresh && h.reloadT > 0 && h.heat < 3 ? h.heat + 1 : 0;
  h.ammo = h.reloadT = 0;
  if (h.heat) w.emit('strike', h.x + h.face * 12, h.y - 14, i, h.heat, h.face);
}

/** The moment to strike again runs out. And if the ball ever gets lost, he finds another one. */
export function stepHeat(w: World, i: number, h: Hero): void {
  if (h.ammo) {
    if (h.reloadT > 0 && --h.reloadT === 0) h.heat = 0;
  } else if (!mine(w, i)) h.ammo = 1;
}

export const bounceFloor = (s: Shot, floor: number): void => {
  s.y = floor;
  s.vy *= -0.6;
  s.vx *= 0.96;
};
