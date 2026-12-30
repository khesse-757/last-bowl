import { FOE } from '../state';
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

/** Steps between the rattle and the visitor. Long enough to look up. */
export const RATTLE = 34;

/**
 * Lets a list of them in, one after the other, each out of a door that rattles first.
 * `run.a` is how many are in, `run.b` counts down to the next. True when all of them came and none is left.
 */
export function ambush(w: World, guests: readonly Guest[], doors: readonly Exit[], every: number): boolean {
  const { run } = w;
  // more hands, more to do: every second one comes twice for each two friends
  const list = crowded(w, guests);
  const [kind, n] = list[run.a] ?? [];
  if (kind === undefined || n === undefined) return !fighters(w).length;
  const d = doors[n] as Exit;
  if (run.b <= 0) run.b = run.a ? Math.max(RATTLE, every) : RATTLE;
  if (run.b === RATTLE) w.emit('rustle', d.x, d.y - (d.up ?? 10), -1, n);
  if (run.b > 1) {
    run.b--;
    return false;
  }
  if (fighters(w).length >= limitOf(w)) return false;
  const flies = kind === FOE.duster || kind === FOE.flies;
  spawnIn(w, kind, d.x, d.y - (d.up ?? 10), d.vx, flies ? 0.5 : d.vy);
  run.a++;
  run.b = 0;
  return false;
}

export const crowded = (w: World, guests: readonly Guest[]): Guest[] =>
  guests.flatMap((g, i) => (w.crew > 1 && i % (w.crew > 2 ? 2 : 3) === 1 ? [g, g] : [g]));

/** Which door rattles right now, or -1. */
export function rattling(w: World, guests: readonly Guest[]): number {
  const { a, b } = w.run;
  return b > 0 && b <= RATTLE ? (crowded(w, guests)[a]?.[1] ?? -1) : -1;
}
