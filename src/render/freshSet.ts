import { isTank, medalOf } from '../sim/scenes/fresh';
import { FOE, MODE } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** What floats over the street, and at the end the medal, which drops in from above. */
export function freshSet(w: World, put: Put, clip: ClipOf): void {
  const { part, partT, c, tick } = w.run;
  for (const f of w.foes) {
    if (f.kind !== FOE.crate || f.mode === MODE.dying) continue;
    const sheet = isTank(f) ? 'airtank' : 'aircrate';
    put(sheet, frameAt(clip(sheet, 'loop'), tick + f.tag * 7), f.x, f.y);
  }
  const won = ['', 'bronze', 'silver', 'gold'][medalOf(c)];
  if (!part || !won || partT < 24) return;
  const u = Math.min(1, (partT - 24) / 16);
  put(
    'medal',
    frameAt(clip('medal', won), tick),
    320,
    190 - (1 - u) * (1 - u) * 240 - (u === 1 ? Math.abs(Math.sin((partT - 40) * 0.25)) * Math.max(0, 14 - (partT - 40) * 0.4) : 0),
  );
}
