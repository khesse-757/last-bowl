import { MACHINES } from './machines';
import { loadSave, loadWaves, saveWave, storeScores } from './settings';
import { bestFor, readWaves, record, type Waves } from './waves';

/** What a machine remembers: one best for each hero alone and for every size of crew. Late Night keeps its old list of waves. */
const listOf = (id: string): Waves => (id === 'night' ? loadWaves() : readWaves(loadSave().scores?.[id]));

export const bestScore = (id: string, heroes: readonly number[]): number => bestFor(listOf(id), heroes);
/** The best there is, whoever did it. */
export const bestEver = (id: string): number => listOf(id).all;

/** Keeps a score if it is a record for this hero, or for a crew of this size. True if it is. */
export function saveScore(id: string, score: number, heroes: readonly number[]): boolean {
  const n = Math.floor(score);
  // a friend's device says which machine it was, so it has to be one of ours
  if (!(n > 0) || !heroes.length || !MACHINES.some((m) => m.id === id)) return false;
  if (id === 'night') return !!saveWave(n, heroes);
  const { waves, broke } = record(listOf(id), n, heroes);
  if (broke) storeScores(id, waves);
  return !!broke;
}
