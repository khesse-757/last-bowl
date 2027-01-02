import type { World } from '../sim/world';
import type { ResultParts } from '../ui/results';
import type { Times } from './clock';
import { medalFor, type Machine } from './machines';

/** What goes on the screen after a game, and over the wire to everybody who played it. */
export type Results = Pick<ResultParts, 'title' | 'small' | 'big' | 'crew' | 'medal'> & { machine?: string; score?: number; times?: Times };

/** What a machine says about the game that just ended. */
export function scored(m: Machine, w: World): Omit<Results, 'crew'> {
  const score = m.score(w);
  return { title: m.title, small: m.after(w), big: m.says(score), medal: medalFor(m, score), machine: m.id, score };
}
