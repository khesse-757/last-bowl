import type { World } from '../sim/world';

/** The best waves on this device: overall, for each hero alone, and for crews of two, three and four. */
export interface Waves {
  all: number;
  hero: number[];
  crew: number[];
}
const number = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const four = (v: unknown): number[] => [0, 1, 2, 3].map((i) => number(Array.isArray(v) ? v[i] : 0));

/** Whatever was stored, made safe. `old` is the one number that an earlier version kept. */
export function readWaves(stored: unknown, old: unknown = 0): Waves {
  const s = (stored && typeof stored === 'object' ? stored : {}) as Partial<Waves>;
  return { all: Math.max(number(s.all), number(old)), hero: four(s.hero), crew: four(s.crew) };
}

/** Which record this wave breaks, if any, and the list with it in. */
export function record(now: Waves, wave: number, heroes: readonly number[]): { waves: Waves; broke: 'all' | 'hero' | 'crew' | null } {
  const waves: Waves = { all: Math.max(now.all, wave), hero: [...now.hero], crew: [...now.crew] };
  const alone = heroes.length === 1;
  const list = alone ? waves.hero : waves.crew;
  const at = alone ? heroes[0]! : heroes.length - 1;
  const mine = wave > (list[at] ?? 0);
  if (mine) list[at] = wave;
  return { waves, broke: wave > now.all ? 'all' : mine ? (alone ? 'hero' : 'crew') : null };
}

export const crewOf = (w: World): number[] => w.heroes.filter((h) => h.on).map((h) => h.kind);
/** The record this crew has to beat. */
export const bestFor = (now: Waves, heroes: readonly number[]): number =>
  (heroes.length === 1 ? now.hero[heroes[0]!] : now.crew[heroes.length - 1]) ?? 0;
