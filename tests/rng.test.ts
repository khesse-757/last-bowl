import { expect, it } from 'vitest';
import { Rng } from '../src/sim/rng';

it('gives the same run for the same seed', () => {
  const a = new Rng(42);
  const b = new Rng(42);
  const runA = Array.from({ length: 50 }, () => a.next());
  expect(Array.from({ length: 50 }, () => b.next())).toEqual(runA);
  expect(new Rng(43).next()).not.toBe(runA[0]);
});

it('keeps whole numbers inside their range', () => {
  const r = new Rng(7);
  const rolls = Array.from({ length: 2000 }, () => r.int(1, 20));
  expect(Math.min(...rolls)).toBe(1);
  expect(Math.max(...rolls)).toBe(20);
});
