import { atLastBowl } from './scenes/finale';
import { FOE_SIZE } from './body';
import { alive, hitFoe } from './combat';
import { bigOneSoon, inLink, joinLink, linkCount } from './links';
import { flyRoad, mountUp, onRoad, OPEN_ROAD, ROAD, roadAt, startsRoad } from './openRoad';
import { isFull } from './special';
import { becomeGod } from './thunder';
import { ACT, HERO, MODE, SHOT, ZONE, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/**
 * When things happen in each signature, in steps: the big moment and the end. The drawings in `tools/sprites/*_sign.py`
 * follow the same clock.
 */
export const SIGN = [
  { hit: 96, last: 138 },
  { hit: 84, last: 146 },
  { hit: 66, last: 118 },
  { hit: 96, last: 136 },
] as const;
/** COACH taps the ground here. Then half a second of nothing at all. */
export const HUSH = 66;

export const signOf = (kind: number) => SIGN[kind] ?? SIGN[3];
/** The clock of the one he is doing right now. INK has two. */
export const clockOf = (h: Hero): { hit: number; last: number } => (onRoad(h) ? ROAD : signOf(h.kind));

const FROM: readonly number[] = [ACT.free, ACT.melee, ACT.emote, ACT.feast, ACT.ledge, ACT.ride];

/** The Special button does nothing at all until the meter is full. */
export function trySignature(w: World, i: number): boolean {
  const h = w.heroes[i] as Hero;
  // around the last bowl it is all of them together, see last.ts
  if (atLastBowl(w)) return false;
  if (!h.specialBuf || !isFull(h) || !FROM.includes(h.act)) return false;
  const road = startsRoad(h);
  Object.assign(h, {
    special: 0,
    specialBuf: 0,
    act: ACT.signature,
    t: 0,
    combo: 0,
    comboT: 0,
    shootT: 0,
    charge: 0,
    vx: 0,
    crouch: 0,
    shieldT: 0,
  });
  if (road) mountUp(h);
  // wherever his ball was, he has it now
  if (h.kind === HERO.spider) {
    w.shots = w.shots.filter((s) => s.kind !== SHOT.ball || s.owner !== i);
    Object.assign(h, { ammo: 1, heat: 0, reloadT: 0 });
  }
  for (const f of w.foes) {
    f.signs &= ~(1 << i);
    if (f.cling === i + 1) Object.assign(f, { cling: 0, mode: MODE.stunned, stun: 40, vy: -3, vx: -h.face * 2 });
  }
  w.emit('sign', h.x, h.y - 24, i, road ? OPEN_ROAD : h.kind, h.face);
  joinLink(w, i);
  return true;
}

export function stepSignature(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  const { last } = clockOf(h);
  h.safe = Math.max(h.safe, 8);
  h.vx = 0;
  // started in the air: down first, then the show. Only INK has one for up there
  if (!onRoad(h) && h.t <= 1 && !h.grounded) {
    h.t = 0;
    h.vy = Math.max(h.vy, 7);
    return;
  }
  if (onRoad(h)) openRoad(w, i, h);
  else if (h.kind === HERO.jarl) thunderclap(w, i, h);
  else if (h.kind === HERO.spider) kickstart(w, i, h);
  else if (h.kind === HERO.ink) fullSend(w, i, h);
  else silent(w, i, h);
  if (h.t < last) return;
  // everybody is in: hold still, something bigger is coming
  if (bigOneSoon(w) && inLink(w, i)) h.t = last;
  else Object.assign(h, { act: ACT.free, t: 0, combo: 0, safe: 40 });
}

/** Hits everyone between two distances ahead of him, once each. Behind him is negative. */
function strike(w: World, i: number, h: Hero, from: number, to: number, stunMs = 900): void {
  const s = w.tune.sign;
  const damage = (s.damage[h.kind] ?? s.damage[0]) * (1 + s.perLink * (linkCount(w, i) - 1));
  for (const f of w.foes) {
    const { half } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const ahead = (f.x - h.x) * h.face;
    if (f.signs & (1 << i) || !alive(f) || ahead < from - half || ahead > to + half) continue;
    f.signs |= 1 << i;
    const dir = Math.sign(f.x - h.x) || h.face;
    hitFoe(w, f, { damage, dir, push: s.push, lift: s.lift, stunMs, freezeMs: s.freezeMs, who: i, from: 'signature' });
  }
}

/** The one step everything was leading up to. */
function finish(w: World, i: number, h: Hero, x = h.x): void {
  const reach = w.tune.sign.reach;
  w.emit('finish', x, h.y, i, onRoad(h) ? OPEN_ROAD : h.kind, h.face);
  w.emit('shake', x, h.y, i, w.tune.sign.shake + linkCount(w, i) - 1, h.face);
  for (const at of [-reach / 2, 0, reach / 2]) w.fog.punch(h.x + at, h.y - 40, reach / 2, 1);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.scent || Math.abs(z.x - h.x) > reach);
}

/** JARL rebuilds the hammer into an axe, calls the lightning, leaps, and the lane splits away from him. Then he grows. */
function thunderclap(w: World, i: number, h: Hero): void {
  const { hit } = SIGN[0];
  if (h.t >= 76 && h.t < hit) h.vx = h.face * 2.6;
  if (h.t === hit) {
    finish(w, i, h, h.x + h.face * 34);
    becomeGod(w, i, h);
  }
  // one way only, the way he faces, and right across the screen
  if (h.t >= hit) strike(w, i, h, -14, Math.min(w.tune.sign.line, 60 + (h.t - hit) * 34));
}

/** SPIDER's ball flies to the end of the lane, comes back, and goes a little further than it started. */
function kickstart(w: World, i: number, h: Hero): void {
  const { hit } = SIGN[1];
  const { reach } = w.tune.sign;
  if (h.t >= 50 && h.t < hit) h.vx = h.face * 1.5;
  if (h.t === hit) finish(w, i, h, h.x + h.face * 20);
  if (h.t < hit) return;
  const ball = blazing(w, h);
  if (ball.back) strike(w, i, h, ball.ahead - 20, reach);
  else if (ball.ahead >= 0 && !ball.home) strike(w, i, h, -20, ball.ahead + 10);
}

/** How far it overshoots on its way home. */
const BEHIND = 90;

/** Where the blazing ball is, ahead of SPIDER. The renderer asks too. */
export function blazing(w: World, h: Hero): { ahead: number; back: boolean; home: boolean } {
  const { reach } = w.tune.sign;
  const flown = Math.max(0, h.t - SIGN[1].hit - 5) * 17;
  if (flown < reach) return { ahead: flown, back: false, home: false };
  const ahead = reach * 2 - flown;
  // past him, round, and under his foot again
  if (ahead > -BEHIND) return { ahead, back: true, home: false };
  const last = -BEHIND * 2 - ahead;
  return { ahead: Math.min(12, last), back: false, home: last >= 12 };
}

/** INK sprints, plants his feet, breathes, and lets go of everything at once. */
function fullSend(w: World, i: number, h: Hero): void {
  const { hit } = SIGN[2];
  if (h.t < 38) h.vx = h.face * 4.2 * Math.min(1, h.t / 8);
  if (h.t === hit) finish(w, i, h, h.x + h.face * 26);
  if (h.t >= hit) {
    const r = Math.min(w.tune.sign.reach, 30 + (h.t - hit) * 14);
    strike(w, i, h, -r * 0.5, r);
  }
}

/** INK's motorbike catches him in the air, comes down like a hammer, leaves through everybody, and is back from the other side. */
function openRoad(w: World, i: number, h: Hero): void {
  if (!flyRoad(h)) return;
  const { reach } = w.tune.sign;
  if (h.t === ROAD.hit) finish(w, i, h);
  if (h.t === ROAD.goes || h.t === ROAD.turns) w.emit('vroom', h.x, h.y, i, 0, h.face);
  const ahead = roadAt(h.t) + 30;
  if (h.t < ROAD.turns) strike(w, i, h, -60, Math.max(60, Math.min(reach, ahead)));
  else if (h.t <= ROAD.home) strike(w, i, h, -reach, ahead);
}

/** COACH taps the ground once. Nothing happens. Then it does. */
function silent(w: World, i: number, h: Hero): void {
  if (h.t === HUSH) w.emit('hush', h.x, h.y, i, h.kind, h.face);
  if (h.t !== SIGN[3].hit) return;
  finish(w, i, h);
  strike(w, i, h, -w.tune.sign.reach, w.tune.sign.reach, 1700);
  for (const f of w.foes) if (alive(f)) f.mark = Math.max(f.mark, steps(w.tune.whistle.lastMs));
}
