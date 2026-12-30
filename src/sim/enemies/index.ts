import { FOE_SIZE, moveBody, toward } from '../body';
import { alive, FOE_KEYS, hitFoe, isBoss, spiceOf } from '../combat';
import { sceneBrain } from '../scenes';
import { FOE, MODE, type Foe, type Hero } from '../state';
import { steps } from '../tuning';
import type { World } from '../world';
import { calmAt, hitWall, wallAhead } from '../zones';
import { cheese } from './cheese';
import { cologne } from './cologne';
import { sock } from './sock';

export const FOE_GRAVITY = 0.3;

export function spawnFoe(w: World, kind: number, x: number, y: number): Foe {
  const hp = kind === FOE.dummy ? 60 : w.tune[FOE_KEYS[kind] ?? 'sock'].health;
  const f: Foe = {
    id: w.id(), kind, mode: MODE.calm, t: 0, x, y, vx: 0, vy: 0, face: -1, grounded: 1, hp, max: hp, freeze: 0, flash: 0, stun: 0,
    hits: 0, signs: 0, burn: 0, burnBy: 0, mark: 0, cling: 0, gasT: 0, rest: w.rng.int(20, 60), speed: 1, bounces: 0, tag: 0,
  }; // prettier-ignore
  w.foes.push(f);
  return f;
}

export function stepFoe(w: World, f: Foe): void {
  if (f.flash > 0) f.flash--;
  if (f.freeze > 0) {
    f.freeze--;
    return;
  }
  f.t = (f.t + 1) % 52000;
  if (f.mark > 0) f.mark--;
  if (f.mode === MODE.dying) return dying(w, f);
  burn(w, f);
  if (!alive(f)) return;
  if (w.room.scene && sceneBrain(w, f)) {
    if (f.kind === FOE.topping) physics(w, f);
    return;
  }
  if (f.kind >= FOE.lever) return;
  if (f.kind === FOE.dummy) {
    if (f.stun > 0) f.stun--;
    else f.hp = Math.min(f.max, f.hp + 0.5);
    return;
  }
  if (f.mode === MODE.thrown || f.mode === MODE.stunned) recover(f);
  else think(w, f);
  if (f.mode !== MODE.cling) physics(w, f);
}

function think(w: World, f: Foe): void {
  const slot = w.nearestHero(f.x, f.y);
  const hero = w.heroes[slot];
  if (!hero) {
    f.vx = toward(f.vx, 0, 0.1);
    if (f.mode === MODE.warn || f.mode === MODE.warnSlam) f.mode = MODE.calm;
    return;
  }
  const slow = calmAt(w, f.x, f.y);
  const { pace } = spiceOf(w);
  if (f.rest > 0 && (slow === 1 || w.run.tick % 2) && (pace >= 1 || w.run.tick % 6)) f.rest--;
  if (pace > 1 && f.rest > 0 && w.run.tick % 4 === 0) f.rest--;
  const brain: (w: World, f: Foe, hero: Hero, slot: number, pace: number) => void = isBoss(f)
    ? cheese
    : f.kind === FOE.cologne
      ? cologne
      : sock;
  brain(w, f, hero, slot, f.speed * slow * pace);
}

function recover(f: Foe): void {
  if (f.stun > 0) f.stun--;
  if (f.grounded) f.vx = toward(f.vx, 0, 0.12);
  if (f.stun <= 0 && f.grounded) {
    f.mode = MODE.calm;
    f.t = 0;
    f.rest = Math.max(f.rest, 14);
  }
}

function physics(w: World, f: Foe): void {
  const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
  f.vy += FOE_GRAVITY;
  const speed = moveBody(w, f, size.half, false);
  if (speed > 2 && f.mode === MODE.thrown && f.bounces > 0) {
    f.bounces--;
    f.vy = -speed * 0.45;
    f.grounded = 0;
    w.emit('land', f.x, f.y, -1, speed);
  }
  // a sock that hops into a wall bounces off, a cologne has to push its way through
  const wall = !isBoss(f) && f.mode !== MODE.thrown ? wallAhead(w, f.x, f.y, size.half, f.vx) : undefined;
  if (wall && f.kind === FOE.sock && Math.abs(f.vx) > 0.4) {
    hitWall(w, wall, w.tune.wall.bump);
    f.vx *= -0.5;
  } else if (wall && f.kind === FOE.cologne) {
    f.x -= f.vx;
    f.vx = 0;
    if (f.t % 30 === 0) hitWall(w, wall, w.tune.wall.bump);
  }
  // nobody stands inside anybody
  for (const o of w.foes) {
    if (
      o === f ||
      o.kind === FOE.dummy ||
      o.kind >= FOE.lever ||
      f.kind >= FOE.lever ||
      !f.grounded ||
      !o.grounded ||
      isBoss(o) ||
      isBoss(f) ||
      !alive(o)
    )
      continue;
    const dx = f.x - o.x;
    if (Math.abs(dx) < size.half + 7 && Math.abs(f.y - o.y) < 12) f.x += (Math.sign(dx) || (f.id > o.id ? 1 : -1)) * 0.3;
  }
}

function burn(w: World, f: Foe): void {
  if (f.burn <= 0) return;
  f.burn--;
  if (f.burn % 24) return;
  const stacks = Math.max(1, w.heroes[f.burnBy]?.chili ?? 1);
  hitFoe(w, f, { damage: w.tune.toppings.burnDamage * stacks, dir: 0, push: 0, lift: 0, stunMs: 0, who: f.burnBy, from: 'burn' });
}

function dying(w: World, f: Foe): void {
  f.vy += FOE_GRAVITY * 0.8;
  f.x += f.vx;
  f.y += f.vy;
  if (f.t < steps(260)) return;
  w.foes = w.foes.filter((o) => o !== f);
  w.emit('poof', f.x, f.y - 10, -1, f.kind);
}
