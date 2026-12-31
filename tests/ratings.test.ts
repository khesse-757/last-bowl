import { expect, it } from 'vitest';
import { ratingsText } from '../src/ui/rating';

it('the ratings copy as plain text, one line a scene', () => {
  const text = ratingsText([
    { scene: 2, score: 4, tags: ['loved it'], crew: 'JARL' },
    { scene: 2, score: 2, tags: ['too messy', 'too hard'], crew: 'JARL SPIDER' },
  ]);
  expect(text).toContain('3.0 of 5');
  expect(text).toContain('too messy, too hard');
  expect(text.match(/not rated/g)).toHaveLength(7);
});
