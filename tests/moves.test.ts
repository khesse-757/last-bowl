import { describe, expect, it } from 'vitest';
import { gravityOf } from '../src/sim/jump';
import { FLOOR } from '../src/sim/rooms';
import { HERO, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, KITCHEN, ROOFTOP, world } from './helpers';

const me = (w: ReturnType<typeof world>): Hero => w.heroes[0] as Hero;
/** Highest point above the lane over some steps. */
const peak = (w: ReturnType<typeof world>, bits: number, count: number): number => {
  let top = FLOOR;
  for (let i = 0; i < count; i++) {
    w.step([bits, 0, 0, 0]);
    top = Math.min(top, me(w).y);
  }
  return FLOOR - top;
};

describe('moving', () => {
  it('starts on the very next step and reaches full speed in a blink', () => {
    const w = world();
    w.step([BTN.right, 0, 0, 0]);
    expect(me(w).vx).toBeGreaterThan(0);
    hold(w, BTN.right, 6);
    expect(me(w).vx).toBeGreaterThanOrEqual(defaultTuning().jarl.run / 60);
  });

  it('turns around within a few steps', () => {
    const w = world();
    hold(w, BTN.right, 30);
    hold(w, BTN.left, 4);
    expect(me(w).vx).toBeLessThan(0);
    expect(me(w).face).toBe(-1);
  });
});

describe('jumping', () => {
  it('leaves the ground on the step of the press', () => {
    const w = world();
    expect(hold(w, BTN.jump, 1)).toContain('jump');
    expect(me(w).y).toBeLessThan(FLOOR);
  });

  it.each([HERO.jarl, HERO.coach])('a held jump reaches its tuned height, a tap stays low, hero %i', (kind) => {
    const height = kind === HERO.jarl ? defaultTuning().jarl.jumpHeight : defaultTuning().coach.jumpHeight;
    const full = peak(world(KITCHEN, [kind]), BTN.jump, 60);
    expect(full).toBeGreaterThan(height * 0.93);
    expect(full).toBeLessThan(height * 1.15);
    const w = world(KITCHEN, [kind]);
    hold(w, BTN.jump, 3);
    expect(FLOOR - me(w).y + peak(w, 0, 40)).toBeLessThan(full * 0.75);
  });

  it('forgives a jump just after leaving a ledge, but not a late one', () => {
    for (const [wait, ok] of [
      [4, true],
      [9, false],
    ] as const) {
      const w = world(ROOFTOP);
      Object.assign(me(w), { x: 252, y: 184, gas: 0, grounded: 1 });
      let left = 0;
      while (me(w).grounded && left++ < 30) w.step([BTN.right, 0, 0, 0]);
      hold(w, 0, wait);
      expect(hold(w, BTN.jump, 1).includes('jump'), `after ${wait} steps`).toBe(ok);
    }
  });

  it('remembers a press made just before landing, and spends no gas on it', () => {
    const w = world();
    hold(w, BTN.jump, 2);
    let pressed = false;
    for (let i = 0; i < 120 && !pressed; i++) {
      w.step([0, 0, 0, 0]);
      const h = me(w);
      if (h.vy > 0 && FLOOR - h.y < 9) pressed = true;
    }
    const seen = hold(w, BTN.jump, 8);
    expect(seen).toContain('jump');
    expect(seen).not.toContain('boost');
  });

  it('drops through a platform with down and jump, never through the lane', () => {
    const w = world(ROOFTOP);
    Object.assign(me(w), { x: 200, y: 184, grounded: 1 });
    hold(w, 0, 2);
    hold(w, BTN.down | BTN.jump, 40);
    expect(me(w).y).toBe(FLOOR);
    hold(w, 0, 5);
    expect(hold(w, BTN.down | BTN.jump, 1)).toContain('jump');
  });

  it('gravity matches the tuned time to the top', () => {
    const s = defaultTuning().coach;
    const g = gravityOf(s);
    expect(Math.sqrt(2 * g * s.jumpHeight) / g).toBeCloseTo(steps(s.jumpMs), 5);
  });
});
