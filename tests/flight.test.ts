import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, FREE, HERO, type EventType, type Hero, type SimEvent } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, STREET, world } from './helpers';

const t = defaultTuning();
const tank = steps(t.fly.lastMs);
type W = ReturnType<typeof world>;
const me = (w: W): Hero => w.heroes[0] as Hero;
/** COACH on the ground with a quiet street around him. */
const start = (gas = 90): W => {
  const w = world(STREET, [HERO.coach]);
  w.tune.gas.trickle = 0;
  me(w).gas = gas;
  return w;
};
/** COACH on his way down, high up, with nothing pressed. */
const falling = (more: Partial<Hero> = {}): W => {
  const w = start();
  Object.assign(me(w), { x: 540, y: FLOOR - 130, vy: 2, grounded: 0, ledge: 0, ...more });
  return w;
};
/** On the cards, with both thumbs free. */
const floating = (more: Partial<Hero> = {}): W => {
  const w = falling(more);
  me(w).airUsed = 3;
  hold(w, BTN.jump, 14);
  // a moment to come to rest
  hold(w, 0, 16);
  me(w).fuel = tank;
  me(w).airUsed = more.airUsed ?? 0;
  return w;
};
/** Every event with its number, for telling a double jump from the cards. */
const watch = (w: W, bits: number, count: number): SimEvent[] => {
  const all: SimEvent[] = [];
  for (let n = 0; n < count; n++) {
    w.step([bits, 0, 0, 0]);
    all.push(...w.events.map((e) => ({ ...e })));
  }
  return all;
};
const did = (all: readonly SimEvent[], type: EventType, n?: number): boolean =>
  all.some((e) => e.type === type && (n === undefined || e.n === n));

describe('three presses, three jumps', () => {
  it('jump, double jump, gas jump, and each goes higher', () => {
    const w = start();
    const tops: number[] = [];
    const seen: SimEvent[] = [];
    for (let n = 0; n < 3; n++) {
      seen.push(...watch(w, BTN.jump, 6), ...watch(w, 0, 10));
      tops.push(me(w).y);
    }
    expect(did(seen, 'jump')).toBe(true);
    expect(did(seen, 'free', FREE.hop)).toBe(true);
    expect(did(seen, 'boost')).toBe(true);
    expect(did(seen, 'free', FREE.fly)).toBe(false);
    expect(tops[1]).toBeLessThan(tops[0]! - 15);
    expect(tops[2]).toBeLessThan(tops[1]! - 25);
    expect(me(w).gas).toBeCloseTo(90 - t.gas.boostCost, 1);
  });

  it('quick taps never float, whenever they come', () => {
    for (let wait = 1; wait < 40; wait += 3) {
      const w = start();
      for (let n = 0; n < 5; n++) {
        const seen = [...watch(w, BTN.jump, 6), ...watch(w, 0, wait)];
        expect(did(seen, 'free', FREE.fly), `tap ${n}, ${wait} steps apart`).toBe(false);
        expect(me(w).fly).toBe(0);
      }
    }
  });

  it('works without gas, all but the gas jump', () => {
    const w = start(0);
    const seen = [...watch(w, BTN.jump, 6), ...watch(w, 0, 4), ...watch(w, BTN.jump, 6), ...watch(w, 0, 4), ...watch(w, BTN.jump, 2)];
    expect(did(seen, 'free', FREE.hop)).toBe(true);
    expect(did(seen, 'toot')).toBe(true);
    expect(did(seen, 'boost')).toBe(false);
    // still holding that third press: the cards come anyway
    hold(w, BTN.jump, 30);
    expect(me(w).fly).toBe(1);
  });
});

describe('floating is a long press', () => {
  it.each([1, 2, 3])('on jump number %i the cards slide in at the top, and stay when he lets go', (n) => {
    const w = start();
    for (let k = 1; k < n; k++) {
      hold(w, BTN.jump, 6);
      hold(w, 0, 6);
    }
    hold(w, BTN.jump, 8);
    // on the way up there are no cards yet
    expect(me(w)).toMatchObject({ fly: 0, grounded: 0 });
    let steps = 0;
    while (!me(w).fly && steps++ < 60) hold(w, BTN.jump, 1);
    expect(me(w).fly).toBe(1);
    expect(Math.abs(me(w).vy)).toBeLessThan(0.7);
    hold(w, 0, 60);
    expect(me(w)).toMatchObject({ fly: 1, grounded: 0 });
  });

  it('holding Jump on the way down brings them at once', () => {
    const w = falling({ airUsed: 3, jumpT: 60, held: BTN.jump });
    hold(w, BTN.jump, 1);
    expect(me(w).fly).toBe(1);
    // and a fresh press with no jumps left needs only as long as a long press takes
    const v = falling({ airUsed: 3 });
    hold(v, BTN.jump, steps(t.fly.holdMs) + 1);
    expect(me(v).fly).toBe(1);
  });

  it('lasts a whole tank with no button held, and no longer', () => {
    const w = floating();
    const { y } = me(w);
    me(w).fuel = tank;
    hold(w, 0, tank - 5);
    expect(me(w)).toMatchObject({ fly: 1, grounded: 0 });
    expect(Math.abs(me(w).y - y)).toBeLessThan(4);
    hold(w, 0, 10);
    expect(me(w)).toMatchObject({ fly: 0, fuel: 0 });
    // an empty tank stays empty until he lands
    hold(w, BTN.jump, 20);
    expect(me(w).fly).toBe(0);
    hold(w, 0, 120);
    expect(me(w)).toMatchObject({ grounded: 1, fuel: tank });
  });

  it('a tap while he floats is the next jump he has left, and another long press floats again', () => {
    const w = floating();
    expect(did([...watch(w, BTN.jump, 5), ...watch(w, 0, 3)], 'free', FREE.hop)).toBe(true);
    expect(me(w).fly).toBe(0);
    expect(me(w).vy).toBeLessThan(0);
    // the gas jump next, held this time
    expect(did(watch(w, BTN.jump, 5), 'boost')).toBe(true);
    expect(me(w).fly).toBe(0);
    hold(w, BTN.jump, 40);
    expect(me(w).fly).toBe(1);
  });

  it('the press that called the cards does not lift him any further', () => {
    const w = start();
    while (!me(w).fly) hold(w, BTN.jump, 1);
    const { y } = me(w);
    hold(w, BTN.jump, 60);
    expect(me(w).fly).toBe(1);
    expect(Math.abs(me(w).y - y)).toBeLessThan(6);
  });

  it('a tap with no jumps left does not throw him off his cards, and holding it lifts him', () => {
    const w = floating({ airUsed: 3 });
    hold(w, BTN.jump, 5);
    hold(w, 0, 5);
    expect(me(w).fly).toBe(1);
    const { y } = me(w);
    hold(w, BTN.jump, 30);
    expect(me(w).y).toBeLessThan(y - 20);
  });

  it('holding Down drops through a platform and never floats', () => {
    const w = falling({ airUsed: 3 });
    hold(w, BTN.jump | BTN.down, 30);
    expect(me(w).fly).toBe(0);
  });

  it('landing ends it', () => {
    const w = floating();
    hold(w, BTN.down, 60);
    expect(me(w)).toMatchObject({ grounded: 1, fly: 0, airUsed: 0 });
  });

  it.each([
    ['left', BTN.left, [-1, 0]], ['right', BTN.right, [1, 0]], ['up', BTN.up, [0, -1]], ['down', BTN.down, [0, 1]],
    ['up left', BTN.up | BTN.left, [-1, -1]], ['up right', BTN.up | BTN.right, [1, -1]],
    ['down left', BTN.down | BTN.left, [-1, 1]], ['down right', BTN.down | BTN.right, [1, 1]],
  ])('steers %s', (_, bits, way) => {
    const w = floating();
    const { x, y } = me(w);
    hold(w, bits, 14);
    expect(me(w).fly).toBe(1);
    expect([me(w).x - x, me(w).y - y].map((d) => (Math.abs(d) < 3 ? 0 : Math.sign(d)))).toEqual(way);
  }); // prettier-ignore

  it('his cards rain down at an angle, and he stays up while he throws', () => {
    const w = floating();
    hold(w, BTN.shoot, 30);
    expect(me(w).fly).toBe(1);
    expect(w.shots.length).toBeGreaterThan(0);
    for (const s of w.shots) expect(s.vy).toBeGreaterThan(1);
  });
});

describe('the dive', () => {
  it('Smash dives, and so do two quick taps of Down. One tap only steers', () => {
    const smash = floating();
    hold(smash, BTN.smash, 3);
    expect(me(smash)).toMatchObject({ fly: 0, act: ACT.melee });
    const w = floating();
    hold(w, BTN.down, 4);
    hold(w, 0, 4);
    expect(me(w)).toMatchObject({ fly: 1, act: ACT.free });
    hold(w, BTN.down, 3);
    expect(me(w)).toMatchObject({ fly: 0, act: ACT.melee });
  });

  it('hits, bounces him up, and gives back some flight and a jump', () => {
    const w = falling({ x: 430, y: FLOOR - 110, face: 1, fuel: 20, airUsed: 1 });
    const f = Object.assign(spawnFoe(w, FOE.cologne, 540, FLOOR), { rest: 9999 });
    const seen = hold(w, BTN.smash, 1);
    for (let n = 0; n < 40 && !seen.includes('divehit'); n++) seen.push(...hold(w, 0, 1));
    expect(seen).toContain('divehit');
    expect(f.max - f.hp).toBeCloseTo(t.dive.damage, 3);
    expect(me(w).vy).toBeLessThan(-2);
    expect(me(w).fuel).toBeGreaterThan(20 + steps(t.fly.backMs) - 5);
    hold(w, 0, 12);
    expect(hold(w, BTN.jump, 2)).toContain('free');
  });

  it('Jump pulls him out of it, back onto the cards', () => {
    const w = falling({ x: 430, y: 40, vy: 0, face: 1, fuel: 60, airUsed: 1 });
    hold(w, BTN.smash, 1);
    hold(w, 0, 16);
    expect(me(w).vy).toBeGreaterThan(3);
    hold(w, BTN.jump, 6);
    expect(me(w)).toMatchObject({ act: ACT.free, fly: 1 });
    expect(me(w).vy).toBeLessThan(1);
  });

  it('the next ones before he lands do half of the one before, give no flight, and leave him open', () => {
    const w = falling({ x: 430, y: FLOOR - 110, face: 1, fuel: 20, airUsed: 1 });
    const f = Object.assign(spawnFoe(w, FOE.cologne, 540, FLOOR), { rest: 9999, hp: 900, max: 900 });
    const lost: number[] = [];
    for (let k = 0; k < 4; k++) {
      Object.assign(me(w), {
        x: 430,
        y: FLOOR - 110,
        vy: 1,
        vx: 0,
        face: 1,
        act: ACT.free,
        grounded: 0,
        fuel: 20,
        airUsed: 1,
        safe: 0,
        freeze: 0,
        smashBuf: 0,
      });
      Object.assign(f, { x: 540, y: FLOOR, vx: 0, vy: 0, mode: 0, stun: 0, hp: 900, mark: 0 });
      const seen = hold(w, BTN.smash, 1);
      let open = false;
      for (let n = 0; n < 40 && !seen.includes('divehit'); n++) {
        seen.push(...hold(w, 0, 1));
        open ||= !me(w).safe;
      }
      expect(seen).toContain('divehit');
      lost.push(900 - f.hp);
      expect(me(w).dives).toBe(k + 1);
      if (!k) continue;
      expect(me(w).fuel).toBeLessThanOrEqual(20);
      expect(me(w).airUsed & 1).toBe(1);
      expect(me(w).safe).toBe(0);
      expect(open).toBe(true);
    }
    [1, 0.5, 0.25, 0.125].forEach((share, k) => expect(lost[k]).toBeCloseTo(t.dive.damage * share, 2));
    hold(w, 0, 120);
    expect(me(w)).toMatchObject({ grounded: 1, dives: 0 });
  });

  it('nobody stays up by diving at the same thing again and again', () => {
    const w = falling({ x: 500, y: FLOOR - 150, face: 1, fuel: 0, airUsed: 3 });
    const f = Object.assign(spawnFoe(w, FOE.cologne, 540, FLOOR), { rest: 9999 });
    let up = 0;
    for (let n = 0; n < 300 && !me(w).grounded; n++, up++) {
      // it hangs in the air right under him, wherever he goes, and never dies
      Object.assign(f, { x: me(w).x + me(w).face * 14, y: FLOOR - 90, vx: 0, vy: 0, hp: f.max, stun: 0, mode: 0, freeze: 0 });
      hold(w, n % 4 < 2 ? BTN.smash : 0, 1);
    }
    expect(up).toBeLessThan(200);
  });

  it('off a boss he bounces away from it', () => {
    const w = falling({ x: 430, y: FLOOR - 110, face: 1 });
    Object.assign(spawnFoe(w, FOE.cheese, 540, FLOOR), { rest: 9999 });
    const seen = hold(w, BTN.smash, 1);
    for (let n = 0; n < 40 && !seen.includes('divehit'); n++) seen.push(...hold(w, 0, 1));
    const { x } = me(w);
    hold(w, 0, 20);
    expect(me(w).x).toBeLessThan(x - 30);
  });
});
