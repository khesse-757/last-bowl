import { describe, expect, it } from 'vitest';
import { KeyState } from '../src/input/keyboard';
import { spawnFoe } from '../src/sim/enemies';
import { hurtHero } from '../src/sim/combat';
import { FLOOR } from '../src/sim/rooms';
import { ACT, FOE, FREE, HERO, ZONE, type Hero } from '../src/sim/state';
import { defaultTuning, steps } from '../src/sim/tuning';
import { BTN, hold, KITCHEN, ROOFTOP, STREET, world } from './helpers';

const t = defaultTuning();
const ALL = [HERO.jarl, HERO.spider, HERO.ink, HERO.coach];
type W = ReturnType<typeof world>;
const me = (w: W, i = 0): Hero => w.heroes[i] as Hero;
/** Presses jump `n` times, with a short rest after each. */
const presses = (w: W, n: number, bits = 0) =>
  Array.from({ length: n }, () => [...hold(w, BTN.jump | bits, 6), ...hold(w, bits, 4)]).flat();
const flying = (kind: number, room = KITCHEN) => {
  const w = world(room, [kind]);
  w.foes = [];
  Object.assign(me(w), { y: FLOOR - 70, vy: 0, grounded: 0, ledge: 0 });
  return w;
};

describe.each(ALL)('the three presses, hero %i', (kind) => {
  it('second press is free, third costs gas, a fourth does nothing', () => {
    const w = world(STREET, [kind]);
    me(w).gas = 90;
    expect(presses(w, 1)).toContain('jump');
    const second = hold(w, BTN.jump, 1);
    expect(second).toContain('free');
    expect(second).not.toContain('boost');
    expect(me(w).gas).toBeGreaterThanOrEqual(90);
    hold(w, 0, 3);
    expect(hold(w, BTN.jump, 2)).toContain('boost');
    expect(me(w).gas).toBeLessThan(72);
    hold(w, 0, 3);
    const more = hold(w, BTN.jump, 2);
    expect(more).not.toContain('boost');
    expect(more).not.toContain('free');
  });

  it('landing gives both back', () => {
    const w = world(STREET, [kind]);
    me(w).gas = 100;
    presses(w, 3);
    hold(w, 0, 240);
    expect(me(w).grounded).toBe(1);
    expect(me(w).airUsed).toBe(0);
    expect(presses(w, 2)).toContain('free');
  });

  it('the free move works on an empty meter and the boost does not', () => {
    const w = world(STREET, [kind]);
    w.tune.gas.trickle = 0;
    me(w).gas = 0;
    const seen = presses(w, 3);
    expect(seen).toContain('free');
    expect(seen).toContain('toot');
    expect(seen).not.toContain('boost');
  });

  it('grabs a ledge, hangs, and pulls himself up', () => {
    const w = world(ROOFTOP, [kind]);
    const p = w.room.platforms[0]!;
    Object.assign(me(w), { x: p.x - 8, y: p.y + 20, vy: 1, grounded: 0 });
    expect(hold(w, 0, 60)).toContain('grab');
    expect(me(w).act).toBe(ACT.ledge);
    const y = me(w).y;
    hold(w, 0, 90);
    expect(me(w).y).toBe(y);
    expect(hold(w, BTN.jump, 1)).toContain('pull');
    hold(w, 0, steps(t.air.pullMs) + 2);
    expect(me(w)).toMatchObject({ act: ACT.free, grounded: 1, y: p.y });
    expect(me(w).x).toBeGreaterThan(p.x - 5);
  });
});

describe('Hammer Vault', () => {
  it('throws him up and hurts only what is below', () => {
    const w = flying(HERO.jarl);
    const below = spawnFoe(w, FOE.cologne, me(w).x + 10, FLOOR);
    const far = spawnFoe(w, FOE.cologne, me(w).x + 120, FLOOR);
    below.rest = far.rest = 9999;
    hold(w, BTN.jump, 1);
    expect(me(w).vy).toBeLessThan(-4);
    expect(below.hp).toBeCloseTo(below.max - t.air.vaultDamage, 3);
    expect(far.hp).toBe(far.max);
  });
});

describe('Wall Kick and Flick Jump', () => {
  it('kicks off the end of a room and off bricks, away from the wall', () => {
    const w = flying(HERO.spider);
    me(w).x = 26;
    hold(w, BTN.jump | BTN.left, 1);
    expect(me(w)).toMatchObject({ airMove: FREE.wallKick, face: 1 });
    expect(me(w).vx).toBeGreaterThan(2);
    const b = flying(HERO.spider);
    Object.assign(me(b), { y: FLOOR - 9 });
    b.zones.push({ id: 5, kind: ZONE.wall, owner: 0, x: me(b).x + 28, y: FLOOR, w: 30, h: 20, t: 60, life: 900, hp: 40 });
    hold(b, BTN.jump, 1);
    expect(me(b)).toMatchObject({ airMove: FREE.wallKick, face: -1 });
  });

  it('a kick keeps the flick, and there are only so many kicks', () => {
    const w = flying(HERO.spider);
    for (let n = 0; n < t.air.kicks; n++) {
      Object.assign(me(w), { x: 26, y: FLOOR - 80 });
      hold(w, BTN.jump, 1);
      expect(me(w).airMove).toBe(FREE.wallKick);
      hold(w, 0, 2);
    }
    Object.assign(me(w), { x: 26, y: FLOOR - 80 });
    hold(w, BTN.jump, 1);
    expect(me(w).airMove).toBe(FREE.flick);
  });
});

describe('Petal Dash', () => {
  const go = (bits: number) => {
    const w = flying(HERO.ink);
    const { x, y } = me(w);
    hold(w, bits, 8);
    return [Math.sign(Math.round(me(w).x - x)), Math.sign(Math.round(me(w).y - y))];
  };
  it.each([
    ['nothing', 0, [0, -1]], ['left', BTN.left, [-1, 0]], ['right', BTN.right, [1, 0]], ['down', BTN.down, [0, 1]],
    ['down left', BTN.down | BTN.left, [-1, 1]], ['down right', BTN.down | BTN.right, [1, 1]],
    ['up left', BTN.up | BTN.left, [-1, -1]], ['up right', BTN.up | BTN.right, [1, -1]],
  ])('steers with %s', (_, bits, way) => expect(go(BTN.jump | bits)).toEqual(way)); // prettier-ignore

  it.each([[0, 'ArrowUp', 'ArrowRight'], [1, 'KeyW', 'KeyD']] as const)('works the same on keyboard layout %i', (layout, up, right) => {
    const k = new KeyState();
    k.layout = layout;
    k.down(up);
    expect(k.read()).toBe(BTN.jump);
    k.up(up);
    k.read();
    k.down(right);
    k.down(up);
    // the up key alone is the trigger, so right means right
    expect(k.read()).toBe(BTN.jump | BTN.right);
    // the space bar as well, with up still held, is a new press that also points up
    k.down('Space');
    expect(k.read() & BTN.jump).toBe(0);
    expect(k.read()).toBe(BTN.jump | BTN.right | BTN.up);
  }); // prettier-ignore

  it('nothing touches him on the way', () => {
    const w = flying(HERO.ink);
    hold(w, BTN.jump | BTN.right, 2);
    expect(hurtHero(w, 0, 20, 1)).toBe(false);
  });
});

describe('Card Flight', () => {
  const tank = steps(t.fly.lastMs);

  it('floats by himself with no button held, for the whole tank and no longer', () => {
    const w = flying(HERO.coach, STREET);
    me(w).y = FLOOR - 120;
    hold(w, BTN.jump, 3);
    hold(w, 0, 20);
    const { y } = me(w);
    hold(w, 0, tank - 35);
    expect(me(w)).toMatchObject({ fly: 1, grounded: 0 });
    // he stays where he is, he does not sink and does not climb away
    expect(Math.abs(me(w).y - y)).toBeLessThan(4);
    hold(w, 0, 20);
    expect(me(w)).toMatchObject({ fly: 0, fuel: 0 });
    hold(w, 0, 90);
    expect(me(w).grounded).toBe(1);
    expect(me(w).fuel).toBe(tank);
  });

  it('two taps of Jump from the ground are all it takes', () => {
    const w = world(STREET, [HERO.coach]);
    presses(w, 2);
    hold(w, 0, 60);
    expect(me(w)).toMatchObject({ fly: 1, grounded: 0 });
  });

  it('holding Jump still works, and takes him higher', () => {
    const w = flying(HERO.coach, STREET);
    hold(w, BTN.jump, 40);
    expect(me(w).fly).toBe(1);
    expect(me(w).y).toBeLessThan(FLOOR - 110);
  });

  it('Jump again is a gas push, and he floats on from up there', () => {
    const w = flying(HERO.coach, STREET);
    me(w).gas = 60;
    hold(w, BTN.jump, 3);
    hold(w, 0, 10);
    const { y } = me(w);
    expect(hold(w, BTN.jump, 2)).toContain('boost');
    hold(w, 0, 40);
    expect(me(w).fly).toBe(1);
    expect(y - me(w).y).toBeGreaterThan(30);
  });

  it('two quick taps of Down dive, one tap only steers', () => {
    const w = flying(HERO.coach, STREET);
    me(w).y = FLOOR - 140;
    hold(w, BTN.jump, 3);
    hold(w, 0, 5);
    hold(w, BTN.down, 4);
    hold(w, 0, 4);
    expect(me(w)).toMatchObject({ fly: 1, act: ACT.free });
    hold(w, BTN.down, 3);
    expect(me(w)).toMatchObject({ fly: 0, act: ACT.melee });
  });

  it.each([
    ['left', BTN.left, [-1, 0]], ['right', BTN.right, [1, 0]], ['up', BTN.up, [0, -1]], ['down', BTN.down, [0, 1]],
    ['up left', BTN.up | BTN.left, [-1, -1]], ['up right', BTN.up | BTN.right, [1, -1]],
    ['down left', BTN.down | BTN.left, [-1, 1]], ['down right', BTN.down | BTN.right, [1, 1]],
  ])('steers %s', (_, bits, way) => {
    const w = flying(HERO.coach, STREET);
    Object.assign(me(w), { x: 400, y: FLOOR - 120 });
    hold(w, BTN.jump | bits, 16);
    expect(me(w).fly).toBe(1);
    expect([me(w).x - 400, me(w).y - (FLOOR - 120)].map((d) => (Math.abs(d) < 3 ? 0 : Math.sign(d)))).toEqual(way);
  }); // prettier-ignore

  it('there is no second flight before he lands', () => {
    const w = flying(HERO.coach, STREET);
    hold(w, BTN.jump, 3);
    Object.assign(me(w), { fuel: 0, gas: 0 });
    hold(w, 0, 3);
    expect(me(w).fly).toBe(0);
    expect(hold(w, BTN.jump, 2)).not.toContain('free');
  });

  it('his cards rain down at an angle', () => {
    const w = flying(HERO.coach, STREET);
    me(w).y = FLOOR - 130;
    hold(w, BTN.jump, 4);
    hold(w, BTN.shoot, 30);
    expect(me(w).fly).toBe(1);
    expect(w.shots.length).toBeGreaterThan(0);
    for (const s of w.shots) expect(s.vy).toBeGreaterThan(1);
  });

  it('the dive punch crosses the screen, hits, bounces him up and gives some flight back', () => {
    const w = flying(HERO.coach, STREET);
    Object.assign(me(w), { x: 430, y: FLOOR - 110, face: 1, fuel: 20, airUsed: 1 });
    const f = Object.assign(spawnFoe(w, FOE.cologne, 540, FLOOR), { rest: 9999 });
    const seen = hold(w, BTN.smash, 1);
    for (let n = 0; n < 40 && !seen.includes('divehit'); n++) seen.push(...hold(w, 0, 1));
    expect(seen).toContain('divehit');
    expect(f.max - f.hp).toBeCloseTo(t.dive.damage, 3);
    expect(me(w).vy).toBeLessThan(-2);
    expect(me(w).fuel).toBeGreaterThan(20 + steps(t.fly.backMs) - 5);
    hold(w, 0, 12);
    expect(hold(w, BTN.jump, 2)).toContain('free');
  });

  it('Jump pulls COACH out of a dive and back onto the cards', () => {
    const w = flying(HERO.coach, STREET);
    Object.assign(me(w), { x: 430, y: 40, face: 1, fuel: 60, airUsed: 1 });
    hold(w, BTN.smash, 1);
    hold(w, 0, 16);
    expect(me(w).vy).toBeGreaterThan(3);
    hold(w, BTN.jump, 6);
    expect(me(w).act).toBe(ACT.free);
    expect(me(w).fly).toBe(1);
    expect(me(w).vy).toBeLessThan(1);
  });
});

describe('ledges', () => {
  const past = (bits: number, more: Partial<Hero> = {}) => {
    const w = world(ROOFTOP, [HERO.coach]);
    const p = w.room.platforms[0]!;
    Object.assign(me(w), { x: p.x - 8, y: p.y + 20, vy: 1, grounded: 0, ...more });
    return { w, seen: hold(w, bits, 40) };
  };
  it('steering away or holding down means no', () => {
    expect(past(BTN.left).seen).not.toContain('grab');
    expect(past(BTN.down).seen).not.toContain('grab');
  });
  it('down lets go and does not grab again at once', () => {
    const { w } = past(0);
    hold(w, BTN.down, 1);
    expect(hold(w, 0, 60)).not.toContain('grab');
    expect(me(w).y).toBe(FLOOR);
  });
  it('jumping away from it is a jump', () => {
    const { w } = past(0);
    expect(hold(w, BTN.jump | BTN.left, 2)).toContain('jump');
    expect(me(w).vx).toBeLessThan(0);
  });
});
