import { expect, it } from 'vitest';
import { watch, type Plan } from './watch';

/** Robots play, and nothing on the screen lies on anything else, after any step, at any size. */
const clean = (plan: Plan): void => {
  const { found, steps } = watch(plan);
  expect(steps).toBeGreaterThan(300);
  expect(Object.fromEntries(found)).toEqual({});
};
const crew = (n: number): number[] => [0, 1, 2, 3].slice(0, n);

it.each([4, 5, 6, 7].flatMap((scene) => [1, 2, 4].map((n) => [scene, n] as const)))('level %i with %i', (scene, n) =>
  clean({ room: scene + 2, crew: crew(n), seconds: 120, online: n === 2, spice: n === 1 ? 2 : 1 }),
);
