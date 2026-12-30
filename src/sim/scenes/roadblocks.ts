import { hitFoe, isBoss } from '../combat';
import { FOE, ZONE } from '../state';
import type { World } from '../world';
import { deckOf, HOME } from './convoy';
import { cakes, zone, zonesOf } from './kit';

/** What comes at the crew. Over it or under it: that is all anybody has to know. */
export const BLOCK = { sign: 2, concrete: 3, arch: 4, girder: 6, beam: 7 } as const;
const LOW: readonly number[] = [BLOCK.concrete, BLOCK.beam];
export const isLow = (owner: number): boolean => LOW.includes(owner);

type Row = readonly [at: number, what: number];
const { sign, concrete, arch, girder, beam } = BLOCK;
/** `at` is when it is in the middle of the deck. In the last third they come in pairs, over and then under. */
export const ROWS: readonly (readonly Row[])[] = [
  [[460, concrete], [800, sign], [1120, concrete], [1330, sign], [1540, arch], [1800, concrete], [1870, sign], [1980, arch], [2060, concrete]],
  [[380, girder], [640, beam], [840, girder], [1000, beam], [1160, girder], [1360, girder], [1440, beam], [1690, beam], [1760, girder], [1850, beam], [1930, girder], [2030, girder]],
  [[200, beam], [400, girder], [600, beam]],
]; // prettier-ignore
/** On the bridge the girders never stop, not even for a boss. */
const EVERY = 430;
const SPEED = 7;
const FROM = 1190;
const LEAD = Math.round((FROM - HOME) / SPEED);
/** A second and a half, and then some. */
export const NOTICE = 92;

function due(part: number, t: number): number | null {
  const row = (ROWS[part] ?? []).find(([at]) => at === t);
  if (row) return row[1];
  if (part !== 2 || t < 900 || (t - 900) % EVERY) return null;
  return ((t - 900) / EVERY) % 2 ? beam : girder;
}

export interface Coming {
  what: number;
  low: boolean;
  /** Steps until it is in the picture. */
  left: number;
}
/** What gets here next, soonest first. Two in a row are both announced, each at its own height. */
export function comingSoon(w: World): Coming[] {
  const { part, partT } = w.run;
  const list: Coming[] = [];
  if (part > 2) return list;
  for (let n = 0; n < NOTICE; n++) {
    const what = due(part, partT + LEAD - 64 + n);
    if (what !== null) list.push({ what, low: isLow(what), left: n });
  }
  return list;
}

export function roadblocks(w: World): void {
  const { part, partT } = w.run;
  const z = deckOf(w);
  // the horn: low for jump, high for duck
  for (const o of comingSoon(w)) if (o.left === NOTICE - 1) w.emit('beep', 700, o.low ? z.y : z.y - 50, -1, o.low ? 1 : 2);
  const what = part > 2 ? null : due(part, partT + LEAD);
  if (what !== null) {
    if (isLow(what)) zone(w, ZONE.hazard, FROM, z.y, what === beam ? 40 : 30, 23, { owner: what, hp: -SPEED, life: 220 });
    else zone(w, ZONE.hazard, FROM, z.y - 37, what === arch ? 96 : 34, 160, { owner: what, hp: -SPEED, life: 220 });
    // something to grab for whoever is quick
    if (isLow(what)) cakes(w, [[HOME - 20, z.y - 62], [HOME, z.y - 70], [HOME + 20, z.y - 62]]); // prettier-ignore
  }
  for (const o of zonesOf(w, ZONE.hazard)) flatten(w, o);
}

/** They do not care whose head it is. */
function flatten(w: World, z: { x: number; y: number; w: number; h: number; hp: number }): void {
  if (!z.hp) return;
  for (const f of [...w.foes]) {
    if (f.kind >= FOE.lever || isBoss(f) || f.freeze || Math.abs(f.x - z.x) > z.w / 2 + 8 || f.y < z.y - z.h || f.y - 24 > z.y) continue;
    hitFoe(w, f, { damage: 60, dir: -1, push: 420, lift: 220, stunMs: 600, who: -1, from: 'support', freezeMs: 40, shake: 2 });
    w.emit('clang', f.x, f.y - 20);
  }
}
