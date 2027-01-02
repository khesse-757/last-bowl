import type { Hero } from '../state';
import type { World } from '../world';
import type { Goal } from './kit';

/** One thing to do. What it says about it is in `ui/lessonBoard.ts`. */
export interface Task {
  id: string;
  /** What the move is called, when it is one of his own. */
  name?: string;
  lesson: number;
  /** What works by now. Nothing is there before it was taught. */
  hands: number;
  /** Who it is about, in a drill. */
  kind?: number;
  start?(w: World, me: Hero): void;
  /** Every step until it is done. True the moment it is. */
  step(w: World, me: Hero): boolean;
  /** Where to do it. It glows there. */
  at?(w: World, me: Hero): { x: number; y: number } | null;
  /** A robot who knows nothing but this could do it. */
  goal?: Partial<Goal>;
}

export const did = (w: World, type: string, n = -1): boolean =>
  w.events.some((e) => e.type === type && e.who === 0 && (n < 0 || e.n === n));
