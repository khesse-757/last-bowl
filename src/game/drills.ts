import { FOE } from '../sim/state';
import { loadSave, storeDrills } from './settings';

/** Seconds for gold and for silver. Whoever finishes has bronze. */
const PAR: Readonly<Record<number, readonly [gold: number, silver: number]>> = {
  [FOE.sock]: [8, 14], [FOE.cologne]: [12, 20], [FOE.bug]: [12, 20], [FOE.raccoon]: [12, 20], [FOE.rat]: [25, 45],
  [FOE.duster]: [20, 40], [FOE.can]: [12, 22], [FOE.flies]: [12, 20], [FOE.washer]: [60, 90], [FOE.crop]: [30, 50],
  [FOE.cheese]: [45, 75], [FOE.porta]: [10, 18], [FOE.dog]: [10, 18],
}; // prettier-ignore

export const drillMedal = (kind: number, steps: number): number => {
  const [gold, silver] = PAR[kind] ?? [20, 40];
  return steps <= 0 ? 0 : steps <= gold * 60 ? 3 : steps <= silver * 60 ? 2 : 1;
};
/** The best time in steps, or 0. */
export function bestDrill(kind: number): number {
  const n = loadSave().drills?.[kind];
  return typeof n === 'number' && n > 0 && n < 1e6 ? Math.floor(n) : 0;
}
/** True if nobody here was ever faster. */
export function saveDrill(kind: number, steps: number): boolean {
  const best = bestDrill(kind);
  if (steps <= 0 || (best && steps >= best)) return false;
  storeDrills(kind, Math.floor(steps));
  return true;
}
export const secondsText = (steps: number): string => `${(steps / 60).toFixed(1)} s`;
