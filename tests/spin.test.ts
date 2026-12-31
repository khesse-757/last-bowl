import { Container } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { spin } from '../src/render/spin';

describe('the street is where the feet are', () => {
  it.each([0, 25, 46, 82, 700])('a backdrop raised by %i stays raised, turning or not', (up) => {
    const v = new Container();
    const at = (x: number, y: number) => {
      v.updateLocalTransform();
      return v.localTransform.apply({ x, y });
    };
    spin(v, 584, up, 0);
    // the floor of the drawing, and a hero who stands on it
    expect(at(100, 234)).toMatchObject({ x: 100, y: 234 - up });
    // upside down it turns around the middle of the screen
    spin(v, 584, up, Math.PI);
    expect(at(292, 135 + up).y).toBeCloseTo(135);
    expect(at(100, 234).y).toBeCloseTo(270 - (234 - up));
  });
});
