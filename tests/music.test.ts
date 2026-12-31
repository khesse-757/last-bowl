import { beforeEach, expect, it, vi } from 'vitest';
import { Music } from '../src/audio/music';
import type { Cue, SongName } from '../src/audio/score';
import { SONGS } from '../src/audio/songs';
import type { Synth } from '../src/audio/synth';

/** Just enough of an audio context, with a knob that says where it is headed at any time. */
const param = () => {
  let plan: [number, number][] = [];
  return {
    value: 1,
    setTargetAtTime: (v: number, t: number) => void plan.push([t, v]),
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    cancelScheduledValues: (t: number) => void (plan = plan.filter((p) => p[0] < t)),
    at: (t: number) => plan.filter((p) => p[0] <= t).at(-1)?.[1] ?? 1,
  };
};
const node = (more: object = {}) => ({
  gain: param(),
  playbackRate: param(),
  connect: (to: unknown) => to,
  disconnect: () => undefined,
  ...more,
});
const context = {
  currentTime: 10,
  gains: [] as ReturnType<typeof node>[],
  createGain() {
    const g = node();
    this.gains.push(g);
    return g;
  },
  createBufferSource: () => node({ start: () => undefined, stop: () => undefined }),
  decodeAudioData: () => Promise.resolve({}),
};
const cue = (song: SongName | null, more: Partial<Cue> = {}): Cue => ({
  song,
  layers: song ? SONGS[song].files.map(() => 1) : [],
  ...more,
});
const tone = vi.fn();
let music: Music;
const loaded = vi.fn((_: string) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }));
const plays = async (c: Cue, next: SongName | null = null) => {
  for (let i = 0; i < 300; i++) {
    context.currentTime += 1 / 60;
    music.play(c, next);
    await Promise.resolve();
  }
};
beforeEach(() => {
  loaded.mockClear();
  context.gains = [];
  vi.stubGlobal('fetch', loaded);
  tone.mockClear();
  music = new Music({
    desk: { context, to: node() },
    running: true,
    get time() {
      return context.currentTime;
    },
    tone,
    hiss: tone,
  } as unknown as Synth);
});

it('after losing to a boss, the song of the place is still there for the next try', async () => {
  await plays(cue('stink-street'), 'heavy-hitter');
  await plays(cue('heavy-hitter'), 'going-up');
  await plays(cue(null, { leave: 'sag' }));
  const asked = loaded.mock.calls.length;
  expect(music.inside.shelf!.get('stink-street')).not.toBeNull();
  music.play(cue('stink-street'), 'heavy-hitter');
  expect(music.inside.player!.song).toBe('stink-street');
  expect(loaded.mock.calls.length).toBe(asked);
});

it('a small dip neither ends a deep one nor makes it longer', async () => {
  await plays(cue('noodle-night'));
  const now = context.currentTime;
  const room = context.gains[3]!.gain;
  music.duck(0.3, 1);
  context.currentTime = now + 0.5;
  music.duck(0.75, 2);
  expect(room.at(now + 0.9)).toBe(0.3);
  expect(room.at(now + 1.1)).toBe(0.75);
  expect(room.at(now + 2.6)).toBe(1);
});

it('a cutscene fades the music out and the fight brings it back, but the slider is still heard', async () => {
  await plays(cue('noodle-night'));
  const stage = context.gains[2]!.gain;
  music.hush(true);
  expect(stage.at(context.currentTime)).toBe(0);
  music.sample();
  expect(stage.at(context.currentTime)).toBe(1);
  await plays(cue('noodle-night'));
  expect(stage.at(context.currentTime)).toBe(0);
  music.hush(false);
  expect(stage.at(context.currentTime)).toBe(1);
});

it('the original music plays instead of the songs, and makes way for them again', async () => {
  music.original = true;
  await plays(cue('stink-street'), 'heavy-hitter');
  expect(loaded).not.toHaveBeenCalled();
  expect(music.inside.player!.song).toBeNull();
  expect(tone.mock.calls.length).toBeGreaterThan(20);
  // into the bus of the music, not to the effects
  expect(tone.mock.calls.every(([t]) => t.out)).toBe(true);
  tone.mockClear();
  await plays(cue(null, { leave: 'dead' }));
  expect(tone).not.toHaveBeenCalled();
  music.original = false;
  await plays(cue('stink-street'));
  expect(music.inside.player!.song).toBe('stink-street');
  expect(tone).not.toHaveBeenCalled();
});
