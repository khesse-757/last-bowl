import { statsOf } from '../sim/stats';
import { TOPPING, type Hero } from '../sim/state';
import type { World } from '../sim/world';
import { COLORS, FACE, type Painter } from './painter';
import { drawText, textWidth } from './text';

const NAMES = ['JARL', 'SPIDER', 'INK', 'COACH'];

/** `holdHint` shows when the meter is full. Face, health, gas, lives and toppings of one player. */
export function playerCard(
  p: Painter,
  w: World,
  h: Hero,
  i: number,
  slot: number,
  inset: { left: number; top: number },
  holdHint: string,
): void {
  const { g } = p;
  const x = inset.left + 6 + slot * 122;
  const y = 6 + inset.top;
  const color = COLORS[h.kind] ?? '#fff';
  g.fillStyle = '#120a20';
  g.fillRect(x, y, FACE.w + 2, FACE.h + 2);
  g.fillStyle = color;
  g.fillRect(x, y + FACE.h + 2, FACE.w + 2, 2);
  p.face(h, x + 1, y + 1);
  const bx = x + FACE.w + 5;
  const share = h.hp / statsOf(w.tune, h.kind).health;
  const danger = share < 0.3 && w.run.tick % 30 < 15;
  p.bar(bx, y, 82, 8, share, danger ? '#ffffff' : share < 0.3 ? '#ff3b4e' : '#8fe05a', danger ? '#ff3b4e' : '#4f9a3c');
  const g0 = w.tune.gas;
  const full = h.gas >= 99.5;
  const ready = h.gas >= g0.supportCost;
  p.bar(bx, y + 11, 82, 6, h.gas / 100, full && w.run.tick % 16 < 8 ? '#ffffff' : color, ready ? '#fff3b8' : '#5a3a6a');
  g.fillStyle = '#120a20';
  for (const cost of [g0.boostCost, g0.supportCost]) g.fillRect(bx + 1 + Math.round(0.8 * cost), y + 12, 1, 4);
  if (full) drawText(g, holdHint, bx, y + 21, '#fff3b8');
  else if (w.crew > 1) drawText(g, `${i + 1} ${NAMES[h.kind]}`, bx, y + 21, color);
  let tx = bx + (full ? textWidth(holdHint) + 5 : w.crew > 1 ? 50 : 0);
  if (w.crew === 1 && !w.room.practice) {
    for (let n = 0; n < w.run.lives; n++) {
      g.fillStyle = '#120a20';
      g.fillRect(tx, y + 20, 7, 7);
      g.fillStyle = '#ff5f6b';
      g.fillRect(tx + 1, y + 21, 5, 5);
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
    p.item(`topping${sub}`, tx, y + 18, 0.5);
    if (n > 1) drawText(g, String(n), tx + 12, y + 22, '#fff6d8');
    tx += n > 1 ? 22 : 15;
  }
}
