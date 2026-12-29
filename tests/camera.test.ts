import { describe, expect, it } from 'vitest';
import { Camera } from '../src/render/camera';
import { HERO } from '../src/sim/state';
import { STREET, world } from './helpers';

describe('camera', () => {
  it.each([480, 633])('keeps your own hero on a screen %i wide, however far a friend wanders', (width) => {
    const w = world(STREET, [HERO.coach, HERO.jarl]);
    const camera = new Camera();
    const [me, friend] = [w.heroes[0]!, w.heroes[1]!];
    camera.snap(w, width, 0);
    for (let i = 0; i < 400; i++) {
      me.x = Math.min(945, me.x + 2.6);
      friend.x = Math.max(15, friend.x - 2);
      camera.follow(w, width, 0);
      expect(me.x - camera.x).toBeGreaterThan(20);
      expect(me.x - camera.x).toBeLessThan(width - 12);
    }
  });
});
