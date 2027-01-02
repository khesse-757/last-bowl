import { DEFAULT_VIBE, isVibe, type VibeId } from '../audio/vibes';
import { readWaves, record, type Waves } from './waves';

export interface Settings {
  buttonSize: number;
  leftHanded: boolean;
  shake: number;
  reduceFlash: boolean;
  /** The switch above all three sliders. */
  sound: boolean;
  /** Which music, see audio/vibes.ts. */
  vibe: VibeId;
  music: number;
  effects: number;
  farts: number;
  /** Which keyboard layout, see input/layouts.ts. */
  keys: number;
  /** How hard it hits back, see SPICE. */
  spice: number;
  /** Shots bend to the nearest one in front of you. */
  aimHelp: boolean;
  /** The time of this level and of the whole story, all the time. */
  clock: boolean;
  /** Phones: the menus lie on their side like the game. If not, they turn with the phone. */
  sideways: boolean;
}

export const DEFAULTS: Settings = {
  buttonSize: 1,
  leftHanded: false,
  shake: 1,
  reduceFlash: false,
  sound: true,
  vibe: DEFAULT_VIBE,
  music: 0.6,
  effects: 0.8,
  farts: 1,
  keys: 0,
  spice: 1,
  aimHelp: true,
  clock: true,
  sideways: true,
};
const KEY = 'lastbowl.save.v1';

interface Save {
  settings?: Partial<Settings>;
  /** From before there was a list. */
  bestWave?: number;
  waves?: Partial<Waves>;
  /** The gas boost has been introduced. */
  knowsBoost?: boolean;
  /** One bit for every scene somebody has walked to. */
  ways?: number;
  /** The scene the story is in, 0 before the first and after the last. */
  at?: number;
  /** The story that is being played: steps per level. */
  run?: unknown;
  /** Best times by crew size. */
  times?: Record<string, unknown>;
  /** Best scores by machine. */
  scores?: Record<string, unknown>;
  /** Diplomas, one bit for each hero. */
  school?: number;
  /** Belts, one bit for each hero. */
  belts?: number;
  /** Best times in the drills, in steps. */
  drills?: Record<string, unknown>;
}

/** Private windows and full disks can refuse storage, so every touch of it is guarded. */
export function loadSave(): Save {
  try {
    const save: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return save && typeof save === 'object' ? (save as Save) : {};
  } catch {
    return {};
  }
}

function store(change: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadSave(), ...change }));
  } catch {
    // playing on without a save is fine
  }
}

/** The first time, the way to a scene is part of the story. After that there is a Skip button. */
/** Getting to the last scene is one thing, seeing how it ends is another. */
export const ENDING = 20;
export const knowsWay = (scene: number): boolean => !!((loadSave().ways ?? 0) & (1 << scene));
export const learnWay = (scene: number): void => (knowsWay(scene) ? undefined : store({ ways: (loadSave().ways ?? 0) | (1 << scene) }));

/** Where the story goes on, 0 for the beginning. Older saves only know where somebody has been. */
export function storyAt(): number {
  const { at, ways = 0 } = loadSave();
  if (typeof at === 'number') return at >= 1 && at <= 8 ? Math.floor(at) : 0;
  if (ways & (1 << ENDING)) return 0;
  return [8, 7, 6, 5, 4, 3, 2].find((n) => ways & (1 << n)) ?? 0;
}
export const storeRun = (run: number[] | undefined): void => store({ run });
export const storeTimes = (crew: number, list: number[]): void => store({ times: { ...loadSave().times, [crew]: list } });
export const storeScores = (id: string, list: Waves): void => store({ scores: { ...loadSave().scores, [id]: list } });
/** Who passed the noodle school, one bit for each hero. */
export const diplomas = (): number => loadSave().school ?? 0;
export const saveDiploma = (hero: number): void => store({ school: diplomas() | (1 << hero) });
/** Who can do what only he can do. */
export const belts = (): number => loadSave().belts ?? 0;
export const saveBelt = (hero: number): void => store({ belts: belts() | (1 << hero) });
export const storeDrills = (kind: number, steps: number): void => store({ drills: { ...loadSave().drills, [kind]: steps } });
export const saveStoryAt = (at: number): void => (loadSave().at === at ? undefined : store({ at }));

export function loadSettings(): Settings {
  const out = { ...DEFAULTS };
  const saved: Partial<Settings> & { original?: unknown } = loadSave().settings ?? {};
  for (const key of Object.keys(out) as (keyof Settings)[])
    if (typeof saved[key] === typeof out[key]) Object.assign(out, { [key]: saved[key] });
  // before there were vibes there was one switch. Who had the first loops keeps them
  if (!isVibe(saved.vibe)) out.vibe = saved.original === true ? 'original' : DEFAULT_VIBE;
  return out;
}

export const saveSettings = (settings: Settings): void => store({ settings });
export const saveKnowsBoost = (): void => store({ knowsBoost: true });
export function loadWaves(): Waves {
  const { waves, bestWave } = loadSave();
  return readWaves(waves, bestWave);
}
/** Keeps a wave if it is a record. Says which one it broke. */
export function saveWave(wave: number, heroes: readonly number[]): 'all' | 'hero' | 'crew' | null {
  if (!wave) return null;
  const { waves, broke } = record(loadWaves(), wave, heroes);
  if (broke) store({ waves });
  return broke;
}
