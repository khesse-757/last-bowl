import { describe, expect, it } from 'vitest';
import { TouchReader } from '../src/input/touchReader';
import { BTN } from '../src/sim/input';

const reader = () => {
  const r = new TouchReader();
  r.layout = {
    stickFrom: 0,
    stickTo: 422,
    pads: [
      { bit: BTN.jump, x: 790, y: 340, r: 39 },
      { bit: BTN.attack, x: 700, y: 340, r: 39 },
      { bit: BTN.special, x: 620, y: 345, r: 33 },
    ],
  };
  return r;
};
const f = (id: number, x: number, y: number) => ({ id, x, y });

describe('touch', () => {
  it('puts the stick wherever the thumb lands and reads eight directions', () => {
    const r = reader();
    expect(r.update([f(1, 200, 200)])).toBe(0);
    expect(r.update([f(1, 215, 200)])).toBe(BTN.right);
    expect(r.update([f(1, 185, 200)])).toBe(BTN.left);
    expect(r.update([f(1, 185, 165)])).toBe(BTN.left | BTN.up);
  });

  it('turns around after a short move, however far the thumb travelled', () => {
    const r = reader();
    r.update([f(1, 100, 200)]);
    r.update([f(1, 300, 200)]);
    expect(r.update([f(1, 264, 200)])).toBe(BTN.left);
  });

  it('moves, jumps and hits at the same time', () => {
    const r = reader();
    r.update([f(1, 100, 300)]);
    expect(r.update([f(1, 130, 300), f(2, 790, 340), f(3, 700, 338)])).toBe(BTN.right | BTN.jump | BTN.attack);
  });

  it('lets go of everything when a finger vanishes without saying goodbye', () => {
    const r = reader();
    r.update([f(1, 100, 300)]);
    r.update([f(1, 140, 300), f(2, 790, 340)]);
    expect(r.update([])).toBe(0);
    expect(r.stick).toBeNull();
  });

  it('slides from one button to the next, and a stick thumb never presses buttons', () => {
    const r = reader();
    expect(r.update([f(2, 790, 340)])).toBe(BTN.jump);
    expect(r.update([f(2, 705, 340)])).toBe(BTN.attack);
    r.update([]);
    r.update([f(1, 400, 340)]);
    expect(r.update([f(1, 700, 340)]) & BTN.attack).toBe(0);
  });
});
