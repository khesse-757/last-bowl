import { statsOf } from '../sim/stats';
import { TOPPING, type Hero } from '../sim/state';
import type { World } from '../sim/world';
import { COLORS, FACE, type Painter } from './painter';
import { drawText, textWidth } from './text';

export const HERO_NAMES = ['JARL', 'SPIDER', 'INK', 'COACH'];

const WIDE = 122;
const SLIM = 82;
/** With three or four on screen, friends get slim cards so all of them fit. */
const slim = (w: World, slot: number): boolean => w.crew > 2 && slot > 0;
/** Where a card starts, from the left edge. */
export const cardAt = (w: World, slot: number): number => 6 + (slot && WIDE) + Math.max(0, slot - 1) * (w.crew > 2 ? SLIM : WIDE);

/** Face, health, gas, Special, lives and toppings of one player. `hint` shows when the Special is full. */
export function playerCard(
  p: Painter,
  w: World,
  h: Hero,
  i: number,
  slot: number,
  inset: { left: number; top: number },
  hint: string,
): void {
  const { g } = p;
  const small = slim(w, slot);
  const x = inset.left + cardAt(w, slot);
  const y = 6 + inset.top;
  const color = COLORS[h.kind] ?? '#fff';
  g.fillStyle = '#120a20';
  g.fillRect(x, y, FACE.w + 2, FACE.h + 2);
  g.fillStyle = color;
  g.fillRect(x, y + FACE.h + 2, FACE.w + 2, 2);
  p.face(h, x + 1, y + 1);
  const bx = x + FACE.w + 5;
  const long = small ? 48 : 82;
  const share = h.hp / statsOf(w.tune, h.kind).health;
  const danger = share < 0.3 && w.run.tick % 30 < 15;
  p.bar(bx, y, long, 8, share, danger ? '#ffffff' : share < 0.3 ? '#ff3b4e' : '#8fe05a', danger ? '#ff3b4e' : '#4f9a3c');
  const g0 = w.tune.gas;
  const ready = h.gas >= g0.supportCost;
  p.bar(bx, y + 9, long, 6, h.gas / 100, color, ready ? '#fff3b8' : '#5a3a6a');
  g.fillStyle = '#120a20';
  for (const cost of [g0.boostCost, g0.supportCost]) g.fillRect(bx + 1 + Math.round(((long - 2) / 100) * cost), y + 10, 1, 4);
  const full = h.special >= 100;
  const beat = w.run.tick % 20 < 10;
  // a gold frame around the Special when it is full, so it is easy to spot from the corner of an eye
  if (full) {
    g.fillStyle = beat ? '#ffffff' : '#ffd34d';
    g.fillRect(bx - 1, y + 15, long + 2, 8);
  } else {
    g.fillStyle = '#4a6a8a';
    g.fillRect(bx - 1, y + 15, long + 2, 8);
  }
  p.bar(bx, y + 16, long, 6, h.special / 100, full ? (beat ? '#fff3b8' : '#ffd34d') : '#5be3d8', full ? '#ffffff' : '#2b8f9c');
  const label = full ? hint : w.crew > 1 ? `${i + 1} ${HERO_NAMES[h.kind]}` : '';
  if (label) drawText(g, label, bx, y + 25, full ? '#fff3b8' : color);
  if (small) return;
  let tx = bx + (label ? Math.max(textWidth(label) + 5, w.crew > 1 ? 50 : 0) : 0);
  if (w.crew === 1 && !w.room.practice) {
    for (let n = 0; n < w.run.lives; n++) {
      g.fillStyle = '#120a20';
      g.fillRect(tx, y + 24, 7, 7);
      g.fillStyle = '#ff5f6b';
      g.fillRect(tx + 1, y + 25, 5, 5);
      tx += 8;
    }
    tx += 4;
  }
  for (const [n, sub] of [
    [h.chili, TOPPING.chili],
    [h.egg, TOPPING.egg],
    [h.garlic, TOPPING.garlic],
  ] as const) {
    // prettier-ignore
    if (!n) continue;
    p.item(`topping${sub}`, tx, y + 22, 0.5);
    if (n > 1) drawText(g, String(n), tx + 12, y + 26, '#fff6d8');
    tx += n > 1 ? 22 : 15;
  }
}
