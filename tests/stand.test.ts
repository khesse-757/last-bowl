import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { hitFoe } from '../src/sim/combat';
import { tryAgain } from '../src/sim/bowls';
import { startScene } from '../src/sim/scenes';
import { boyzOf } from '../src/sim/scenes/blue/boyz';
import { clap, redFloor, sweep } from '../src/sim/scenes/blue/claps';
import { EYES } from '../src/sim/scenes/blue/eyes';
import { landed, nowOf, pieces } from '../src/sim/scenes/blue/now';
import { BOWL, CLAP, NOW, STAND } from '../src/sim/scenes/blue/plan';
import { STEP } from '../src/sim/scenes/finale';
import { thing } from '../src/sim/scenes/kit';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, FOE, PHASE, type Hero } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { BTN, world } from './helpers';

const at = (crew = [0], robots = 0, part: number = STEP.stand): World => {
  const w = world(FIRST_SCENE + 7, crew, 5);
  w.run.robots = robots;
  startScene(w, part);
  return w;
};
const me = (w: World): Hero => w.heroes[0]!;
/** Nobody attacks, nobody gets hurt. */
const calm = (w: World): void => {
  w.run.d = 9999;
  for (const h of w.heroes) h.safe = 20;
};
type Keys = (n: number) => [number, number, number, number];
function run(
  w: World,
  steps: number,
  keys: Keys = () => [0, 0, 0, 0],
  quiet = true,
): { type: string; who: number; n: number; at: number }[] {
  const seen: { type: string; who: number; n: number; at: number }[] = [];
  for (let n = 0; n < steps; n++) {
    if (quiet) calm(w);
    w.step(keys(n));
    for (const e of w.events) seen.push({ type: e.type, who: e.who, n: e.n, at: n });
  }
  return seen;
}
const fill = (w: World, i = 0): void => void (w.heroes[i]!.special = 100);
const until = (w: World, fits: () => boolean, most = 900, keys: Keys = () => [0, 0, 0, 0]): number => {
  for (let n = 0; n < most; n++) {
    if (fits()) return n;
    calm(w);
    w.step(keys(n));
  }
  return -1;
};

describe('a Special that has to be earned', () => {
  it('nobody gets a full one, and nobody may bring one', () => {
    const w = at([0, 1]);
    for (const h of w.heroes.slice(0, 2)) expect(h.special).toBeLessThanOrEqual(STAND.cap);
    run(w, 300);
    expect(nowOf(w)).toBeUndefined();
    const v = at([2], 0, STEP.deeper);
    me(v).special = 100;
    v.foes = v.foes.filter((f) => f.kind !== FOE.clamp);
    until(v, () => v.run.part === STEP.stand);
    expect(v.run.part).toBe(STEP.stand);
    expect(me(v).special).toBeLessThanOrEqual(STAND.cap + 1);
  });
  it('a blister fills his a lot and his friends a little less', () => {
    const w = at([0, 1]);
    const f = thing(w, FOE.blister, 300, 160, 26);
    const had = w.heroes.map((h) => h.special);
    hitFoe(w, f, { damage: 99, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    expect(w.heroes[0]!.special - had[0]!).toBeGreaterThanOrEqual(STAND.blister);
    expect(w.heroes[1]!.special - had[1]!).toBeCloseTo(STAND.friend, 3);
  });
});

describe('red floor', () => {
  it.each([
    ['a clap', (w: World) => void clap(w, 380), 0],
    ['a sweep', (w: World) => void sweep(w, EYES[0], 0), 1],
  ])('%s hurts whoever stays, and nobody who leaves', (_, make) => {
    for (const stays of [true, false]) {
      const w = at([0]);
      Object.assign(me(w), { x: 380, safe: 0 });
      make(w);
      let hurt = false;
      let warned = 0;
      for (let n = 0; n < 190; n++) {
        w.run.d = 9999;
        const red = redFloor(w)[0];
        if (red && red.left > 0) warned++;
        me(w).safe = 0;
        // once the hands have made up their mind he walks, as fast as he can
        const bits =
          !stays && n > CLAP.locks && red && me(w).x > red.from - 12 && me(w).x < red.to + 12
            ? me(w).x < (red.from + red.to) / 2
              ? BTN.left
              : BTN.right
            : 0;
        w.step([bits, 0, 0, 0]);
        hurt ||= w.events.some((e) => e.type === 'hurt');
      }
      expect(hurt, stays ? 'stays' : 'leaves').toBe(stays);
      expect(warned).toBeGreaterThan(60);
    }
  });
});

describe('NOW', () => {
  it('four drums, then gold for about two seconds', () => {
    const w = at([0]);
    fill(w);
    const seen = run(w, 400).filter((e) => ['nowring', 'drum', 'gold', 'blown'].includes(e.type));
    expect(seen.map((e) => e.type)).toEqual(['nowring', 'drum', 'drum', 'drum', 'drum', 'gold', 'blown']);
    const gold = seen.find((e) => e.type === 'gold')!.at;
    expect(seen.at(-1)!.at - gold).toBeGreaterThan(110);
    expect(seen.at(-1)!.at - gold).toBeLessThan(150);
  });
  it('a miss costs half of the bar and one more round, never the fight', () => {
    for (const early of [true, false]) {
      const w = at([0]);
      fill(w);
      until(w, () => !!nowOf(w));
      const seen = run(w, 300, (n) => [early && n > 20 && n < 24 ? BTN.special : 0, 0, 0, 0]);
      expect(seen.some((e) => e.type === 'missed')).toBe(true);
      expect(me(w).special).toBeGreaterThanOrEqual(NOW.left);
      expect(me(w).special).toBeLessThan(70);
      expect(pieces(w)).toBe(0);
      expect(w.run.part).toBe(STEP.stand);
      fill(w);
      expect(until(w, () => !!nowOf(w))).toBeGreaterThanOrEqual(0);
    }
  });
});

/** The moment it is gold, `who` press it one after the other, `gap` steps apart. */
function land(w: World, who: number[], gap = 20): void {
  who.forEach((i) => fill(w, i));
  until(w, () => nowOf(w)?.t === NOW.gold + 4);
  run(
    w,
    gap * who.length + 4,
    (n) =>
      [0, 1, 2, 3].map((i) => (who.includes(i) && n >= who.indexOf(i) * gap && n < who.indexOf(i) * gap + 3 ? BTN.special : 0)) as [
        number,
        number,
        number,
        number,
      ],
  );
}

describe('everybody lands one', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1]], [[2, 3, 0]], [[0, 1, 2, 3]], [[1, 1]]])(
    'crew %j: a piece for each, the others come in, and then the last fart',
    (crew) => {
      const w = at(crew);
      land(
        w,
        crew.map((_, i) => i),
      );
      const seen: string[] = [];
      let still = true;
      for (let n = 0; n < 900 && w.run.part === STEP.stand; n++) {
        calm(w);
        const was = w.heroes.map((h) => h.x);
        w.step([BTN.right, BTN.jump, 0, 0]);
        for (const e of w.events) seen.push(e.type);
        // while time stands still, nobody moves
        if (boyzOf(w) && boyzOf(w)!.t > 3) still &&= w.heroes.every((h, i) => h.x === was[i]);
      }
      expect(still).toBe(true);
      expect(seen.filter((t) => t === 'cameo')).toHaveLength(4 - crew.length);
      expect(seen.filter((t) => t === 'cameohit')).toHaveLength(4 - crew.length);
      expect(w.run.part).toBe(STEP.last);
    },
  );
  it('whoever was not ready gets a ring of his own', () => {
    const w = at([0, 1]);
    fill(w);
    until(w, () => nowOf(w)?.t === NOW.gold + 4);
    run(w, 4, () => [BTN.special, 0, 0, 0]);
    expect([landed(w, 0), landed(w, 1)]).toEqual([true, false]);
    until(w, () => !nowOf(w));
    expect(pieces(w)).toBe(1);
    land(w, [1]);
    expect(until(w, () => w.run.part === STEP.last, 900)).toBeGreaterThan(0);
  });
});

describe('robots in the last stand', () => {
  it('a robot never takes it away from a person, and follows at once', () => {
    const w = at([0, 1, 2, 3], 0b1110);
    const bots = [1, 2, 3].map((i) => new Bot(i, 20 + i));
    const think = (mine: number): [number, number, number, number] => [mine, ...(bots.map((b) => b.think(w)) as [number, number, number])];
    for (let k = 0; k < 1200; k++) {
      calm(w);
      me(w).special = 0;
      for (const i of [1, 2, 3]) fill(w, i);
      w.step(think(0));
      expect(w.run.b).toBe(0);
      expect(nowOf(w)).toBeUndefined();
    }
    fill(w);
    until(
      w,
      () => nowOf(w)?.t === NOW.gold + 10,
      900,
      () => think(0),
    );
    expect(w.run.b).toBe(0);
    const from = w.run.tick;
    until(
      w,
      () => pieces(w) === 4,
      400,
      (n) => think(n < 3 ? BTN.special : 0),
    );
    expect(pieces(w)).toBe(4);
    expect(w.run.tick - from).toBeLessThan(300);
  });
});

describe('four Specials at once', () => {
  it.each([4, 20, 24, 28, 32])('The Big One cuts nobody out of his piece, %i steps apart', (gap) => {
    const w = at([0, 1, 2, 3]);
    land(w, [0, 1, 2, 3], gap);
    // whoever came too late for the gold gets another ring
    for (let k = 0; k < 4 && w.run.part === STEP.stand; k++) {
      if (until(w, () => w.run.part === STEP.last, 700) >= 0) break;
      const late = [0, 1, 2, 3].filter((i) => !landed(w, i));
      expect(late.length).toBeGreaterThan(0);
      land(w, late, 6);
    }
    expect(w.run.part).toBe(STEP.last);
  });
});

describe('a robot who was down at the wrong moment', () => {
  it('gets a ring of his own, once every person has had his', () => {
    const w = at([0, 1], 0b10);
    const bot = new Bot(1, 21);
    fill(w);
    until(w, () => nowOf(w)?.t === NOW.gold + 2);
    Object.assign(w.heroes[1]!, { act: ACT.down, t: 0, hp: 0, special: 0 });
    run(w, 4, () => [BTN.special, 0, 0, 0]);
    until(w, () => !nowOf(w), 400);
    expect([landed(w, 0), landed(w, 1)]).toEqual([true, false]);
    Object.assign(w.heroes[1]!, { act: ACT.free, hp: 100 });
    fill(w, 1);
    expect(
      until(
        w,
        () => w.run.part === STEP.last,
        1500,
        () => [0, bot.think(w), 0, 0],
      ),
    ).toBeGreaterThan(0);
  });
});

describe('played to the end', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1]], [[1, 2, 3]], [[0, 1, 2, 3]]])(
    'crew %j needs between half a minute and two and a half',
    (crew) => {
      const w = at(crew);
      const bots = crew.map((_, i) => new Bot(i, 11 + i * 7));
      let n = 0;
      let lost = 0;
      for (; n < 60 * 240 && w.run.part === STEP.stand; n++) {
        w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as [number, number, number, number]);
        lost += w.events.filter((e) => e.type === 'bowl' && e.n < 0).length;
        if (w.run.phase === PHASE.over) tryAgain(w);
      }
      if (process.env.SHOW) console.log(crew.join(''), Math.round(n / 60), 's', lost, 'lives');
      expect(w.run.part).toBe(STEP.last);
      expect(n).toBeGreaterThan(60 * 25);
      expect(n).toBeLessThan(60 * 150);
      expect(me(w).act).not.toBe(ACT.down);
      expect(Math.abs(me(w).x - BOWL.x)).toBeLessThan(260);
    },
  );
});
