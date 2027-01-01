import { alive, isBoss } from '../sim/combat';
import { riding } from '../sim/scenes/bikers';
import { blows } from '../sim/scenes/blue/blows';
import { STEP } from '../sim/scenes/finale';
import { RUSH, STORM } from '../sim/scenes/rooms';
import type { World } from '../sim/world';
import type { Synth } from './synth';

interface Song {
  /** Beats a minute, how loud, and which steps of a sixteen step bar the drums hit. */
  bpm: number;
  gain: number;
  kick: string;
  snare: string;
  hat: string;
  /** Half steps above the root, one digit per step, a dot for a rest. */
  bass: string;
  lead: string;
  root: number;
}

/** The first music of the game: one little loop per scene, all of it made here. Rough, but it has a beat. The owner asked for it back. */
const SONGS: readonly (Song | undefined)[] = [
  undefined,
  { bpm: 96, gain: 0.5, kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: '0...0...5...7...', lead: '....7...a...7...', root: 98 },
  { bpm: 138, gain: 0.8, kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx', bass: '0.0.3.0.5.5.3.7.', lead: '7..5..3..5..0...', root: 110 },
  { bpm: 150, gain: 0.85, kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', bass: '0.0.0.0.1.1.1.1.', lead: '0..1..5..6..5..1', root: 98 },
  { bpm: 126, gain: 0.75, kick: 'x.....x.x.......', snare: '....x.......x...', hat: '..x...x...x...x.', bass: '0..0..7..5..3...', lead: '7...a..c....a.7.', root: 110 },
  { bpm: 168, gain: 1, kick: 'x...x...x...x...', snare: '..x...x...x...xx', hat: 'xxxxxxxxxxxxxxxx', bass: '0.00a.003.337.75', lead: 'c..a..7..a..c..c', root: 82 },
  { bpm: 112, gain: 0.75, kick: 'x..x....x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', bass: '0.....3.5.....a.', lead: '....3..5....7...', root: 87 },
  { bpm: 66, gain: 0.32, kick: '................', snare: '................', hat: '................', bass: '0...............', lead: '....7.......c...', root: 131 },
  { bpm: 144, gain: 1, kick: 'x..xx...x..xx...', snare: '....x.......x.x.', hat: 'x.x.x.x.x.x.x.x.', bass: '0.0.6.5.0.0.8.6.', lead: 'c.....b.a.....8.', root: 73 },
  { bpm: 176, gain: 1, kick: 'x.x.x.x.x.x.x.x.', snare: '..x...x...x..xxx', hat: 'xxxxxxxxxxxxxxxx', bass: '0.0.5.5.7.7.5.5.', lead: 'c.a.7.a.c.e.c.a.', root: 98 },
  // MATCH, then MOON
  // the match: a marching band that learned to box
  { bpm: 132, gain: 1, kick: 'x...x..xx...x...', snare: '..x...x...x.x.xx', hat: 'x.x.x.x.x.x.x.x.', bass: '0..00..7a..a5.7.', lead: '0.7.c...a.7.5.7.', root: 87 },
  { bpm: 158, gain: 1, kick: 'x...x.x.x...x.x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', bass: '0.0.0.3.5.5.8.7.', lead: 'c...a.8.7...8.a.', root: 65 },
  // the bikers: three chords and no brakes
  { bpm: 184, gain: 1, kick: 'x.x.x.x.x.x.x.x.', snare: '..x...x...x...x.', hat: 'xxxxxxxxxxxxxxxx', bass: '0.0.0.0.5.5.7.7.', lead: 'c.c.a.c.7.a.5.7.', root: 82 },
]; // prettier-ignore

/** The loop of this moment. Bosses at the end of a scene bring their own. */
const songOf = (scene: number, part: number, bikes = false): number => {
  if (bikes) return BIKERS;
  // she gets the song of the Champ, because they are about the same size
  if (scene === 4) return part === 4 ? MATCH : part === 3 || part === 5 ? 7 : 4;
  // Clear the Air borrows the rooftops, where the air is better
  if (scene === 10) return part ? 7 : 4;
  if (scene === 6) return part === 2 ? MATCH : part ? 7 : 6;
  if (scene !== 8 || !part) return scene === 8 ? 7 : scene;
  // quiet while it changes, and a song of its own for the moon
  if (part === STEP.over || part === STEP.rises || part === STEP.breath || part >= STEP.last) return 7;
  return part >= STEP.siege ? MOON : 8;
};
/** The same for a whole world. Places that had no music in the beginning borrow a loop. */
export function loopOf(w: World | null): { loop: number; layers: number } {
  if (!w) return { loop: 1, layers: 8 };
  const { scene } = w.room;
  if (w.room.scene === RUSH) return { loop: 4, layers: 8 };
  if (w.room.school) return { loop: 1, layers: 8 };
  if (scene) return { loop: scene === STORM ? 9 : songOf(scene, w.run.part, riding(w)), layers: blows(w) };
  const boss = !w.room.practice && w.foes.some((f) => isBoss(f) && alive(f));
  return { loop: w.room.name === 'kitchen' ? 1 : boss ? MATCH : 4, layers: 8 };
}
/** For the jukebox. */
export const LOOPS = ['Dinner', 'Kitchen', 'Fire escape', 'Rooftops', 'Truck', 'Street', 'Quiet', 'Old Cheese', 'Sock Storm', 'The match', 'The moon', 'The bikers']; // prettier-ignore
const MATCH = 10;
const MOON = 11;
const BIKERS = 12;

const digit = (c: string | undefined): number => (!c || c === '.' ? -1 : parseInt(c, 16));

/** Keeps a moment of music ready ahead of the clock. Called once a frame while one of them plays. */
export class Loops {
  private at = 0;
  private step = 0;
  private now = 0;

  constructor(
    private readonly s: Synth,
    private readonly to: AudioNode,
  ) {}

  get loop(): number {
    return this.now;
  }

  /** What is already on its way still sounds, a tenth of a second of it. */
  stop(): void {
    this.now = 0;
  }

  /** `layers` is for the moon: its song starts with a heartbeat and gains a voice with every blow. */
  play(scene: number, layers = 8): void {
    const song = SONGS[scene];
    const time = this.s.time;
    if (!song || time === null) return this.stop();
    if (scene !== this.now || this.at < time - 0.3) Object.assign(this, { now: scene, at: time + 0.05, step: 0 });
    const beat = 60 / song.bpm / 4;
    while (this.at < time + 0.12) {
      this.note(song, this.step % 16, Math.floor(this.step / 16), this.at - time, scene === MOON ? layers : 8);
      this.at += beat;
      this.step++;
    }
  }

  private note(m: Song, i: number, bar: number, delay: number, layers: number): void {
    const loud = m.gain * 0.5;
    if (m.kick[i] === 'x') this.s.tone({ out: this.to, wave: 'sine', from: 130, to: 42, seconds: 0.12, gain: 0.5 * loud, delay });
    if (m.snare[i] === 'x' && layers > 1) this.s.hiss({ out: this.to, from: 2100, to: 900, seconds: 0.09, gain: 0.22 * loud, delay });
    if (m.hat[i] === 'x' && layers > 0) this.s.hiss({ out: this.to, from: 7600, seconds: 0.025, gain: 0.07 * loud, delay });
    // every fourth bar steps up, so it does not go in circles
    const lift = bar % 4 === 3 ? 5 : 0;
    const bass = digit(m.bass[i]);
    const note = (n: number) => m.root * 2 ** ((n + lift) / 12);
    if (bass >= 0) this.s.tone({ out: this.to, wave: 'triangle', from: note(bass), seconds: 0.16, gain: 0.4 * loud, delay });
    // two octaves up it sings along, first now and then, at the end in every bar
    if (m === SONGS[MOON]) return this.moon(m, i, bar, delay, layers, note);
    const lead = bar % 2 ? digit(m.lead[i]) : -1;
    if (lead >= 0)
      this.s.tone({
        out: this.to,
        from: note(lead) * 4,
        seconds: m.bpm < 80 ? 0.9 : 0.11,
        gain: 0.05 * loud + (m.bpm < 80 ? 0.05 : 0),
        delay,
      });
  }
  private moon(m: Song, i: number, bar: number, delay: number, layers: number, note: (n: number) => number): void {
    const loud = m.gain * 0.5;
    const lead = digit(m.lead[i]);
    const bass = digit(m.bass[i]);
    if (lead >= 0 && layers > 2 && (bar % 2 || layers > 5))
      this.s.tone({ out: this.to, from: note(lead) * 4, seconds: 0.11, gain: 0.06 * loud, delay });
    // the choir: long notes, one more with every string
    if (i === 0 && layers > 3) [0, 3, 7, 12, 15].slice(0, layers - 3).forEach((n) => this.s.tone({ out: this.to, wave: 'triangle', from: note(n) * 2, seconds: 1.4, gain: 0.07 * loud, delay })); // prettier-ignore
    if (bass >= 0 && layers > 4)
      this.s.tone({ out: this.to, wave: 'sawtooth', from: note(bass) * 2, seconds: 0.08, gain: 0.07 * loud, delay });
  }
}
