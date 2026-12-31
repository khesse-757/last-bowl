import type { SimEvent } from '../sim/state';
import { Loops } from './loops';
import { Player } from './player';
import type { Cue, SongName } from './score';
import { Shelf } from './songs';
import type { Synth } from './synth';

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

const NOTHING: Cue = { song: null, layers: [], leave: 'beat' };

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
  /** The first music of the game instead of the songs. */
  original = false;
  private level = 0.6;
  private isLow = false;
  private dips: { left: number; until: number }[] = [];
  /** While somebody moves the slider he hears what he is doing, even in a pause. */
  private sampled = 0;
  private snippet: AudioBufferSourceNode | null = null;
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

  /** Once a step, also while the game waits. `next` is fetched while there is time for it. */
  play(cue: Cue, next: SongName | null = null, old = { loop: 1, layers: 8 }): void {
    const player = this.band();
    if (!player || !this.synth.running) return;
    const was = player.song;
    player.want(this.original ? NOTHING : cue);
    if (player.song !== was) this.before = was;
    if (this.sampled && this.context && this.context.currentTime > this.sampled) {
      this.sampled = 0;
      this.settle();
    }
    if (this.original) {
      this.shelf?.keep([]);
      if (cue.song || this.sampled) this.loops.play(old.loop, old.layers);
      else this.loops.stop();
      return;
    }
    this.loops.stop();
    // after game over the same place starts again, with the song it had
    if (cue.leave === 'sag') return;
    // first what is wanted now, then what comes after it, and nothing else
    if (cue.song && player.song !== cue.song) return;
    if (next) void this.shelf?.fetch(next);
    this.shelf?.keep([player.song, cue.song, next, this.before]);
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
    const { currentTime } = this.context;
    this.sampled = currentTime + 1.4;
    this.settle();
    if (this.original || this.player?.song || this.snippet) return;
    // nothing plays in this moment of the story, so a few beats of the song everybody knows
    const [buffer] = this.shelf.get('noodle-night') ?? this.shelf.get('stink-street') ?? [];
    if (!buffer) return void this.shelf.fetch('noodle-night');
    const s = this.context.createBufferSource();
    s.buffer = buffer;
    const g = this.context.createGain();
    g.gain.setValueAtTime(1, currentTime + 1.1);
    g.gain.linearRampToValueAtTime(0, currentTime + 1.4);
    s.connect(g).connect(this.pause);
    s.onended = () => (this.snippet = null);
    s.start(currentTime, 1, 1.4);
    this.snippet = s;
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
