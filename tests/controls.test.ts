import { describe, expect, it } from 'vitest';
import { readPad } from '../src/input/gamepad';
import { KeyState } from '../src/input/keyboard';
import { keyFor, keyText, LAYOUTS, type Action } from '../src/input/layouts';
import { pack, unpack } from '../src/sim/snapshot';
import { ACT, FOE, HERO, SWING, type Hero } from '../src/sim/state';
import { spawnFoe } from '../src/sim/enemies';
import { FLOOR } from '../src/sim/rooms';
import { BTN, hold, KITCHEN, STREET, world } from './helpers';

const me = (w: ReturnType<typeof world>): Hero => w.heroes[0] as Hero;
const press = (layout: number, ...codes: string[]) => {
  const k = new KeyState();
  k.layout = layout;
  for (const c of codes) k.down(c);
  return k.read();
};

describe('keyboard', () => {
  it.each([
    ['ArrowLeft', BTN.left], ['ArrowRight', BTN.right], ['ArrowUp', BTN.jump], ['ArrowDown', BTN.down], ['Space', BTN.jump],
    ['KeyA', BTN.smash], ['KeyS', BTN.shoot], ['KeyD', BTN.support], ['KeyE', BTN.emote], ['KeyF', BTN.special], ['KeyW', 0], ['KeyJ', 0],
  ])('arrows layout, %s', (code, bits) => expect(press(0, code)).toBe(bits)); // prettier-ignore

  it.each([
    ['KeyA', BTN.left], ['KeyD', BTN.right], ['KeyW', BTN.jump], ['KeyS', BTN.down], ['KeyJ', BTN.smash], ['KeyK', BTN.shoot],
    ['KeyL', BTN.support], ['KeyE', BTN.emote], ['Semicolon', BTN.special], ['ArrowUp', 0],
  ])('letters layout, %s', (code, bits) => expect(press(1, code)).toBe(bits)); // prettier-ignore

  it.each([[0, 'KeyS', 'ArrowUp'], [1, 'KeyK', 'KeyW']] as const)('holding Shoot turns up into aiming, layout %i', (layout, shoot, up) => {
    const k = new KeyState();
    k.layout = layout;
    k.down(shoot);
    k.read();
    k.down(up);
    expect(k.read()).toBe(BTN.shoot | BTN.up);
    // letting go of Shoot must not turn the held key into a surprise jump
    k.up(shoot);
    expect(k.read() & BTN.jump).toBe(0);
    k.up(up);
    k.down(up);
    expect(k.read()).toBe(BTN.jump);
  }); // prettier-ignore

  it('a jump already under way stays a jump and shoots forward when Shoot joins in', () => {
    const k = new KeyState();
    k.down('ArrowUp');
    k.read();
    k.down('KeyS');
    expect(k.read()).toBe(BTN.jump | BTN.shoot);
  });

  it('a tap shorter than a step still counts once', () => {
    const k = new KeyState();
    k.down('KeyA');
    k.up('KeyA');
    expect(k.read()).toBe(BTN.smash);
    expect(k.read()).toBe(0);
  });

  it('the labels name keys that really do the job', () => {
    const code: Record<string, string> = { Up: 'ArrowUp', Down: 'ArrowDown', ';': 'Semicolon' };
    LAYOUTS.forEach((l, layout) => {
      for (const a of ['jump', 'down', 'smash', 'shoot', 'support', 'emote', 'special'] as const) {
        const name = keyFor({ device: 'keys', layout }, a as Action);
        expect(press(layout, code[name] ?? `Key${name}`), `${l.name} ${a}`).toBe(BTN[a]);
      }
    });
    expect(keyText({ device: 'keys', layout: 1 }, '{down} + {smash}')).toBe('S + J');
    expect(keyText({ device: 'touch', layout: 1 }, '{down} + {smash}')).toBe('Stick down + Smash');
  });
});

it('gamepad: A jumps, X smashes, Y shoots, B is support, right shoulder is the Special', () => {
  const pad = (n: number) => ({
    axes: [0, 0],
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === n, touched: false, value: 0 })),
  });
  expect([0, 2, 3, 1, 5].map((n) => readPad(pad(n)).bits)).toEqual([BTN.jump, BTN.smash, BTN.shoot, BTN.support, BTN.special]);
});

describe('Smash and Shoot never trade places', () => {
  const cases = [HERO.jarl, HERO.coach].flatMap((kind) => [30, 400].map((gap) => [kind, gap] as const));
  it.each(cases)('hero %i with a foe %i away', (kind, gap) => {
    for (const stance of ['standing', 'crouched', 'in the air']) {
      for (const [bit, yes, no] of [[BTN.smash, 'swing', 'shoot'], [BTN.shoot, 'shoot', 'swing']] as const) {
        const w = world(STREET, [kind]);
        w.foes = [];
        spawnFoe(w, FOE.cologne, me(w).x + gap, FLOOR).rest = 9999;
        const low = stance === 'crouched' ? BTN.down : 0;
        hold(w, low, 6);
        if (stance === 'in the air') hold(w, BTN.jump, 8);
        const seen = hold(w, bit | low, 2);
        expect(seen, stance).toContain(yes);
        expect(seen, stance).not.toContain(no);
        if (bit === BTN.smash) expect(me(w).combo).toBe(low ? SWING.low : stance === 'in the air' ? SWING.air : 1);
      }
    }
  }); // prettier-ignore

  it('Smash with nobody around can be held or mashed', () => {
    const swings = (bits: (i: number) => number) => {
      const w = world(KITCHEN);
      w.foes = [];
      let n = 0;
      for (let i = 0; i < 180; i++) n += hold(w, bits(i), 1).filter((e) => e === 'swing').length;
      return n;
    };
    expect(swings(() => BTN.smash)).toBeGreaterThan(4);
    expect(swings((i) => (i % 8 < 4 ? BTN.smash : 0))).toBeGreaterThan(4);
  });
});

it('all sixteen bits of input survive a snapshot', () => {
  const [a, b] = [world(STREET), world(STREET)];
  a.step([BTN.special | BTN.shoot | BTN.left, 0, 0, 0]);
  unpack(b, pack(a));
  expect(me(b).held).toBe(BTN.special | BTN.shoot | BTN.left);
  me(a).held = 0xffff;
  unpack(b, pack(a));
  expect(me(b).held).toBe(0xffff);
});

it('the Special is reserved and does nothing yet', () => {
  const w = world(STREET);
  const { gas } = me(w);
  hold(w, BTN.special, 30);
  expect(me(w).act).toBe(ACT.free);
  expect(me(w).gas).toBeGreaterThanOrEqual(gas);
});
