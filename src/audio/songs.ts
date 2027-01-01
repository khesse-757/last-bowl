import arcade from '../assets/music/arcade.json';
import songs from '../assets/music/songs.json';

const data = { ...songs, ...arcade };
export type SongName = keyof typeof data;

export interface Song {
  files: readonly string[];
  bpm: number;
  bars: number;
  /** Seconds. Between these two it goes round without a seam. */
  loopStart: number;
  loopEnd: number;
}
export const SONGS: Readonly<Record<SongName, Song>> = data;
export const SONG_NAMES = Object.keys(SONGS) as SongName[];

const urls = import.meta.glob<string>('../assets/music/*.mp3', { eager: true, query: '?url', import: 'default' });

/** A song that takes longer than this is asked for again. */
const PATIENCE = 45_000;

/** One song unpacked is about 20 MB, the moon four times that. So only what plays, what played last and what comes next is kept. */
export class Shelf {
  private readonly ready = new Map<SongName, AudioBuffer[]>();
  private readonly coming = new Map<SongName, Promise<void>>();
  /** Songs that would not come, and when to ask again. */
  private readonly failed = new Map<SongName, number>();

  constructor(private readonly context: BaseAudioContext) {}

  get(name: SongName): AudioBuffer[] | null {
    return this.ready.get(name) ?? null;
  }

  /** Asks for a song. It may be asked again every step. */
  fetch(name: SongName): Promise<void> {
    const now = performance.now();
    const known = this.coming.get(name);
    if (known) return known;
    if (this.ready.has(name) || (this.failed.get(name) ?? 0) > now) return Promise.resolve();
    const all = this.load(name)
      .then((buffers) => void this.ready.set(name, buffers))
      // no connection is no reason to stop playing. Ask again in a while
      .catch(() => void this.failed.set(name, performance.now() + 5000))
      .finally(() => this.coming.delete(name));
    this.coming.set(name, all);
    return all;
  }

  private async load(name: SongName): Promise<AudioBuffer[]> {
    const bytes = await Promise.all(
      SONGS[name].files.map(async (file) => {
        const answer = await fetch(urls[`../assets/music/${file}.mp3`] ?? '', { signal: AbortSignal.timeout?.(PATIENCE) });
        if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
        return answer.arrayBuffer();
      }),
    );
    // one after the other: four at once is a lot to ask of a phone in the middle of a fight
    const out: AudioBuffer[] = [];
    for (const b of bytes) out.push(await this.context.decodeAudioData(b));
    return out;
  }

  /** Everything else goes. */
  keep(names: readonly (SongName | null | undefined)[]): void {
    for (const name of this.ready.keys()) if (!names.includes(name)) this.ready.delete(name);
  }
}
