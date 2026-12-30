import { flier } from '../enemies';
import type { Foe } from '../state';
import type { World } from '../world';
import { limitOf, fighters, spawnIn } from './kit';

/** Somewhere they come out of. The drawing stands at x and y, whoever comes out starts a little above it. */
export interface Exit {
  look: 'window' | 'hole' | 'front' | 'vent' | 'freezer' | 'hatch' | 'sink' | 'shelf' | 'bin' | 'flat' | 'balcony';
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How far above the drawing's foot they appear. */
  up?: number;
}
/** Who comes, and out of which door of the scene. */
export type Guest = readonly [kind: number, door: number];
/** Two to four of them who arrive together, each from a place of his own. */
export type Party = readonly Guest[];

/** Steps between the rattle and the visitors. Long enough to look up. */
export const RATTLE = 34;
/** With this many left standing the next party does not wait any longer. */
const LONELY = 1;

/**
 * Lets the parties in, one after the other. All doors of a party rattle at once, and everybody comes out at once.
 * `run.a` is how many parties are in, `run.b` counts down to the next. True when all of them came and none is left.
 */
export function ambush(w: World, parties: readonly Party[], doors: readonly Exit[], every: number): boolean {
  const { run } = w;
  const party = partyOf(w, parties, doors);
  const here = fighters(w).length;
  if (!party) return !here;
  if (run.b <= 0) run.b = run.a ? Math.max(RATTLE, every) : RATTLE;
  if (run.b > RATTLE && here <= LONELY) run.b = RATTLE;
  if (run.b === RATTLE) {
    // nobody knocks before there is room for all of them
    if (here && here + party.length > limitOf(w)) return false;
    for (const [, n] of party) w.emit('rustle', doors[n]!.x, doors[n]!.y - (doors[n]!.up ?? 10), -1, n);
  }
  if (run.b-- > 1) return false;
  party.forEach(([kind, n], i) => {
    const d = doors[n] as Exit;
    const flies = flier({ kind } as Foe);
    // two through one door do not land on each other
    const late = party.slice(0, i).filter(([, o]) => o === n).length;
    spawnIn(w, kind, d.x, d.y - (d.up ?? 10), d.vx * (1 + late * 0.7), flies ? 0.5 : d.vy - late * 0.8);
  });
  run.a++;
  return false;
}

/** The next party. More friends, more visitors: one more for two people, three more for three, five for four, and never from the same side. */
export function partyOf(w: World, parties: readonly Party[], doors: readonly Exit[]): Guest[] | undefined {
  const party = parties[w.run.a];
  if (!party) return undefined;
  const all = [...party];
  const more = [0, 0, 1, 3, 5][w.crew] ?? 0;
  for (let k = 0; k < more; k++) {
    const [kind, door] = party[k % party.length] as Guest;
    const used = all.map(([, n]) => n);
    // a door nobody uses yet, close to the ones that are open anyway
    const near = Math.abs;
    const spots = [...new Set(parties.flat().map(([, n]) => n))].filter((n) => !used.includes(n));
    const free = spots.sort((a, b) => near(doors[a]!.x - doors[door]!.x) - near(doors[b]!.x - doors[door]!.x))[0];
    all.push([kind, free ?? door]);
  }
  return all;
}

/** Which doors rattle right now. */
export function rattling(w: World, parties: readonly Party[], doors: readonly Exit[]): number[] {
  const { b } = w.run;
  return b > 0 && b < RATTLE ? (partyOf(w, parties, doors) ?? []).map(([, n]) => n) : [];
}
