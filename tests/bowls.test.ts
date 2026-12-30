import { describe, expect, it } from 'vitest';
import { addSwirls } from '../src/sim/bowls';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ACT, PICKUP } from '../src/sim/state';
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
    expect(w.run.bowls).toBe(3);
  });

  it('out of reach, it costs a bowl after ten seconds and not before', () => {
    const w = kitchen(0, 1);
    w.heroes[1]!.x = w.heroes[0]!.x + 200;
    drop(w, 0);
    idle(w, 60 * 9);
    expect(w.run.bowls).toBe(3);
    idle(w, 60 * 2);
    expect(w.run.bowls).toBe(2);
  });

  it('with none left the scene starts again with three', () => {
    const w = kitchen(0);
    w.run.bowls = 0;
    w.heroes[0]!.x = 600;
    w.run.part = 1;
    drop(w, 0);
    let again = false;
    for (let i = 0; i < 60 * 4; i++) {
      w.step([0, 0, 0, 0]);
      again ||= w.events.some((e) => e.type === 'restart');
    }
    expect(again).toBe(true);
    expect(w.run.bowls).toBe(3);
    expect(w.run.part).toBe(0);
    expect(w.heroes[0]!.x).toBeLessThan(200);
  });

  it('the last fight starts again at the part you lost in', () => {
    const w = new World(1, FIRST_SCENE + 7, [0], defaultTuning());
    w.run.part = 1;
    w.run.bowls = 0;
    drop(w, 0);
    idle(w, 60 * 3);
    expect(w.run.part).toBe(1);
    expect(w.run.bowls).toBe(3);
  });
});

describe('swirls', () => {
  it('fifty make a bowl and the rest stays', () => {
    const w = kitchen(0);
    addSwirls(w, 0, 49);
    expect(w.run).toMatchObject({ bowls: 3, swirls: 49 });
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
  it('a person down with no bowls is never left lying there', () => {
    const w = new World(1, FIRST_SCENE + 3, [1, 3], defaultTuning());
    w.run.robots = 2;
    w.run.bowls = 0;
    w.heroes[1]!.x = 800;
    drop(w, 0);
    idle(w, 60 * 11);
    expect(w.heroes[0]!.act).not.toBe(ACT.down);
    expect(w.run.bowls).toBe(3);
  });

  it('one far away on the ground does not stop another from being helped', () => {
    const w = new World(1, FIRST_SCENE + 5, [0, 1, 2], defaultTuning());
    w.run.bowls = 0;
    w.heroes[0]!.x = 1400;
    drop(w, 0);
    w.heroes[0]!.t = 700;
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
