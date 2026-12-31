import { beforeEach, describe, expect, it } from 'vitest';
import { beatOf, nextBeat, onBeat, placeAt } from '../src/audio/beat';
import { Player } from '../src/audio/player';
import type { Cue, SongName } from '../src/audio/score';
import { SONGS, type Shelf } from '../src/audio/songs';

/** An audio clock that stands still until a test moves it. It writes down what it is told. */
class Param {
  value = 0;
  calls: [string, number, number][] = [];
  setValueAtTime(v: number, t: number) { this.calls.push(['set', v, t]); }
  linearRampToValueAtTime(v: number, t: number) { this.calls.push(['ramp', v, t]); }
  setTargetAtTime(v: number, t: number) { this.calls.push(['swell', v, t]); }
  cancelScheduledValues(t: number) { this.calls = this.calls.filter((c) => c[2] < t); }
} // prettier-ignore
class Source {
  playbackRate = new Param();
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  started: [number, number] | null = null;
  stopped = false;
  gone = false;
  start(at: number, from: number) { this.started = [at, from]; }
  stop() { this.stopped = true; }
  connect(to: unknown) { return to; }
  disconnect() { this.gone = true; }
} // prettier-ignore
class Context {
  currentTime = 10;
  sources: Source[] = [];
  gains: { gain: Param }[] = [];
  createGain() {
    const g = { gain: new Param(), connect: (to: unknown) => to, disconnect: () => undefined };
    this.gains.push(g);
    return g;
  }
  createBufferSource() {
    const s = new Source();
    this.sources.push(s);
    return s;
  }
}

let context: Context;
let player: Player;
let here: Set<SongName>;
const cue = (song: SongName | null, more: Partial<Cue> = {}): Cue => ({
  song,
  layers: song ? SONGS[song].files.map(() => 1) : [],
  ...more,
});
/** Asks for the same thing sixty times a second, the way the game does. */
const run = (c: Cue, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) {
    context.currentTime += 1 / 60;
    player.want(c);
  }
};
beforeEach(() => {
  context = new Context();
  here = new Set(Object.keys(SONGS) as SongName[]);
  const shelf = { get: (n: SongName) => (here.has(n) ? SONGS[n].files.map(() => ({})) : null), fetch: () => undefined };
  player = new Player(context as unknown as BaseAudioContext, {} as AudioNode, shelf as unknown as Shelf);
});

it('finds beats and places in a loop', () => {
  const s = SONGS['stink-street'];
  const beat = beatOf(s);
  expect(nextBeat(s, 5, 5 + beat * 2.5)).toBeCloseTo(5 + beat * 3);
  expect(nextBeat(s, 5, 5 + beat * 3 - 0.01)).toBeCloseTo(5 + beat * 4);
  expect(placeAt(s, 5, 0, 5 + 64 * beat + 0.5)).toBeCloseTo(0.5, 3);
  expect(onBeat(s, beat * 7.9)).toBeCloseTo(beat * 7);
  expect(onBeat(s, beat * 64)).toBe(0);
});

describe('the player', () => {
  it('starts at the loop point and loops between the two', () => {
    player.want(cue('noodle-night'));
    const [s] = context.sources;
    const { loopStart, loopEnd } = SONGS['noodle-night'];
    expect(s).toMatchObject({ loop: true, loopStart, loopEnd });
    expect(s!.started![1]).toBe(loopStart);
  });

  it('starts layers at the same moment, and after that only their volume moves', () => {
    const with_ = (n: number) => cue('blue-moon', { layers: [0, 1, 2, 3].map((i) => (i < n ? 1 : 0)) });
    for (const n of [1, 2, 3, 4]) run(with_(n), 3);
    expect(context.sources).toHaveLength(4);
    expect(new Set(context.sources.map((s) => s.started!.join()))).toHaveLength(1);
    expect(context.sources.every((s) => !s.stopped)).toBe(true);
    expect(player.levels).toEqual([1, 1, 1, 1]);
  });

  it('lets a layer swell, and does not twitch with every pixel', () => {
    run(cue('going-up', { layers: [1, 0] }), 1);
    const knob = context.gains.at(-1)!.gain;
    for (const v of [0.1, 0, 0.15, 0]) run(cue('going-up', { layers: [1, v] }), 0.1);
    expect(knob.calls).toHaveLength(0);
    run(cue('going-up', { layers: [1, 0.6] }), 0.1);
    expect(knob.calls).toEqual([['swell', 0.6, expect.any(Number)]]);
    run(cue('going-up', { layers: [1, 0.1] }), 0.1);
    // a small step that stays gets all the way there
    run(cue('going-up', { layers: [1, 0] }), 1.2);
    expect(player.levels[1]).toBe(0);
  });

  it('changes on a beat of the old song, not later than one beat, and fades for one beat', () => {
    run(cue('noodle-night'), 5.3);
    const [a] = context.sources;
    const asked = context.currentTime;
    run(cue('stink-street'), 3);
    const b = context.sources[1]!;
    const beat = beatOf(SONGS['noodle-night']);
    const beats = (b.started![0] - a!.started![0]) / beat;
    expect(beats).toBeCloseTo(Math.round(beats), 5);
    expect(b.started![0] - asked).toBeLessThan(beat + 0.1);
    expect(b.started![0]).toBeGreaterThan(asked);
    expect(a!.stopped && a!.gone).toBe(true);
    expect(b.stopped).toBe(false);
  });

  it('two changes in a row: only the last one counts', () => {
    run(cue('stink-street'), 6);
    // back before the beat: nothing ever happened
    run(cue('heavy-hitter'), 0.05);
    run(cue('stink-street'), 3);
    expect(player.song).toBe('stink-street');
    expect(context.sources[0]!.stopped).toBe(false);
    // three songs within two seconds: the one in the middle is never heard
    run(cue('heavy-hitter'), 1);
    run(cue('getaway'), 0.4);
    run(cue('noodle-night'), 3);
    expect(player.log.map((c) => c.song)).not.toContain('getaway');
    expect(player.song).toBe('noodle-night');
  });

  it('goes on where it was within a minute, and from the top after that', () => {
    run(cue('stink-street'), 10);
    run(cue('heavy-hitter'), 20);
    run(cue('stink-street'), 3);
    const back = context.sources[2]!.started![1] - SONGS['stink-street'].loopStart;
    expect(back).toBeGreaterThan(9);
    expect(back).toBeLessThan(11.5);
    run(cue('heavy-hitter'), 70);
    run(cue('stink-street'), 3);
    expect(context.sources[4]!.started![1]).toBe(SONGS['stink-street'].loopStart);
  });

  it('a restart after no bowls: it sags, and then the song goes on, however long that took', () => {
    run(cue('getaway'), 12);
    run(cue(null, { leave: 'sag' }), 90);
    expect(player.song).toBeNull();
    const slow = context.sources[0]!.playbackRate.calls;
    expect(slow.at(-1)![1]).toBeLessThan(0.1);
    run(cue('getaway'), 1);
    const s = context.sources[1]!;
    expect(s.started![1] - 1).toBeGreaterThan(11);
    expect(s.started![1] - 1).toBeLessThan(12.1);
  });

  it('stops dead without waiting for a beat', () => {
    run(cue('noodle-night'), 4.2);
    const now = context.currentTime;
    player.want(cue(null, { leave: 'dead' }));
    expect(player.song).toBeNull();
    const ends = context.gains.flatMap((g) => g.gain.calls).filter((c) => c[0] === 'ramp' && c[1] === 0);
    expect(ends).toHaveLength(1);
    expect(ends[0]![2] - now).toBeLessThan(0.03);
  });

  it('keeps the old song while the new one is still on its way', () => {
    here.delete('heavy-hitter');
    run(cue('stink-street'), 4);
    run(cue('heavy-hitter'), 5);
    expect(player.song).toBe('stink-street');
    here.add('heavy-hitter');
    run(cue('heavy-hitter'), 1);
    expect(player.song).toBe('heavy-hitter');
  });
});
