import { describe, expect, it } from 'vitest';
import { ambush, partyOf, RATTLE } from '../src/sim/scenes/doors';
import { BOOTH_DOORS, BOOTH_GUESTS } from '../src/sim/scenes/booth';
import { HOT, KITCHEN_DOORS, PREP } from '../src/sim/scenes/kitchen';
import { fighters, limitOf } from '../src/sim/scenes/kit';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import type { SimEvent } from '../src/sim/state';
import { defaultTuning } from '../src/sim/tuning';
import { World } from '../src/sim/world';
import { Dice } from '../src/ui/dice';

const LISTS = [
  ['the booth', BOOTH_GUESTS, BOOTH_DOORS],
  ['the prep line', PREP, KITCHEN_DOORS],
  ['the hot side', HOT, KITCHEN_DOORS],
] as const;
const crews = [[0], [0, 1], [0, 1, 2], [0, 1, 2, 3]];

describe.each(LISTS)('visitors in %s', (_, parties, doors) => {
  it('come in twos, threes and fours, each through a door of his own', () => {
    for (const p of parties) {
      expect(p.length).toBeGreaterThanOrEqual(2);
      expect(p.length).toBeLessThanOrEqual(4);
      expect(new Set(p.map(([, d]) => d)).size).toBe(p.length);
      expect(new Set(p.map(([k]) => k)).size).toBeLessThanOrEqual(3);
    }
  });

  it('bring more friends the more of you there are, and still fit into the room', () => {
    const w = (crew: number[]) => new World(1, FIRST_SCENE, crew, defaultTuning());
    const sizes = crews.map((c) => partyOf(w(c), parties, doors)!.length);
    expect(sizes).toEqual([2, 3, 3, 4]);
    for (const c of crews)
      parties.forEach((_p, n) => {
        const one = w(c);
        one.run.a = n;
        expect(partyOf(one, parties, doors)!.length).toBeLessThanOrEqual(limitOf(one));
      });
  });

  it('rattle together and step out together', () => {
    const w = new World(1, FIRST_SCENE, [2], defaultTuning());
    w.foes = [];
    Object.assign(w.run, { a: 0, b: 0 });
    w.events = [];
    ambush(w, parties, doors, 300);
    expect(w.events.filter((e) => e.type === 'rustle')).toHaveLength(2);
    for (let n = 1; n < RATTLE; n++) ambush(w, parties, doors, 300);
    expect(fighters(w)).toHaveLength(2);
    expect(new Set(fighters(w).map((f) => f.x)).size).toBe(2);
  });
});

it('only one natural 20 at a time', () => {
  const d = new Dice();
  const roll = (n: number, x: number) => d.add({ type: 'roll', x, y: 200, who: 0, n, dir: 0 } as SimEvent);
  roll(20, 100);
  roll(20, 400);
  roll(7, 420);
  expect(d.pops.filter((p) => p.roll === 20)).toHaveLength(1);
  for (let i = 0; i < 90; i++) d.step();
  roll(20, 400);
  expect(d.pops.filter((p) => p.roll === 20)).toHaveLength(1);
});
