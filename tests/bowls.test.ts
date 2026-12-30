import { describe, expect, it } from 'vitest';
import { addSwirls, lose, tryAgain } from '../src/sim/bowls';
import { BTN } from '../src/sim/input';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, CAUSE, PHASE, PICKUP } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';

const kitchen = (...heroes: number[]) => new World(1, FIRST_SCENE + 1, heroes, defaultTuning());
const idle = (w: World, steps: number) => {
  for (let i = 0; i < steps; i++) w.step([0, 0, 0, 0]);
};
const drop = (w: World, i: number) => Object.assign(w.heroes[i]!, { act: ACT.down, t: 0, hp: 0, grounded: 1 });

describe('bowls', () => {
  it('the crew starts with three, and alone one gets you up at once', () => {
    const w = kitchen(0);
    expect(w.run.bowls).toBe(3);
    drop(w, 0);
    idle(w, 60 * 4);
    expect(w.run.bowls).toBe(2);
    expect(w.heroes[0]!.act).not.toBe(ACT.down);
  });

  it('a friend does it for free', () => {
    const w = kitchen(0, 1);
    w.heroes[1]!.x = w.heroes[0]!.x + 10;
    drop(w, 0);
    idle(w, 60 * 3);
    expect(w.heroes[0]!.act).not.toBe(ACT.down);
    expect(w.run.bowls).toBe(4);
  });

  it('out of reach, it costs a bowl after ten seconds and not before', () => {
    const w = kitchen(0, 1);
    w.heroes[1]!.x = w.heroes[0]!.x + 200;
    drop(w, 0);
    idle(w, 60 * 9);
    expect(w.run.bowls).toBe(4);
    idle(w, 60 * 2);
    expect(w.run.bowls).toBe(3);
  });

  it('at zero the game is over, holds still, and starts again at the last checkpoint with every bowl', () => {
    const w = kitchen(0);
    w.run.bowls = 1;
    drop(w, 0);
    let over = false;
    for (let i = 0; i < 60 * 3 && !over; i++) {
      w.step([0, 0, 0, 0]);
      over = w.events.some((e) => e.type === 'over');
    }
    expect(over).toBe(true);
    expect(w.run).toMatchObject({ bowls: 0, phase: PHASE.over });
    const foes = w.foes.map((f) => f.x);
    idle(w, 70);
    expect(w.foes.map((f) => f.x)).toEqual(foes);
    w.run.mark = 1;
    w.step([BTN.jump, 0, 0, 0]);
    expect(w.run).toMatchObject({ bowls: 3, phase: PHASE.fight, part: 1 });
    expect(w.heroes[0]!.act).not.toBe(ACT.down);
  });

  it('one more for every friend', () => {
    expect([kitchen(0), kitchen(0, 1), kitchen(0, 1, 2), kitchen(0, 1, 2, 3)].map((w) => w.run.bowls)).toEqual([3, 4, 5, 6]);
  });

  it('a fall and the Stink take one at once, whatever the health bar says, and put him back somewhere safe', () => {
    for (const by of [CAUSE.fall, CAUSE.stink]) {
      const w = kitchen(3);
      idle(w, 80);
      const h = w.heroes[0]!;
      const { homeX } = h;
      Object.assign(h, { x: homeX + 200, hp: 80 });
      lose(w, 0, by);
      expect(w.run.bowls).toBe(2);
      expect(h.x).toBe(homeX);
      expect(h.safe).toBeGreaterThan(60);
    }
  });

  it('a robot friend never costs one', () => {
    const w = kitchen(0, 1);
    w.run.robots = 2;
    lose(w, 1, CAUSE.fall);
    expect(w.run.bowls).toBe(4);
  });

  it('the last fight starts again at the part you lost in', () => {
    const w = new World(1, FIRST_SCENE + 7, [0], defaultTuning());
    w.run.part = 1;
    tryAgain(w);
    expect(w.run.part).toBe(1);
    expect(w.run.bowls).toBe(3);
  });
});

describe('swirls', () => {
  it('forty make a bowl and the rest stays', () => {
    const w = kitchen(0);
    addSwirls(w, 0, 39);
    expect(w.run).toMatchObject({ bowls: 3, swirls: 39 });
    addSwirls(w, 0, 4);
    expect(w.run).toMatchObject({ bowls: 4, swirls: 3 });
  });

  it('are picked up by walking into them, once', () => {
    const w = kitchen(0);
    const h = w.heroes[0]!;
    w.pickups = [{ id: 900, kind: PICKUP.swirl, sub: 0, x: h.x, y: h.y - 10, vx: 0, vy: 0, t: 0, life: 1e7 }];
    idle(w, 30);
    expect(w.run.swirls).toBe(1);
    expect(w.pickups).toHaveLength(0);
  });

  it('food at full health turns into swirls, and a hurt hero just eats it', () => {
    for (const hurt of [0, 50]) {
      const w = kitchen(0);
      const h = w.heroes[0]!;
      h.hp -= hurt;
      const { hp } = h;
      w.pickups = [{ id: 900, kind: PICKUP.food, sub: 0, x: h.x, y: h.y - 4, vx: 0, vy: 0, t: 0, life: 9000 }];
      idle(w, 60);
      expect(w.run.swirls).toBe(hurt ? 0 : defaultTuning().bowls.foodSwirls);
      expect(h.hp > hp).toBe(!!hurt);
    }
  });
});

describe('with robot friends', () => {
  it('one far away on the ground does not stop another from being helped', () => {
    const w = new World(1, FIRST_SCENE + 5, [0, 1, 2], defaultTuning());
    w.heroes[0]!.x = 1400;
    drop(w, 0);
    w.heroes[0]!.t = 500;
    drop(w, 1);
    w.heroes[2]!.x = w.heroes[1]!.x;
    let helped = false;
    for (let i = 0; i < 60 * 3; i++) {
      w.step([0, 0, 0, 0]);
      helped ||= w.heroes[1]!.act !== ACT.down;
    }
    expect(helped).toBe(true);
  });
});
