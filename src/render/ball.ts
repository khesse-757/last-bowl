import { blazing, SIGN } from '../sim/signatures';
import { ACT, HERO, type Hero } from '../sim/state';
import type { World } from '../sim/world';
import type { SheetInfo } from './clips';
import { heroFrame } from './pose';

export interface BallSpot {
  /** Ahead of him and above the ground, before he is turned around. */
  x: number;
  y: number;
  turn: number;
  /** On fire, in the middle of Kickstart. */
  hot: boolean;
}

/** Steps after the kick until the blazing ball leaves his boot. */
export const LEAVES = 5;

/** True while the blazing ball of Kickstart is on its trip. */
export const ablaze = (w: World, h: Hero): boolean => h.act === ACT.signature && h.t > SIGN[1].hit + LEAVES && !blazing(w, h).home;

/** Where the ball is in one drawing of SPIDER, or null for everybody else. The game and every menu ask here. */
export function ballIn(info: SheetInfo, frame: number): Omit<BallSpot, 'hot'> | null {
  if (!info.balls) return null;
  const [x = 13, y = -4, turn = 0] = info.balls[frame] ?? [];
  return { x, y, turn };
}

/** The one ball on SPIDER himself, or null while it is out in the world. There is never a second one. */
export function ballOn(w: World, h: Hero, info: SheetInfo): BallSpot | null {
  if (h.kind !== HERO.spider || !h.ammo || ablaze(w, h)) return null;
  const spot = ballIn(info, heroFrame(w, h, info));
  if (!spot) return null;
  // on the ground it rolls exactly as far as he runs
  const turn = h.grounded && Math.abs(h.vx) > 0.35 ? Math.floor((h.x * h.face) / 7) : spot.turn;
  return { ...spot, turn, hot: h.act === ACT.signature && h.t >= SIGN[1].hit && h.t <= SIGN[1].hit + LEAVES };
}

/** Which of the four ball drawings shows a turn. */
export const ballFrame = (frames: readonly number[], turn: number): number =>
  frames[((turn % frames.length) + frames.length) % frames.length] ?? 0;
