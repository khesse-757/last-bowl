import { beforeEach, describe, expect, it } from 'vitest';
import { MACHINES, machineOf, medalFor } from '../src/game/machines';
import { bestEver, bestScore, saveScore } from '../src/game/scores';
import { saveWave } from '../src/game/settings';
import { isShow } from '../src/net/talk';
import { warmUp } from '../src/sim/waves';

const box = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) },
});
beforeEach(() => box.clear());

describe('the arcade', () => {
  it('has four machines, each with one short line, three medals that cost more and more, and a place to go', () => {
    expect(MACHINES.map((m) => m.id)).toEqual(['night', 'rush', 'storm', 'air']);
    for (const m of MACHINES) {
      expect(m.words.split(' ').length, m.title).toBeLessThanOrEqual(6);
      expect(m.medals[0]).toBeLessThan(m.medals[1]);
      expect(m.medals[1]).toBeLessThan(m.medals[2]);
      expect(m.room ?? m.scene, m.title).toBeDefined();
      expect([0, ...m.medals].map((n) => medalFor(m, n))).toEqual([0, 1, 2, 3]);
      if (m.scene) expect(machineOf(m.scene)).toBe(m);
    }
  });

  it('keeps a best for every hero alone and for every size of crew', () => {
    expect(saveScore('rush', 500, [1])).toBe(true);
    expect(saveScore('rush', 400, [1])).toBe(false);
    expect(saveScore('rush', 400, [2])).toBe(true);
    expect(saveScore('rush', 900, [1, 2])).toBe(true);
    expect([bestScore('rush', [1]), bestScore('rush', [2]), bestScore('rush', [0, 3]), bestEver('rush')]).toEqual([500, 400, 900, 900]);
    expect(bestEver('air')).toBe(0);
  });

  it('keeps the old best waves, and takes nothing from a machine it does not know', () => {
    saveWave(9, [0]);
    expect(bestScore('night', [0])).toBe(9);
    expect(saveScore('pinball', 9999, [0])).toBe(false);
    expect(saveScore('rush', NaN, [0])).toBe(false);
  });

  it('warms up for three waves and never again', () => {
    for (const n of [1, 2, 3]) {
      expect(warmUp(n).count).toBeLessThan(1);
      expect(warmUp(n).speed).toBeLessThan(1);
    }
    for (const n of [4, 13, 14, 15]) expect(warmUp(n)).toMatchObject({ count: 1, speed: 1, boss: 1 });
  });
});

describe('results from the host', () => {
  const line = { damage: 1, beaten: 1, combo: 1, lives: 0, helped: 0, farts: 2 };
  const show = (more: object) =>
    isShow({ n: 1, what: 'results', data: { title: 'Rooftop Rush', small: '', crew: [{ kind: 0, robot: false, line }], ...more } });
  it('takes a score, a medal and times that make sense, and nothing else', () => {
    const times = { laps: [[1, 3000]], total: 3000, whole: false, crew: 2 };
    expect(show({ machine: 'rush', score: 700, medal: 1 })).toBe(true);
    expect(show({ times })).toBe(true);
    for (const bad of [
      { machine: 'rush', score: 'x' },
      { medal: 9 },
      { times: { ...times, laps: [[99, 1]] } },
      { times: { ...times, total: -4 } },
      { times: 'fast' },
    ])
      expect(show(bad), JSON.stringify(bad)).toBe(false);
  });
});
