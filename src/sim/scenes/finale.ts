import { BTN } from '../input';
import { ACT, PHASE, ZONE } from '../state';
import type { World } from '../world';

/** The last scene, step by step. Fights are the ones somebody can lose, everything between them is a change to look at. */
export const STEP = {
  becomes: 0,
  wheel: 1,
  splits: 2,
  halves: 3,
  melts: 4,
  pot: 5,
  over: 6,
  sky: 7,
  falls: 8,
  street: 9,
  breath: 10,
  climb: 11,
  last: 12,
  dinner: 13,
} as const;
/** How long each change takes. */
export const LONG = { becomes: 330, splits: 250, melts: 270, over: 556, falls: 110, breath: 170, dinner: 420 } as const;
/** Whoever gets to the end of one of these starts there again after losing. */
export const FIGHTS: readonly number[] = [STEP.wheel, STEP.halves, STEP.pot, STEP.sky, STEP.street, STEP.climb];
/** The bit in `firsts` that says this player has seen it all before and may tap through it. */
export const KNOWS = 30;

/** The street of the finale: two walls, a pot between them, and a roof on each side of it. */
export const WALLS = { left: 34, right: 726 } as const;
export const POT = 380;
/** The size of a moon. */
export const ROUND = 62;

/** Everybody stops and looks. Nobody can be hurt, and nobody stays on the ground. */
export function watch(w: World, long: number): boolean {
  const { run } = w;
  w.missiles = [];
  w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
  for (const h of w.heroes) {
    if (!h.on) continue;
    h.safe = Math.max(h.safe, 4);
    if (h.act === ACT.down || h.act === ACT.hurt) Object.assign(h, { act: ACT.getUp, t: 0, hp: Math.max(h.hp, 40) });
  }
  const tap = (run.firsts >> KNOWS) & 1 && run.partT > 24 && w.heroes.some((h) => h.on && h.held & (BTN.jump | BTN.smash | BTN.shoot));
  if (tap) run.partT = Math.max(run.partT, long);
  return run.partT >= long;
}

/** The climb is a tower, the rest of the scene is a street. `top` is the highest the picture goes. */
export const SUMMIT = -500;
const inTower = (w: World): boolean =>
  w.room.scene === 8 && w.run.phase !== PHASE.done && (w.run.part === STEP.climb || w.run.part === STEP.last);
export const topOf = (w: World): number | undefined => w.room.top ?? (inTower(w) ? SUMMIT - 190 : undefined);
