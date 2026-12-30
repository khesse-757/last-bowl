import { describe, expect, it } from 'vitest';
import { hitFoe, type Hit } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { stuckIn } from '../src/sim/enemies/washer';
import { launch } from '../src/sim/missiles';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, MISSILE, MODE, ZONE } from '../src/sim/state';
import type { World } from '../src/sim/world';
import { BTN, quiet, STREET, world } from './helpers';

const set = (kind: number, away = 130, hero: number = HERO.ink) => {
  const w = quiet(world(STREET, [hero]));
  const h = w.heroes[0]!;
  Object.assign(h, { x: 480, y: FLOOR, safe: 0 });
  const f = Object.assign(spawnFoe(w, kind, 480 + away, kind === FOE.crop ? FLOOR - 120 : FLOOR), { rest: 0 });
  return { w, h, f };
};
const punch: Hit = { damage: 10, dir: 1, push: 0, lift: 0, stunMs: 0, who: 0, from: 'melee' };
const until = (w: World, ok: () => boolean, bits = 0, most = 1500): number => {
  for (let n = 0; n < most; n++) {
    if (ok()) return n;
    w.step([bits, 0, 0, 0]);
  }
  return Infinity;
};
/** The lost health of one punch. */
const takes = (w: World, f: { hp: number }, more: Partial<Hit> = {}): number => {
  const before = f.hp;
  hitFoe(w, f as Parameters<typeof hitFoe>[1], { ...punch, ...more });
  return before - f.hp;
};

describe('The Dishwasher', () => {
  it('fires plates high and low, and there is a way under and a way over', () => {
    const { w } = set(FOE.washer);
    const heights = new Set<number>();
    until(w, () => (w.missiles.forEach((m) => m.kind === MISSILE.plate && heights.add(Math.round(FLOOR - m.y))), heights.size > 1));
    expect([...heights].sort((a, b) => a - b)).toEqual([11, 38]);
  });

  it('chokes on four of its own plates, and only then really hurts', () => {
    const { w, h, f } = set(FOE.washer, 90);
    h.safe = 9999;
    f.rest = 9999;
    const tough = takes(w, f);
    for (let n = 1; n <= 4; n++) {
      launch(w, { kind: MISSILE.plate, from: f.id, x: h.x + 34, y: FLOOR - 26, vx: -1, vy: 0 });
      h.face = 1;
      expect(until(w, () => w.events.some((e) => e.type === 'gulp'), BTN.smash, 60)).toBeLessThan(60);
      w.step([0, 0, 0, 0]);
      until(w, () => h.act === ACT.free);
      expect(stuckIn(f)).toBe(n);
    }
    expect(f.mode).toBe(MODE.dazed);
    expect(takes(w, f)).toBeGreaterThan(tough * 3);
  });

  it('sends a wave of foam along the floor, after a warning, and never the platforms', () => {
    const { w, h, f } = set(FOE.washer);
    f.tag = 20;
    until(w, () => f.mode === MODE.warnSlam);
    expect(until(w, () => w.zones.some((z) => z.kind === ZONE.foam))).toBeGreaterThan(40);
    const foam = w.zones.find((z) => z.kind === ZONE.foam)!;
    expect(foam.w).toBeLessThan(200);
    Object.assign(h, { x: foam.x, y: FLOOR, safe: 0 });
    const full = h.hp;
    expect(until(w, () => h.hp < full, 0, 40)).toBeLessThan(40);
  });

  it('swallows somebody who stands too close and spits him out alive', () => {
    const { w, h, f } = set(FOE.washer, -60);
    f.tag = 10;
    until(w, () => f.mode === MODE.warn);
    h.x = f.x + 50;
    expect(until(w, () => w.events.some((e) => e.type === 'doorsnap'), 0, 140)).toBeLessThan(140);
    expect(h.hp).toBeLessThan(125);
    expect(h.hp).toBeGreaterThan(0);
    expect(h.vx).toBeGreaterThan(2);
  });
});

describe('The Crop Duster', () => {
  it('leaves its engine open after every dive', () => {
    const { w, f } = set(FOE.crop);
    f.tag = 1;
    until(w, () => f.mode === MODE.slam);
    const closed = takes(w, f);
    until(w, () => f.mode === MODE.dazed);
    expect(takes(w, f)).toBeGreaterThan(closed * 3);
    expect(FLOOR - f.y).toBeLessThan(20);
  });

  it('stops following you before it drops, so a step to the side is enough', () => {
    const { w, h, f } = set(FOE.crop, 0);
    f.tag = 1;
    until(w, () => f.mode === MODE.warnSlam && f.t > 25);
    const full = h.hp;
    until(w, () => f.mode === MODE.dazed, BTN.left);
    expect(h.hp).toBe(full);
  });

  it('hates its own bombs and hits from above', () => {
    const { w, f } = set(FOE.crop);
    expect(takes(w, f, { from: 'back' })).toBeGreaterThan(takes(w, f) * 5);
    expect(takes(w, f, { above: true })).toBeGreaterThan(takes(w, f) * 2);
  });

  it('blows everybody away with its rotor, less if they duck', () => {
    const pushed = (bits: number) => {
      const { w, h, f } = set(FOE.crop, 130, HERO.jarl);
      f.tag = 2;
      until(w, () => f.mode === MODE.act);
      w.missiles = [];
      const x = h.x;
      for (let n = 0; n < 18; n++) w.step([bits, 0, 0, 0]);
      return x - h.x;
    };
    expect(pushed(0)).toBeGreaterThan(15);
    expect(pushed(BTN.down)).toBeLessThan(pushed(0) / 2);
  });

  it('cannot carry anybody: hang from the skids and it comes down', () => {
    const { w, h, f } = set(FOE.crop, 0);
    f.rest = 999;
    Object.assign(h, { x: f.x, y: f.y + 42, vy: 1, grounded: 0 });
    expect(until(w, () => f.cling === 1, 0, 10)).toBeLessThan(10);
    expect(h.act).toBe(ACT.ledge);
    expect(until(w, () => f.mode === MODE.dazed, 0, 300)).toBeLessThan(300);
    expect(h.act).toBe(ACT.free);
  });

  it('crashes in a way worth watching', () => {
    const { w, f } = set(FOE.crop);
    takes(w, f, { damage: 99999, from: 'back' });
    const n = until(w, () => w.events.some((e) => e.type === 'bosscrash'));
    expect(n).toBeGreaterThan(60);
    expect(n).toBeLessThan(200);
    expect(w.foes).not.toContain(f);
  });
});
