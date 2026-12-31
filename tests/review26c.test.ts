import { describe, expect, it } from 'vitest';
import { hitFoe } from '../src/sim/combat';
import { startScene } from '../src/sim/scenes';
import { TOP } from '../src/sim/scenes/ascent';
import { DOWN, KNOWS, STEP } from '../src/sim/scenes/finale';
import { theMoon } from '../src/sim/scenes/moon';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, FOE, MODE, PHASE, ZONE, type Foe } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { BTN, hold, world } from './helpers';

const scene = (n: number, part: number, crew = [0]): World => {
  const w = world(FIRST_SCENE + n - 1, crew, 5);
  startScene(w, part);
  return w;
};
const finish = (w: World, f: Foe): void =>
  hitFoe(w, f, { damage: 99999, dir: 1, push: 0, lift: 0, stunMs: 0, freezeMs: 0, who: 0, from: 'melee' });
const summit = (hero: number, x: number, face: number): World => {
  const w = scene(8, STEP.climb, [hero]);
  Object.assign(w.heroes[0]!, { x, y: TOP.y, homeX: x, homeY: TOP.y, vy: 0, grounded: 1 });
  hold(w, 0, 4);
  expect(w.run.part).toBe(STEP.last);
  Object.assign(w.heroes[0]!, { face });
  return w;
};

describe('what the reviewer of Part C found', () => {
  it.each([0, 1, 2, 3].flatMap((hero) => [240, 380, 520].flatMap((x) => [-1, 1].map((face) => [hero, x, face] as const))))(
    'hero %i at %i facing %i hits the last moon with the first Special',
    (hero, x, face) => {
      const w = summit(hero, x, face);
      hold(w, BTN.special, 4);
      for (let n = 0; n < 420 && w.run.part === STEP.last; n++) w.step([0, 0, 0, 0]);
      expect(w.run.part).toBe(STEP.dinner);
    },
  );

  it('the crew falls all the way down in one piece, and is never moved in one jump', () => {
    const w = summit(0, 380, 1);
    hold(w, BTN.special, 4);
    for (let n = 0; n < 420 && w.run.part === STEP.last; n++) w.step([0, 0, 0, 0]);
    let { y } = w.heroes[0]!;
    for (let n = 0; n < DOWN.camera; n++) {
      w.step([0, 0, 0, 0]);
      expect(Math.abs(w.heroes[0]!.y - y)).toBeLessThan(22);
      y = w.heroes[0]!.y;
    }
    expect(y).toBeCloseTo(234, 0);
  });

  it.each([
    [4, 3, FOE.coo],
    [5, 2, FOE.hog],
    [6, 2, FOE.champ],
  ])('scene %i: a boss who falls while the last hero is down does not end in GAME OVER', (n, part, kind) => {
    const w = scene(n, part);
    for (let k = 0; k < 4000 && !w.foes.some((f) => f.kind === kind && f.mode !== MODE.dying); k++) {
      Object.assign(w.heroes[0]!, { hp: 100, safe: 10 });
      w.step([0, 0, 0, 0]);
    }
    for (let k = 0; k < 320; k++) {
      Object.assign(w.heroes[0]!, { hp: 100, safe: 10 });
      w.step([0, 0, 0, 0]);
    }
    const f = w.foes.find((o) => o.kind === kind)!;
    expect(f).toBeDefined();
    w.run.bowls = 1;
    Object.assign(w.heroes[0]!, { act: ACT.down, t: 0, hp: 0, safe: 0 });
    // he has had his joke
    if (kind === FOE.champ) Object.assign(w.run, { a: 1, b: 1 });
    Object.assign(f, { hp: 1, mode: MODE.dazed });
    finish(w, f);
    for (let k = 0; k < 900 && w.run.phase === PHASE.fight; k++) w.step([0, 0, 0, 0]);
    expect(w.run.phase).toBe(PHASE.done);
  });

  it('the roofs hold until the moon has come through them', () => {
    const w = scene(8, STEP.sky);
    const roofs = () => w.zones.filter((z) => z.kind === ZONE.plat && z.y < 150).length;
    expect(roofs()).toBe(2);
    theMoon(w)!.hp = 1;
    hold(w, 0, 3);
    expect(w.run.part).toBe(STEP.falls);
    expect(roofs()).toBe(2);
    hold(w, 0, 60);
    expect(roofs()).toBe(0);
  });

  it('getting to the last scene does not count as having seen the ending', () => {
    const w = scene(8, 0);
    expect((w.run.firsts >> KNOWS) & 1).toBe(0);
  });
});
