import { expect, it } from 'vitest';
import { watch, type Plan } from './watch';

/** Robots play, and nothing on the screen lies on anything else, after any step, at any size. */
const clean = (plan: Plan): void => {
  const { found, steps } = watch(plan);
  expect(steps).toBeGreaterThan(300);
  expect(Object.fromEntries(found)).toEqual({});
};
const crew = (n: number): number[] => [0, 1, 2, 3].slice(0, n);

it.each([
  ['the Back Room', 0],
  ['the roof', 1],
  ['Late Night', 2],
  ['Sock Storm', 11],
  ['Clear the Air', 12],
  ['school', 13],
  ['Rooftop Rush', 14],
] as const)('%s', (_, room) => {
  for (const n of [1, 2, 4]) clean({ room, crew: crew(n), seconds: 90, online: n === 2 });
});
