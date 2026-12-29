import { describe, expect, it } from 'vitest';
import { fitView, WORLD } from '../src/render/view';

describe('fitView', () => {
  it.each([
    [844, 390, 3],
    [844, 390, 1],
    [667, 375, 2],
    [932, 430, 3],
    [1440, 810, 2],
    [1920, 1080, 1],
    [390, 844, 3],
  ])('%i by %i at %ix stays on whole pixels and on screen', (w, h, dpr) => {
    const v = fitView(w, h, dpr);
    expect(Number.isInteger(v.scale)).toBe(true);
    expect(v.width).toBeGreaterThanOrEqual(WORLD.minWidth);
    expect(v.width).toBeLessThanOrEqual(WORLD.maxWidth);
    expect(v.width * v.scale).toBeLessThanOrEqual(w * v.resolution);
    expect(WORLD.height * v.scale).toBeLessThanOrEqual(h * v.resolution);
  });

  it('does not enlarge the canvas when that gains nothing', () => {
    expect(fitView(390, 844, 3).resolution).toBe(3);
  });

  it('fills most of a phone', () => {
    const v = fitView(844, 390, 3);
    expect(v.scale).toBe(4);
    expect((v.scale * 270) / (390 * 3)).toBeGreaterThan(0.9);
  });
});
