import { FLOOR } from '../../sim/rooms';
import { slabsOf, turnAt } from '../../sim/scenes/blue/flights';
import { BOWL, GRAB, LEAP, SHAFT, UP } from '../../sim/scenes/blue/plan';
import { STEP, SUMMIT } from '../../sim/scenes/finale';
import type { World } from '../../sim/world';
import type { Flat } from '../blocks/flat';
import type { ClipOf, Put } from '../cast';
import { frameAt } from '../clips';
import { behind, moonNear, share } from './moon';
import { topGround } from './top';

const ease = (u: number): number => u * u * (3 - 2 * u);
const [INK, WAX, LIP] = [0x120b2b, 0x3a1a12, 0xffcf6a] as const;
const GROUND = UP + FLOOR;

/** How far the world has turned over, in radians. The crew stays the right way up, because they are the ones who jump. */
export const turned = (w: World): number => (w.room.scene === 8 && w.run.part === STEP.leap ? turnAt(w.run.partT) : 0);

/** The sky of the last roof is the ground of the next part. Until it has turned over, both are there. */
export function overLeap(w: World, put: Put, clip: ClipOf, left: number, width: number, lift: number, turn: (a: number) => void): void {
  const { partT: t } = w.run;
  // where the ground of the moon will be, seen upside down
  const lands = 2 * lift + 270 - GROUND;
  const u = ease(share(t, LEAP.jumps, LEAP.turned));
  const comes = share(t, LEAP.turns + 14, LEAP.turned - 16);
  if (comes < 1) moonNear(w, put, clip, (SUMMIT - 46) * (1 - u) + lands * u - 104);
  if (!comes) return;
  turn(turned(w) - Math.PI);
  topGround(w, (name, frame, x, y, more, back) => put(name, frame, x, y, { ...more, alpha: comes }, back), clip, left, width);
  turn(turned(w));
}

export function slabsPut(w: World, put: Put, clip: ClipOf): void {
  for (const z of slabsOf(w)) behind(put)('streetpiece', clip('streetpiece', `p${z.hp % 3}`).frames[0] ?? 0, z.x, z.y);
}

/** Down through the eye. Dark at first, then gold, and the walls go by. */
export function shaft(front: Put, clip: ClipOf, lift: number): void {
  const put = behind(front);
  const end = -8;
  if (lift > end) return;
  for (let k = 0; k < 26; k++) {
    // the far side moves half as fast
    const y = GROUND + 260 + k * 118 + (lift - GROUND) * 0.5;
    if (y < lift - 40 || y > lift + 310 || y > end - 30) continue;
    put('shaftback', clip('shaftback', `b${k % 3}`).frames[0] ?? 0, SHAFT.x + Math.sin(k * 2.7) * 84, y);
  }
  // piece by piece from the ceiling of the room up to the dark under the eye
  for (let y = end - 256; y > GROUND + 60; y -= 256) {
    if (y > lift + 270 || y < lift - 256) continue;
    for (const s of [-1, 1] as const) put('shaftwall', 0, SHAFT.x + s * SHAFT.half, y, { face: -s });
  }
}

/** What is behind the tunnel. */
export function shaftDeep(to: Flat, w: World, left: number, width: number, lift: number): void {
  const { part } = w.run;
  if (part !== STEP.fall && part !== STEP.inside) return;
  const from = Math.max(lift - 10, part === STEP.fall ? GROUND + 90 : -9999);
  if (from < 0) to.box(left - 4, from, width + 8, Math.min(lift + 290, 0) - from, WAX);
}

/** Thin lines that say how fast this is, and the dark right behind an eye. */
export function rush(to: Flat, w: World, left: number, width: number, lift: number): void {
  const { part, partT: t, tick } = w.run;
  if (part === STEP.fall || (part === STEP.inside && lift < -12)) {
    // the edge of the hole in the ceiling
    for (const s of [-1, 1]) to.box(s < 0 ? left - 4 : SHAFT.x + SHAFT.half - 4, -4, s < 0 ? SHAFT.x - SHAFT.half - left + 8 : left + width - SHAFT.x - SHAFT.half + 8, 5, LIP); // prettier-ignore
    for (let k = 0; k < 14; k++) to.box(left - 4, GROUND + 60 + k * 26, width + 8, 26, INK, k < 5 ? 1 : 1 - (k - 4) / 10);
  }
  const fast =
    part === STEP.leap
      ? share(t, LEAP.jumps, LEAP.jumps + 12) * (1 - share(t, LEAP.turned - 6, LEAP.long))
      : part === STEP.fall
        ? share(t, 30, 60)
        : part === STEP.inside
          ? share(-lift, 20, 200)
          : 0;
  if (!fast) return;
  const dir = part === STEP.leap && t < (LEAP.turns + LEAP.turned) / 2 ? 1 : -1;
  for (let i = 0; i < 16; i++) {
    const run = (tick * (13 + (i % 4) * 3) + i * 97) % 380;
    const y = dir > 0 ? run - 60 : 320 - run;
    const x = left + ((i * 151) % width);
    if (Math.abs(x - left - width / 2) > 26) to.box(x, lift + y, 1, 26 + (i % 3) * 16, part === STEP.leap ? 0xb4dcff : LIP, 0.34 * fast);
  }
}

/** The arm of the Stink, all the way up to wherever it comes from. */
export function arm(put: Put, clip: ClipOf, tick: number, x: number, y: number): void {
  if (y > 90) put('stinkgrip', frameAt(clip('stinkgrip', 'sleeve'), tick), x, y - 112);
  put('stinkgrip', frameAt(clip('stinkgrip', 'loop'), tick), x, y);
}

/** The last string: dinner drops right into your hands, and somebody is faster. True while it is on its way. */
export function grabbing(w: World, put: Put, clip: ClipOf, back: (x: number, y: number, grip: number) => void): boolean {
  const { part, partT: t, tick } = w.run;
  if (part !== STEP.stand || t > GRAB.back) return false;
  const low = FLOOR - 58;
  if (t < GRAB.caught) {
    const swing = Math.sin(tick * 0.2) * 5 * (1 - share(t, 0, GRAB.drops));
    const u = share(t, GRAB.drops, GRAB.caught);
    const y = BOWL.y + (low - BOWL.y) * u * u;
    arm(put, clip, tick, BOWL.x, low - 6 - (1 - share(t, GRAB.caught - 13, GRAB.caught) ** 2) * 260);
    put('soup', frameAt(clip('soup', 'loop'), tick), BOWL.x + swing, y + 12);
    return true;
  }
  const u = ease(share(t, GRAB.caught + 14, GRAB.back));
  back(BOWL.x + (t < GRAB.caught + 14 ? Math.sin(t * 2) * 2 : 0), low + (BOWL.y - low) * u, 0);
  return true;
}
/** The lights die with the last string, and come back red and gold. */
export const grabDark = (w: World): number =>
  w.run.part === STEP.stand ? 0.62 * share(w.run.partT, 0, GRAB.dark) * (1 - share(w.run.partT, GRAB.caught, GRAB.back)) : 0;

/** Out of the moon and down with everything that was in it. */
export function comesDown(w: World, front: Put, clip: ClipOf, left: number, width: number, lift: number, stops: number): void {
  const put = behind(front);
  const { partT: t } = w.run;
  for (let i = 0; i < 30; i++) {
    // it rains fondue, and then it stops
    const u = t * (2.4 + (i % 5) * 0.4) + i * 71;
    if (t < stops || (t < stops + 90 && u % 330 > (t - stops) * 4))
      put('cheesedrop', frameAt(clip('cheesedrop', 'loop'), t + i), left + ((i * 97) % width), lift + (u % 330) - 30);
  }
  for (let i = 0; i < 12; i++) {
    const u = (t * (3.4 + (i % 3)) + i * 131) % 700;
    if (t < stops - 120 && t > 16)
      put(
        'maskshard',
        frameAt(clip('maskshard', 'loop'), t + i * 5),
        left + ((i * 173) % width),
        lift + 300 - u * (t < 130 ? -1 : 1) - (t < 130 ? 400 : 0),
      );
  }
}
