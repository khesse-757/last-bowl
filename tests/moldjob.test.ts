import { describe, expect, it } from 'vitest';
import { startScene } from '../src/sim/scenes';
import { STEP } from '../src/sim/scenes/finale';
import { zone } from '../src/sim/scenes/kit';
import { FIRST_SCENE } from '../src/sim/scenes/rooms';
import { ZONE } from '../src/sim/state';
import { FLOOR } from '../src/sim/rooms';
import { jobOf } from '../src/ui/job';
import { world } from './helpers';

describe('mold on the street', () => {
  it('says what to do to whoever stands in it, and to nobody else', () => {
    const w = world(FIRST_SCENE + 7, [0], 5);
    startScene(w, STEP.siege);
    const h = w.heroes[0]!;
    h.y = FLOOR;
    zone(w, ZONE.mold, h.x, FLOOR, 60, 34, { life: 400, hp: 0 });
    expect(jobOf(w)?.text).toContain('MOLD');
    h.x += 90;
    expect(jobOf(w)?.text).not.toContain('MOLD');
  });
});
