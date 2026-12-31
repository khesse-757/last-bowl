import { describe, expect, it } from 'vitest';
import { ACT } from '../src/sim/state';
import { DemoFight } from '../src/ui/demo';
import { HOW } from '../src/ui/howPages';

/** Plays a picture once and says what happened in it. */
const watch = (words: string) => {
  const tile = HOW.find((h) => h.words.startsWith(words));
  if (!tile?.demo) throw new Error(`No moving picture called ${words}`);
  const fight = new DemoFight(tile.demo);
  const seen = new Set<string>();
  const start = fight.world.heroes[0]!.hp;
  let low = start;
  let high = 0;
  let top = 999;
  let friend = false;
  while (fight.step()) {
    for (const e of fight.world.events) if (e.type !== 'hurt' || e.who === 0) seen.add(e.type);
    const [h, o] = fight.world.heroes;
    low = Math.min(low, h!.hp);
    high = Math.max(high, h!.hp);
    top = Math.min(top, h!.y);
    friend ||= o!.on > 0 && o!.act !== ACT.down;
  }
  return { seen, start, low, high, top, friend, fight };
};

describe('How to Play', () => {
  it('has fifteen pictures with five words at most', () => {
    expect(HOW).toHaveLength(15);
    for (const h of HOW) expect(h.words.split(' ').length, h.words).toBeLessThanOrEqual(5);
  });
  it('every picture shows what its words say', () => {
    const hurt = watch('Your health');
    expect(hurt.low).toBeLessThan(hurt.start);
    const food = watch('Food');
    expect(food.high).toBeGreaterThan(food.start);
    expect(watch('Egg').seen).toContain('shield');
    expect(watch('Gas').seen).toContain('boost');
    expect(watch('Garlic').seen).toContain('boost');
    expect(watch('Full').seen).toContain('finish');
    expect(watch('Help').friend).toBe(true);
    expect(watch('Gold').seen).toContain('kill');
    expect(watch('Chili').seen).toContain('hit');
    expect(watch('Hold shoot').seen).toContain('punthit');
  });
  it('COACH floats with nothing pressed, and whoever ducks is not hit', () => {
    const coach = watch('COACH');
    expect(coach.seen).toContain('free');
    const duck = watch('Down');
    expect(duck.seen).toContain('pellet');
    expect(duck.low).toBe(duck.start);
  });
  it('whoever runs from red is not hit', () => {
    const red = watch('Red');
    expect(red.low).toBe(red.start);
  });
});
