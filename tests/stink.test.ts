import { describe, expect, it } from 'vitest';
import things from '../src/assets/things/book.json';
import { FOE_NAMES, FOE_PICTURES } from '../src/ui/foes';
import { DemoFight } from '../src/ui/demo';
import { STINK } from '../src/ui/stinkPages';
import { MODE } from '../src/sim/state';
import { PARTNERS } from '../src/sim/training';

it('has a page for everybody in the Back Room, in the same order', () => {
  expect(STINK.map((p) => p.kind)).toEqual([...PARTNERS]);
});

describe.each(STINK.map((p) => [FOE_NAMES[p.kind], p] as const))('%s', (_, page) => {
  it('is drawn, has short words, and somebody who is great at it', () => {
    expect(things).toHaveProperty(FOE_PICTURES[page.kind]!);
    for (const words of [page.line, page.watch, page.beat]) expect(words.length).toBeLessThan(62);
    expect(page.great.length).toBeGreaterThan(0);
    // whoever shows it is one of them
    expect(page.great).toContain(page.beating.hero);
  });

  it('Watch for shows the warning and the attack, and nobody gets hurt', () => {
    const d = new DemoFight(page.watching);
    const seen = new Set<number>();
    let hurt = 0;
    while (d.step()) {
      for (const f of d.world.foes) if (f.kind === page.kind) seen.add(f.mode);
      if (d.world.events.some((e) => e.type === 'hurt')) hurt++;
    }
    expect(seen.has(MODE.warn) || seen.has(MODE.warnSlam)).toBe(true);
    expect(seen.has(MODE.act) || seen.has(MODE.slam)).toBe(true);
    expect(hurt).toBe(0);
  });

  it('Beat it with really beats him, and nobody gets hurt', () => {
    const d = new DemoFight(page.beating);
    const full = d.foe!.hp;
    let hurt = 0;
    let least = full;
    while (d.step()) {
      least = Math.min(least, d.world.foes.includes(d.foe!) ? d.foe!.hp : 0);
      if (d.world.events.some((e) => e.type === 'hurt')) hurt++;
    }
    expect(least).toBeLessThan(full * (full > 300 ? 0.93 : 0.4));
    expect(hurt).toBe(0);
  });
});
