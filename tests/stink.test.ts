import { describe, expect, it } from 'vitest';
import things from '../src/assets/things/book.json';
import { FOE_NAMES, FOE_PICTURES } from '../src/ui/foes';
import { DemoFight } from '../src/ui/demo';
import { BOSSES, facing } from '../src/ui/bossPages';
import { STINK } from '../src/ui/stinkPages';
import { startScene } from '../src/sim/scenes';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { FOE } from '../src/sim/state';
import { world } from './helpers';
import { MODE } from '../src/sim/state';
import { PARTNERS } from '../src/sim/training';

it('has a page for everybody in the Back Room, in the same order', () => {
  expect(STINK.map((p) => p.kind)).toEqual([...PARTNERS]);
});

describe.each(STINK.filter((p) => p.kind !== FOE.dog).map((p) => [FOE_NAMES[p.kind], p] as const))('%s', (_, page) => {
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

it('the dog is a friend at the end of his picture, and nobody hit him', () => {
  const page = STINK.find((p) => p.kind === FOE.dog)!;
  const d = new DemoFight(page.beating);
  const { hp } = d.foe!;
  for (let n = 0; n < 200; n++) d.step();
  expect(d.foe!.tag).toBe(1);
  expect(d.foe!.hp).toBe(hp);
  const w = new DemoFight(page.watching);
  const seen = new Set<string>();
  while (w.step()) for (const e of w.world.events) seen.add(e.type);
  expect(seen).toContain('soak');
  expect(seen).not.toContain('hurt');
});

/** The pictures of the bosses are real fights. If a boss changes, look for another moment: `at.seed` and `at.skip`. */
describe.each(BOSSES.map((p) => [FOE_NAMES[p.kind], p] as const))('%s', (_, page) => {
  const run = (demo: typeof page.watching) => {
    const d = new DemoFight(demo);
    const seen = new Set<string>();
    const modes = new Set<number>();
    const hp = d.foe!.hp / d.foe!.max;
    let least = hp;
    while (d.step()) {
      for (const e of d.world.events) seen.add(e.type);
      const f = d.world.foes.find((o) => o === d.foe);
      if (f) modes.add(f.mode);
      least = Math.min(least, f ? f.hp / f.max : least);
    }
    return { seen, modes, lost: hp - least };
  };
  const moon = page.kind === FOE.moon;
  it('is drawn, has short words, and shows what to watch for without a scratch', () => {
    expect(things).toHaveProperty(FOE_PICTURES[page.kind]!);
    for (const words of [page.line, page.watch, page.beat]) expect(words.length).toBeLessThan(62);
    expect(page.great).toContain(page.beating.hero);
    const { seen, modes } = run(page.watching);
    expect(seen).not.toContain('hurt');
    if (moon) expect(seen).toContain('beamfire');
    else expect(modes.has(MODE.warn) || modes.has(MODE.warnSlam)).toBe(true);
  });
  it('shows how he is beaten, and nobody gets hurt', () => {
    const { seen, lost } = run(page.beating);
    expect(seen).not.toContain('hurt');
    if (moon) expect(seen).toContain('beamback');
    else expect(lost).toBeGreaterThan(0.1);
  });
  it('is known once he stands in front of you', () => {
    const w = world(FIRST_SCENE + page.scene! - 1, [0], 3);
    expect(facing(w)).toBe(-1);
    startScene(w, page.part);
    for (let n = 0; n < 2600 && facing(w) < 0; n++) w.step([0, 0, 0, 0]);
    expect(BOSSES[facing(w)]?.kind).toBe(page.kind);
  });
});
