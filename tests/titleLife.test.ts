import { expect, it } from 'vitest';
import { titleWorld } from '../src/game/page';
import { TitleLife } from '../src/game/titleLife';
import { DINNER, peekAt } from '../src/render/menuSet';
import { ACT, ZONE } from '../src/sim/state';

it('there is hardly a quiet moment: everybody shows off, and they are at the table about half of the time', () => {
  const w = titleWorld();
  const life = new TitleLife();
  const homes = w.heroes.map((h) => h.x);
  const showed = new Set<number>();
  let [quiet, longest, eating] = [0, 0, 0];
  const all = 60 * 60 * 2;
  for (let t = 0; t < all; t++) {
    life.step(w);
    const busy = w.heroes.filter((h) => h.act !== ACT.free);
    expect([0, 1, 4]).toContain(busy.length);
    if (busy.length === 1) showed.add(w.heroes.indexOf(busy[0]!));
    const eats = busy.some((h) => h.act === ACT.feast);
    eating += eats ? 1 : 0;
    quiet = busy.length ? 0 : quiet + 1;
    longest = Math.max(longest, quiet);
    expect(w.zones.filter((z) => z.kind === ZONE.table)).toHaveLength(eats ? 1 : 0);
    if (!busy.length) expect(w.heroes.map((h) => h.x)).toEqual(homes);
  }
  expect(showed.size).toBe(4);
  expect(longest).toBeLessThan(90);
  expect(eating / all).toBeGreaterThan(0.4);
  expect(eating / all).toBeLessThan(0.65);
});

it('the Stink comes up for the smell, sees what they did, and is gone before they get up', () => {
  expect(peekAt(DINNER.rises - 1)).toBeNull();
  expect(peekAt(DINNER.farts)?.mood).toBe('sniff');
  expect(peekAt(DINNER.sees)?.mood).toBe('stare');
  expect(peekAt(DINNER.gone)).toBeNull();
  expect(DINNER.gone).toBeLessThan(DINNER.ends);
});

it('all four let one go at every dinner', () => {
  const w = titleWorld();
  const life = new TitleLife();
  const owners = new Set<number>();
  for (let t = 0; t < 60 * 30; t++) {
    life.step(w);
    for (const p of w.gas.puffs) owners.add(p.color);
  }
  expect(owners.size).toBe(4);
});
