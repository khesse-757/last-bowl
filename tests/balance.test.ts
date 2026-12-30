import { describe, expect, it } from 'vitest';
import { hurtHero } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { hitWall } from '../src/sim/zones';
import { BTN, hold, KITCHEN, STREET, world } from './helpers';

const t = defaultTuning();

/** Damage per second against a target pinned in place, holding one button for half a minute. */
function dps(kind: number, bits: number, gap: number): number {
  const w = world(KITCHEN, [kind], 5);
  w.foes = [];
  const h = w.heroes[0] as Hero;
  const f = spawnFoe(w, FOE.cheese, h.x + gap, FLOOR);
  let sum = 0;
  for (let i = 0; i < 1800; i++) {
    Object.assign(f, { hp: 9999, x: h.x + gap, y: FLOOR, vx: 0, vy: 0, mode: 0, rest: 999, mark: 0, burn: 0 });
    h.face = 1;
    w.step([bits, 0, 0, 0]);
    sum += 9999 - f.hp;
  }
  return sum / 30;
}

describe('damage per second', () => {
  const near = 40;
  const hammer = dps(HERO.jarl, BTN.smash, near);
  const bricks = dps(HERO.jarl, BTN.shoot, near);
  const cards = dps(HERO.coach, BTN.shoot, near);
  const gadget = dps(HERO.coach, BTN.smash, near);

  it('the hammer is the strongest thing up close, by a lot', () => {
    expect(hammer).toBeGreaterThan(1.4 * Math.max(bricks, cards, gadget));
  });

  it('bricks do about a third of what they did (48 a second) and only reach a short way', () => {
    expect(bricks).toBeGreaterThan(13);
    expect(bricks).toBeLessThan(19);
    expect(dps(HERO.jarl, BTN.shoot, 170)).toBe(0);
  });

  it('cards are the best damage from afar and beat bricks at every range', () => {
    for (const gap of [near, 100, 160, 220]) expect(dps(HERO.coach, BTN.shoot, gap)).toBeGreaterThan(dps(HERO.jarl, BTN.shoot, gap) * 1.8);
    expect(dps(HERO.coach, BTN.shoot, 160)).toBeGreaterThan(30);
    expect(gadget).toBeLessThan(cards * 0.7);
    // SPIDER's ball comes close, and INK has to wait for his
    for (const gap of [100, 160, 220]) expect(dps(HERO.spider, BTN.shoot, gap)).toBeLessThan(dps(HERO.coach, BTN.shoot, gap));
  });

  it('JARL keeps the health the owner gave him, and can take twice what COACH can', () => {
    expect(t.jarl.health).toBe(155);
    expect(t.jarl.health).toBeGreaterThanOrEqual(t.coach.health * 2);
  });
});

describe('JARL is unstoppable', () => {
  it('bricks shove and stagger a sock', () => {
    const w = world(KITCHEN);
    w.foes = [];
    const h = w.heroes[0] as Hero;
    const f = spawnFoe(w, FOE.sock, h.x + 50, FLOOR);
    f.rest = 9999;
    const x = f.x;
    hold(w, BTN.shoot, 1);
    hold(w, 0, 24);
    expect(f.x - x).toBeGreaterThan(20);
  });

  it('gathers speed for as long as he runs one way', () => {
    const w = world(STREET);
    const h = w.heroes[0] as Hero;
    hold(w, BTN.right, 15);
    const early = h.vx;
    expect(hold(w, BTN.right, steps(t.jarl.buildMs))).toContain('fullrun');
    expect(h.vx * 60).toBeCloseTo(t.jarl.runMax, 0);
    expect(h.vx).toBeGreaterThan(early * 1.15);
    hold(w, BTN.left, 15);
    expect(-h.vx).toBeLessThan(t.jarl.runMax / 60 - 0.2);
  });

  it('small hits do not interrupt a swing, big ones do, and COACH has no such luck', () => {
    const swingThenHurt = (kind: number, damage: number) => {
      const w = world(STREET, [kind]);
      hold(w, BTN.smash, 3);
      hurtHero(w, 0, damage, -1);
      return (w.heroes[0] as Hero).act;
    };
    expect(swingThenHurt(HERO.jarl, 10)).toBe(ACT.melee);
    expect(swingThenHurt(HERO.jarl, 31)).toBe(ACT.hurt);
    expect(swingThenHurt(HERO.coach, 10)).toBe(ACT.hurt);
  });
});

it('a sock that hops into the wall chips it, and enough chips bring it down', () => {
  const w = world(STREET);
  const h = w.heroes[0] as Hero;
  Object.assign(w.run, { phase: 2, spawned: 99 });
  w.zones.push({
    id: 5,
    kind: ZONE.wall,
    owner: 0,
    x: h.x + 60,
    y: FLOOR,
    w: t.wall.width,
    h: t.wall.height,
    t: 60,
    life: 900,
    hp: t.wall.health,
  });
  const f = spawnFoe(w, FOE.sock, h.x + 100, FLOOR);
  f.rest = 9999;
  Object.assign(f, { vx: -2, x: h.x + 60 + 24 });
  expect(hold(w, 0, 3)).toContain('wallhit');
  const wall = w.zones[0]!;
  expect(wall.hp).toBeLessThan(t.wall.health);
  hitWall(w, wall, 99);
  expect(hold(w, 0, 1)).toContain('wallbreak');
});
