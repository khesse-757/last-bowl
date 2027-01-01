import { AHEAD, beatOf, nextBeat, onBeat, placeAt, REMEMBERS, SETTLES } from './beat';
import type { Cue } from './score';
import { SONGS, type Shelf, type Song, type SongName } from './songs';

/** A cue, once the vibe has said which song it is. */
export type Want = Omit<Cue, 'place'> & { song: SongName | null; loud?: number };

/** A song that plays: one source for each layer, all started at the same moment and never touched again. */
interface Playing {
  name: SongName;
  song: Song;
  sources: AudioBufferSourceNode[];
  layers: GainNode[];
  levels: number[];
  /** Since when a layer is asked for a level it is not at, and which. */
  asked: { level: number; since: number }[];
  /** One for coming in, one for going out, so the two never argue about the same knob. */
  in: GainNode;
  out: GainNode;
  /** When it started, by the audio clock, and how far into the loop. */
  at: number;
  from: number;
}

export interface Change {
  time: number;
  song: SongName | null;
  layers: string;
  how: string;
}

/** How long a layer takes to come and go: most of the way after one second, all of it after two. */
const SWELL = 0.45;
const SOFT = 4;
const SAGS = 1.7;

/** Plays one song at a time. Everything is planned on the audio clock, so a slow frame can not be heard. */
export class Player {
  private now: Playing | null = null;
  /** What plays until the change that is planned has happened. */
  private last: Playing | null = null;
  private changed = -99;
  private readonly places = new Map<SongName, { place: number; at: number; always: boolean }>();
  private readonly leaving: { p: Playing; until: number }[] = [];
  /** The newest changes, for the log. */
  readonly log: Change[] = [];

  constructor(
    private readonly context: BaseAudioContext,
    private readonly to: AudioNode,
    private readonly shelf: Shelf,
  ) {}

  get song(): SongName | null {
    return this.now?.name ?? null;
  }
  get levels(): readonly number[] {
    return this.now?.levels ?? [];
  }
  /** Seconds into the loop. */
  get place(): number {
    return this.now ? placeAt(this.now.song, this.now.at, this.now.from, this.context.currentTime) : 0;
  }

  /** Told every step what should play. Most of the time that is what already does. */
  want(cue: Want): void {
    const time = this.context.currentTime;
    this.tidy(time);
    if (this.now?.name === cue.song) return this.swell(cue.layers, time);
    // nothing plays, and nothing should. Or the last one is still on its way out
    if (!this.now && (!cue.song || time < this.changed)) return;
    // the last change has not happened yet, so it never will
    if (this.now && this.last && time < this.now.at - 0.01) this.undo(time);
    if (this.now?.name === cue.song) return this.swell(cue.layers, time);
    if (cue.leave === 'dead' || cue.leave === 'sag') return this.stop(cue.leave, time);
    // no connection yet: the old song goes on until the new one is here
    const buffers = cue.song && this.shelf.get(cue.song);
    if (cue.song && !buffers) return void this.shelf.fetch(cue.song);
    if (this.now && time < this.changed + SETTLES) return;
    const at = this.now ? nextBeat(this.now.song, this.now.at, time) : time + AHEAD;
    const old = this.now;
    if (old) this.fade(old, at, beatOf(old.song));
    this.last = old;
    this.changed = at;
    this.now = cue.song && buffers ? this.start(cue.song, buffers, cue, at) : null;
    this.note(at, cue, old ? 'on the beat' : cue.soft ? 'softly' : 'from silence');
  }

  /** Somebody asked for another song himself, so he does not wait for the last change to settle. */
  hurry(): void {
    this.changed = Math.min(this.changed, this.context.currentTime - SETTLES);
  }

  /** Only for the jukebox and for measuring: starts the song that plays again, this many bars before the end of its loop. */
  skipTo(bars: number): void {
    const p = this.now;
    const buffers = p && this.shelf.get(p.name);
    if (!p || !buffers) return;
    const time = this.context.currentTime;
    this.stop('dead', time);
    this.places.set(p.name, { place: (p.song.bars - bars) * 4 * beatOf(p.song), at: time, always: true });
    this.want({ song: p.name, layers: p.levels });
  }

  /** Silence at once, or a tape that runs down. */
  private stop(how: 'dead' | 'sag', time: number): void {
    const p = this.now;
    if (!p) return;
    this.remember(p, time, how === 'sag');
    const long = how === 'dead' ? 0.02 : SAGS;
    p.out.gain.setValueAtTime(1, time);
    if (how === 'sag') {
      p.out.gain.setValueAtTime(1, time + long * 0.45);
      for (const s of p.sources) {
        s.playbackRate.setValueAtTime(1, time);
        s.playbackRate.linearRampToValueAtTime(0.7, time + long * 0.35);
        s.playbackRate.linearRampToValueAtTime(0.08, time + long);
      }
    }
    p.out.gain.linearRampToValueAtTime(0, time + long);
    this.leaving.push({ p, until: time + long });
    this.now = this.last = null;
    this.changed = -99;
    this.note(time, { song: null, layers: [] }, how);
  }

  private start(name: SongName, buffers: readonly AudioBuffer[], cue: Want, at: number): Playing {
    const song = SONGS[name];
    const known = this.places.get(name);
    this.places.delete(name);
    const from = known && !cue.soft && (known.always || at - known.at < REMEMBERS) ? known.place : 0;
    const gain = (value: number, to: AudioNode) => {
      const g = this.context.createGain();
      g.gain.value = value;
      g.connect(to);
      return g;
    };
    const out = gain(1, this.to);
    const into = gain(0, out);
    into.gain.setValueAtTime(0, at);
    into.gain.linearRampToValueAtTime(cue.loud ?? 1, at + (cue.soft ? SOFT : 0.025));
    const layers = buffers.map((_, i) => gain(cue.layers[i] ?? 0, into));
    const sources = buffers.map((buffer, i) => {
      const s = this.context.createBufferSource();
      Object.assign(s, { buffer, loop: true, loopStart: song.loopStart, loopEnd: song.loopEnd });
      s.connect(layers[i] as GainNode);
      s.start(at, song.loopStart + from);
      return s;
    });
    return { name, song, sources, layers, levels: buffers.map((_, i) => cue.layers[i] ?? 0), asked: [], in: into, out, at, from };
  }

  private fade(p: Playing, at: number, long: number): void {
    this.remember(p, at, false);
    p.out.gain.setValueAtTime(1, at);
    p.out.gain.linearRampToValueAtTime(0, at + long);
    this.leaving.push({ p, until: at + long });
  }

  /** Takes back a change that was planned for the next beat. */
  private undo(time: number): void {
    const [now, last] = [this.now, this.last];
    if (!now || !last) return;
    this.end(now);
    last.out.gain.cancelScheduledValues(time);
    last.out.gain.setValueAtTime(1, time);
    this.leaving.splice(0, this.leaving.length, ...this.leaving.filter((l) => l.p !== last));
    this.places.delete(last.name);
    this.now = last;
    this.last = null;
    this.changed = -99;
    this.log.pop();
  }

  private swell(levels: readonly number[], time: number): void {
    const p = this.now;
    if (!p) return;
    let moved = false;
    p.layers.forEach((g, i) => {
      const [was, will] = [p.levels[i] ?? 0, levels[i] ?? 0];
      if (p.asked[i]?.level !== will) p.asked[i] = { level: will, since: time };
      if (was === will) return;
      // the Stink bobs up and down. Nobody needs to hear that, but what stays that way counts
      if (Math.abs(was - will) < 0.19 && time - p.asked[i]!.since < 1) return;
      moved ||= !was || !will || will === 1;
      p.levels[i] = will;
      g.gain.setTargetAtTime(will, Math.max(time, p.at), SWELL);
    });
    if (moved) this.note(time, { song: p.name, layers: levels }, 'layers');
  }

  /** `always`: however long the break was. */
  private remember(p: Playing, time: number, always: boolean): void {
    this.places.set(p.name, { place: onBeat(p.song, placeAt(p.song, p.at, p.from, time)), at: time, always });
  }

  private tidy(time: number): void {
    if (time >= this.changed) this.last = null;
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const l = this.leaving[i];
      if (!l || time < l.until + 0.1) continue;
      this.end(l.p);
      this.leaving.splice(i, 1);
    }
  }

  private end(p: Playing): void {
    for (const s of p.sources) {
      s.stop();
      s.disconnect();
    }
    p.out.disconnect();
  }

  private note(time: number, cue: Pick<Want, 'song' | 'layers'>, how: string): void {
    this.log.push({ time, song: cue.song, layers: cue.layers.map((v) => v.toFixed(2)).join(' '), how });
    if (this.log.length > 400) this.log.shift();
  }
}
