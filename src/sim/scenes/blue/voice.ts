import type { World } from '../../world';
import { zonesOf } from '../kit';
import { ZONE } from '../../state';
import { BEAM, SLAM } from './plan';

/** Lines of the moon, by what it is doing. The words are in `ui/blueLines.ts`. */
export const TALK = {
  rises: [0],
  siege: [1, 2, 3, 4, 5],
  breath: [10],
  climb: [11, 12],
  surface: [14, 15, 16],
  leap: [27],
  fall: [28],
  inside: [18, 19, 20, 21],
  stand: [24],
  last: [25],
} as const;
/** What it says when something of it breaks: guns, then strings. */
export const OUCH = { guns: [6, 7, 8, 9], strings: [17, 29, 22, 23], turned: 26 } as const;

/** True while something is on its way that a player has to read. Nobody talks over that. */
export const warns = (w: World): boolean =>
  zonesOf(w, ZONE.beam).some((z) => z.t < BEAM.fires) ||
  zonesOf(w, ZONE.sky).some((z) => z.t < SLAM.down) ||
  zonesOf(w, ZONE.clash).length + zonesOf(w, ZONE.clap).length + zonesOf(w, ZONE.now).length > 0;

export const talk = (w: World, line: number): void => w.emit('moontalk', 0, 0, -1, line);

/** About every fifteen seconds, but never over a warning. `c` is when it may speak again, `n` picks the line. */
export function chat(w: World, lines: readonly number[]): void {
  const { run } = w;
  if (run.partT < run.c || warns(w)) return;
  if (run.partT > 60) talk(w, lines[Math.floor(run.partT / 800) % lines.length] ?? 0);
  run.c = run.partT + (run.partT > 60 ? 860 : 120);
}
