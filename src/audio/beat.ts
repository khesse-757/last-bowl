import type { Song } from './songs';

/** Seconds. How far ahead of the clock something has to be planned to be on time. */
export const AHEAD = 0.06;
/** A song somebody comes back to within this many seconds goes on where it was. */
export const REMEMBERS = 60;
/** Two changes closer together than this: only the last one counts. */
export const SETTLES = 2;

export const beatOf = (song: Pick<Song, 'bpm'>): number => 60 / song.bpm;

/** Where in the loop a song is, in seconds after `loopStart`, if it started at `at` from `from`. */
export function placeAt(song: Song, at: number, from: number, now: number): number {
  const long = song.loopEnd - song.loopStart;
  return (((from + Math.max(0, now - at)) % long) + long) % long;
}

/** The first beat that is still far enough away to plan for. Never more than one beat from there. */
export function nextBeat(song: Song, at: number, now: number): number {
  const beat = beatOf(song);
  if (now + AHEAD <= at) return at;
  return at + Math.ceil((now + AHEAD - at) / beat - 1e-6) * beat;
}

/** The beat at or before a place in the loop, so a song always comes in on one. */
export function onBeat(song: Song, place: number): number {
  const beat = beatOf(song);
  const n = Math.floor(place / beat + 1e-3);
  return (n % (song.bars * 4)) * beat;
}
