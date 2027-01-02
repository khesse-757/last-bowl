import { mayHelp } from '../sim/bowls';
import { isBoss } from '../sim/combat';
import { ACT, MODE, PICKUP } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import type { Desk } from './desk';
import { atEdge } from './farFriends';
import { heroMarks } from './heroMarks';
import { COLORS, type Painter } from './painter';
import { drawText } from './text';

export const TOPPING_NAMES = ['Chili Oil', 'Soft Egg', 'Garlic'] as const;

/** Labels that live in the world: topping names, revive rings, player numbers. They step aside for the desk and for each other. */
export function labels(desk: Desk, g: CanvasRenderingContext2D, paint: Painter, w: World, cx: number, cy: number): void {
  const { width, height } = desk;
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    const y = h.y - cy;
    if ((w.screen >> i) & 1) heroMarks(desk, g, w, h, h.x - cx, y);
    // far away, his face is at the edge instead
    if (w.mine && !((w.mine >> i) & 1) && atEdge(h.x - cx, y, width, height, 0)) return;
    // friends off screen leave their number at the edge
    const x = Math.max(16, Math.min(width - 16, h.x - cx));
    const color = COLORS[h.kind] ?? '#fff';
    // whoever was helped up once already gets up by himself, and a bowl goes with it
    if (h.act === ACT.down && w.crew > 1 && mayHelp(w, i)) {
      const at = desk.near('help', { x: x - 18, y: y - 69, w: 36, h: 17 }, 60);
      if (!at) return;
      drawText(g, 'HELP!', at.x + 18, at.y + 1, w.run.tick % 40 < 20 ? '#fff6d8' : color, 1, 'center');
      if (h.revive) paint.bar(at.x + 2, at.y + 11, 32, 5, h.revive / steps(w.tune.down.reviveMs), '#8affb0', '#2f9a5c');
    } else if (w.crew > 1) {
      const at = desk.words('number', String(i + 1), x, y - (h.kind === 0 ? 68 : 62), 1, 20);
      if (at) drawText(g, String(i + 1), at.x, at.y, color, 1, 'center');
    }
  });
  for (const p of w.pickups) {
    if (p.kind !== PICKUP.topping || p.t < 0) continue;
    const text = TOPPING_NAMES[p.sub] ?? '';
    const at = p.x - cx > -20 && p.x - cx < width + 20 ? desk.words('topping', text, p.x - cx, p.y - cy + 4, 1, 24) : null;
    if (at) drawText(g, text, at.x, at.y, '#fff6d8', 1, 'center');
  }
}

/** Whoever is about to do something nasty off screen gets a sign at the edge. */
export function warnings(desk: Desk, g: CanvasRenderingContext2D, w: World, cx: number, cy: number): void {
  const { width } = desk;
  for (const f of w.foes) {
    if (f.mode !== MODE.warn && f.mode !== MODE.warnSlam && !(isBoss(f) && f.mode === MODE.act)) continue;
    const x = f.x - cx;
    if (x > 6 && x < width - 6) continue;
    const left = x <= 6;
    const at = desk.near('sign', { x: left ? 3 : width - 21, y: Math.max(4, Math.min(desk.height - 25, f.y - cy - 43)), w: 18, h: 21 }, 90);
    if (!at) continue;
    g.fillStyle = '#120a20';
    g.fillRect(at.x, at.y, 18, 21);
    g.fillStyle = w.run.tick % 12 < 6 ? '#ffd34d' : '#ff5f6b';
    g.fillRect(at.x + 1, at.y + 1, 16, 19);
    drawText(g, '!', at.x + 9, at.y + 3, '#120a20', 2, 'center');
  }
}
