import { describe, expect, it } from 'vitest';
import { hurtHero } from '../src/sim/combat';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, HERO, MODE, PHASE, PICKUP, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { BTN, hold, ROOFTOP, STREET, world } from './helpers';

const me = (w: ReturnType<typeof world>, i = 0): Hero => w.heroes[i] as Hero;

/** Things the Gate 2 review caught. */
describe('review findings', () => {
  it('a held Hit does not skip the game over screen, a new press does', () => {
    const w = world(STREET);
    w.run.lives = 1;
    me(w).usedUp = 1;
    hold(w, BTN.attack, 5);
    hurtHero(w, 0, 999, 1);
    expect(hold(w, BTN.attack, 400)).not.toContain('restart');
    expect(w.run.phase).toBe(PHASE.over);
    hold(w, 0, 2);
    expect(hold(w, BTN.jump, 2)).toContain('restart');
  });

  it('no amount of gas takes you out of the picture', () => {
    const w = world(STREET);
    for (let i = 0; i < 200; i++) {
      me(w).gas = 100;
      hold(w, i % 2 ? BTN.jump : 0, 4);
      expect(me(w).y).toBeGreaterThanOrEqual(defaultTuning().control.ceiling);
    }
  });

  it('the cheese never warns from far away', () => {
    const w = world(STREET);
    w.safeMode = true;
    Object.assign(w.run, { phase: PHASE.fight, spawned: 99, wave: 5 });
    const f = spawnFoe(w, FOE.cheese, 930, FLOOR);
    let before: number = f.mode;
    let warned = 0;
    for (let i = 0; i < 3000; i++) {
      w.step([0, 0, 0, 0]);
      const warns = f.mode === MODE.warn || f.mode === MODE.warnSlam;
      if (warns && f.mode !== before) {
        warned++;
        expect(Math.abs(f.x - me(w).x)).toBeLessThanOrEqual(defaultTuning().cheese.sight + 3);
      }
      before = f.mode;
    }
    expect(warned).toBeGreaterThan(3);
  });

  it('a downed friend gets up in time to pick a topping', () => {
    const w = world(STREET, [HERO.jarl, HERO.coach]);
    Object.assign(w.run, { wave: 2, phase: PHASE.fight, spawned: 99 });
    me(w, 1).x = 900;
    hurtHero(w, 1, 999, 1);
    hold(w, 0, 3);
    expect(w.run.phase).toBe(PHASE.pick);
    expect(me(w, 1).act).not.toBe(ACT.down);
    expect(w.pickups.filter((p) => p.kind === PICKUP.topping)).toHaveLength(3);
  });

  it('walls are only printed on the lane, never in the air', () => {
    const w = world(ROOFTOP);
    Object.assign(me(w), { x: 200, y: 184, face: 1, grounded: 1 });
    hold(w, 0, 5);
    hold(w, BTN.down, 11);
    expect(me(w).y).toBe(184);
    expect(w.zones.some((z) => z.kind === ZONE.wall)).toBe(false);
    hold(w, BTN.down, 90);
    expect(w.zones.find((z) => z.kind === ZONE.wall)?.y).toBe(FLOOR);
  });
});
