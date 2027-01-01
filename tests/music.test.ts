import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Music } from '../src/audio/music';
import type { Cue } from '../src/audio/score';
import { SONGS } from '../src/audio/songs';
import type { Synth } from '../src/audio/synth';
import { songOf, VIBES, vibeOf, type Place } from '../src/audio/vibes';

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
const cue = (place: Place | null, more: Partial<Cue> = {}): Cue => ({
  place,
  layers: place ? SONGS[songOf(vibeOf('arcade'), place)!].files.map(() => 1) : [],
  ...more,
});
const tone = vi.fn();
let music: Music;
const loaded = vi.fn((_: string) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }));
const plays = async (c: Cue, next: Place | null = null) => {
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
  music.vibe = 'lofi';
});

it('after losing to a boss, the song of the place is still there for the next try', async () => {
  await plays(cue('street'), 'boss');
  await plays(cue('boss'), 'climb');
  await plays(cue(null, { leave: 'sag' }));
  const asked = loaded.mock.calls.length;
  expect(music.inside.shelf!.get('stink-street')).not.toBeNull();
  music.play(cue('street'), 'boss');
  expect(music.inside.player!.song).toBe('stink-street');
  expect(loaded.mock.calls.length).toBe(asked);
});

it('a small dip neither ends a deep one nor makes it longer', async () => {
  await plays(cue('home'));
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
  await plays(cue('home'));
  const stage = context.gains[2]!.gain;
  music.hush(true);
  expect(stage.at(context.currentTime)).toBe(0);
  music.sample();
  expect(stage.at(context.currentTime)).toBe(1);
  await plays(cue('home'));
  expect(stage.at(context.currentTime)).toBe(0);
  music.hush(false);
  expect(stage.at(context.currentTime)).toBe(1);
});

it('the original music plays instead of the songs, and makes way for them again', async () => {
  music.vibe = 'original';
  await plays(cue('street'), 'boss');
  expect(loaded).not.toHaveBeenCalled();
  expect(music.inside.player!.song).toBeNull();
  expect(tone.mock.calls.length).toBeGreaterThan(20);
  // into the bus of the music, not to the effects
  expect(tone.mock.calls.every(([t]) => t.out)).toBe(true);
  tone.mockClear();
  await plays(cue(null, { leave: 'dead' }));
  expect(tone).not.toHaveBeenCalled();
  music.vibe = 'lofi';
  await plays(cue('street'));
  expect(music.inside.player!.song).toBe('stink-street');
  expect(tone).not.toHaveBeenCalled();
});

describe('changing the vibe', () => {
  it.each(VIBES.flatMap((a) => VIBES.filter((b) => b !== a).map((b) => [a.id, b.id] as const)))(
    'from %s to %s in the middle of a fight and of a boss',
    async (from, to) => {
      for (const place of ['street', 'boss'] as const) {
        music.vibe = from;
        await plays(cue(place));
        tone.mockClear();
        music.vibe = to;
        await plays(cue(place));
        const song = songOf(vibeOf(to), place);
        expect(music.inside.player!.song).toBe(song);
        // the loops and the songs never play at the same time
        if (to === 'original') expect(tone).toHaveBeenCalled();
        else expect(tone).not.toHaveBeenCalled();
      }
    },
  );

  it('the song of this moment changes on its next beat', async () => {
    await plays(cue('street'));
    music.vibe = 'arcade';
    await plays(cue('street'));
    const { player } = music.inside;
    const [first, second] = player!.log.slice(-2);
    expect([first!.song, second!.song]).toEqual(['stink-street', 'bit-street']);
    const beats = (second!.time - first!.time) / (60 / SONGS['stink-street'].bpm);
    expect(Math.abs(beats - Math.round(beats))).toBeLessThan(1e-6);
  });

  it('on the main screen both have the same song, so for a moment he hears what the new one is like', async () => {
    await plays(cue('home'));
    music.vibe = 'arcade';
    await plays(cue('home'));
    expect(music.inside.player!.song).toBe('bit-street');
    await plays(cue('home'));
    await plays(cue('home'));
    expect(music.inside.player!.song).toBe('noodle-night');
    music.vibe = 'lofi';
    await plays(cue('home'));
    expect(music.inside.player!.song).toBe('stink-street');
    // and closing the settings ends it
    music.enough();
    await plays(cue('home'));
    expect(music.inside.player!.song).toBe('noodle-night');
  });

  it('loads only songs of the vibe he chose, and lets go of the others', async () => {
    await plays(cue('street'), 'boss');
    loaded.mockClear();
    music.vibe = 'arcade';
    for (const place of ['street', 'boss', 'climb', 'moon', 'home'] as const) await plays(cue(place), 'truck');
    const files = loaded.mock.calls.map(([url]) => url.split('/').pop()!);
    expect(files.length).toBeGreaterThan(8);
    expect(files.filter((f) => !f.startsWith('bit-') && !f.startsWith('noodle-night'))).toEqual([]);
    for (const name of ['stink-street', 'heavy-hitter'] as const) expect(music.inside.shelf!.get(name)).toBeNull();
    music.vibe = 'none';
    loaded.mockClear();
    await plays(cue('street'), 'boss');
    expect(loaded).not.toHaveBeenCalled();
  });
});
