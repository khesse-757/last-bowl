import { ENDING, knowsWay } from '../game/settings';
import { STEP } from '../sim/scenes/finale';
import { ROOFS_PART } from '../sim/scenes/rooftops';
import { PART } from '../sim/scenes/block';
import { FOE, HERO } from '../sim/state';
import type { World } from '../sim/world';
import type { StinkPage } from './stinkPages';

const { jarl, spider, ink, coach } = HERO;

/** The regulars, and what is left of the sky. Their pictures are the real fights with a robot at the buttons, wound forward by `skip` steps. */
export const BOSSES: readonly StinkPage[] = [
  {
    kind: FOE.coo,
    line: 'She only wanted to sleep where it is warm.',
    watch: 'Low, she sweeps the roof. High, she drops things.',
    beat: 'Duck or jump. When she sees stars, everybody on her.',
    great: [jarl, spider],
    scene: 4,
    part: ROOFS_PART.fight,
    watching: { hero: spider, foe: FOE.coo, gap: 0, look: 40, last: 240, wide: 1.4, at: { scene: 4, part: ROOFS_PART.fight, seed: 2, skip: 1370 } },
    beating: { hero: jarl, foe: FOE.coo, gap: 0, look: 40, last: 240, wide: 1.4, at: { scene: 4, part: ROOFS_PART.fight, seed: 1, skip: 150 } },
  },
  {
    kind: FOE.hog,
    line: 'Delivers for the shop. Thinks you stole his truck.',
    watch: 'Lance up: duck. Lance down: jump.',
    beat: 'Smash his boxes back at him, or hit him up close.',
    great: [jarl, coach],
    scene: 5,
    part: 2,
    watching: { hero: coach, foe: FOE.hog, gap: 0, look: 40, last: 240, wide: 1.4, at: { scene: 5, part: 2, seed: 1, skip: 2390 } },
    beating: { hero: jarl, foe: FOE.hog, gap: 0, look: 40, last: 240, wide: 1.4, at: { scene: 5, part: 2, seed: 1, skip: 2010 } },
  },
  {
    kind: FOE.champ,
    line: 'Nine titles. No bite since the bowl went missing.',
    watch: 'He winks, then he blows. He runs, then he hugs.',
    beat: 'Let him run into the ropes. Dizzy is your turn.',
    great: [ink, jarl],
    scene: 6,
    part: PART.match,
    watching: { hero: coach, foe: FOE.champ, gap: 0, look: 30, last: 240, wide: 1.4, at: { scene: 6, part: PART.match, seed: 5, skip: 670 } },
    beating: { hero: ink, foe: FOE.champ, gap: 0, look: 30, last: 240, wide: 1.4, at: { scene: 6, part: PART.match, seed: 1, skip: 630 } },
  },
  {
    kind: FOE.moon,
    line: 'Every Wednesday it watched from the window.',
    watch: 'A thin red line. It stops, and then it burns.',
    beat: 'Send its beam back. Dizzy eye? Everything you have.',
    great: [jarl, spider, ink, coach],
    scene: 8,
    part: STEP.siege,
    watching: { hero: spider, foe: FOE.gun, gap: 0, look: 40, last: 240, wide: 1.8, at: { scene: 8, part: STEP.siege, seed: 2, skip: 830 } },
    beating: { hero: coach, foe: FOE.gun, gap: 0, look: 40, last: 240, wide: 1.8, at: { scene: 8, part: STEP.siege, seed: 1, skip: 30 } },
  },
]; // prettier-ignore

/** Behind the scenes and the ending in the save. */
const MET = 24;
/** The bosses you are looking at right now, by the number of their page. -1 for nobody. */
export const facing = (w: World): number =>
  BOSSES.findIndex((b) => b.scene === w.room.scene && w.foes.some((f) => f.kind === (b.kind === FOE.moon ? FOE.gun : b.kind)));
export const metAs = (n: number): number => MET + n;
/** A boss page opens after you have met him. Whoever has been further than that has met him, too. */
export const hasMet = (kind: number): boolean => {
  const n = BOSSES.findIndex((b) => b.kind === kind);
  return n < 0 || knowsWay(metAs(n)) || knowsWay(ENDING) || (BOSSES[n]!.scene! < 8 && knowsWay(BOSSES[n]!.scene! + 1));
};
