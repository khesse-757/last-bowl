import { describe, expect, it } from 'vitest';
import { playWaves } from '../src/bot/playtest';
import { hitFoe, hurtHero } from '../src/sim/combat';
import { waveList } from '../src/sim/director';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, PHASE, PICKUP, TOPPING, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, KITCHEN, STREET, world } from './helpers';

const t = defaultTuning();
const me = (w: ReturnType<typeof world>, i = 0): Hero => w.heroes[i] as Hero;
const boost = (w: ReturnType<typeof world>) => [10, 4, 4].flatMap((count) => [...hold(w, BTN.jump, count), ...hold(w, 0, 4)]);

describe('gas', () => {
  it('a boost costs its price, lifts, leaves puffs and opens the fog', () => {
    const w = world(STREET);
    me(w).gas = 60;
    const before = w.fog.at(me(w).x, FLOOR - 50);
    expect(boost(w)).toContain('boost');
    expect(me(w).gas).toBeLessThan(60 - t.gas.boostCost + 2);
    expect(w.gas.puffs.length).toBeGreaterThan(5);
    expect(w.fog.at(me(w).x, FLOOR - 50)).toBeGreaterThan(before);
  });

  it('no gas, no boost', () => {
    const w = world(STREET);
    me(w).gas = 0;
    expect(boost(w)).not.toContain('boost');
  });

  it('clouds hurt foes and never friends', () => {
    const w = world(STREET, [HERO.jarl, HERO.coach]);
    const f = spawnFoe(w, FOE.cologne, 480, FLOOR);
    f.rest = 9999;
    me(w, 1).x = 480;
    const hp = me(w, 1).hp;
    for (let i = 0; i < 12; i++) w.gas.emit(480, FLOOR - 25, 0, 0, HERO.jarl, 1.2, 0, 1);
    hold(w, 0, 60);
    expect(f.hp).toBeLessThan(f.max);
    expect(me(w, 1).hp).toBe(hp);
  });

  it('The Big One needs everybody full and holding', () => {
    const w = world(STREET, [HERO.jarl, HERO.coach]);
    me(w).gas = me(w, 1).gas = 100;
    const alone = hold(w, BTN.support, 60);
    expect(alone).toContain('charge');
    expect(alone).not.toContain('bigone');
    expect(hold(w, BTN.support, 60, [BTN.support, 0, 0])).toContain('bigone');
    expect(me(w).gas).toBeLessThan(5);
  });

  it('holding Support from before the meter was full still counts', () => {
    const w = world(STREET);
    me(w).gas = 40;
    hold(w, BTN.support, 30);
    me(w).gas = 100;
    expect(hold(w, BTN.support, 60)).toContain('bigone');
  });
});

describe('going down', () => {
  it('a friend standing close gets you up with half health', () => {
    const w = world(STREET, [HERO.jarl, HERO.coach]);
    me(w, 1).x = me(w).x;
    hurtHero(w, 0, 999, 1);
    expect(me(w).act).toBe(ACT.down);
    me(w, 1).x = me(w).x;
    expect(hold(w, 0, steps(t.down.reviveMs) + 20)).toContain('revived');
    expect(me(w).hp).toBeCloseTo(t.jarl.health * t.down.healthBack, 1);
  });

  it('nobody close means nobody gets up', () => {
    const w = world(STREET, [HERO.jarl, HERO.coach]);
    me(w, 1).x = 900;
    hurtHero(w, 0, 999, -1);
    expect(hold(w, 0, 300)).not.toContain('revived');
    expect(me(w).act).toBe(ACT.down);
  });

  it('alone you get up once per section, then a life goes', () => {
    const w = world(STREET);
    hurtHero(w, 0, 999, 1);
    expect(hold(w, 0, steps(t.down.getUpMs) + 5)).toContain('getup');
    Object.assign(me(w), { act: ACT.free, safe: 0 });
    hurtHero(w, 0, 999, 1);
    expect(hold(w, 0, steps(t.down.getUpMs) + 5)).toContain('restart');
    expect(w.run.lives).toBe(t.down.lives - 1);
  });
});

describe('toppings', () => {
  const touch = (sub: number) => {
    const w = world(STREET);
    Object.assign(w.run, { phase: PHASE.pick, t: 0 });
    w.pickups.push({ id: 9, kind: PICKUP.topping, sub, x: me(w).x, y: FLOOR - 20, vx: 0, vy: 0, t: 30, life: 900 });
    w.step([0, 0, 0, 0]);
    return w;
  };

  it('chili sets foes on fire', () => {
    const w = touch(TOPPING.chili);
    expect(me(w).chili).toBe(1);
    const f = spawnFoe(w, FOE.cologne, me(w).x + 200, FLOOR);
    f.rest = 9999;
    hitFoe(w, f, { damage: 1, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' });
    const hp = f.hp;
    hold(w, 0, 60);
    expect(f.hp).toBeLessThan(hp);
  });

  it('an egg blocks one hit, then needs a rest', () => {
    const w = touch(TOPPING.egg);
    expect(hurtHero(w, 0, 30, 1)).toBe(false);
    expect(me(w).hp).toBe(t.jarl.health);
    me(w).safe = 0;
    expect(hurtHero(w, 0, 30, 1)).toBe(true);
  });

  it('garlic makes bigger clouds', () => {
    const size = (w: ReturnType<typeof world>) => {
      me(w).gas = 100;
      boost(w);
      return Math.max(...w.gas.puffs.map((p) => p.radius));
    };
    expect(size(touch(TOPPING.garlic))).toBeGreaterThan(size(world(STREET)));
  });

  it('a full heal from food stops at the top', () => {
    const w = world(KITCHEN);
    me(w).hp = t.jarl.health - 3;
    w.pickups.push({ id: 9, kind: PICKUP.food, sub: 0, x: me(w).x, y: FLOOR - 4, vx: 0, vy: 0, t: 0, life: 900 });
    expect(hold(w, 0, 2)).toContain('food');
    expect(me(w).hp).toBe(t.jarl.health);
  });
});

describe('waves', () => {
  it('get bigger with friends and with every loop', () => {
    for (let wave = 1; wave <= 5; wave++) {
      expect(waveList(wave, 4).length).toBeGreaterThan(waveList(wave, 1).length);
      expect(waveList(wave + 5, 1).length).toBeGreaterThan(waveList(wave, 1).length);
    }
    expect(waveList(5, 1)).toContain(FOE.cheese);
  });

  it('a robot can finish them, and plays the same game twice', () => {
    const a = playWaves(5, [HERO.jarl, HERO.coach]);
    expect(a.stuck).toBe(false);
    expect(a.waves).toHaveLength(5);
    expect(playWaves(5, [HERO.jarl, HERO.coach])).toEqual(a);
  });
});
