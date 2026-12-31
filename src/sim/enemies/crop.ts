import { groundBelow, toward } from '../body';
import { blast } from '../blast';
import { hitFoe, hurtHero, type Hit } from '../combat';
import { reachOf } from '../ledge';
import { launch } from '../missiles';
import { spawnFoe } from './index';
import { ACT, CAUSE, FOE, MISSILE, MODE, type Foe, type Hero } from '../state';
import { pps, steps } from '../tuning';
import type { World } from '../world';
import { go, warned, type Brain } from './kit';

/** What it does, in this order. `tag` counts, `bounces` holds the current one. */
const PLAN = [0, 1, 2, 1] as const;
const [STRAFE, DIVE, BLOW] = [0, 1, 2] as const;
const HIGH = 122;
/** Steps before the end of the warning when it stops following you. */
const LOCK = 24;

/**
 * The Crop Duster: a line of garbage bags, a dive, and a rotor in your face.
 * The dive always leaves its engine open. `cling` is the hero hanging from the skids.
 */
export const crop: Brain = (w, f, hero, _slot, pace) => {
  const t = w.tune.crop;
  const floor = groundBelow(w, f.x, f.y);
  const level = Math.max((w.room.top ?? 0) + 60, groundBelow(w, hero.x, hero.y) - HIGH);
  if (skids(w, f)) return;
  if (f.mode === MODE.dazed) {
    // on its belly, engine open, steam everywhere
    f.vx = toward(f.vx, 0, 0.12);
    f.vy = f.y < floor - 6 ? 1.6 : 0;
    if (f.t > steps(t.openMs)) done(f, steps(t.restMs));
    return;
  }
  if (f.mode === MODE.warn || f.mode === MODE.warnSlam) {
    const all = steps(t.warnMs);
    f.vy = toward(f.vy, Math.max(-2, Math.min(2, (goal(f, level, floor) - f.y) / 12)), 0.3);
    f.vx = toward(f.vx, f.bounces === DIVE && f.t < all - LOCK ? Math.max(-3, Math.min(3, (hero.x - f.x) / 10)) : 0, 0.3);
    if (!warned(f, t.warnMs, pace)) return;
    if (f.bounces === DIVE) {
      Object.assign(f, { vx: 0, vy: 7.5 });
      return go(f, MODE.slam);
    }
    f.vx = f.bounces === STRAFE ? f.face * pps(t.speed) * 1.7 : 0;
    return go(f, MODE.act);
  }
  if (f.mode === MODE.slam) return dive(w, f, floor);
  if (f.mode === MODE.act) return f.bounces === STRAFE ? strafe(w, f, level) : blow(w, f, hero, floor);
  // off to one side of him, high up, and then the next idea
  const side = f.tag % 2 ? -1 : 1;
  const x = Math.max(70, Math.min(w.room.width - 70, hero.x + side * 150));
  f.vx = toward(f.vx, Math.max(-1, Math.min(1, (x - f.x) / 30)) * pps(t.speed) * pace, 0.1);
  f.vy = toward(f.vy, Math.max(-2.2, Math.min(2.2, (level + Math.sin(f.t * 0.06) * 5 - f.y) / 14)), 0.16);
  f.face = Math.sign(hero.x - f.x) || f.face;
  if (f.rest > 0 || Math.abs(f.y - level) > 26) return;
  f.bounces = PLAN[f.tag % PLAN.length] ?? DIVE;
  f.tag = (f.tag + 1) % 200;
  go(f, f.bounces === DIVE ? MODE.warnSlam : MODE.warn);
  w.emit('warn', f.x, f.y - 40);
  w.emit('windup', f.x, f.y, -1, f.kind);
};

const goal = (f: Foe, level: number, floor: number): number => (f.bounces === BLOW ? floor - 26 : f.bounces === DIVE ? level - 14 : level);

function done(f: Foe, rest: number): void {
  go(f, MODE.calm);
  f.rest = rest;
}

function strafe(w: World, f: Foe, level: number): void {
  f.vy = toward(f.vy, (level - f.y) / 20, 0.1);
  // three or four people on one roof can look after more than one line of them
  const many = w.crew > 2;
  if (f.t % (many ? 14 : 21) === 5) {
    launch(w, { kind: MISSILE.bag, from: f.id, x: f.x, y: f.y + 4, vx: f.vx * 0.2, vy: 0.8 });
    w.emit('letgo', f.x, f.y);
  }
  if (many && f.t === 40 && w.foes.filter((o) => o.kind === FOE.duster).length < w.crew - 2) {
    const o = spawnFoe(w, FOE.duster, f.x, f.y - 20);
    Object.assign(o, { vy: -1, grounded: 0, face: -f.face });
    w.emit('door', o.x, o.y, -1, o.kind, o.face);
  }
  const edge = f.face > 0 ? f.x > w.room.width - 50 : f.x < 50;
  if (f.t > 112 || edge) done(f, steps(w.tune.crop.restMs));
}

function dive(w: World, f: Foe, floor: number): void {
  w.heroes.forEach((h, i) => {
    if (h.on && Math.abs(h.x - f.x) < 48 && h.y > f.y - 30 && h.y - 40 < f.y + 6)
      hurtHero(w, i, w.tune.crop.dive, Math.sign(h.x - f.x) || 1, false, f.kind);
  });
  if (f.y < floor - 8) return;
  Object.assign(f, { y: floor - 6, vy: 0 });
  go(f, MODE.dazed);
  w.emit('slam', f.x, floor, -1, 3);
  w.emit('crash', f.x, floor - 10);
}

/** Low and loud. The closer you are, the harder it pushes. */
function blow(w: World, f: Foe, hero: Hero, floor: number): void {
  // it holds its height, or it would sink right through the roof
  f.vy = toward(f.vy, Math.max(-2, Math.min(2, (floor - 26 - f.y) / 12)), 0.4);
  f.vx = toward(f.vx, Math.sign(hero.x - f.x) * 0.7, 0.05);
  f.face = Math.sign(hero.x - f.x) || f.face;
  for (const h of w.heroes) {
    const d = Math.abs(h.x - f.x);
    if (!h.on || h.act === ACT.down || h.act === ACT.ledge || d > 230 || h.y < f.y - 70) continue;
    // ducking keeps you on your feet
    h.x += (Math.sign(h.x - f.x) || 1) * (h.crouch ? 0.35 : 2.1 - d * 0.006);
    h.x = Math.max(12, Math.min(w.room.width - 12, h.x));
  }
  w.heroes.forEach((h, i) => {
    if (h.on && Math.abs(h.x - f.x) < 40 && Math.abs(h.y - 20 - f.y) < 26)
      hurtHero(w, i, w.tune.crop.damage, Math.sign(h.x - f.x) || 1, false, f.kind);
  });
  if (f.t % 46 === 20) {
    for (const s of w.crew > 2 ? [1, -1] : [1])
      launch(w, { kind: MISSILE.bag, from: f.id, x: f.x + f.face * s * 30, y: f.y - 18, vx: f.face * s * 2.1, vy: -2.6 });
    w.emit('letgo', f.x, f.y);
  }
  if (f.t > 150) done(f, steps(w.tune.crop.restMs));
}

/** Jump into the skids and hold on: it cannot carry you, and it goes down with its engine open. */
function skids(w: World, f: Foe): boolean {
  if (f.cling) {
    const h = w.heroes[f.cling - 1];
    if (!h || h.act !== ACT.ledge || h.combo) {
      f.cling = 0;
      return false;
    }
    f.vx = toward(f.vx, 0, 0.05);
    f.vy = toward(f.vy, 0.9, 0.05);
    f.mode = MODE.calm;
    Object.assign(h, { x: f.x + f.vx - h.face * 6, y: f.y + f.vy + reachOf(h), ledgeY: f.y });
    if (f.t % 12 === 0) hitFoe(w, f, { damage: 5, dir: 0, push: 0, lift: 0, stunMs: 0, who: f.cling - 1, from: 'support' });
    if (h.y < groundBelow(w, h.x, h.y - 4) - 2) return true;
    Object.assign(h, { act: ACT.free, t: 0, grabT: 40, safe: 50 });
    f.cling = 0;
    go(f, MODE.dazed);
    w.emit('crash', f.x, f.y);
    return true;
  }
  if (f.mode === MODE.dazed || f.mode === MODE.slam) return false;
  const i = w.heroes.findIndex(
    (h) =>
      h.on &&
      h.act === ACT.free &&
      !h.grounded &&
      !h.grabT &&
      !h.drop &&
      Math.abs(h.vy) < 5 &&
      Math.abs(h.x - f.x) < 40 &&
      Math.abs(h.y - reachOf(h) - f.y) < 9,
  );
  const h = w.heroes[i];
  if (!h) return false;
  Object.assign(h, { act: ACT.ledge, t: 0, combo: 0, crouch: 0, vx: 0, vy: 0, airUsed: 0, ledgeY: f.y, face: f.face, jumpBuf: 0 });
  Object.assign(f, { cling: i + 1, t: 0 });
  w.emit('grab', f.x, f.y, i, 1, h.face);
  return true;
}

/** Hard from the outside. Its own garbage, a hit from above and an open engine are the way in. */
export const cropSoak = (f: Foe, hit: Hit): number =>
  hit.from === 'back'
    ? 2.2
    : f.mode === MODE.dazed || hit.above || hit.from === 'sky' || hit.from === 'punt' || hit.from === 'blast'
      ? 1
      : 0.35;

/** Round and round, trailing smoke, and then the part worth watching. True while it is still falling. */
export function cropFalls(w: World, f: Foe): boolean {
  if (f.kind !== FOE.crop) return false;
  const floor = groundBelow(w, f.x, f.y - 2);
  f.x = Math.max(40, Math.min(w.room.width - 40, f.x + Math.cos(f.t * 0.16) * 3.2));
  f.y = f.t < 50 ? f.y - 0.5 : Math.min(floor - 4, f.y + (f.t - 50) * 0.09);
  if (f.t % 7 === 0) f.face *= -1;
  if (f.t % 11 === 0) w.emit('splat', f.x - 20 + ((f.t * 7) % 40), f.y - 18, -1, MISSILE.sneaker);
  if (f.t < 50 || f.y < floor - 5) return true;
  w.foes = w.foes.filter((o) => o !== f);
  blast(w, f.x, f.y - 20, 90, 0, -1, CAUSE.blast);
  for (const s of [-46, 46]) w.emit('kaboom', f.x + s, f.y - 8, -1, 50);
  w.emit('bosscrash', f.x, f.y, -1, f.kind);
  return true;
}
