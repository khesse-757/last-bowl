import { FOE_SIZE } from '../sim/body';
import { alive, isBoss } from '../sim/combat';
import { theStink } from '../sim/scenes/chase';
import { STEP } from '../sim/scenes/finale';
import { taleOf } from '../sim/scenes/tales';
import { FOE, MODE, ZONE } from '../sim/state';
import type { World } from '../sim/world';

/** A piece of the screen or of the world: left, top, width, height. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const meets = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Everything a player has to see right now, in the world: bosses, warnings, whatever is on its way to somebody, and dinner. */
export function important(w: World): Box[] {
  const list: Box[] = [];
  for (const f of w.foes) {
    const big = isBoss(f);
    const warns = f.mode === MODE.warn || f.mode === MODE.warnSlam;
    if (!alive(f) || (!big && !warns && f.kind !== FOE.string)) continue;
    const { half, high } = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    // the sign over his head belongs to the warning
    const top = high * 1.15 + (warns ? 20 : 0);
    list.push({ x: f.x - half * 1.3, y: f.y - top, w: half * 2.6, h: top });
  }
  for (const m of w.missiles) if (m.back === 0) list.push({ x: m.x - 9, y: m.y - 9, w: 18, h: 18 });
  for (const z of w.zones) if (z.kind === ZONE.hazard) list.push({ x: z.x - z.w / 2, y: z.y - z.h, w: z.w, h: z.h });
  // Blue Moon: what it aims with, where it will burn, what turns it round, and what has to break
  for (const f of w.foes) {
    if (f.mode === MODE.dying || (f.kind !== FOE.gun && f.kind !== FOE.clamp && f.kind !== FOE.wok)) continue;
    const high = f.kind === FOE.wok ? 34 : 24;
    list.push({ x: f.x - 18, y: f.y - high, w: 36, h: high });
  }
  for (const f of w.foes) if (f.kind === FOE.eye) list.push({ x: f.x - 58, y: f.y - 70, w: 116, h: 84 });
  for (const z of w.zones) if (z.kind === ZONE.beam) list.push({ x: z.w - 14, y: z.h - 28, w: 28, h: 28 });
  const tale = taleOf(w);
  if (tale) list.push({ x: tale.x - (tale.face > 0 ? 34 : 106), y: tale.y - 84, w: 140, h: 78 });
  const stink = theStink(w);
  if (stink) list.push({ x: stink.x - 48, y: stink.y - 42, w: 96, h: 84 });
  return list;
}

export interface Screen {
  /** The visible piece of the world, and where the picture is. */
  width: number;
  x: number;
  y: number;
}
/** True when something important is behind this piece of the screen. */
export function covers(w: World, s: Screen, box: Box, all = important(w)): boolean {
  const at = { ...box, x: box.x + s.x, y: box.y + s.y };
  return all.some((b) => meets(at, b));
}

/** How much of a piece of the HUD is left when something important is behind it. */
export const VEIL = 0.25;
/** The big bowl with everything around it, and the small one that stays during a fight. */
export const LIVES = { big: { w: 97, h: 66 }, small: { w: 46, h: 15 } } as const;

/** Blue Moon fills the sky, so there is always something of it behind the corner. */
export const moonIsHere = (w: World): boolean => w.room.scene === 8 && w.run.part >= STEP.rises && w.run.part < STEP.dinner;

/** Where the lives go. In a fight, or with anything behind them, they are one small line. With something behind that too, a shadow of it. */
export function livesAt(w: World, s: Screen, right: number, top: number): Box & { small: boolean; alpha: number } {
  const all = important(w);
  const box = (size: { w: number; h: number }): Box => ({ x: right - size.w, y: top - 3, w: size.w, h: size.h });
  const small = moonIsHere(w) || w.foes.some((f) => isBoss(f) && alive(f)) || covers(w, s, box(LIVES.big), all);
  const at = box(small ? LIVES.small : LIVES.big);
  if (small) at.y += 8;
  return { ...at, small, alpha: covers(w, s, at, all) ? VEIL : 1 };
}

/** The first of these heights where a line of words has nothing important behind it. */
export function lineAt(w: World, s: Screen, wide: number, high: number, tops: readonly number[]): { y: number; alpha: number } {
  const all = important(w);
  const free = tops.find((y) => !covers(w, s, { x: (s.width - wide) / 2, y, w: wide, h: high }, all));
  return free === undefined ? { y: tops[0] ?? 74, alpha: VEIL } : { y: free, alpha: 1 };
}
