import { describe, expect, it } from 'vitest';
import { spawnFoe } from '../src/sim/enemies';
import { newHero } from '../src/sim/hero';
import { BTN } from '../src/sim/input';
import { FLOOR } from '../src/sim/rooms';
import { HUSH, SIGN } from '../src/sim/signatures';
import { addSpecial } from '../src/sim/special';
import { ACT, FOE, PHASE, type EventType } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { STREET, world } from './helpers';

/** Four heroes in the street with nothing else going on. */
function crew(...kinds: number[]): World {
  const w = world(
    STREET,
    [0, 1, 2, 3].map((i) => kinds[i] ?? -1),
    5,
  );
  Object.assign(w.run, { phase: PHASE.fight, spawned: 99, wave: 2, t: 0 });
  w.foes = [];
  kinds.forEach((k, i) => Object.assign(w.heroes[i]!, newHero(k, w.tune), { on: 1, x: 400 + i * 30, y: FLOOR }));
  return w;
}

const wall = (w: World, x: number, hp = 2000) => Object.assign(spawnFoe(w, FOE.cologne, x, FLOOR), { hp, rest: 9999 });

function run(w: World, bits: number[], n: number): EventType[] {
  const seen: EventType[] = [];
  for (let i = 0; i < n; i++) {
    w.step([bits[0] ?? 0, bits[1] ?? 0, bits[2] ?? 0, bits[3] ?? 0]);
    seen.push(...w.events.map((e) => e.type));
  }
  return seen;
}

const full = (w: World) => w.heroes.forEach((h) => (h.special = 100));

describe('the Special meter', () => {
  it('fills from hits given and taken, and more from helping', () => {
    const w = crew(3, 0);
    wall(w, 440);
    run(w, [BTN.smash], 10);
    const hit = w.heroes[0]!.special;
    expect(hit).toBeGreaterThan(0);
    w.heroes[1]!.hp = 0;
    Object.assign(w.heroes[1]!, { act: ACT.down, t: 0, x: 402 });
    // somebody far away keeps the wave going
    w.foes = [];
    wall(w, 900);
    expect(run(w, [], 200)).toContain('revived');
    expect(w.heroes[0]!.special - hit).toBeGreaterThan(hit * 3);
  });

  it('does nothing until it is full, and is empty afterwards', () => {
    const w = crew(0);
    w.heroes[0]!.special = 99;
    run(w, [BTN.special], 3);
    expect(w.heroes[0]!.act).toBe(ACT.free);
    run(w, [], 2);
    addSpecial(w, 0, 5);
    expect(w.heroes[0]!.special).toBe(100);
    expect(run(w, [BTN.special], 2)).toContain('sign');
    expect(w.heroes[0]!.special).toBe(0);
  });

  it('is not spent by farting or helping, and gas is not spent by a signature', () => {
    const w = crew(3);
    full(w);
    w.heroes[0]!.gas = 100;
    run(w, [BTN.support], 40);
    expect(w.heroes[0]!.special).toBe(100);
    const { gas } = w.heroes[0]!;
    run(w, [BTN.special], 3);
    expect(w.heroes[0]!.gas).toBeGreaterThanOrEqual(gas);
  });
});

describe('signatures', () => {
  const names = ['Thunderclap', 'Kickstart', 'Full Send', 'Silent But Deadly'];
  names.forEach((name, kind) => {
    it(`${name} lasts 1.5 to 2.5 seconds and hits everyone in the lane exactly once`, () => {
      const w = crew(kind);
      full(w);
      const near = wall(w, 470);
      const far = wall(w, 720);
      const start = near.hp;
      run(w, [BTN.special], 1);
      let steps = 1;
      while (w.heroes[0]!.act === ACT.signature && steps < 400) {
        run(w, [], 1);
        steps++;
      }
      expect(steps).toBeGreaterThanOrEqual(90);
      expect(steps).toBeLessThanOrEqual(150);
      const damage = w.tune.sign.damage[kind]!;
      expect(start - near.hp).toBeCloseTo(damage, 0);
      expect(start - far.hp).toBeCloseTo(damage, 0);
    });
  });

  it('cannot be interrupted, and works from the air', () => {
    const w = crew(1);
    full(w);
    run(w, [BTN.jump], 14);
    expect(w.heroes[0]!.grounded).toBe(0);
    run(w, [BTN.special], 1);
    const { hp } = w.heroes[0]!;
    Object.assign(spawnFoe(w, FOE.sock, 410, FLOOR), { mode: 0 });
    expect(run(w, [], 170)).toContain('finish');
    expect(w.heroes[0]!.hp).toBeGreaterThanOrEqual(hp);
  });

  it('Silent But Deadly is silent for half a second first', () => {
    expect((SIGN[3].hit - HUSH) / 60).toBeCloseTo(0.5);
    const w = crew(3);
    full(w);
    wall(w, 480);
    const seen = run(w, [BTN.special], 1).concat(run(w, [], HUSH + 1));
    expect(seen).toContain('hush');
    expect(run(w, [], SIGN[3].hit - HUSH - 4)).not.toContain('finish');
  });
});

describe('links', () => {
  /** Everyone presses, 20 steps apart. Returns the damage the first one did, and what was heard. */
  const link = (...kinds: number[]) => {
    const w = crew(...kinds);
    // one more friend who stays out of it, so this is a link and not The Big One
    if (kinds.length < 4) Object.assign(w.heroes[kinds.length]!, newHero(3, w.tune), { x: 60, y: FLOOR, on: 1 });
    full(w);
    const foe = wall(w, 560, 9000);
    const seen: EventType[] = [];
    kinds.forEach((_, i) =>
      seen.push(
        ...run(
          w,
          [0, 1, 2, 3].map((n) => (n === i ? BTN.special : 0)),
          20,
        ),
      ),
    );
    seen.push(...run(w, [], 70));
    return { w, foe, seen, links: seen.filter((e) => e === 'link').length };
  };

  it('two within two seconds hit harder than one', () => {
    const alone = link(0);
    const two = link(0, 0);
    const lost = (r: ReturnType<typeof link>) => 9000 - r.foe.hp;
    expect(alone.links).toBe(0);
    expect(two.links).toBe(1);
    expect(lost(two)).toBeGreaterThan(lost(alone) * 2.4);
    expect(two.seen).not.toContain('bigone');
  });

  it('three make a link of three', () => {
    const three = link(0, 1, 2);
    expect(three.links).toBe(2);
    expect(three.w.run.linkMask).toBe(0b111);
    expect(three.w.run.bigT).toBe(0);
  });

  it('four make The Big One', () => {
    const w = crew(0, 1, 2, 3);
    full(w);
    const foe = wall(w, 560, 9000);
    const seen = run(w, [BTN.special, BTN.special, BTN.special, BTN.special], 1).concat(run(w, [], 200));
    expect(seen.filter((e) => e === 'link')).toHaveLength(3);
    expect(seen.filter((e) => e === 'bigone')).toHaveLength(1);
    expect(9000 - foe.hp).toBeGreaterThan(w.tune.bigOne.damage + w.tune.bigOne.perHero * 4);
  });

  it('somebody who is down does not stop The Big One, and alone there is none', () => {
    const w = crew(0, 1, 2);
    full(w);
    Object.assign(w.heroes[2]!, { act: ACT.down, hp: 0, x: 60 });
    expect(run(w, [BTN.special, BTN.special], 1).concat(run(w, [], 170))).toContain('bigone');
    const solo = crew(0);
    full(solo);
    expect(run(solo, [BTN.special], 1).concat(run(solo, [], 200))).not.toContain('bigone');
  });

  it('later than two seconds is not a link', () => {
    const w = crew(0, 1);
    full(w);
    run(w, [BTN.special], 1);
    expect(run(w, [], 125).concat(run(w, [0, BTN.special], 2))).not.toContain('link');
  });
});
