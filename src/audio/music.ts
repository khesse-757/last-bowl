import type { SimEvent } from '../sim/state';
import { Loops } from './loops';
import { Player, type Want } from './player';
import type { Cue } from './score';
import { Shelf, type SongName } from './songs';
import type { Synth } from './synth';
import { DEFAULT_VIBE, songOf, vibeOf, type Place, type Vibe, type VibeId } from './vibes';

/** How loud the songs are next to everything else, with the slider all the way up. */
const MIX = 0.6;
/** The old loops are thinner. With this they are as loud as they always were. */
const THIN = 2.2;
/** Behind the pause screen. */
const LOW = 0.35;

/** What makes room for itself: how much of the music is left, and for how long. */
const DIPS: Partial<Record<SimEvent['type'], readonly [left: number, seconds: number]>> = {
  line: [0.55, 2.2],
  moontalk: [0.55, 2],
  // somebody arrives, or it is over
  bossin: [0.5, 1],
  roar: [0.5, 1],
  lasthit: [0.25, 1.5],
  bigone: [0.3, 1.2],
  lastfart: [0.2, 2],
  laundry: [0.3, 1.6],
  sign: [0.65, 0.9],
  finish: [0.45, 0.6],
  god: [0.5, 0.7],
  // look out
  windup: [0.7, 0.45],
  warn: [0.7, 0.45],
  boil: [0.6, 0.7],
  lunge: [0.6, 0.5],
  beamwarn: [0.6, 0.9],
  slamwarn: [0.6, 0.6],
  clapwarn: [0.6, 0.6],
  goldhorn: [0.5, 0.9],
  // farts
  smell: [0.6, 0.6],
  bigfart: [0.5, 0.8],
  boost: [0.8, 0.25],
  blast: [0.75, 0.35],
  hurt: [0.75, 0.3],
  bowl: [0.5, 0.9],
};

const NOTHING: Want = { song: null, layers: [], leave: 'beat' };
/** How long somebody hears a vibe he just chose, if this moment would not tell him. */
const TASTE = 10;
/** What a vibe is like, in one place. */
const TYPICAL: Place = 'street';
const TYPICAL_LOOP = 2;

/** The band: gets told what should play and what just happened, and keeps out of the way of both. */
export class Music {
  private player: Player | null = null;
  private shelf: Shelf | null = null;
  private context: AudioContext | null = null;
  /** The slider, the pause screen, and what makes room. */
  private volume!: GainNode;
  private pause!: GainNode;
  private room!: GainNode;
  /** Down while a cutscene tells its story. */
  private stage!: GainNode;
  private hushed = false;
  private loops!: Loops;
  private now: Vibe = vibeOf(DEFAULT_VIBE);
  /** What the game asked for last. */
  private cue: Cue = { place: null, layers: [] };
  /** Until when a vibe shows what it is like. */
  private tasting = 0;
  private level = 0.6;
  private isLow = false;
  private dips: { left: number; until: number }[] = [];
  /** While somebody moves the slider he hears what he is doing, even in a pause. */
  private sampled = 0;
  private before: SongName | null = null;

  constructor(private readonly synth: Synth) {
    synth.hushed = (seconds) => this.duck(0.08, seconds);
  }

  /** The songs and the clock, once somebody has tapped. */
  private band(): Player | null {
    if (this.player) return this.player;
    const desk = this.synth.desk;
    if (!desk) return null;
    const { context, to } = desk;
    const gain = (value: number, next: AudioNode) => {
      const g = context.createGain();
      g.gain.value = value;
      g.connect(next);
      return g;
    };
    this.context = context;
    this.volume = gain(this.level * MIX, to);
    this.pause = gain(this.isLow ? LOW : 1, this.volume);
    this.stage = gain(this.hushed ? 0 : 1, this.pause);
    this.room = gain(1, this.stage);
    this.loops = new Loops(this.synth, gain(THIN, this.room));
    this.shelf = new Shelf(context);
    this.player = new Player(context, this.room, this.shelf);
    return this.player;
  }

  get vibe(): VibeId {
    return this.now.id as VibeId;
  }
  set vibe(id: VibeId) {
    if (id === this.now.id) return;
    this.now = vibeOf(id);
    this.before = null;
    this.tasting = 0;
    if (!this.context) return;
    // what plays right now changes by itself. In a silence, and on the main screen where every vibe has the song he loves, he gets a taste
    const quiet = !this.cue.place || (this.cue.place === 'home' && this.now.songs !== 'loops');
    if (this.now.songs && quiet) this.tasting = this.context.currentTime + TASTE;
    this.lift(this.now.songs ? (this.tasting ? TASTE : 4) : 0);
    this.player?.hurry();
  }
  /** Settings are closed: the music of this moment again. */
  enough(): void {
    this.tasting = 0;
    if (this.sampled) this.lift(0);
  }

  /** Once a step, also while the game waits. `next` is fetched while there is time for it. */
  play(asked: Cue, next: Place | null = null, old = { loop: 1, layers: 8 }): void {
    this.cue = asked;
    const player = this.band();
    if (!player || !this.synth.running || !this.context) return;
    const time = this.context.currentTime;
    if (this.sampled && time > this.sampled) this.lift(0);
    if (this.tasting && time > this.tasting) this.tasting = 0;
    const taste = this.tasting > 0;
    const cue: Cue = taste ? { place: TYPICAL, layers: [1] } : asked;
    const song = songOf(this.now, cue.place);
    const was = player.song;
    player.want(this.now.songs === 'loops' || !song ? { ...NOTHING, leave: cue.leave ?? 'beat' } : { layers: cue.layers, soft: cue.soft, leave: cue.leave, song, loud: this.now.loud?.[cue.place as Place] ?? 1 }); // prettier-ignore
    if (player.song !== was) this.before = was;
    if (this.now.songs === 'loops') {
      this.shelf?.keep([]);
      if (taste) this.loops.play(TYPICAL_LOOP);
      else if (cue.place || this.sampled) this.loops.play(old.loop, old.layers);
      else this.loops.stop();
      return;
    }
    this.loops.stop();
    if (!this.now.songs) return this.shelf?.keep([]);
    // after game over the same place starts again, with the song it had
    if (cue.leave === 'sag') return;
    // first what is wanted now, then what comes after it, and nothing else
    if (song && player.song !== song) return;
    const soon = songOf(this.now, taste ? asked.place : next);
    if (soon) void this.shelf?.fetch(soon);
    this.shelf?.keep([player.song, song, soon, this.before]);
  }

  /** What just happened in the game. */
  hear(events: readonly SimEvent[]): void {
    for (const e of events) {
      const dip = DIPS[e.type];
      if (dip) this.duck(...dip);
    }
  }

  /** Makes room for something, and comes back by itself. */
  duck(left: number, seconds: number): void {
    const now = this.context?.currentTime;
    if (now === undefined) return;
    // the deepest one counts, each for its own time: a small one neither ends a big one nor makes it longer
    this.dips = this.dips.filter((d) => d.until > now && (d.left < left || d.until > now + seconds));
    this.dips.push({ left, until: now + seconds });
    this.dips.sort((a, b) => a.until - b.until);
    const deepest = (from: number) => Math.min(1, ...this.dips.slice(from).map((d) => d.left));
    const { gain } = this.room;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(deepest(0), now, 0.03);
    this.dips.forEach((d, i) => gain.setTargetAtTime(deepest(i + 1), d.until, 0.22));
  }

  /** The pause screen turns it down. */
  low(on: boolean): void {
    if (on === this.isLow) return;
    this.isLow = on;
    this.settle();
  }

  /** Cutscenes tell their story without it. It goes slowly and is back for the first punch. */
  hush(on: boolean): void {
    if (on === this.hushed) return;
    this.hushed = on;
    this.settle();
  }

  set loud(level: number) {
    this.level = level;
    if (this.context) this.volume.gain.setTargetAtTime(level * MIX, this.context.currentTime, 0.02);
  }

  /** A moment of music at its real loudness, for whoever moves the slider. */
  sample(): void {
    if (!this.context || !this.shelf) return;
    this.lift(1.4);
    // nothing plays in this moment of the story, so a bit of what this vibe is like
    if (this.now.songs && !this.cue.place) this.tasting = Math.max(this.tasting, this.context.currentTime + 1.4);
  }

  /** At its real loudness for this long, whatever the pause or a cutscene says. */
  private lift(seconds: number): void {
    this.sampled = seconds && this.context ? this.context.currentTime + seconds : 0;
    this.settle();
  }

  private settle(): void {
    if (!this.context) return;
    const { currentTime } = this.context;
    this.pause.gain.setTargetAtTime(this.isLow && !this.sampled ? LOW : 1, currentTime, 0.12);
    const quiet = this.hushed && !this.sampled;
    this.stage.gain.setTargetAtTime(quiet ? 0 : 1, currentTime, quiet ? 0.5 : 0.08);
  }

  /** For the jukebox, the log and the tests in a real browser. */
  get inside(): { loop: number; player: Player | null; shelf: Shelf | null; context: AudioContext | null; out: AudioNode | null } {
    return { loop: this.loops?.loop ?? 0, player: this.player, shelf: this.shelf, context: this.context, out: this.player && this.volume };
  }
}
