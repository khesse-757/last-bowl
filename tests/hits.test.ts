import { describe, expect, it } from 'vitest';
import things from '../src/assets/things/book.json';
import { leftOf, wornOf } from '../src/render/answers';
import { answers, NEED, placeOf } from '../src/sim/answers';
import { hitFoe, type Hit } from '../src/sim/combat';
import { startScene } from '../src/sim/scenes';
import { HERS, theCoo } from '../src/sim/scenes/bigCoo';
import { putWok } from '../src/sim/scenes/blue/beam';
import { KIND } from '../src/sim/scenes/blue/plan';
import { STEP } from '../src/sim/scenes/finale';
import { things as all } from '../src/sim/scenes/kit';
import { ROOFS_PART } from '../src/sim/scenes/rooftops';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE, MODE, SHOT, ZONE } from '../src/sim/state';
import { TRIP } from '../src/sim/ball';
import { hold, world } from './helpers';

const blue = (part: number, crew = [0]) => {
  const w = world(FIRST_SCENE + 7, crew, 5);
  startScene(w, part);
  hold(w, 0, 2);
  return w;
};
const hit = (from: Hit['from'], damage = 20): Hit => ({ damage, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from });
const SAYS = ['works', 'barely', 'nope'];
/** What one hit says, and nothing else may say it too. */
const says = (w: ReturnType<typeof blue>, f: Parameters<typeof hitFoe>[1], from: Hit['from']) => {
  w.events = [];
  f.flash = 0;
  hitFoe(w, f, hit(from));
  const said = w.events.filter((e) => SAYS.includes(e.type));
  expect(said).toHaveLength(1);
  return { type: said[0]!.type, need: said[0]!.n, hits: w.events.some((e) => e.type === 'hit'), flash: f.flash };
};

describe('every hit says what it did', () => {
  it('a gun: fists are a chip that points at a wok, a beam is a crunch', () => {
    const w = blue(STEP.siege);
    const gun = all(w, FOE.gun)[0]!;
    expect(says(w, gun, 'melee')).toMatchObject({ type: 'barely', need: NEED.beam });
    expect(placeOf(w, gun, NEED.beam)).not.toBeNull();
    expect(says(w, gun, 'beam').type).toBe('works');
    expect(says(w, gun, 'back').type).toBe('works');
  });
  it('an eye: always something', () => {
    const w = blue(STEP.siege);
    for (const from of ['melee', 'shot', 'punt', 'sky', 'signature'] as const)
      expect(says(w, all(w, FOE.eye)[0]!, from).type).toBe('works');
  });
  it('a clamp whose turn it is not: a clang, no flash, a lock, and the way to the one that is open', () => {
    const w = blue(STEP.inside);
    const clamps = all(w, FOE.clamp);
    for (const f of clamps.filter((c) => c.tag !== KIND.beam)) {
      const { hp } = f;
      expect(says(w, f, 'melee')).toEqual({ type: 'nope', need: NEED.lock, hits: false, flash: 0 });
      expect(f.hp).toBe(hp);
      const to = placeOf(w, f, NEED.lock)!;
      expect(to.x).toBe(clamps.find((c) => c.tag === KIND.beam)!.x);
    }
    putWok(w, 236, 234, 0);
    expect(
      says(
        w,
        clamps.find((c) => c.tag === KIND.beam)!,
        'melee',
      ),
    ).toMatchObject({ type: 'barely', need: NEED.beam });
  });
  it('a clamp under mold: a clang and a cloud of gas, and without the mold a crunch', () => {
    const w = blue(STEP.deeper);
    const f = all(w, FOE.clamp).find((c) => c.tag === KIND.mold)!;
    expect(says(w, f, 'melee')).toMatchObject({ type: 'nope', need: NEED.gas });
    w.zones = w.zones.filter((z) => z.kind !== ZONE.mold);
    expect(says(w, f, 'melee').type).toBe('works');
  });
  it('bosses: dizzy is a crunch, and nobody is hurt while she only arrives', () => {
    const w = world(FIRST_SCENE + 3, [0], 5);
    startScene(w, ROOFS_PART.fight);
    const f = theCoo(w)!;
    f.mode = MODE.dazed;
    expect(says(w, f, 'melee').type).toBe('works');
    w.run.part = ROOFS_PART.comes;
    expect(says(w, f, 'melee')).toMatchObject({ type: 'nope', need: NEED.nothing });
  });
  it('gas hangs around, so it only speaks through what it does', () => {
    const w = blue(STEP.inside);
    w.events = [];
    hitFoe(w, all(w, FOE.clamp)[2]!, hit('gas'));
    expect(w.events.filter((e) => SAYS.includes(e.type))).toEqual([]);
  });
  it('cracks come in four stages, and every picture is there', () => {
    const w = blue(STEP.inside);
    const f = all(w, FOE.clamp)[0]!;
    const stages = [1, 0.9, 0.7, 0.45, 0.2, 0.01].map((u) => ((f.hp = f.max * u), wornOf(w, f)));
    expect(stages).toEqual([0, 1, 2, 3, 4, 4]);
    expect(leftOf(w, f)).toBeCloseTo(0.01);
    for (const sheet of ['cracks', 'plasters'] as const) for (let n = 0; n < 4; n++) expect(things[sheet].clips).toHaveProperty(`c${n}`);
    expect(Object.keys(things.needs.clips)).toHaveLength(Object.keys(NEED).length - 1);
    expect(answers({ kind: FOE.sock })).toBe(false);
  });
});

describe('Big Coo and the Punt', () => {
  const ring = (left: number, look: number) => {
    const w = world(FIRST_SCENE + 3, [1], 5);
    startScene(w, ROOFS_PART.fight);
    hold(w, 0, 3);
    const f = theCoo(w)!;
    Object.assign(f, { x: HERS.x + 260, mode: MODE.calm, rest: 99 });
    w.shots.push({
      id: 900,
      kind: SHOT.ball,
      owner: 0,
      x: HERS.x,
      y: HERS.y - 12,
      vx: 1,
      vy: 0,
      t: 1,
      roll: 1,
      look,
      low: 0,
      last: 0,
      left,
    });
    hitFoe(w, all(w, FOE.lever)[0]!, hit('punt', 34));
    return { w, f };
  };
  it('dazes her from the other end of the roof', () => {
    const { f } = ring(1, TRIP.cannon);
    expect(f.mode).toBe(MODE.dazed);
    expect(f.hp).toBeLessThan(f.max);
  });
  it('an ordinary ball does not, and the bell is back in a moment', () => {
    const { w, f } = ring(0, TRIP.out);
    expect(f.mode).not.toBe(MODE.dazed);
    w.shots = [];
    for (let n = 0; n < 60; n++) w.step([0, 0, 0, 0]);
    expect(all(w, FOE.lever)).toHaveLength(1);
  });
});
