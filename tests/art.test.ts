import { describe, expect, it } from 'vitest';
import heroes from '../src/assets/heroes/book.json';
import things from '../src/assets/things/book.json';
import { FOE_PICTURES } from '../src/ui/foes';

const books: Record<string, { room?: number; w: number; footX: number }> = { ...heroes, ...things };

/** `room` is the smallest gap between a drawing and the edge of its canvas. The art build measures it and stops when somebody is cut off. */
describe('no drawing is cut off', () => {
  it.each(Object.keys(heroes))('%s has air on every side in every drawing', (name) => {
    expect(books[name]?.room).toBeGreaterThanOrEqual(1);
  });
  it.each([...new Set(Object.values(FOE_PICTURES))])('%s has air on every side in every drawing', (name) => {
    expect(books[name]?.room).toBeGreaterThanOrEqual(1);
  });
  it('COACH holds three whole cards: the sheet is wide enough for the third one and its outline', () => {
    // the fan ends 27 pixels ahead of his feet
    const { w, footX } = heroes.coach;
    expect(w - footX).toBeGreaterThan(27);
  });
});
