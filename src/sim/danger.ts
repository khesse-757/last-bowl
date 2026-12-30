import { FOE, MODE, type Foe } from './state';

/** One language for danger, everywhere. Red: do not touch. Open: gold stars and a tongue, hit me now. */
export const MOOD = { calm: 0, danger: 1, open: 2 } as const;

const HOT: readonly number[] = [MODE.warn, MODE.act, MODE.warnSlam, MODE.slam];

export function moodOf(f: Foe): number {
  if (f.kind >= FOE.lever || f.kind === FOE.dummy) return MOOD.calm;
  if (f.mode === MODE.dazed) return MOOD.open;
  // a flying can is on its way to somebody else
  // flies sting whenever they touch you, and a lit can is a lit can however it flies
  if (f.kind === FOE.flies && f.mode !== MODE.stunned && f.mode !== MODE.dying) return MOOD.danger;
  if (f.kind === FOE.can && f.tag) return MOOD.danger;
  return HOT.includes(f.mode) ? MOOD.danger : MOOD.calm;
}
