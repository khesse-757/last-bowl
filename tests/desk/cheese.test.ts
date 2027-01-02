import { expect, it } from 'vitest';
import { watch, type Plan } from './watch';

/** Robots play, and nothing on the screen lies on anything else, after any step, at any size. */
const clean = (plan: Plan): void => {
  const { found, steps } = watch(plan);
  expect(steps).toBeGreaterThan(300);
  expect(Object.fromEntries(found)).toEqual({});
};
const crew = (n: number): number[] => [0, 1, 2, 3].slice(0, n);

it.each([8].flatMap((scene) => [1, 2, 4].map((n) => [scene, n] as const)))('level %i with %i', (scene, n) =>
  clean({ room: scene + 2, crew: crew(n), seconds: 120, online: n === 2, spice: n === 1 ? 2 : 1 }),
);

it.each([8, 10, 12, 14, 16].flatMap((part) => [1, 3, 4].map((n) => [part, n] as const)))('Blue Moon from %i with %i', (part, n) =>
  clean({ room: 10, part, crew: crew(n), seconds: 60, online: n === 3 }),
);
