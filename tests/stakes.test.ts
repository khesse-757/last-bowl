import { describe, expect, it } from 'vitest';
import { bite, hurtHero } from '../src/sim/combat';
import { MOOD, moodOf } from '../src/sim/danger';
import { spawnFoe } from '../src/sim/enemies';
import { ACT, FOE, HERO, MODE, SPICE, type Hero } from '../src/sim/state';
import { statsOf } from '../src/sim/stats';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, STREET, world } from './helpers';

const t = defaultTuning();
const crew = [HERO.jarl, HERO.spider, HERO.ink, HERO.coach];

/** Every number in the tuning that is a hit on a hero. */
const HITS = {
  sock: t.sock.bite, cologne: t.cologne.sprayDamage, cheese: t.cheese.rollDamage, slam: t.cheese.slamDamage, half: t.halfCheese.rollDamage,
  bug: t.bug.damage, raccoon: t.raccoon.damage, rat: t.rat.damage, duster: t.duster.damage, can: t.can.damage, flies: t.flies.damage,
  washer: t.washer.damage, swallow: t.washer.swallow, foam: t.washer.foam, crop: t.crop.damage, dive: t.crop.dive, hazard: t.scenes.hazard,
}; // prettier-ignore

describe('stakes', () => {
  it('health is what it always was', () => {
    expect(crew.map((k) => statsOf(t, k).health)).toEqual([155, 126, 131, 105]);
  });

  it.each(Object.entries(HITS))(
    '%s never takes a healthy hero down in one hit, not even half of COACH on Ring of Fire with four',
    (_, damage) => {
      const w = world(STREET, crew);
      w.run.spice = SPICE.fire;
      for (const h of w.heroes) {
        const taken = bite(w, h, damage);
        expect(taken).toBeLessThan(t.coach.health / 2);
        expect(h.hp - taken).toBeGreaterThan(0);
      }
    },
  );

  it('not even something absurd does', () => {
    const w = world(STREET, [HERO.coach]);
    hurtHero(w, 0, 9999, 1);
    expect(w.heroes[0]!.hp).toBeGreaterThan(t.coach.health / 2);
  });

  it('a small hit is a tenth of SPIDER, a strong one a fifth, a boss a third', () => {
    const { small, strong, boss } = t.hits;
    for (const [hit, share] of [[small, 0.1], [strong, 0.2], [boss, 0.333]] as const) expect(hit / t.spider.health).toBeCloseTo(share, 1); // prettier-ignore
  });

  it('spice changes how hard it hits and never how much they can take', () => {
    const taken = [SPICE.mild, SPICE.spicy, SPICE.fire].map((spice) => {
      const w = world(STREET, [HERO.ink]);
      w.run.spice = spice;
      expect(spawnFoe(w, FOE.sock, 100, 234).max).toBe(t.sock.health);
      return bite(w, w.heroes[0] as Hero, 20);
    });
    expect(taken[0]).toBeLessThan(taken[1]!);
    expect(taken[1]).toBeLessThan(taken[2]!);
  });

  it.each(crew)('Support protects nobody: hero %i', (kind) => {
    const w = world(STREET, [kind]);
    const h = w.heroes[0]!;
    h.gas = 100;
    hold(w, BTN.support, 8);
    expect([ACT.support, ACT.free]).toContain(h.act);
    Object.assign(h, { safe: 0, act: ACT.support });
    const { hp } = h;
    expect(hurtHero(w, 0, 20, 1)).toBe(true);
    expect(h.hp).toBeLessThan(hp);
    // and it still finishes
    expect(h.act).toBe(ACT.support);
  });

  it('a shield stops one hit, and only one', () => {
    const w = world(STREET, [HERO.ink]);
    const h = w.heroes[0]!;
    h.shieldT = 300;
    expect(hurtHero(w, 0, 20, 1)).toBe(false);
    hold(w, 0, steps(t.hurt.safeMs) + 1);
    expect(hurtHero(w, 0, 20, 1)).toBe(true);
  });
});

describe('one language for danger', () => {
  it('every regular warning lasts at least 450 milliseconds', () => {
    for (const k of [
      'sock',
      'cologne',
      'cheese',
      'halfCheese',
      'bug',
      'raccoon',
      'rat',
      'duster',
      'can',
      'flies',
      'washer',
      'crop',
    ] as const)
      expect(t[k].warnMs, k).toBeGreaterThanOrEqual(450);
  });

  it('red while it warns or attacks, gold while it is open, nothing otherwise', () => {
    const w = world(STREET);
    for (const kind of [FOE.sock, FOE.cologne, FOE.bug, FOE.raccoon, FOE.rat, FOE.duster, FOE.washer, FOE.crop]) {
      const f = spawnFoe(w, kind, 100, 200);
      const mood = (mode: number) => moodOf(Object.assign(f, { mode }));
      expect([MODE.warn, MODE.act].map(mood)).toEqual([MOOD.danger, MOOD.danger]);
      expect(mood(MODE.dazed)).toBe(MOOD.open);
      expect(mood(MODE.calm)).toBe(MOOD.calm);
    }
  });
});
