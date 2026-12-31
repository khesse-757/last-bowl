import { FOE_SIZE, groundBelow, HERO_SIZE, heroHigh } from './body';
import { blast } from './blast';
import { alive, hitFoe, hurtHero } from './combat';
import { ACT, CAUSE, FOE, MISSILE, MODE, ZONE, type Foe, type Hero, type Missile } from './state';
import { sceneOf } from './scenes';
import { steps } from './tuning';
import type { World } from './world';
import { hitWall, wallAhead } from './zones';

interface Rule {
  gravity: number;
  /** How wide it is, half of it. */
  size: number;
  cause: number;
  /** A swing sends it back where it came from. */
  back: boolean;
  /** Comes down and goes on, this fast. */
  bounce?: number;
  /** Leaves a red ring where it is going to land. */
  ring: boolean;
}

export const MISSILES: readonly Rule[] = [
  { gravity: 0, size: 3, cause: CAUSE.pellet, back: true, ring: false },
  { gravity: 0.16, size: 6, cause: CAUSE.egg, back: true, ring: true },
  { gravity: 0.17, size: 6, cause: CAUSE.cloud, back: true, ring: true },
  { gravity: 0, size: 8, cause: CAUSE.plate, back: true, ring: false },
  { gravity: 0.11, size: 6, cause: CAUSE.sneaker, back: false, ring: true },
  { gravity: 0.12, size: 9, cause: CAUSE.bag, back: true, ring: true },
  { gravity: 0.02, size: 5, cause: CAUSE.fork, back: true, ring: false },
  { gravity: 0.15, size: 8, cause: CAUSE.junk, back: true, ring: true },
  { gravity: 0, size: 7, cause: CAUSE.roll, back: true, ring: false },
  { gravity: 0.2, size: 9, cause: CAUSE.wheel, back: true, ring: false, bounce: 5 },
  { gravity: 0.07, size: 8, cause: CAUSE.grater, back: true, ring: true },
  { gravity: 0.11, size: 10, cause: CAUSE.curd, back: true, ring: true, bounce: 4.4 },
  { gravity: 0.08, size: 12, cause: CAUSE.crumb, back: false, ring: true },
];

const damageOf = (w: World, kind: number): number =>
  [
    w.tune.bug.damage,
    w.tune.raccoon.damage,
    w.tune.cologne.sprayDamage,
    w.tune.washer.damage,
    w.tune.duster.damage,
    w.tune.crop.damage,
    w.tune.washer.fork,
    w.tune.hog.junk,
    w.tune.porta.damage,
    w.tune.moon.wheel,
    w.tune.moon.grater,
    w.tune.moon.wheel,
    w.tune.moon.wheel,
  ][kind] ?? 13;

type Thrown = Pick<Missile, 'kind' | 'x' | 'y' | 'vx' | 'vy' | 'from'>;
export function launch(w: World, m: Thrown): void {
  if (w.missiles.length >= 24) w.missiles.shift();
  w.missiles.push({ id: w.id(), t: 0, back: 0, ...m });
}

/** Throws in an arc that comes down at a place after some time. */
export function lob(w: World, kind: number, from: number, x: number, y: number, toX: number, toY: number, air: number): void {
  const { gravity } = MISSILES[kind] as Rule;
  launch(w, { kind, from, x, y, vx: (toX - x) / air, vy: (toY - y) / air - (gravity * air) / 2 });
}

/** Where it will come down, for the ring on the ground. */
export function landingOf(w: World, m: Missile): { x: number; y: number; left: number } | null {
  const rule = MISSILES[m.kind];
  if (!rule?.ring || m.back) return null;
  let { x, y, vy } = m;
  for (let n = 0; n < 160; n++) {
    vy += rule.gravity;
    const floor = groundBelow(w, x, y);
    x += m.vx;
    y += vy;
    if (vy > 0 && y >= floor) return { x, y: floor, left: n };
  }
  return null;
}

export function stepMissiles(w: World): void {
  w.missiles = w.missiles.filter((m) => {
    const rule = MISSILES[m.kind] as Rule;
    m.t = Math.min(250, m.t + 1);
    m.vy += m.back ? 0 : rule.gravity;
    const floor = groundBelow(w, m.x, m.y - 1);
    m.x += m.vx;
    m.y += m.vy;
    if (m.x < -40 || m.x > w.room.width + 40 || m.t >= 250) return false;
    const wall = wallAhead(w, m.x, m.y, rule.size, m.vx);
    if (wall && !m.back) {
      hitWall(w, wall, damageOf(w, m.kind));
      return void burst(w, m);
    }
    if (m.vy > 0 && m.y >= floor) {
      m.y = floor;
      if (rule.bounce && !m.back) {
        m.vy = -rule.bounce;
        w.emit('bounce', m.x, m.y, -1, 1);
        return !hitsHero(w, m, rule);
      }
      return void burst(w, m);
    }
    return m.back ? !hitsFoe(w, m, rule) : !hitsHero(w, m, rule);
  });
}

function hitsHero(w: World, m: Missile, rule: Rule): boolean {
  for (const [i, h] of w.heroes.entries()) {
    if (!h.on || h.act === ACT.down || h.safe > 0) continue;
    const { half } = HERO_SIZE[h.kind] ?? HERO_SIZE[3];
    if (Math.abs(h.x - m.x) > half + rule.size - 2 || m.y - rule.size > h.y || m.y + rule.size < h.y - heroHigh(w, h) + 2) continue;
    // a bottle and a bomb do their own hurting when they go off
    if (m.kind !== MISSILE.bottle && m.kind !== MISSILE.bag) hurtHero(w, i, damageOf(w, m.kind), Math.sign(m.vx) || 1, false, rule.cause);
    burst(w, m);
    return true;
  }
  return false;
}

function hitsFoe(w: World, m: Missile, rule: Rule): boolean {
  for (const f of w.foes) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    if (
      !alive(f) ||
      (f.kind >= FOE.lever && ![FOE.gun, FOE.clamp, FOE.eye, FOE.belly, FOE.blister].some((k) => k === f.kind)) ||
      Math.abs(f.x - m.x) > size.half + rule.size + 2 ||
      m.y < f.y - size.high - 8 ||
      m.y > f.y + 6
    )
      continue;
    const { damage, push, lift, stunMs } = w.tune.missiles;
    hitFoe(w, f, { damage, dir: Math.sign(m.vx) || 1, push, lift, stunMs, freezeMs: 80, shake: 2, who: m.back - 1, from: 'back' });
    burst(w, m);
    return true;
  }
  return false;
}

/** It breaks, wherever it is. */
function burst(w: World, m: Missile): void {
  w.emit('splat', m.x, m.y, m.back - 1, m.kind);
  if (m.back && m.kind !== MISSILE.bag) return;
  if (m.kind === MISSILE.pod) return sceneOf(w)?.hatched?.(w, m.x, m.y, m.from);
  if (m.kind === MISSILE.bottle)
    w.zones.push({
      id: w.id(),
      kind: ZONE.scent,
      owner: 255,
      x: m.x,
      y: groundBelow(w, m.x, m.y - 2),
      w: 46,
      h: 34,
      t: 0,
      life: steps(w.tune.cologne.puddleMs),
      hp: 1,
    });
  if (m.kind === MISSILE.bag) blast(w, m.x, m.y, w.tune.missiles.bagReach, damageOf(w, m.kind), m.back - 1, CAUSE.bag);
}

const nextTarget = (w: World, m: Missile): Foe | undefined =>
  m.kind === MISSILE.curd
    ? w.foes
        .filter((f) => alive(f) && [FOE.gun, FOE.clamp, FOE.blister].some((k) => k === f.kind) && f.y < m.y + 30)
        .sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0]
    : undefined;

/** A swing sends whatever is in front of him back at whoever threw it. Returns true if it did. */
export function batBack(w: World, i: number, h: Hero, reach: number, high: number, below = 8): boolean {
  let any = false;
  for (const m of w.missiles) {
    if (m.back || !MISSILES[m.kind]?.back) continue;
    const ahead = (m.x - h.x) * h.face;
    if (ahead < -20 || ahead > reach + 10 || m.y < h.y - high - 12 || m.y > h.y + below) continue;
    // into an open eye if there is one, or back at whoever threw it, or at the next crater if that one is gone
    const eye = m.kind === MISSILE.curd ? w.foes.find((f) => f.kind === FOE.eye && f.mode !== MODE.calm) : undefined;
    const to = eye ?? w.foes.find((f) => f.id === m.from && alive(f)) ?? nextTarget(w, m);
    const v = w.tune.missiles.speed / 60;
    const a = to ? Math.atan2(to.y - (FOE_SIZE[to.kind]?.high ?? 24) / 2 - m.y, to.x - m.x) : h.face > 0 ? 0 : Math.PI;
    Object.assign(m, { back: i + 1, t: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
    w.emit('batback', m.x, m.y, i, m.kind, h.face);
    h.freeze = Math.max(h.freeze, 3);
    any = true;
  }
  return any;
}

/** A hero's shot meets one of theirs in the air. Both are gone. */
export function shotDown(w: World, x: number, y: number): boolean {
  const m = w.missiles.find(
    (o) => !o.back && o.kind !== MISSILE.pellet && Math.hypot(o.x - x, o.y - y) < (MISSILES[o.kind]?.size ?? 5) + 8,
  );
  if (!m) return false;
  w.missiles = w.missiles.filter((o) => o !== m);
  w.emit('splat', m.x, m.y, -1, m.kind);
  return true;
}
