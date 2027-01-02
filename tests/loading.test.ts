import { describe, expect, it } from 'vitest';
import heroes from '../src/assets/heroes/book.json';
import things from '../src/assets/things/book.json';
import { FIRST } from '../src/render/sheet';
import { POSTER } from '../src/ui/poster';

describe('the first screen', () => {
  const books: Record<string, unknown> = { ...heroes, ...things };
  it('asks only for drawings that exist', () => {
    expect(FIRST.filter((name) => !books[name])).toEqual([]);
  });
  it('has everything its own pictures show, and little else', () => {
    const shown = new Set(POSTER.flatMap((s) => s.layers.map((l) => l.sheet)));
    expect([...shown].filter((name) => !FIRST.includes(name))).toEqual([]);
    expect(FIRST.length).toBeLessThan(12);
  });
});
