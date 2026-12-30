import { describe, expect, it } from 'vitest';
import { hitFoe, type Hit } from '../src/sim/combat';
import { flier, spawnFoe } from '../src/sim/enemies';
import { MUZZLE } from '../src/sim/enemies/bug';
import { heroHigh } from '../src/sim/body';
import { landingOf, launch } from '../src/sim/missiles';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, MISSILE, MODE, PICKUP, ZONE, type Foe } from '../src/sim/state';
import { summon, clearOut, PARTNERS } from '../src/sim/training';
import type { World } from '../src/sim/world';
import { BTN, hold, KITCHEN, STREET, world } from './helpers';

const set = (kind: number, away = 120, hero: number = HERO.ink) => {
  const w = world(STREET, [hero]);
  w.foes = [];
  Object.assign(w.run, { phase: 2, spawned: 99, wave: 1 });
  const h = w.heroes[0]!;
  Object.assign(h, { x: 400, y: FLOOR, safe: 0, gas: 100 });
  const f = spawnFoe(w, kind, 400 + away, FLOOR);
  Object.assign(f, { rest: 0, y: flier(f) ? FLOOR - 112 : FLOOR });
  return { w, h, f };
};
const swing: Hit = { damage: 12, dir: 1, push: 60, lift: 0, stunMs: 200, who: 0, from: 'melee' };
/** Steps until something is true, and says how long that took. */
const until = (w: World, ok: () => boolean, bits = 0, most = 600): number => {
  for (let n = 0; n < most; n++) {
    if (ok()) return n;
    w.step([bits, 0, 0, 0]);
  }
  return Infinity;
};

describe('every new enemy', () => {
  const NEW = [FOE.bug, FOE.raccoon, FOE.rat, FOE.duster, FOE.can, FOE.flies];
  it.each(NEW)('%i warns before it hurts, and hurts somebody who stands still', (kind) => {
    const { w, h, f } = set(kind, kind === FOE.rat ? 60 : 120);
    const full = h.hp;
    let since = -1;
    let least = Infinity;
    const n = until(
      w,
      () => {
        if (w.foes.some((o) => o.mode === MODE.warn)) since = w.run.tick;
        if (h.hp < full && since >= 0) least = Math.min(least, w.run.tick);
        return h.hp < full;
      },
      0,
      1500,
    );
    expect(n).toBeLessThan(1500);
    expect(since).toBeGreaterThan(-1);
    expect(f.kind).toBe(kind);
  });

  it.each(NEW)('%i spends at least 450 milliseconds on its warning', (kind) => {
    const { w, f } = set(kind, kind === FOE.rat ? 60 : 120);
    until(w, () => f.mode === MODE.warn);
    expect(until(w, () => f.mode !== MODE.warn)).toBeGreaterThanOrEqual(27);
  });

  it.each([FOE.bug, FOE.raccoon, FOE.duster, FOE.flies])('%i falls in three plain hits or fewer', (kind) => {
    const { w, f } = set(kind);
    let hits = 0;
    while (f.mode !== MODE.dying && hits < 9) {
      hitFoe(w, f, swing);
      hits++;
    }
    expect(hits).toBeLessThanOrEqual(3);
  });
});

describe('Stink Bug', () => {
  it('fires three straight pellets that a duck and a jump both avoid', () => {
    const { w, f } = set(FOE.bug, 170);
    let shots = 0;
    for (let n = 0; n < 200 && shots < 3; n++) {
      w.step([BTN.down, 0, 0, 0]);
      shots += w.events.filter((e) => e.type === 'pellet').length;
    }
    expect(shots).toBe(3);
    hold(w, BTN.down, 60);
    expect(w.heroes[0]!.hp).toBe(131);
    expect(f.mode).toBe(MODE.calm);
    for (const kind of [0, 1, 2, 3]) {
      const big = world(STREET, [kind]);
      big.heroes[0]!.crouch = 20;
      expect(heroHigh(big, big.heroes[0]!)).toBeLessThan(MUZZLE);
    }
  });

  it('hides under his shell afterwards: shots bounce off, fists do not', () => {
    const { w, f } = set(FOE.bug);
    f.tag = 40;
    hitFoe(w, f, { ...swing, from: 'shot' });
    expect(f.hp).toBe(f.max);
    hitFoe(w, f, swing);
    expect(f.hp).toBeLessThan(f.max);
  });
});

describe('Compost Raccoon', () => {
  it('shows where the egg lands, and the egg lands there', () => {
    const { w } = set(FOE.raccoon, 150);
    until(w, () => w.missiles.length > 0);
    w.heroes[0]!.x = 90;
    const spot = landingOf(w, w.missiles[0]!)!;
    const seen = until(w, () => w.events.some((e) => e.type === 'splat'));
    expect(seen).toBeCloseTo(spot.left + 1, -0.5);
    expect(w.events.find((e) => e.type === 'splat')!.x).toBeCloseTo(spot.x, 0);
  });

  it('a swing sends the egg back to him', () => {
    const { w, h, f } = set(FOE.raccoon, 90);
    h.face = 1;
    launch(w, { kind: MISSILE.egg, from: f.id, x: h.x + 40, y: FLOOR - 26, vx: -1.5, vy: 0 });
    const seen = hold(w, BTN.smash, 10);
    expect(seen).toContain('batback');
    f.rest = 999;
    hold(w, 0, 40);
    expect(f.hp).toBeLessThan(f.max);
  });

  it('steals swirls and gives them all back when he goes', () => {
    const { w, f } = set(FOE.raccoon, 200);
    f.rest = 9999;
    for (const x of [620, 640]) w.pickups.push({ id: x, kind: PICKUP.swirl, sub: 0, x, y: FLOOR - 16, vx: 0, vy: 0, t: 30, life: 9000 });
    expect(until(w, () => f.tag === 2)).toBeLessThan(400);
    hitFoe(w, f, { ...swing, damage: 99 });
    expect(w.pickups.filter((p) => p.kind === PICKUP.swirl)).toHaveLength(2);
  });
});

describe('Lid Rat', () => {
  const front = { ...swing, dir: 1 };
  const rat = () => {
    const s = set(FOE.rat, 40);
    s.f.face = -1;
    return s;
  };
  it('stops everything from the front', () => {
    const { w, f } = rat();
    hitFoe(w, f, front);
    hitFoe(w, f, { ...front, from: 'shot' });
    expect(f.hp).toBe(f.max);
    expect(w.events.filter((e) => e.type === 'lidclang')).toHaveLength(2);
  });
  it.each([
    ['from behind', { dir: -1 }],
    ['from above', { above: true }],
    ['by gas', { from: 'gas' as const }],
    ['by the Sky Hammer, which splits the lid for good', { from: 'sky' as const }],
  ])('is beaten %s', (_, more) => {
    const { w, f } = rat();
    hitFoe(w, f, { ...front, ...more });
    expect(f.hp).toBeLessThan(f.max);
    expect(f.tag).toBe('from' in more && more.from === 'sky' ? 1 : 0);
  });
  it('stands wide open after a shove that hits nobody', () => {
    const { w, h, f } = rat();
    h.x = 330;
    until(w, () => f.mode === MODE.act);
    h.x = 60;
    until(w, () => f.mode === MODE.dazed);
    hitFoe(w, f, { ...front, dir: -f.face });
    expect(f.hp).toBeLessThan(f.max);
  });
});

describe('Little Duster', () => {
  it('goes down if somebody lands on it, and throws him up again', () => {
    const { w, h, f } = set(FOE.duster, 0);
    Object.assign(h, { x: f.x, y: f.y - 32, vy: 2, grounded: 0 });
    expect(until(w, () => w.events.some((e) => e.type === 'stomp'), 0, 20)).toBeLessThan(20);
    expect(h.vy).toBeLessThan(0);
    expect(f.mode).toBe(MODE.dying);
  });
  it('crashes into whoever is below', () => {
    const { w, f } = set(FOE.duster, 200);
    const under: Foe = Object.assign(spawnFoe(w, FOE.cologne, f.x, FLOOR), { rest: 9999 });
    hitFoe(w, f, { ...swing, damage: 99, dir: 0 });
    hold(w, 0, 90);
    expect(under.hp).toBeLessThan(under.max);
  });
});

describe('Bean Can', () => {
  it('explodes and hurts everybody, its own friends too', () => {
    const { w, h, f } = set(FOE.can, 100);
    const friend = Object.assign(spawnFoe(w, FOE.cologne, 430, FLOOR), { rest: 9999 });
    expect(until(w, () => w.events.some((e) => e.type === 'kaboom'))).toBeLessThan(300);
    expect(w.foes).not.toContain(f);
    expect(h.hp).toBeLessThan(131);
    expect(friend.hp).toBeLessThan(friend.max);
  });
  it('flies back when hit, and goes off over there', () => {
    const { w, h, f } = set(FOE.can, 30);
    const friend = Object.assign(spawnFoe(w, FOE.cologne, 560, FLOOR), { rest: 9999 });
    const from = f.x;
    h.face = 1;
    hitFoe(w, f, swing);
    expect(until(w, () => !w.foes.includes(f))).toBeLessThan(90);
    expect(friend.hp).toBeLessThan(friend.max);
    expect(f.x).toBeGreaterThan(from + 70);
    expect(h.hp).toBe(131);
  });
});

describe('Fruit Fly Cloud', () => {
  it('makes room for a single shot, hates gas', () => {
    const { w, f } = set(FOE.flies, 100, HERO.coach);
    hitFoe(w, f, { ...swing, from: 'shot' });
    expect(f.hp).toBe(f.max);
    hitFoe(w, f, { ...swing, damage: 5, from: 'gas' });
    expect(f.max - f.hp).toBeGreaterThan(12);
  });
});

describe('Too Much Cologne', () => {
  it('sprays, backs off, then throws a bottle that bursts into a cloud', () => {
    const { w, f } = set(FOE.cologne, 60);
    until(w, () => f.tag === 1);
    expect(until(w, () => w.missiles.some((m) => m.kind === MISSILE.bottle), 0, 900)).toBeLessThan(900);
    const old = new Set(w.zones.map((z) => z.id));
    expect(until(w, () => w.zones.some((z) => z.kind === ZONE.scent && !old.has(z.id)))).toBeLessThan(120);
  });
});

describe('height', () => {
  it.each([FOE.sock, FOE.cologne, FOE.bug, FOE.raccoon, FOE.rat, FOE.can])(
    '%i never waits on a roof for somebody right below it',
    (kind) => {
      const { w, h, f } = set(kind);
      Object.assign(h, { x: 800, y: FLOOR });
      Object.assign(f, { x: 800, y: 128 });
      expect(until(w, () => f.y > 170 || !w.foes.includes(f))).toBeLessThan(300);
    },
  );
});

describe('the training room', () => {
  it('brings in every one of them on request, and sends them home', () => {
    const w = world(KITCHEN, [HERO.jarl]);
    for (const kind of PARTNERS) summon(w, kind);
    expect(new Set(w.foes.map((f) => f.kind))).toEqual(new Set([FOE.dummy, ...PARTNERS]));
    summon(w, FOE.sock);
    expect(w.foes).toHaveLength(PARTNERS.length + 1);
    clearOut(w);
    hold(w, 0, 400);
    expect(w.foes.map((f) => f.kind)).toEqual([FOE.dummy]);
    expect(w.heroes[0]!.act).toBe(ACT.free);
  });
});
