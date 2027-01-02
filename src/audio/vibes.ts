import type { SongName } from './songs';

/** What a moment of the game is like. The score only knows these, and each vibe has a song for every one of them. */
export type Place = 'home' | 'street' | 'roofs' | 'truck' | 'boss' | 'climb' | 'moon';

export interface Vibe {
  id: string;
  name: string;
  words: string;
  /** How loud a place is next to the others, 1 if nothing is said. Square waves sound louder than they measure, see docs/devlog.md. */
  loud?: Partial<Readonly<Record<Place, number>>>;
  /** A song for every place, the first little loops of `loops.ts`, or nothing at all. */
  songs: Readonly<Record<Place, SongName>> | 'loops' | null;
}

/** Another vibe is one more entry here, and its songs in `src/assets/music/`. The first one is the default. */
export const VIBES = [
  {
    id: 'arcade',
    name: 'Arcade',
    words: 'Two beeps, a bass, some noise',
    loud: { street: 0.72, roofs: 0.64, truck: 0.58, boss: 0.7, climb: 0.7, moon: 0.56 },
    songs: {
      home: 'noodle-night',
      street: 'bit-street',
      roofs: 'bit-roofs',
      truck: 'bit-truck',
      boss: 'bit-boss',
      climb: 'bit-climb',
      moon: 'bit-moon',
    },
  },
  {
    id: 'lofi',
    name: 'Lo-fi',
    words: 'Slow and warm, like the soup',
    songs: {
      home: 'noodle-night',
      street: 'stink-street',
      roofs: 'stink-street',
      truck: 'getaway',
      boss: 'heavy-hitter',
      climb: 'going-up',
      moon: 'blue-moon',
    },
  },
  { id: 'original', name: 'Original', words: 'The very first loops', songs: 'loops' },
  { id: 'none', name: 'Just the game', words: 'No music, only the sounds', songs: null },
] as const satisfies readonly Vibe[];

export type VibeId = (typeof VIBES)[number]['id'];
export const DEFAULT_VIBE: VibeId = VIBES[0].id;
export const vibeOf = (id: string): Vibe => VIBES.find((v) => v.id === id) ?? VIBES[0];
export const isVibe = (id: unknown): id is VibeId => VIBES.some((v) => v.id === id);

/** The song of a place in a vibe. Nothing when this vibe does not have songs. */
export const songOf = (vibe: Vibe, place: Place | null): SongName | null =>
  place && vibe.songs && vibe.songs !== 'loops' ? vibe.songs[place] : null;
/** Every song of a vibe, each one once. */
export const songsOf = (vibe: Vibe): SongName[] =>
  vibe.songs && vibe.songs !== 'loops' ? [...new Set(Object.values(vibe.songs) as SongName[])] : [];
