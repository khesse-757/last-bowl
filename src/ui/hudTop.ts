import { isBoss } from '../sim/combat';
import { PART } from '../sim/scenes/block';
import { bossLeft, showsBar } from '../sim/scenes/cheese';
import { isFriend } from '../sim/scenes/kit';
import { ROOFS_PART } from '../sim/scenes/rooftops';
import { taleOf } from '../sim/scenes/tales';
import { FOE, MODE, PHASE } from '../sim/state';
import type { World } from '../sim/world';
import { covers, moonIsHere, VEIL, type Screen } from './clear';
import type { Desk } from './desk';
import { FOE_NAMES } from './foes';
import { strip } from './moonTalk';
import type { Painter } from './painter';
import { cardAt } from './playerCard';
import { drawText, textWidth } from './text';

/** What the top of the screen has to know. */
export interface Top {
  desk: Desk;
  g: CanvasRenderingContext2D;
  paint: Painter;
  w: World;
  screen: Screen;
  inset: { left: number; right: number; top: number };
  /** Thumbs are on the glass. */
  touch: boolean;
  /** The middle of the screen, and of what the cards and the lives leave free of it. */
  mids: readonly number[];
  /** The left edge of the pause button. */
  right: number;
}

export interface Times {
  level: string;
  /** The story so far. Not there for a level played by itself. */
  all: string;
  /** Your best for this level, where there is room to say it. */
  best: string;
  ahead: boolean;
}

/** The time of this level, and the whole story small under it. Gives back the first free row below. */
export function clock(t: Top, times: Times, from: number): number {
  const { desk, g, w } = t;
  // the moon fills the sky, so the clock makes itself small
  const blue = moonIsHere(w);
  const big = blue ? 1 : 2;
  const under = times.all || times.best;
  const wide = Math.max(textWidth(times.level, big), textWidth(under, 1)) + 4;
  const high = big * 8 + 3 + (under && !blue ? 10 : 0);
  const box = desk.row('clock', wide, high, t.mids, from, 110);
  if (!box) return from;
  const mid = box.x + box.w / 2;
  g.globalAlpha = blue && covers(w, t.screen, box) ? VEIL + 0.25 : 1;
  drawText(g, times.level, mid, box.y + 1, times.ahead ? '#ffd34d' : '#fff6d8', big, 'center');
  if (under && !blue) drawText(g, under, mid, box.y + 20, '#c9b8e8', 1, 'center');
  g.globalAlpha = 1;
  return box.y + box.h + 1;
}

/** Blue Moon with thumbs on the glass: how it is doing goes to the very top, and the job between the stick and the buttons. Its eye stays free. */
export function moonRow(t: Top): { parts: number; partsY: number; job: number; jobY: number; lives: number; livesY: number } | null {
  const { w, desk, inset } = t;
  if (!t.touch || !moonIsHere(w)) return null;
  const left = inset.left + cardAt(w, w.crew);
  const row = { job: strip(desk.width).middle, jobY: desk.height - 32, lives: t.right - 4 };
  // with friends the cards reach as far as its eye, so this goes below them, on the left
  if (w.crew > 1) return { ...row, lives: inset.left + 52, livesY: inset.top + 44, parts: inset.left + 6, partsY: inset.top + 78 };
  return { ...row, parts: left + 56, partsY: inset.top + 4, livesY: inset.top };
}

/** Nobody counts the hits of somebody in the shower, or of somebody who is not here yet. */
function fights(w: World): boolean {
  const all = w.foes.filter(isBoss);
  if (!all.length || all.every(isFriend) || taleOf(w) || w.run.phase === PHASE.done) return false;
  if (w.room.scene === 6) return w.run.part !== PART.friend;
  if (w.room.scene === 8) return showsBar(w);
  return w.room.scene !== 4 || w.run.part === ROOFS_PART.fight;
}

const BAR = 180;
/** His name and what is left of him. Gives back the first free row below. */
export function boss(t: Top, from: number): number {
  const { desk, g, paint, w } = t;
  if (!fights(w)) return from;
  const parts = w.foes.filter(isBoss);
  const [first] = parts;
  const share = w.room.scene === 8 ? bossLeft(w) : parts.reduce((n, f) => n + Math.max(0, f.hp), 0) / parts.reduce((n, f) => n + f.max, 0);
  const high = first?.kind === FOE.champ ? 24 : 18;
  // never across the face of somebody who flies up there. Where thumbs are, there is no room below
  const low = !t.touch && (w.room.scene === 8 || w.room.scene === 4);
  const box = low
    ? desk.ask('boss', { x: Math.round(desk.width / 2 - BAR / 2), y: desk.height - 25, w: BAR, h: high })
    : desk.row('boss', BAR, high, t.mids, from, 120);
  if (!box) return from;
  const { x, y } = box;
  g.globalAlpha = covers(w, t.screen, box) ? VEIL + 0.2 : 1;
  paint.bar(x, y + 11, BAR, 7, share, '#ffc145', '#d98a2f');
  if (first?.kind === FOE.champ) {
    // how dizzy he is. Full means go
    const full = first.mode === MODE.dazed;
    const light = full && w.run.tick % 12 < 6 ? '#ffffff' : '#ffe27a';
    paint.bar(x + 24, y + 20, BAR - 48, 4, full ? 1 : w.run.c / 100, light, '#b07ae0');
  }
  const name = w.room.scene === 8 && first?.kind !== FOE.moon ? 'The Big Cheese' : (FOE_NAMES[first?.kind ?? 0] ?? 'The Old Cheese');
  drawText(g, name, x + BAR / 2, y + 1, '#fff6d8', 1, 'center');
  g.globalAlpha = 1;
  return low ? from : y + high + 2;
}
