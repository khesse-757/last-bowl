import { describe, expect, it } from 'vitest';
import { canSkipDinner, WRONG } from '../src/sim/scenes/booth';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, ZONE } from '../src/sim/state';
import { jobOf } from '../src/ui/job';
import { BTN, hold, world } from './helpers';

const dinner = (crew: number[]) => world(FIRST_SCENE, crew, 5);

describe('the last bowl is taken from the table', () => {
  it.each([[[0]], [[1]], [[2]], [[3]], [[0, 1, 2, 3]]])('crew %j sits at it the whole time, even with a thumb on the stick', (crew) => {
    const w = dinner(crew);
    for (let n = 0; n < 900 && !(w.run.part === 1 && w.run.partT >= WRONG.flip - 2); n++) {
      w.step([n % 90 < 20 ? BTN.right : 0, 0, 0, 0]);
      expect(w.run.part).toBeLessThan(2);
      expect(
        w.zones.some((z) => z.kind === ZONE.table),
        `step ${n}`,
      ).toBe(true);
      for (const h of w.heroes) if (h.on) expect(h.act, `step ${n}`).toBe(ACT.feast);
    }
    expect(w.run.partT).toBeGreaterThanOrEqual(WRONG.gone);
    hold(w, 0, 12);
    // and then it goes over, and they are on their feet
    expect(w.zones.some((z) => z.kind === ZONE.table)).toBe(false);
    expect(w.zones.some((z) => z.kind === ZONE.wall)).toBe(true);
    for (const h of w.heroes) if (h.on) expect(h.act).not.toBe(ACT.feast);
  });

  it('nobody mashes past dinner or the theft', () => {
    const w = dinner([0]);
    for (let t = 0; t < 400; t++) hold(w, t % 2 ? BTN.smash | BTN.jump : BTN.shoot | BTN.support | BTN.special, 1);
    expect(w.run.part).toBe(1);
    expect(canSkipDinner(w)).toBe(true);
  });

  it('the Skip button skips all of it', () => {
    const w = dinner([0]);
    hold(w, 0, 60);
    hold(w, BTN.skip, 3);
    expect(w.run.part).toBe(2);
    expect(w.heroes[0]!.act).not.toBe(ACT.feast);
  });
});

describe('the stoop says one small thing after the other', () => {
  it('a topping, a seat, and the way on', () => {
    const w = world(FIRST_SCENE + 6, [0], 5);
    hold(w, 0, 40);
    expect(jobOf(w)).toMatchObject({ text: 'PICK A TOPPING' });
    expect(jobOf(w)!.goals).toHaveLength(3);
    w.run.picked = 1;
    expect(jobOf(w)).toMatchObject({ text: 'DUCK TO SIT DOWN' });
    w.heroes[0]!.x = 490;
    hold(w, BTN.down, 20);
    expect(jobOf(w)).toMatchObject({ text: 'ENJOY YOUR DINNER' });
    hold(w, BTN.down, 60);
    expect(jobOf(w)).toMatchObject({ text: 'GO ON WHEN YOU ARE READY' });
  });
});

describe('a full count means done', () => {
  it('the group that is still here does not count yet', () => {
    const w = dinner([0]);
    hold(w, 0, 60);
    hold(w, BTN.skip, 3);
    for (let n = 0; n < 600 && !w.run.a; n++) w.step([0, 0, 0, 0]);
    expect(w.run.a).toBe(1);
    expect(jobOf(w)).toMatchObject({ text: 'CLEAR THE SHOP', done: 0 });
  });
});
