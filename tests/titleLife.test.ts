import { expect, it } from 'vitest';
import { titleWorld } from '../src/game/page';
import { TitleLife } from '../src/game/titleLife';
import { ACT, ZONE } from '../src/sim/state';

it('somebody shows off every thirty to forty seconds, and now and then they all eat', () => {
  const w = titleWorld();
  const life = new TitleLife();
  const homes = w.heroes.map((h) => h.x);
  const starts: number[] = [];
  let feasts = 0;
  let was = false;
  for (let t = 0; t < 60 * 60 * 5; t++) {
    life.step(w);
    const busy = w.heroes.filter((h) => h.act !== ACT.free);
    if (busy.length && !was) {
      starts.push(t);
      expect([1, 4]).toContain(busy.length);
      if (busy.length === 4) feasts++;
    }
    expect(w.zones.filter((z) => z.kind === ZONE.table)).toHaveLength(busy.some((h) => h.act === ACT.feast) ? 1 : 0);
    if (!busy.length) expect(w.heroes.map((h) => h.x)).toEqual(homes);
    was = busy.length > 0;
  }
  const gaps = starts.slice(1).map((t, i) => (t - starts[i]!) / 60);
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(30);
  expect(Math.max(...gaps)).toBeLessThan(50);
  expect(feasts).toBeGreaterThan(0);
  expect(feasts).toBeLessThan(starts.length / 2);
});
