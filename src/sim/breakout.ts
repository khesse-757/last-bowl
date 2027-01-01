import { HERO_SIZE } from './body';
import type { Hit } from './combat';
import { stuckIn } from './enemies/washer';
import { wallsOf } from './enemies/washerTricks';
import { RING } from './scenes/champ';
import { ACT, FOE, MODE, type Foe } from './state';
import type { World } from './world';

/**
 * A crew around a boss used to hold him still: every hit froze him a little, and four people hit all the time. Now he takes a pause only now and
 * then, and when it gets too much he braces, throws everybody off and jumps to where there is room. Alone nothing of this happens.
 */
export const SHOVE = { full: 100, brace: 24, air: 40, leap: 200, reach: 78 } as const;
/** How long he cannot be stopped again, and the longest stop. */
const POISE = 34;
const STOPS = 4;
/** Steps of a dizzy spell that nobody can cut short. */
const DIZZY = 80;
/** A shove only reaches somebody who is busy with ordinary things. */
const LOOSE: readonly number[] = [ACT.free, ACT.melee, ACT.support, ACT.hurt, ACT.emote];
/** What it adds to his bad mood. Divided by the crew, so four people do not set him off four times as often. */
const WORTH: Partial<Record<Hit['from'], number>> = {
  melee: 26,
  sky: 30,
  support: 24,
  punt: 30,
  blast: 20,
  signature: 40,
  shot: 9,
  back: 0,
};
/** These stand on the ground and can jump. The others fly or drive, and get away in their own way. */
const JUMPS: readonly number[] = [FOE.cheese, FOE.halfCheese, FOE.washer, FOE.champ];
const LEAVES: readonly number[] = [...JUMPS, FOE.crop, FOE.hog, FOE.coo];
const FALLS = 0.42;

/** How long this hit may stop him. */
export function stops(w: World, f: Foe, freeze: number): number {
  if (w.crew < 2 || !freeze) return freeze;
  if (f.poise > 0) return 0;
  f.poise = POISE;
  return Math.min(STOPS, freeze);
}

export function crowds(w: World, f: Foe, hit: Hit): void {
  if (w.crew < 2 || f.shove || !LEAVES.includes(f.kind)) return;
  // while he is dizzy it is your turn, so there he puts up with more
  const share = (f.mode === MODE.dazed ? 0.5 : 1) * (2 / w.crew);
  f.press = Math.min(SHOVE.full, f.press + (WORTH[hit.from] ?? 0) * share);
}

/** True while he is busy getting out. */
export function breaksOut(w: World, f: Foe): boolean {
  if (f.poise > 0) f.poise--;
  if (f.shove) return (getsOut(w, f), true);
  if (f.press > 0 && w.run.tick % 4 === 0) f.press--;
  if (f.press < SHOVE.full || (f.mode !== MODE.calm && f.mode !== MODE.dazed)) return false;
  // dizzy is the crew's turn, and they get a fair part of it
  if (f.mode === MODE.dazed && f.t < DIZZY) return false;
  // in the air he is on his way already
  if (JUMPS.includes(f.kind) && !f.grounded) return false;
  f.press = 0;
  if (f.kind === FOE.washer) f.tag -= stuckIn(f);
  Object.assign(f, { mode: MODE.calm, t: 0, shove: 1, vx: 0 });
  w.emit('brace', f.x, f.y - 40, -1, f.kind);
  return true;
}

function getsOut(w: World, f: Foe): void {
  f.shove++;
  f.t = 0;
  if (f.shove < SHOVE.brace) return;
  if (f.shove === SHOVE.brace) {
    throwsOff(w, f);
    if (!JUMPS.includes(f.kind)) return done(f);
    const to = roomFor(w, f);
    Object.assign(f, { vx: (to - f.x) / SHOVE.air, vy: (-FALLS * SHOVE.air) / 2, grounded: 0, face: Math.sign(f.x - to) || 1 });
    return;
  }
  f.vy += FALLS;
  f.x += f.vx;
  f.y += f.vy;
  if (f.shove < SHOVE.brace + SHOVE.air) return;
  // back at the height he left from, to the hair
  f.y = Math.round(f.y);
  done(f);
  w.emit('slam', f.x, f.y, -1, 2);
}

/** And on with the next idea. Whoever flies or drives is far away at once, so there the crew gets a moment to follow. */
const done = (f: Foe): void =>
  void Object.assign(f, {
    shove: 0,
    vx: 0,
    vy: 0,
    grounded: JUMPS.includes(f.kind) ? 1 : f.grounded,
    rest: JUMPS.includes(f.kind) ? Math.min(f.rest, 16) : 44,
    mode: MODE.calm,
  });

/** Everybody close by lands a few steps away. It does not hurt. */
function throwsOff(w: World, f: Foe): void {
  w.emit('getsout', f.x, f.y - 20, -1, SHOVE.reach);
  w.emit('shake', f.x, f.y, -1, 4, 0);
  w.heroes.forEach((h) => {
    const dx = h.x - f.x;
    if (
      !h.on ||
      !LOOSE.includes(h.act) ||
      Math.abs(dx) > SHOVE.reach + (HERO_SIZE[h.kind] ?? HERO_SIZE[3]).half ||
      Math.abs(h.y - f.y) > 90
    )
      return;
    Object.assign(h, { vx: (Math.sign(dx) || 1) * 5.4, vy: -3.4, grounded: 0, safe: Math.max(h.safe, 20) });
  });
}

/** Away from the wall, or else to the side with fewer people. */
function roomFor(w: World, f: Foe): number {
  const [from, to] = f.kind === FOE.champ ? [RING.from, RING.to] : wallsOf(w);
  const [lo, hi] = [from + 50, to - 50];
  const side = w.heroes.reduce((n, h) => n + (h.on ? Math.sign(h.x - f.x) : 0), 0);
  const away = f.x - lo < 110 ? 1 : hi - f.x < 110 ? -1 : -Math.sign(side) || f.face;
  return Math.max(lo, Math.min(hi, f.x + away * SHOVE.leap));
}
