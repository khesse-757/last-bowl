import { describe, expect, it } from 'vitest';
import { BLUE_LINES } from '../src/ui/blueLines';
import { folded, strip } from '../src/ui/moonTalk';
import { textWidth } from '../src/ui/text';

describe('between the stick and the buttons', () => {
  it.each([480, 520, 584, 640])('a picture %i wide has room for everything the moon says, in two rows', (width) => {
    const { middle, room } = strip(width);
    for (const line of BLUE_LINES) {
      const rows = folded(line, room - 14);
      expect(rows.length).toBeLessThanOrEqual(2);
      const wide = Math.max(...rows.map((r) => textWidth(r, 1)));
      // the stick ends at about 98, Support begins about 246 from the right
      expect(middle - wide / 2, line).toBeGreaterThan(84);
      expect(middle + wide / 2, line).toBeLessThan(width - 236);
    }
  });
});
