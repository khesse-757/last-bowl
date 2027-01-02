import { beforeEach, describe, expect, it } from 'vitest';
import { Clock, clocksOf, readLaps, saveTimes, timeText } from '../src/game/clock';
import { PHASE } from '../src/sim/state';
import type { World } from '../src/sim/world';

const box = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) },
});
beforeEach(() => box.clear());

const play = (c: Clock, level: number, steps: number, phase: number = PHASE.fight): void => {
  const w = { room: { scene: level }, run: { phase } } as unknown as World;
  for (let n = 0; n < steps; n++) c.step(w);
};
/** One level after the other, as the story does it. */
const story = (c: Clock, from: number, to: number, steps: number): void => {
  for (let n = from; n <= to; n++) {
    c.enter(n);
    play(c, n, steps);
    c.keep(true);
  }
};

describe('the time of a level and of the whole story', () => {
  it('reads like a clock', () => {
    expect([timeText(0), timeText(62 * 60), timeText(62 * 60 + 24, true), timeText(3725 * 60)]).toEqual([
      '0:00',
      '1:02',
      '1:02.4',
      '1:02:05',
    ]);
  });

  it('runs while somebody plays, and stands still on the way out and when the crew is out of lives', () => {
    const c = new Clock();
    c.begin(1, true);
    play(c, 1, 100);
    play(c, 1, 50, PHASE.done);
    play(c, 1, 50, PHASE.over);
    play(c, 1, 20);
    expect(c.lap(1)).toBe(120);
  });

  it('adds up from the first level, also when the story goes on another day', () => {
    const c = new Clock();
    c.begin(1, true);
    story(c, 1, 3, 600);
    expect(c.total).toBe(1800);
    const tomorrow = new Clock();
    tomorrow.begin(4, true);
    story(tomorrow, 4, 8, 600);
    expect(tomorrow.total).toBe(4800);
    expect(tomorrow.times(8, 8, 1)).toMatchObject({ total: 4800, whole: true });
  });

  it('starts at zero with "From the start", and playing a level again counts it once', () => {
    const c = new Clock();
    c.begin(1, true);
    story(c, 1, 2, 600);
    c.begin(2, true);
    story(c, 2, 2, 300);
    expect(c.total).toBe(900);
    c.begin(1, true);
    expect(c.total).toBe(0);
  });

  it('has no total for whoever begins later, and no time for half a level', () => {
    const c = new Clock();
    c.begin(5, false);
    play(c, 5, 60);
    expect(c.total).toBe(0);
    expect(c.times(4, 7, 1).laps).toEqual([[5, 60]]);
    c.begin(8, false, true);
    play(c, 8, 60);
    expect(c.times(8, 8, 1)).toMatchObject({ laps: [], total: 0, whole: false });
  });

  it('keeps the fastest for every size of crew, and says so', () => {
    const t = { laps: [[1, 900]] as [number, number][], total: 900, whole: false, crew: 1 };
    expect(saveTimes(t)).toEqual([1]);
    expect(saveTimes({ ...t, laps: [[1, 1000]] })).toEqual([]);
    expect(saveTimes({ ...t, laps: [[1, 1000]], crew: 2 })).toEqual([1]);
    expect(clocksOf({ ...t, laps: [[1, 1000]] }, [])[0]!.name).toContain('best 0:15');
    expect(saveTimes({ laps: [[8, 10]], total: 5000, whole: true, crew: 1 })).toEqual([8, 0]);
    expect(saveTimes({ laps: [], total: 6000, whole: true, crew: 1 })).toEqual([]);
  });

  it('does not trust what is stored', () => {
    expect(readLaps('no')).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(readLaps([5, -1, 'x', NaN, 7])).toEqual([5, 0, 0, 0, 7, 0, 0, 0]);
  });
});
