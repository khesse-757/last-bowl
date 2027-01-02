import { keyFor, type Guide } from '../input/layouts';
import { isRobot } from '../sim/bowls';
import { lastCall } from '../sim/scenes/blue/last';
import { BOWL } from '../sim/scenes/blue/plan';
import type { World } from '../sim/world';
import { wordBox, type Desk } from './desk';
import { drawText, textWidth } from './text';

/** What each person at this screen has to press for the last one. The keyboard and the glass belong to the first, everybody else has a gamepad. */
export function lastKeys(w: World, guide: Guide): { seat: number; key: string; touch: boolean }[] {
  const people = w.heroes.flatMap((h, i) => (h.on && !isRobot(w, i) && (!w.mine || (w.mine >> i) & 1) ? [i] : []));
  return people.map((seat, n) => {
    const mine: Guide = n ? { ...guide, device: 'pad' } : guide;
    return { seat, key: keyFor(mine, 'special'), touch: mine.device === 'touch' };
  });
}

/** In the world, all of it: between its eyes, under its eyes, and over the heads. Nobody has anything in front of his face. */
const EYES = { x: BOWL.x, y: 42 } as const;
const WORDS = 92;
const HEADS = 128;

/** A keycap that goes down and up. A long name takes two rows. */
function cap(g: CanvasRenderingContext2D, key: string, x: number, y: number, scale: number, high: number, down: number): void {
  const rows = key.split(' ');
  const long = Math.max(high, Math.max(...rows.map((r) => textWidth(r, scale))) + 5);
  const left = Math.round(x - long / 2);
  const box = (color: string, dx: number, top: number, height: number) => {
    g.fillStyle = color;
    g.fillRect(left + dx, top, long - dx * 2, height);
  };
  box('#120a20', -2, y + down - 2, high + 7 - down);
  box('#b8862a', 0, y + down, high + 3 - down);
  box('#ffd34d', 0, y + down, high);
  box('#fff6d8', 2, y + down + 2, high - 5);
  const line = 9 * scale;
  const top = y + down + (high - rows.length * line) / 2;
  rows.forEach((r, n) => drawText(g, r, x, Math.round(top + n * line), '#2a1c44', scale, 'center', false));
}

/** The words, the name of the button under them, and the real key of everybody: large for one, over his own head for each of many. */
export function lastLine(desk: Desk, g: CanvasRenderingContext2D, w: World, guide: Guide, cx: number, cy: number): void {
  if (!lastCall(w)) return;
  const middle = Math.round(BOWL.x - cx);
  const top = Math.round(WORDS - cy);
  const box = wordBox('ALL TOGETHER NOW', middle, top, 2);
  desk.put('last', { ...box, h: box.h + 18 });
  drawText(g, 'ALL TOGETHER NOW', middle, top, '#ffd34d', 2, 'center');
  // whoever has pressed waits for his friends, and sees how many are still holding it in
  const people = w.heroes.flatMap((h, i) => (h.on && !isRobot(w, i) ? [i] : []));
  const done = people.filter((i) => (w.run.b >> i) & 1);
  const waits = w.run.b > 0 && done.some((i) => (w.mine >> i) & 1);
  drawText(g, waits ? `${done.length} of ${people.length}` : 'Special', middle, top + 18, '#fff6d8', 2, 'center');
  const down = w.run.tick % 40 < 12 ? 3 : 0;
  const keys = lastKeys(w, guide);
  for (const k of keys) {
    if ((w.run.b >> k.seat) & 1) continue;
    // with a thumb on the glass the button itself is the picture
    if (k.touch) continue;
    if (keys.length === 1) cap(g, k.key, EYES.x - cx, Math.round(EYES.y - cy), k.key.length < 3 ? 4 : 2, 42, down);
    // the outer two a little further out, so two long names fit next to each other
    const x = w.heroes[k.seat]?.x ?? 0;
    const out = Math.abs(x - BOWL.x) > 100 ? Math.sign(x - BOWL.x) * 6 : 0;
    if (keys.length > 1) cap(g, k.key, x + out - cx, Math.round(HEADS - cy), k.key.length < 3 ? 2 : 1, 26, down);
  }
}
