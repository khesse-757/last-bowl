import { describe, expect, it } from 'vitest';
import { hitFoe } from '../src/sim/combat';
import type { Inputs } from '../src/sim/input';
import { tryAgain } from '../src/sim/bowls';
import { launch } from '../src/sim/missiles';
import { startScene } from '../src/sim/scenes';
import { fire, flip, woksOf } from '../src/sim/scenes/blue/beam';
import { gunsOf, holeOf, toll } from '../src/sim/scenes/blue/guns';
import { clampsOf, isOpen, open } from '../src/sim/scenes/blue/inside';
import { BEAM, CLAMPS, KIND, OWN, SLAM, TOLL, WOK } from '../src/sim/scenes/blue/plan';
import { guestsOf } from '../src/sim/scenes/blue/regulars';
import { hatch, puff, slam, stuck } from '../src/sim/scenes/blue/weapons';
import { PIECES, piecesOf, TURNS } from '../src/sim/scenes/ascent';
import { STEP } from '../src/sim/scenes/finale';
import { cakes, fighters } from '../src/sim/scenes/kit';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, FOE, MISSILE, MODE, ZONE, type Foe, type Hero } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { BTN, hold, world } from './helpers';

const at = (part: number, crew = [3]): World => {
  const w = world(FIRST_SCENE + 7, crew, 5);
  startScene(w, part);
  return w;
};
/** Nothing new comes while we look at one thing. */
const calm = (w: World): void => void Object.assign(w.run, { d: 9999 });
const me = (w: World): Hero => w.heroes[0]!;
const put = (w: World, x: number, y = 234): void => void Object.assign(me(w), { x, y, vx: 0, vy: 0, grounded: 1, safe: 0, hp: 100 });
const blow = (w: World, f: Foe, from: 'beam' | 'melee' = 'beam'): void =>
  hitFoe(w, f, { damage: 9999, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from });
/** Steps with a hero who stays where he is. */
function wait(w: World, steps: number, x?: number): Set<string> {
  const seen = new Set<string>();
  for (let n = 0; n < steps; n++) {
    calm(w);
    if (x !== undefined) me(w).x = x;
    w.step([0, 0, 0, 0]);
    for (const e of w.events) seen.add(e.type);
  }
  return seen;
}

describe('a plank that turns over', () => {
  /** How long the fourth piece carries somebody, and how long it is gone. */
  const turn = (crew: number[]) => {
    const w = at(STEP.climb, crew);
    const z = piecesOf(w).find((o) => o.hp === 3)!;
    let [held, gone] = [0, 0];
    for (let n = 0; n < 420; n++) {
      w.run.a = 3000;
      if (z.w > 0) w.heroes.filter((h) => h.on).forEach((h) => Object.assign(h, { x: z.x, y: z.y, vx: 0, vy: 0, grounded: 1 }));
      w.step([0, 0, 0, 0]);
      if (z.w > 0 && !gone) held++;
      if (z.w < 0) gone++;
      else if (gone) break;
    }
    return { held, gone, back: z.w > 0 };
  };
  it('comes back, and holds longer for four than for one', () => {
    const [alone, crew] = [turn([3]), turn([0, 1, 2, 3])];
    expect(alone.back && crew.back).toBe(true);
    expect(crew.held - alone.held).toBe(3 * TURNS.friend);
    expect(crew.gone).toBeLessThan(75);
  });
});

describe('the Blue Beam', () => {
  const shoot = (wok: boolean) => {
    const w = at(STEP.siege);
    const [pan] = woksOf(w);
    put(w, pan!.x - 14);
    const gun = gunsOf(w)[1]!;
    const hp = gun.hp;
    fire(w, gun, gun.tag);
    const events = new Set<string>();
    for (let n = 0; n < BEAM.out; n++) {
      if (wok && n === BEAM.fires - 30) flip(w, pan!);
      for (const e of wait(w, 1, pan!.x - 14)) events.add(e);
    }
    return { lost: hp - gun.hp, hero: me(w).hp, events, gun };
  };
  it('goes back up into its gun when somebody turns the wok, and he is safe behind it', () => {
    const { lost, hero, events, gun } = shoot(true);
    expect(events.has('beamback')).toBe(true);
    expect(lost).toBeGreaterThan(gun.max * TOLL.beam * 0.9);
    expect(hero).toBe(100);
  });
  it('burns whoever stands there with the wok down', () => {
    const { lost, hero, events } = shoot(false);
    expect(events.has('beamback')).toBe(false);
    expect(lost).toBe(0);
    expect(hero).toBeLessThan(90);
  });
  it('one smash puts the wok up', () => {
    const w = at(STEP.siege, [0]);
    const [pan] = woksOf(w);
    put(w, pan!.x - 16);
    me(w).face = 1;
    for (let n = 0; n < 40 && pan!.mode !== MODE.act; n++) {
      calm(w);
      w.step([n % 12 < 3 ? BTN.smash : 0, 0, 0, 0]);
    }
    expect(pan!.mode).toBe(MODE.act);
  });
  it('makes the wok red hot, so the next one belongs to the bell', () => {
    const w = at(STEP.siege);
    const [pan, bell] = woksOf(w);
    put(w, pan!.x - 14);
    fire(w, gunsOf(w)[1]!, 2);
    for (let n = 0; n < BEAM.out + 40; n++) {
      if (n === BEAM.fires - 30) flip(w, pan!);
      wait(w, 1, pan!.x - 14);
    }
    flip(w, pan!);
    flip(w, bell!);
    expect(pan!.mode).toBe(MODE.calm);
    expect(bell!.mode).toBe(MODE.act);
    wait(w, WOK.hot + 10, 60);
    flip(w, pan!);
    expect(pan!.mode).toBe(MODE.act);
  });
  it('stops following at least 700 ms before it burns', () => expect(BEAM.fires - BEAM.follows).toBeGreaterThanOrEqual(42));
  it('is announced for more than 1.5 seconds, and the slam as well', () => {
    expect(BEAM.fires / 60).toBeGreaterThan(1.5);
    expect(SLAM.warn / 60).toBeGreaterThan(1.5);
  });
});

describe('the other four weapons', () => {
  it('a curd that is hit flies into a gun', () => {
    const w = at(STEP.siege, [0]);
    calm(w);
    put(w, 300);
    me(w).face = 1;
    const gun = gunsOf(w)[1]!;
    launch(w, { kind: MISSILE.curd, from: gun.id, x: 344, y: 206, vx: 0, vy: 0 });
    for (let n = 0; n < 60 && gun.hp === gun.max; n++) {
      calm(w);
      w.step([n < 3 ? BTN.smash : 0, 0, 0, 0]);
    }
    expect(gun.hp).toBeLessThan(gun.max * 0.9);
  });
  it('blue fog eats fish cakes, and gas clears it', () => {
    const w = at(STEP.siege);
    put(w, 640);
    w.pickups = [];
    cakes(w, [[200, 220]]);
    const fog = puff(w, 200);
    wait(w, 90, 640);
    expect(w.pickups).toHaveLength(0);
    for (let n = 0; n < 200 && w.zones.includes(fog); n++) {
      if (n % 20 === 0) for (let k = 0; k < 6; k++) w.gas.emit(fog.x, 220, 0, 0, 3);
      wait(w, 1, 640);
    }
    expect(w.zones.includes(fog)).toBe(false);
  });
  it('a pod lets a group out', () => {
    const w = at(STEP.siege);
    hatch(w, 400, 230, 200);
    expect(fighters(w).map((f) => f.kind)).toEqual([FOE.sock, FOE.sock, FOE.can]);
  });
  it('the sky only spares the bright gap, and then it is stuck', () => {
    for (const inside of [true, false]) {
      const w = at(STEP.siege);
      slam(w, 300);
      wait(w, SLAM.down + 2, inside ? 300 : 560);
      expect(me(w).hp < 90, inside ? 'in the light' : 'in the shadow').toBe(!inside);
      wait(w, 60, 300);
      expect(stuck(w)).toBe(true);
      expect(toll(w, gunsOf(w)[0]!, 'melee')).toBeGreaterThan(0.2);
      expect(gunsOf(w)[1]!.y).toBeGreaterThan(170);
    }
  });
});

describe('the siege', () => {
  it('every gun breaks, and the street is a different one after each', () => {
    const w = at(STEP.siege);
    put(w, 480);
    const slabs = () => w.zones.filter((z) => z.kind === ZONE.plat && z.owner > OWN.slab && z.owner < OWN.hole && z.w > 0).length;
    const seen: unknown[] = [];
    for (let n = 0; n < 3; n++) {
      blow(w, gunsOf(w)[0]!);
      wait(w, 100, 480);
      seen.push([slabs(), !!holeOf(w)]);
    }
    expect(seen).toEqual([[1, false], [2, false], [2, true]]); // prettier-ignore
    const bowls = w.run.bowls;
    put(w, 380, 230);
    me(w).grounded = 0;
    wait(w, 60);
    expect(w.run.bowls, 'the hole is a real one').toBe(bowls - 1);
    blow(w, gunsOf(w)[0]!);
    hold(w, 0, 3);
    expect(w.run.part).toBe(STEP.breath);
  });
});

describe('on the way up', () => {
  it('Big Coo catches everybody once, and only once', () => {
    const w = at(STEP.climb, [0, 3]);
    const { bowls } = w.run;
    for (const i of [0, 1]) Object.assign(w.heroes[i]!, { y: w.run.a + 40, vy: 5, grounded: 0 });
    hold(w, 0, 2);
    expect(w.run.bowls).toBe(bowls);
    Object.assign(me(w), { y: w.run.a + 40, vy: 5, grounded: 0 });
    hold(w, 0, 2);
    expect(w.run.bowls).toBe(bowls - 1);
  });
  it('a beam cuts a piece of the street in half', () => {
    const w = at(STEP.climb);
    const z = piecesOf(w).find((o) => o.hp === 0)!;
    fire(w, { x: z.x + 150, y: z.y - 230 }, 20, { x: z.x, y: z.y });
    const wide = z.w;
    hold(w, 0, BEAM.fires + 8);
    expect(z.w).toBeLessThan(wide * 0.7);
    expect(PIECES.length).toBeGreaterThan(20);
  });
});

describe('the four strings', () => {
  it('alone one after the other, with friends two at a time', () => {
    expect(open(at(STEP.inside))).toEqual([0]);
    expect(open(at(STEP.inside, [0, 3]))).toEqual([0, 1]);
  });
  it('the first only minds its own beam', () => {
    const w = at(STEP.inside);
    const f = clampsOf(w)[KIND.beam]!;
    hitFoe(w, f, { damage: 60, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    expect(f.hp).toBeGreaterThan(f.max * 0.94);
    // Big Coo brings the wok
    wait(w, 130, 420);
    const [wok] = woksOf(w);
    expect(wok).toBeDefined();
    const before = f.hp;
    fire(w, { x: 454, y: 74 }, 30);
    for (let n = 0; n < BEAM.out; n++) {
      if (n === BEAM.follows) flip(w, wok!);
      wait(w, 1, wok!.x - 12);
    }
    expect(f.hp).toBeLessThan(before - f.max * TOLL.beam * 0.9);
  });
  it('the third cannot be touched until gas has cleared the mold', () => {
    const w = at(STEP.deeper);
    const f = clampsOf(w).find((o) => o.tag === KIND.mold)!;
    expect(isOpen(w, f)).toBe(true);
    blow(w, f, 'melee');
    expect(f.hp).toBe(f.max);
    for (let n = 0; n < 900 && w.zones.some((z) => z.kind === ZONE.mold && z.hp === 9); n++) {
      if (n % 20 === 0) for (let k = 0; k < 8; k++) w.gas.emit(f.x + (k - 4) * 12, 220, 0, 0, 3);
      wait(w, 1, 200);
    }
    blow(w, f, 'melee');
    expect(f.mode).toBe(MODE.dying);
  });
  it('the Champ carries you up to the last one', () => {
    const w = at(STEP.deeper);
    blowThird(w);
    let top = 999;
    for (let n = 0; n < 460; n++) {
      wait(w, 1);
      const chin = w.zones.find((z) => z.kind === ZONE.plat && z.owner === OWN.chin);
      if (chin && chin.t < 3) put(w, chin.x, chin.y);
      if (chin && me(w).grounded) top = Math.min(top, me(w).y);
    }
    expect(top).toBeLessThan(CLAMPS[3].y + 50);
  });
  it('a regular comes for every one of them', () => {
    const w = at(STEP.inside);
    const came = new Set<number>();
    for (let k = 0; k < 4 && w.run.part < STEP.stand; k++) {
      for (const z of guestsOf(w)) came.add(z.owner);
      w.zones = w.zones.filter((z) => z.kind !== ZONE.mold);
      const f = clampsOf(w).find((o) => isOpen(w, o))!;
      blow(w, f, f.tag === KIND.beam ? 'beam' : 'melee');
      wait(w, 5);
    }
    expect([...came].sort()).toEqual([0, 1, 2, 3]);
    expect(w.run.part).toBe(STEP.stand);
  });
  function blowThird(w: World): void {
    w.zones = w.zones.filter((z) => z.kind !== ZONE.mold);
    blow(
      w,
      clampsOf(w).find((o) => o.tag === KIND.mold)!,
      'melee',
    );
  }
});

describe('mold', () => {
  it.each([0, 1, 2, 3])('hero %i clears the big one with the gas button, from either side of where he looks', (kind) => {
    for (const face of [1, -1]) {
      const w = at(STEP.deeper, [kind]);
      const h = w.heroes[0]!;
      wait(w, 60);
      Object.assign(h, { x: 455, y: 234, face, gas: 50, safe: 9999 });
      const big = (): boolean => w.zones.some((z) => z.kind === ZONE.mold && z.hp === 9);
      expect(big()).toBe(true);
      hold(w, BTN.support, 2);
      for (let t = 0; t < 240 && big(); t++) w.step([0, 0, 0, 0]);
      expect(big()).toBe(false);
    }
  });
});

describe('losing', () => {
  it.each([STEP.siege, STEP.climb, STEP.surface, STEP.inside, STEP.deeper])('in part %i starts that part again', (part) => {
    const w = at(part);
    hold(w, 0, 30);
    tryAgain(w);
    expect(w.run.part).toBe(part);
    expect(w.run.bowls).toBe(3);
  });
  it('two guns are gone for good, until the siege is over', () => {
    const w = at(STEP.siege);
    for (const n of [0, 1]) {
      blow(w, gunsOf(w)[n]!);
      wait(w, 60);
    }
    expect(gunsOf(w)).toHaveLength(2);
    tryAgain(w);
    expect(gunsOf(w).map((f) => f.tag)).toEqual([2, 4]);
    expect(w.zones.filter((z) => z.kind === ZONE.plat && z.owner > OWN.slab && z.owner < OWN.hole)).toHaveLength(2);
    wait(w, 30);
    expect(w.heroes[0]!.act).toBe(ACT.free);
    for (const f of gunsOf(w)) blow(w, f);
    wait(w, 60);
    expect(w.run.part).toBe(STEP.breath);
    startScene(w, STEP.siege);
    expect(gunsOf(w)).toHaveLength(4);
  });
  it('two strings are gone for good', () => {
    const w = at(STEP.inside);
    for (const from of ['beam', 'melee'] as const) {
      blow(
        w,
        clampsOf(w).find((o) => isOpen(w, o))!,
        from,
      );
      wait(w, 3);
    }
    expect(w.run.part).toBe(STEP.deeper);
    tryAgain(w);
    expect(clampsOf(w).map((f) => f.tag)).toEqual([2, 3]);
    expect(woksOf(w)).toHaveLength(1);
  });
});

describe('one last fart', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])('crew %j: one press, everybody, a second of nothing, and light', (crew) => {
    const w = at(STEP.last, crew);
    hold(w, 0, 200);
    expect(w.run.part, 'it waits').toBe(STEP.last);
    const order: string[] = [];
    for (let n = 0; n < 260 && w.run.part === STEP.last; n++) {
      w.step([n < 4 ? BTN.special : 0, 0, 0, 0] as unknown as Inputs);
      for (const e of w.events) if (['breathein', 'lastfart', 'hush', 'moonlight'].includes(e.type)) order.push(e.type);
    }
    expect(order).toEqual(['breathein', 'lastfart', 'hush', 'moonlight']);
    expect(w.run.part).toBe(STEP.dinner);
    expect(me(w).act).not.toBe(ACT.down);
  });
});
