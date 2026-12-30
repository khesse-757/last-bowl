import { expect, it } from 'vitest';
import { FOE } from '../src/sim/state';
import { clearOut, PARTNERS, summon } from '../src/sim/training';
import type { World } from '../src/sim/world';
import { KITCHEN, world } from './helpers';

const bags = (w: World): number => w.foes.filter((f) => f.kind === FOE.dummy).length;

it('keeps one punching bag in the Back Room, whoever comes and goes', () => {
  const w = world(KITCHEN);
  expect(bags(w)).toBe(1);
  for (const kind of PARTNERS) summon(w, kind);
  expect(bags(w)).toBe(1);
  clearOut(w);
  expect(w.foes.map((f) => f.kind)).toEqual([FOE.dummy]);
  w.foes = [];
  clearOut(w);
  expect(bags(w)).toBe(1);
});
