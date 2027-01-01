import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { BTN, type Inputs } from '../src/sim/input';
import { startScene } from '../src/sim/scenes';
import { courseTask, drillPart, heroPart, HEROES } from '../src/sim/scenes/courses';
import { FIRST_SCENE, SCHOOL } from '../src/sim/scenes/rooms';
import { cheers, schoolOut, taskOf } from '../src/sim/scenes/school';
import { ACT, FOE } from '../src/sim/state';
import { PARTNERS } from '../src/sim/training';
import { DRILL_SAYS, SAYS } from '../src/ui/lessonBoard';
import { world } from './helpers';

const open = (hero: number, part: number) => {
  const w = world(FIRST_SCENE + SCHOOL - 1, [hero], 4);
  startScene(w, part);
  return w;
};

/** What the picture says, in buttons. */
const DOES: Readonly<Record<string, (t: number) => number>> = {
  sky: (t) => (t % 70 < 10 ? BTN.jump : t % 70 > 20 && t % 70 < 26 ? BTN.smash : 0),
  wall: () => BTN.down,
  laugh: (t) => (t % 40 < 5 ? BTN.support : 0),
  punt: (t) => (t % 110 < 80 ? BTN.shoot : 0),
  again: (t) => (t % 10 < 5 ? BTN.shoot : 0),
  car: (t) => (t % 40 < 5 ? BTN.support : 0),
  charge: (t) => (t % 150 < 125 ? BTN.shoot : 0),
  ink: (t) => (t % 40 < 5 ? BTN.support : 0),
  road: (t) => (t % 70 < 10 ? BTN.jump : t % 70 > 18 && t % 70 < 24 ? BTN.special : 0),
  cards: (t) => (t % 90 < 50 ? BTN.jump : 0) | (t % 90 > 16 && t % 20 < 6 ? BTN.shoot : 0),
  camp: (t) => (t < 5 ? BTN.support : 0),
};

describe.each([0, 1, 2, 3])('what only hero %i can do', (hero) => {
  it('is two or three things, and takes half a minute', () => {
    const w = open(hero, heroPart(hero));
    const seen: string[] = [];
    for (let n = 0; n < 1800 && !schoolOut(w); n++) {
      const { id } = taskOf(w)!;
      if (seen.at(-1) !== id) seen.push(id);
      w.step([cheers(w) ? 0 : DOES[id]!(w.run.partT), 0, 0, 0] as Inputs);
    }
    expect(schoolOut(w), seen.join()).toBe(true);
    expect(seen).toEqual(HEROES[hero]!.map((t) => t.id));
    expect(seen.length).toBeGreaterThan(1);
    expect(seen.length).toBeLessThan(4);
  });
  it('waits for as long as it takes', () => {
    HEROES[hero]!.forEach((t, n) => {
      const w = open(hero, heroPart(hero) + n);
      for (let k = 0; k < 900; k++) w.step([0, 0, 0, 0]);
      expect(taskOf(w)?.id).toBe(t.id);
      expect(w.heroes[0]!.act).not.toBe(ACT.down);
    });
  });
});

describe('the drills', () => {
  it.each(PARTNERS.filter((k) => k !== FOE.dog).map((k) => [k]))(
    'enemy %i can be beaten by every hero, one round, and nobody goes down',
    (kind) => {
      const took = [0, 1, 2, 3].map((hero) => {
        const w = open(hero, drillPart(kind));
        const bot = new Bot(0, 9 + hero);
        for (let n = 0; n < 60 * 150 && !schoolOut(w); n++) {
          w.step([bot.think(w), 0, 0, 0]);
          expect(w.heroes[0]!.act).not.toBe(ACT.down);
        }
        expect(schoolOut(w), `hero ${hero}`).toBe(true);
        return Math.round(w.run.c / 6) / 10;
      });
      if (process.env.SHOW) console.warn('kind', kind, took.join(' '));
    },
  );
  it('the dog wants company and nothing else', () => {
    const w = open(0, drillPart(FOE.dog));
    for (let n = 0; n < 2400 && !schoolOut(w); n++) {
      const dog = w.foes.find((f) => f.kind === FOE.dog);
      const gap = dog ? dog.x - w.heroes[0]!.x : 0;
      w.step([Math.abs(gap) > 20 ? (gap > 0 ? BTN.right : BTN.left) : BTN.down, 0, 0, 0] as Inputs);
    }
    expect(schoolOut(w)).toBe(true);
  });
});

it('everything has a line of five words at most', () => {
  for (const t of HEROES.flat()) expect(SAYS[t.id]?.words.split(' ').length, t.id).toBeLessThanOrEqual(5);
  for (const k of PARTNERS) {
    expect(DRILL_SAYS[k]?.words.split(' ').length, String(k)).toBeLessThanOrEqual(5);
    expect(courseTask(drillPart(k))?.kind).toBe(k);
  }
});
