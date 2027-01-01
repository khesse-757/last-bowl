import { alive, isBoss } from '../sim/combat';
import { PART } from '../sim/scenes/block';
import { WRONG } from '../sim/scenes/booth';
import { DOWN, STEP } from '../sim/scenes/finale';
import { ROOFS_PART } from '../sim/scenes/rooftops';
import { CHAPTERS, FRESH, RUSH, SCHOOL, STORM } from '../sim/scenes/rooms';
import { ACT, PHASE } from '../sim/state';
import type { World } from '../sim/world';
import type { Place } from './vibes';

/** What this moment should sound like. Which song that is, the vibe says: `vibes.ts`. */
export interface Cue {
  place: Place | null;
  /** How loud each layer is, 0 to 1. A song of one file has one. */
  layers: readonly number[];
  /** It comes in slowly. */
  soft?: boolean;
  /** How the last song goes when nothing comes after it. `dead` is now, `sag` is a tape somebody switched off. */
  leave?: 'beat' | 'dead' | 'sag';
}

const ONE = [1] as const;
export const HOME: Cue = { place: 'home', layers: ONE };
const STREET: Cue = { place: 'street', layers: ONE };
export const ROOFS: Cue = { place: 'roofs', layers: ONE };
const CHASE: Cue = { place: 'truck', layers: ONE };
const BOSS: Cue = { place: 'boss', layers: ONE };
const DEAD: Cue = { place: null, layers: [], leave: 'dead' };
const SAG: Cue = { place: null, layers: [], leave: 'sag' };
const REST: Cue = { place: null, layers: [], leave: 'beat' };
const DINNER: Cue = { ...HOME, soft: true };
const moon = (n: number): Cue => ({ place: 'moon', layers: [0, 1, 2, 3].map((i) => (i < n ? 1 : 0)) });
const MOON = [moon(0), moon(1), moon(2), moon(3), moon(4)] as const;

/** The second layer of the climb: silent when the Stink is this far below the last one, all there when it is this close. */
export const NEAR = { far: 270, close: 80 } as const;
export function danger(w: World): number {
  if (w.run.part > 2) return 0;
  const low = Math.max(...w.heroes.filter((h) => h.on && h.act !== ACT.down).map((h) => h.y), -9999);
  if (low === -9999) return 1;
  const share = (NEAR.far - (w.run.a - low)) / (NEAR.far - NEAR.close);
  return Math.round(Math.max(0, Math.min(1, share)) * 20) / 20;
}

const bossHere = (w: World): boolean => w.foes.some((f) => isBoss(f) && alive(f));

/** Scene 8, step by step. Between the last cheese and the moon everybody thinks it is over, so nothing plays. */
function finale({ run }: World): Cue {
  const { part, partT, a } = run;
  if (part < STEP.over) return BOSS;
  if (part === STEP.over) return REST;
  if (part === STEP.rises) return MOON[1];
  if (part < STEP.climb) return MOON[2];
  if (part < STEP.deeper) return MOON[3];
  if (part < STEP.last) return MOON[4];
  // four people around a bowl: only the heartbeat, and then somebody breathes in
  if (part === STEP.last) return a ? DEAD : MOON[1];
  return partT < DOWN.lands ? REST : DINNER;
}

/** The song of this moment. It only looks at the world, so a restart and a skip need nothing of their own. */
export function scoreOf(w: World): Cue {
  const { scene } = w.room;
  const { part, partT, phase } = w.run;
  if (phase === PHASE.over) return SAG;
  if (!scene) return w.room.name === 'kitchen' ? HOME : w.room.practice ? ROOFS : bossHere(w) ? BOSS : STREET;
  if (scene === 1) return part > 1 ? STREET : part === 1 && partT >= WRONG.grabs ? DEAD : HOME;
  if (scene === 2) return bossHere(w) ? BOSS : STREET;
  if (scene === 3) return bossHere(w) ? BOSS : { place: 'climb', layers: [1, danger(w)] };
  // she is announced when she lands, and the song comes with her
  if (scene === 4) return part === ROOFS_PART.fight || (part === ROOFS_PART.comes && partT >= 150) ? BOSS : ROOFS;
  if (scene === 5 || scene === STORM) return CHASE;
  if (scene === 6) return part === PART.match ? BOSS : STREET;
  if (scene === 7) return HOME;
  if (scene === 8) return finale(w);
  if (scene === FRESH || scene === RUSH) return ROOFS;
  if (scene === SCHOOL) return HOME;
  return STREET;
}

const CHANGES: readonly number[] = [STEP.becomes, STEP.splits, STEP.melts, STEP.breath];
/** Cutscenes are told without music. Only the moon and the last dinner bring their own, because there it is the story. */
export const isTold = (w: World): boolean => {
  const { scene } = w.room;
  if (!scene) return false;
  if (w.run.phase === PHASE.done) return true;
  return w.run.phase === PHASE.fight && ((scene === 1 && w.run.part < 2) || (scene === 8 && CHANGES.includes(w.run.part)));
};

/** What each scene needs, in order. */
const NEEDS: Readonly<Record<number, readonly Place[]>> = {
  1: ['home', 'street'],
  2: ['street', 'boss'],
  3: ['climb', 'boss'],
  4: ['roofs', 'boss'],
  5: ['truck'],
  6: ['street', 'boss'],
  7: ['home'],
  8: ['boss', 'moon', 'home'],
  [STORM]: ['truck', 'home'],
  [FRESH]: ['roofs', 'home'],
  [RUSH]: ['roofs', 'home'],
};
export const firstOf = (scene: number): Place => NEEDS[scene]?.[0] ?? 'home';

/** The next song somebody will hear after this one, so it can be fetched while there is time. */
export function comesNext(w: World, now: Place | null): Place | null {
  const { scene } = w.room;
  if (!scene) return w.room.practice || now === 'boss' ? null : 'boss';
  const list = NEEDS[scene] ?? [];
  // in a silence it is the song that ends it, and that one has to be right there
  if (!now) return w.run.phase === PHASE.over ? null : scene === 8 && w.run.part > STEP.rises ? 'home' : (list[1] ?? null);
  const rest = list[list.indexOf(now) + 1];
  if (rest) return rest;
  if (scene > 8) return null;
  return CHAPTERS.some((c) => c.to === scene) ? 'home' : firstOf(scene + 1);
}

/** For the jukebox: everywhere there is music, and what it is like there. The tests hold it against the real thing. */
export const PLACES: readonly (readonly [where: string, place: Place | null, layers: string])[] = [
  ['Title, menus, results', 'home', ''],
  ['The Back Room', 'home', ''],
  ['1 The booth: dinner, until the bowl is stolen', 'home', ''],
  ['1 The booth: the theft', null, 'it stops dead'],
  ['1 The booth: the fight', 'street', ''],
  ['2 The kitchen', 'street', ''],
  ['2 The Dishwasher', 'boss', ''],
  ['3 The fire escape', 'climb', '1, and 2 with the Stink'],
  ['3 The Crop Duster', 'boss', ''],
  ['4 The rooftops', 'roofs', ''],
  ['4 Big Coo', 'boss', ''],
  ['5 The truck, the bikers, the Road Hog', 'truck', ''],
  ['6 The three machines', 'street', ''],
  ['6 The Champ', 'boss', ''],
  ['7 The stoop', 'home', ''],
  ['8 The Old Cheese, all shapes', 'boss', ''],
  ['8 "It is over"', null, 'quiet'],
  ['8 The moon arrives', 'moon', '1'],
  ['8 The siege', 'moon', '1 and 2'],
  ['8 The climb, the moon, inside', 'moon', '1 to 3'],
  ['8 Two strings are cut, the last stand', 'moon', 'all four'],
  ['8 Around the last bowl', 'moon', '1, then silence'],
  ['8 Dinner', 'home', 'softly'],
  ['Sock Storm', 'truck', ''],
  ['Clear the Air', 'roofs', ''],
  ['Late Night', 'street', ''],
  ['The Rooftop', 'roofs', ''],
  ['Late Night: bosses', 'boss', ''],
  ['No bowls left', null, 'it sags like a tape'],
];
