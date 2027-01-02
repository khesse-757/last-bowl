import { isBoss } from '../sim/combat';
import type { World } from '../sim/world';
import { covers, moonIsHere, VEIL, type Screen } from './clear';
import type { Desk } from './desk';
import { folded, strip } from './moonTalk';
import type { Says } from './queue';
import { drawText, textWidth } from './text';

export interface Voice {
  desk: Desk;
  g: CanvasRenderingContext2D;
  w: World;
  screen: Screen;
  /** The first free row under the clock, the job and the boss. */
  from: number;
  /** Thumbs are on the glass. */
  touch: boolean;
  /** The moon is talking. */
  moon: boolean;
}

/** Writes one of them, where nothing else is and where it hides nobody who matters. */
export function speak(v: Voice, id: string, s: Says): void {
  const { desk, g, w } = v;
  const mid = desk.width / 2;
  const room = desk.width - 16;
  let { scale } = s;
  while (scale > 1 && textWidth(s.text, scale) > room) scale--;
  const rows = s.small ? folded(s.small, room - 14) : [];
  const head = s.text ? scale * 8 + 3 : 0;
  const wide = Math.max(textWidth(s.text, scale), ...rows.map((r) => textWidth(r, 1) + 12)) + 4;
  const high = head + (rows.length ? rows.length * 11 + 2 : 0);
  const at = (y: number) => ({ x: Math.round(mid - wide / 2), y, w: wide, h: high });
  const fits = (y: number): boolean => desk.free(at(y));
  const hides = (y: number): boolean => covers(w, v.screen, at(y));
  // its name goes under its face, and over nobody else's
  const low = v.moon || v.touch ? [] : [236 - head];
  const boss = w.foes.some(isBoss);
  const spots = s.text === 'THE STINK' ? [144] : [v.from + 2, boss ? 74 : 54, 74, 108, 132, ...low];
  for (let y = v.from + 2; y < desk.height - high; y += 6) spots.push(y);
  const kept = s.y !== undefined && fits(s.y) && !hides(s.y) ? s.y : undefined;
  const open = spots.filter((y) => y >= v.from && fits(y));
  const y = kept ?? open.slice(0, 7).find((o) => !hides(o));
  // no room for a line of the story anywhere up there: between the thumbs there always is
  if (y === undefined && v.touch && !v.moon && !moonIsHere(w) && !(s.text && s.small) && plate(desk, g, id, s.small || s.text)) return;
  const row = y ?? open[0];
  if (row === undefined) return;
  s.y = row;
  desk.put(id, at(row));
  const flying = w.heroes.some((h) => h.on && h.y - v.screen.y < 112 && Math.abs(h.x - v.screen.x - mid) < 120);
  g.globalAlpha = y === undefined ? VEIL : flying && !s.solid ? 0.3 : 1;
  if (s.text) drawText(g, s.text, mid, row + 1, s.color, scale, 'center');
  // small words need something quiet behind them
  if (rows.length) {
    const under = Math.max(...rows.map((r) => textWidth(r, 1))) + 14;
    g.fillStyle = 'rgba(18, 10, 32, 0.62)';
    g.fillRect(Math.round(mid - under / 2), row + head, under, rows.length * 11 + 2);
  }
  rows.forEach((r, n) => drawText(g, r, mid, row + head + 2 + n * 11, '#fff6d8', 1, 'center'));
  g.globalAlpha = 1;
}

/** A line on a dark plate between the stick and the buttons, in two rows if it has to be. */
function plate(desk: Desk, g: CanvasRenderingContext2D, id: string, words: string): boolean {
  const { middle, room } = strip(desk.width);
  const rows = folded(words, room - 12);
  const wide = Math.max(...rows.map((r) => textWidth(r, 1))) + 14;
  const high = 4 + rows.length * 11;
  const box = { x: Math.round(middle - wide / 2), y: desk.height - 32 - (rows.length - 1) * 11, w: wide, h: high };
  if (!desk.ask(id, box)) return false;
  g.fillStyle = '#120a20';
  g.fillRect(box.x, box.y, wide, high);
  rows.forEach((r, n) => drawText(g, r, box.x + wide / 2, box.y + 3 + n * 11, '#fff6d8', 1, 'center'));
  return true;
}
