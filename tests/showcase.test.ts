import { describe, expect, it } from 'vitest';
import heroes from '../src/assets/heroes/book.json';
import things from '../src/assets/things/book.json';
import { keyParts, type Guide } from '../src/input/layouts';
import { defaultTuning } from '../src/sim/tuning';
import { PAGES } from '../src/ui/roster';
import { checklist, moveName } from '../src/ui/names';
import { HERO, type SimEvent } from '../src/sim/state';

const books: Record<string, { clips: Record<string, unknown> }> = { ...heroes, ...things };
const guides: Guide[] = [{ device: 'keys', layout: 0 }, { device: 'keys', layout: 1 }, { device: 'touch', layout: 0 }, { device: 'pad', layout: 0 }]; // prettier-ignore

describe('Meet the Crew', () => {
  it('has the agreed roles', () => {
    expect(Object.fromEntries(PAGES.map((p) => [p.name, p.roles]))).toEqual({
      JARL: [5, 2, 2, 5], SPIDER: [3, 3, 5, 2], INK: [4, 4, 3, 3], COACH: [2, 5, 4, 3],
    }); // prettier-ignore
  });

  it.each(PAGES.map((p) => [p.name, p] as const))('%s has a drawn, named, priced card for every move', (_, page) => {
    const cards = page.moves(defaultTuning());
    const names = cards.map((c) => c.name).join(' ');
    for (const word of [
      ['Thunderclap', 'Kickstart', 'Full Send', 'Silent But Deadly'][page.kind]!,
      'Link',
      'Gas Boost',
      'Ledge Grab',
      'Crouch',
      'Ramen',
      ['Brick Wall', 'Chai Thermos', 'Rush', 'Whistle'][page.kind]!,
    ])
      expect(names).toContain(word);
    for (const c of cards) {
      expect(c.text.match(/[.!?]/g), c.name).toHaveLength(1);
      expect(c.cost).not.toBe('');
      for (const g of guides) for (const p of keyParts(g, c.keys)) expect(p.text, c.name).toBeTruthy();
      for (const l of c.scene.layers)
        for (const clip of l.clips) expect(books[l.sheet]?.clips, `${c.name}: ${l.sheet} ${clip}`).toHaveProperty(clip);
    }
  });

  it('nothing calls JARL slow, heavy or huge', () => {
    const page = PAGES[0]!;
    const words = JSON.stringify([page.title, page.line, page.moves(defaultTuning())]);
    expect(words).not.toMatch(/slow|heavy|huge/i);
  });
});

it.each([HERO.jarl, HERO.spider, HERO.ink, HERO.coach])('every line of the checklist can be ticked off, hero %i', (kind) => {
  const ev = (type: SimEvent['type'], n = 0): SimEvent => ({ type, n, x: 0, y: 0, who: 0, dir: 1 });
  const all = [
    ...[1, 2, 3, 4, 5].map((n) => ev('swing', n)),
    ev('shoot'),
    ev('boost'),
    ...[0, 1, 2, 3, 4, 5].map((n) => ev('free', n)),
    ev('laugh'),
    ev('camp'),
    ev('sign'),
    ev('sign', 4),
    ev('car'),
    ev('ink'),
    ev('god'),
    ev('strike'),
    ev('bright'),
    ev('print'),
    ev('crouch'),
    ev('charged'),
    ev('punt'),
    ev('emote'),
  ];
  const names = all.flatMap((e) => [moveName(e, kind, ''), moveName(e, kind, 'low')]);
  for (const item of checklist(kind)) expect(names).toContain(item.name);
});
