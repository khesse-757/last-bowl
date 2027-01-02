import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { BTN, type Inputs } from '../src/sim/input';
import { enterRoom } from '../src/sim/scenes';
import { MEDALS, medalOf, timesOf, TURBO, wild } from '../src/sim/scenes/fresh';
import { FIRST_SCENE, FRESH } from '../src/sim/scenes/rooms';
import { FOE, MODE, PHASE, type Foe } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { world } from './helpers';

const room = (crew: number[] = [0], seed = 3): World => world(FIRST_SCENE + FRESH - 1, crew, seed);
const press = (w: World, bits: number, steps: number): string[] => {
  const seen: string[] = [];
  for (let n = 0; n < steps; n++) {
    w.step([bits, 0, 0, 0] as Inputs);
    seen.push(...w.events.map((e) => e.type));
  }
  return seen;
};
/** One stinker of this size at this spot, and nothing else. */
const only = (w: World, tag: number, x: number, y: number): Foe => {
  const f = w.foes[0]!;
  Object.assign(f, { tag, x, y, vx: 0, vy: 0, t: 40 });
  w.foes = [f];
  return f;
};

describe('Clear the Air', () => {
  it.each([0, 1, 2, 3])('hero %i flies for as long as Jump is held and there is gas', (kind) => {
    const w = room([kind]);
    w.foes = [only(w, 1, 30, 60)];
    press(w, BTN.jump, 90);
    const me = w.heroes[0]!;
    expect(me.grounded).toBe(0);
    expect(me.y).toBeLessThan(130);
    expect(me.gas).toBeLessThan(25);
    press(w, BTN.jump, 60);
    expect(me.gas).toBeLessThan(10);
    press(w, 0, 200);
    expect(me.grounded).toBe(1);
    expect(me.gas).toBeGreaterThan(30);
  });

  it('a stinker splits in two, and in two again, and the small ones are gone for good', () => {
    const w = room();
    const count = (tag: number) => w.foes.filter((f) => f.tag === tag && f.mode !== MODE.dying).length;
    const pop = () => {
      const f = w.foes.reduce((a, b) => (b.tag > a.tag ? b : a));
      f.t = 40;
      w.gas.emit(f.x, f.y, 0, 0, 0, 1, 0);
      w.gas.puffs.at(-1)!.age = 10;
      w.step([0, 0, 0, 0]);
      w.gas.puffs.length = 0;
    };
    w.heroes[0]!.x = 600;
    only(w, 3, 200, 100);
    pop();
    expect([count(3), count(2)]).toEqual([0, 2]);
    pop();
    expect([count(2), count(1)]).toEqual([1, 2]);
    const { d } = w.run;
    pop();
    pop();
    expect(w.run.d).toBeGreaterThan(d);
  });

  it('every other button lets it all out at once: wide with a full belly, and nothing without gas', () => {
    for (const bit of [BTN.smash, BTN.shoot, BTN.support, BTN.special]) {
      const w = room();
      only(w, 1, w.heroes[0]!.x + 90, 210);
      expect(press(w, bit, 2)).toContain('airblast');
      expect(w.run.c).toBe(1);
      expect(w.heroes[0]!.act).toBe(0);
    }
    const empty = room();
    empty.heroes[0]!.grounded = 0;
    empty.heroes[0]!.y = 100;
    empty.heroes[0]!.gas = 5;
    expect(press(empty, BTN.smash, 2)).not.toContain('airblast');
  });

  it('holding the button is one blast and not ten', () => {
    const w = room();
    only(w, 1, 40, 60);
    expect(press(w, BTN.smash, 120).filter((e) => e === 'airblast')).toHaveLength(1);
  });

  it('a nose in the stink costs the chain and some gas, but never health', () => {
    const w = room();
    const me = w.heroes[0]!;
    press(w, 0, 80);
    only(w, 3, me.x + 6, me.y - 20);
    Object.assign(w.run, { a: 8, spawnT: 100 });
    me.safe = 0;
    const { hp } = me;
    expect(press(w, 0, 2)).toContain('cough');
    expect(w.run.a).toBe(0);
    expect(me.gas).toBeLessThan(40);
    expect(me.hp).toBe(hp);
  });

  it('standing is good for a hop and not for more', () => {
    const w = room();
    const me = w.heroes[0]!;
    me.gas = 0;
    press(w, 0, 300);
    expect(me.gas).toBeGreaterThan(30);
    expect(me.gas).toBeLessThan(50);
  });

  it('bursting them fills the gauge, full is endless for five seconds, and then it is over', () => {
    const w = room();
    const me = w.heroes[0]!;
    me.gas = 95;
    only(w, 1, me.x + 60, me.y - 20);
    w.foes.push({ ...w.foes[0]!, id: 998, x: 30, y: 70 });
    w.gas.emit(me.x + 60, me.y - 20, 0, 0, 0, 1, 0);
    w.gas.puffs.at(-1)!.age = 10;
    expect(press(w, 0, 2)).toContain('turbo');
    expect(wild(w, me)).toBe(true);
    w.foes = [only(w, 1, 30, 70)];
    press(w, BTN.jump, TURBO - 20);
    expect(wild(w, me)).toBe(true);
    expect(me.grounded).toBe(0);
    me.x = 400;
    press(w, 0, 30);
    expect(wild(w, me)).toBe(false);
    expect(me.gas).toBeLessThan(45);
  });

  it('everybody gets his Special back after the round', () => {
    const w = room([0, 1, 2, 3]);
    const had = [90, 0, 37, 100];
    w.heroes.forEach((h, i) => (h.special = had[i]!));
    enterRoom(w, FIRST_SCENE + FRESH - 1);
    expect(w.heroes.map((h) => h.special)).toEqual([0, 0, 0, 0]);
    w.run.b = 2;
    while (w.run.phase !== PHASE.done) press(w, BTN.special, 1);
    enterRoom(w, FIRST_SCENE + 3);
    expect(w.heroes.map((h) => h.special)).toEqual(had);
  });

  it('clean air brings a larger group and some time', () => {
    const w = room();
    const before = [w.foes.length, w.run.b] as const;
    w.foes = [];
    expect(press(w, 0, 1)).toContain('timewon');
    expect(w.foes.length).toBeGreaterThan(before[0]);
    expect(w.run.b).toBeGreaterThan(before[1]);
  });

  it('pays more in a chain, and has three medals', () => {
    expect([timesOf(1), timesOf(6), timesOf(90)]).toEqual([1, 3, 10]);
    expect([0, ...MEDALS].map(medalOf)).toEqual([0, 1, 2, 3]);
  });

  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])(
    'robots %j clear some of it, it always ends, and nothing of it stays in the story',
    (crew) => {
      const w = room(crew);
      const bots = crew.map((_, i) => new Bot(i, 5 + i));
      while (w.run.phase !== PHASE.done && w.run.tick < 60 * 240)
        w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs);
      expect(w.run.phase).toBe(PHASE.done);
      if (process.env.SHOW)
        console.warn(crew.join(), 'score', w.run.d, 'chain', w.run.c, 'group', w.run.wave, 'seconds', Math.round(w.run.tick / 60));
      expect(w.run.d).toBeGreaterThan(1000);
      expect(w.foes.filter((f) => f.kind === FOE.crate)).toHaveLength(0);
      enterRoom(w, FIRST_SCENE + 3);
      expect(w.heroes[0]!.special).toBe(0);
      expect(w.heroes[0]!.airUsed).toBe(0);
    },
  );
});
