import { BTN } from '../input';
import { PHASE } from '../state';
import type { World } from '../world';
import { UP } from './blue/plan';
import { peace } from './peace';

/** The last scene, step by step. Fights are the ones somebody can lose, everything between them is a change to look at. */
export const STEP = {
  becomes: 0,
  wheel: 1,
  splits: 2,
  halves: 3,
  melts: 4,
  pot: 5,
  over: 6,
  rises: 7,
  siege: 8,
  breath: 9,
  climb: 10,
  leap: 11,
  surface: 12,
  fall: 13,
  inside: 14,
  deeper: 15,
  stand: 16,
  last: 17,
  dinner: 18,
} as const;
/** How long each change takes. */
export const LONG = { becomes: 330, splits: 290, melts: 270, over: 356, rises: 640, breath: 170, dinner: 850 } as const;
/** Whoever gets to the end of one of these starts there again after losing. */
export const FIGHTS: readonly number[] = [
  STEP.wheel,
  STEP.halves,
  STEP.pot,
  STEP.siege,
  STEP.climb,
  STEP.surface,
  STEP.inside,
  STEP.deeper,
  STEP.stand,
];
/** The bit in `firsts` that says this player has seen it all before and may skip it. */
export const KNOWS = 30;

/** The street of the finale: two walls, a pot between them, and a roof on each side of it. */
export const WALLS = { left: 34, right: 726 } as const;
export const POT = 380;

const CHANGE: readonly number[] = [STEP.becomes, STEP.splits, STEP.melts, STEP.over, STEP.rises, STEP.breath];
/** True while there is something to skip, for somebody who has seen it all before. */
export const canSkip = (w: World, from = w.run.part === STEP.dinner ? DOWN.lands : 24): boolean =>
  w.room.scene === 8 &&
  w.run.phase === PHASE.fight &&
  (CHANGE.includes(w.run.part) || w.run.part === STEP.dinner) &&
  !!((w.run.firsts >> KNOWS) & 1) &&
  w.run.partT > from;

/** Around the last bowl. Only Special means anything here, and it is not the usual one. */
export const atLastBowl = (w: World): boolean => w.room.scene === 8 && w.run.part === STEP.last;

/** Everybody stops and looks. Nobody can be hurt, and nobody stays on the ground. */
export function watch(w: World, long: number, from = 24): boolean {
  const { run } = w;
  peace(w);
  // only the Skip button. Whoever is still mashing from the last fight would never see the moon arrive
  if (canSkip(w, from) && w.heroes.some((h) => h.on && h.held & BTN.skip)) run.partT = Math.max(run.partT, long);
  return run.partT >= long;
}

/** The climb is a tower, the rest of the scene is a street. `top` is the highest the picture goes. */
export const SUMMIT = -1000;
/** After the last fart: light everywhere, and then the street, with everybody coming down on it. */
export const DOWN = { breaks: 20, high: 130, lands: 242, top: -640 } as const;
/** Whatever is taller than one screen: the climb, the jump, the moon and the way back. The ground of the moon is `UP` above the street. */
const inTower = (w: World): boolean =>
  w.room.scene === 8 && ((w.run.part >= STEP.climb && w.run.part <= STEP.inside) || w.run.part === STEP.dinner);
export const topOf = (w: World): number | undefined => w.room.top ?? (inTower(w) ? UP - 190 : undefined);
/** Where the street is in this part. Up on the moon it is somewhere else. */
export const baseOf = (w: World): number => (w.room.scene === 8 && w.run.part === STEP.surface ? UP : 0);
