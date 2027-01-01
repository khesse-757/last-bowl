import { holdsFoe } from '../fair';
import { blast } from '../blast';
import { breaksOut } from '../breakout';
import { FOE_SIZE, groundBelow, moveBody, toward } from '../body';
import { alive, FOE_KEYS, hitFoe, isBoss, spiceOf } from '../combat';
import { sceneBrain } from '../scenes';
import { CAUSE, FOE, MODE, type Foe } from '../state';
import { steps } from '../tuning';
import type { World } from '../world';
import { calmAt, hitWall, wallAhead } from '../zones';
import { bug } from './bug';
import { can, flyingCan } from './can';
import { cheese } from './cheese';
import { cologne } from './cologne';
import { crop, cropFalls } from './crop';
import { dog } from './dog';
import { duster } from './duster';
import { flies } from './flies';
import type { Brain } from './kit';
import { porta } from './porta';
import { raccoon } from './raccoon';
import { rat } from './rat';
import { sock } from './sock';
import { washer, washerDies } from './washer';

export const FOE_GRAVITY = 0.3;

const BRAINS: Readonly<Record<number, Brain>> = {
  [FOE.sock]: sock,
  [FOE.cologne]: cologne,
  [FOE.cheese]: cheese,
  [FOE.halfCheese]: cheese,
  [FOE.bug]: bug,
  [FOE.raccoon]: raccoon,
  [FOE.rat]: rat,
  [FOE.duster]: duster,
  [FOE.can]: can,
  [FOE.flies]: flies,
  [FOE.washer]: washer,
  [FOE.crop]: crop,
  [FOE.porta]: porta,
  [FOE.dog]: dog,
};
const CLIMBS: readonly number[] = [FOE.bug, FOE.raccoon, FOE.rat, FOE.can];
/** These stay up by themselves until somebody hits them. */
export const flier = (f: Foe): boolean => f.kind === FOE.duster || f.kind === FOE.flies || f.kind === FOE.crop || f.kind === FOE.coo;

/** One sock is laundry. Five socks are a problem. */
function pack(w: World, f: Foe): number {
  const near = w.foes.filter((o) => o !== f && o.kind === FOE.sock && alive(o) && Math.abs(o.x - f.x) < 130).length;
  return 1 + Math.min(4, near) * 0.09;
}

export function spawnFoe(w: World, kind: number, x: number, y: number): Foe {
  const hp = kind === FOE.dummy ? 60 : w.tune[FOE_KEYS[kind] ?? 'sock'].health;
  const f: Foe = {
    id: w.id(), kind, mode: MODE.calm, t: 0, x, y, vx: 0, vy: 0, face: -1, grounded: 1, hp, max: hp, freeze: 0, flash: 0, stun: 0,
    hits: 0, signs: 0, burn: 0, burnBy: 0, mark: 0, cling: 0, gasT: 0, rest: w.rng.int(20, 60), speed: 1, bounces: 0, tag: 0, press: 0, poise: 0, shove: 0,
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
  if (!holdsFoe(w, f)) f.t = (f.t + 1) % 52000;
  if (f.mark > 0) f.mark--;
  if (f.mode === MODE.dying) return dying(w, f);
  burn(w, f);
  if (!alive(f)) return;
  if (isBoss(f) && breaksOut(w, f)) return;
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
  if (f.kind === FOE.can && flyingCan(w, f)) return;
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
  const brain = BRAINS[f.kind] ?? sock;
  // down through whatever they stand on, when he is below
  if (!flier(f) && !isBoss(f) && f.mode === MODE.calm && f.grounded && f.t % 45 === 30 && hero.y > f.y + 30 && Math.abs(hero.x - f.x) < 90)
    if (groundBelow(w, f.x, f.y + 6) > f.y + 6) Object.assign(f, { y: f.y + 5, vy: 0.5, grounded: 0 });
  // up onto whatever he is standing on
  if (CLIMBS.includes(f.kind) && f.mode === MODE.calm && f.grounded && f.t % 55 === 0 && hero.y < f.y - 34 && Math.abs(hero.x - f.x) < 150)
    Object.assign(f, { vy: -6.5, grounded: 0 });
  brain(w, f, hero, slot, f.speed * slow * pace * (f.kind === FOE.sock ? pack(w, f) : 1));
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
  if (flier(f) && f.mode !== MODE.thrown && f.mode !== MODE.stunned) {
    f.x = Math.max(size.half, Math.min(w.room.width - size.half, f.x + f.vx));
    f.y += f.vy;
    f.grounded = 0;
    return;
  }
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
  } else if (wall && f.kind !== FOE.sock) {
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
  if (cropFalls(w, f) || washerDies(w, f)) return;
  f.vy += FOE_GRAVITY * 0.8;
  f.x += f.vx;
  f.y += f.vy;
  // a helicopter goes down on somebody
  if (f.kind === FOE.duster && f.t > 4) {
    const under = groundBelow(w, f.x, f.y - 2);
    const met = w.foes.some((o) => o !== f && alive(o) && o.kind < FOE.lever && Math.abs(o.x - f.x) < 20 && Math.abs(o.y - f.y) < 34);
    if (f.y < under && !met && f.t < 80) return;
    w.foes = w.foes.filter((o) => o !== f);
    return blast(w, f.x, Math.min(under, f.y) - 8, 44, w.tune.duster.damage * 0.6, -1, CAUSE.blast);
  }
  if (f.t < steps(260)) return;
  w.foes = w.foes.filter((o) => o !== f);
  w.emit('poof', f.x, f.y - 10, -1, f.kind);
}
