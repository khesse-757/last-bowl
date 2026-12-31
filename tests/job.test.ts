import { STEP } from '../src/sim/scenes/finale';
import { describe, expect, it } from 'vitest';
import { hitFoe } from '../src/sim/combat';
import { startScene } from '../src/sim/scenes';
import { ROOMS } from '../src/sim/rooms';
import { FOE, HERO } from '../src/sim/state';
import { jobOf } from '../src/ui/job';
import things from '../src/assets/things/book.json';
import { hold, world } from './helpers';

const scene = (n: number, part = 0, crew: number[] = [HERO.jarl]) => {
  const w = world(
    ROOMS.findIndex((r) => r.scene === n),
    crew,
  );
  startScene(w, part);
  return w;
};

describe('the one line that says the job', () => {
  it.each([2, 3, 4, 5, 6, 7, 8])('scene %i always has one, short enough for a phone', (n) => {
    // the last scene opens with something to look at
    const w = scene(n, n === 8 ? STEP.wheel : 0);
    hold(w, 0, 5);
    const job = jobOf(w)!;
    expect(job.text.length).toBeLessThan(26);
    expect(job.text).toBe(job.text.toUpperCase());
  });

  it('counts the bells, and points at the ones that are left', () => {
    const w = scene(4);
    expect(jobOf(w)).toMatchObject({ text: 'RING THE BELLS', done: 0, all: 4 });
    const bell = w.foes.find((f) => f.kind === FOE.lever)!;
    hitFoe(w, bell, { damage: 20, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    hold(w, 0, 30);
    expect(jobOf(w)).toMatchObject({ done: 1, all: 4 });
    expect(jobOf(w)!.goals).toHaveLength(3);
  });

  it('counts the machines, and the red button of the kitchen', () => {
    expect(jobOf(scene(6))).toMatchObject({ text: 'BREAK THE MACHINES', done: 0, all: 3 });
    expect(jobOf(scene(2, 1))).toMatchObject({ text: 'HIT THE RED BUTTON', done: 0, all: 1 });
    expect(jobOf(scene(2, 1, [0, 1, 2]))).toMatchObject({ text: 'HIT THE RED BUTTONS', done: 0, all: 2 });
  });

  it('has a drawing for everything you break or press', () => {
    for (const name of ['redbutton', 'bell', 'planks', 'machine', 'slats', 'boxes', 'colddoor', 'goarrow', 'neon', 'dropped'])
      expect(things).toHaveProperty(name);
  });
});
