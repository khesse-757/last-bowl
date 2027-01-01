import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ENDING, saveStoryAt, storyAt } from '../src/game/settings';
import type { Seat } from '../src/ui/choices';
import { become, spread } from '../src/ui/seats';
import { nearest, type Box } from '../src/ui/steer';

const KEY = 'last-bowl';
beforeEach(() => {
  const all = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => all.get(k) ?? null,
    setItem: (k: string, v: string) => void all.set(k, v),
    keys: () => [...all.keys()],
  });
});

describe('moving through a menu', () => {
  const box = (x: number, y: number, w = 100, h = 50): Box => ({ x, y, w, h });
  // two columns and a wide button under them
  const all = [box(0, 0), box(110, 0), box(0, 60), box(110, 60), box(0, 120, 210)];
  it('goes to the neighbour and not across', () => {
    expect(nearest(all[0]!, all, 'right')).toBe(1);
    expect(nearest(all[0]!, all, 'down')).toBe(2);
    expect(nearest(all[1]!, all, 'down')).toBe(3);
    expect(nearest(all[3]!, all, 'up')).toBe(1);
    expect(nearest(all[3]!, all, 'down')).toBe(4);
  });
  it('stays where it is at the edge', () => {
    expect(nearest(all[0]!, all, 'left')).toBe(-1);
    expect(nearest(all[0]!, all, 'up')).toBe(-1);
    expect(nearest(all[4]!, all, 'down')).toBe(-1);
  });
  it('does not jump to a far corner when it goes sideways', () => {
    expect(nearest(box(0, 300), [box(600, 0, 40, 40)], 'right')).toBe(-1);
    expect(nearest(box(0, 300), [box(600, 0, 40, 40)], 'up')).toBe(0);
  });
  it('reaches every button from every other one', () => {
    const seen = new Set([0]);
    for (const at of seen) for (const way of ['up', 'down', 'left', 'right'] as const) {
      const to = nearest(all[at]!, all, way);
      if (to >= 0) seen.add(to);
    } // prettier-ignore
    expect(seen.size).toBe(all.length);
  });
});

describe('who plays whom', () => {
  const seats = (...heroes: number[]): Seat[] => heroes.map((hero, i) => ({ hero, who: i ? 'off' : 'me' }) as Seat);
  it('gives you the hero you tap, and yours to whoever had him', () => {
    const s = seats(0, 1, 2, 3);
    become(s, 2);
    expect(s.map((x) => x.hero)).toEqual([2, 1, 0, 3]);
    expect(s[0]!.who).toBe('me');
  });
  it('never leaves two of the same, also from an old choice', () => {
    const s = seats(1, 1, 1, 0);
    spread(s);
    expect([...new Set(s.map((x) => x.hero))]).toHaveLength(4);
    expect(s[0]!.hero).toBe(1);
  });
});

describe('where the story goes on', () => {
  it('starts at the beginning for somebody new', () => expect(storyAt()).toBe(0));
  it('remembers the level, and forgets it after the end', () => {
    saveStoryAt(5);
    expect(storyAt()).toBe(5);
    saveStoryAt(0);
    expect(storyAt()).toBe(0);
  });
  it('finds the furthest level in an old save', () => {
    saveStoryAt(1);
    const key = (localStorage as unknown as { keys: () => string[] }).keys()[0] ?? KEY;
    localStorage.setItem(key, JSON.stringify({ ways: (1 << 2) | (1 << 5) }));
    expect(storyAt()).toBe(5);
    localStorage.setItem(key, JSON.stringify({ ways: (1 << 5) | (1 << ENDING) }));
    expect(storyAt()).toBe(0);
  });
});

it('a button alone in its row is below the last one of the row above, and not skipped', () => {
  const heroes = [0, 1, 2, 3].map((n) => ({ x: 100 + n * 150, y: 100, w: 140, h: 90 }));
  const learn = { x: 260, y: 210, w: 260, h: 50 };
  const doors = [0, 1, 2, 3].map((n) => ({ x: 180 + n * 110, y: 280, w: 100, h: 44 }));
  const all = [...heroes, learn, ...doors];
  const go = (from: number, way: 'up' | 'down') => all.indexOf([...all.slice(0, from), ...all.slice(from + 1)][nearest(all[from]!, [...all.slice(0, from), ...all.slice(from + 1)], way)]!);
  for (const n of [0, 1, 2, 3]) expect(go(n, 'down')).toBe(4);
  for (const n of [5, 6, 7, 8]) expect(go(n, 'up')).toBe(4);
}); // prettier-ignore
