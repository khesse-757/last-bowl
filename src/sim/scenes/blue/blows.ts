import type { World } from '../../world';
import { STEP } from '../finale';
import { gunsOf } from './guns';
import { clampsOf } from './inside';

/** How many of its eight things are broken: four guns, then four strings. The light, the music and its mood follow this number. */
export function blows(w: World): number {
  const { part } = w.run;
  if (w.room.scene !== 8 || part <= STEP.siege) return part === STEP.siege ? 4 - gunsOf(w).length : 0;
  if (part < STEP.inside) return 4;
  return part <= STEP.deeper ? 8 - clampsOf(w).length : 8;
}
