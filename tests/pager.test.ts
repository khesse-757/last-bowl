import { expect, it } from 'vitest';
import { cardsPerPage } from '../src/ui/pager';

it('a page only holds whole cards, and never none', () => {
  expect(cardsPerPage(560, 260, 168, 240)).toEqual({ cols: 3, rows: 1 });
  expect(cardsPerPage(980, 660, 288, 320)).toEqual({ cols: 3, rows: 2 });
  expect(cardsPerPage(980, 649, 288, 320)).toEqual({ cols: 3, rows: 1 });
  expect(cardsPerPage(100, 100, 168, 240)).toEqual({ cols: 1, rows: 1 });
});
