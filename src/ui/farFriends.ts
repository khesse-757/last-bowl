import { ACT } from '../sim/state';
import type { World } from '../sim/world';
import type { Desk } from './desk';
import { COLORS, FACE, type Painter } from './painter';
import { drawText } from './text';

const EDGE = 5;
const BOX = { w: FACE.w + 4, h: FACE.h + 4 };

/** Where the face goes for somebody at `x`, `y` on the screen, and which way he is. Null while he can be seen. */
export function atEdge(
  x: number,
  y: number,
  width: number,
  height: number,
  top: number,
): { x: number; y: number; dx: number; dy: number } | null {
  const dx = x < -6 ? -1 : x > width + 6 ? 1 : 0;
  const dy = y < 0 ? -1 : y - 44 > height ? 1 : 0;
  if (!dx && !dy) return null;
  const left = EDGE + 8;
  return {
    dx,
    dy,
    x: Math.round(Math.max(left, Math.min(width - left - BOX.w, x - BOX.w / 2))),
    y: Math.round(Math.max(top, Math.min(height - 70 - BOX.h, y - 44))),
  };
}

/** Online everybody has a picture of his own. Friends outside of it look in from the edge, and turn red when they need help. */
export function farFriends(desk: Desk, p: Painter, w: World, cx: number, cy: number, width: number, height: number, top: number): void {
  if (!w.mine) return;
  const { g } = p;
  w.heroes.forEach((h, i) => {
    if (!h.on || (w.mine >> i) & 1) return;
    const at = atEdge(h.x - cx, h.y - cy, width, height, top);
    if (!at) return;
    const help = h.act === ACT.down;
    // two at the same edge stand below each other, and the arrow and the word belong to the face
    const spot = desk.near('friend', { x: at.x - 8, y: at.y - 8, w: BOX.w + 16, h: BOX.h + (help ? 24 : 16) }, 130);
    if (!spot) return;
    [at.x, at.y] = [spot.x + 8, spot.y + 8];
    const color = help ? (w.run.tick % 30 < 15 ? '#ff3b4e' : '#ffffff') : (COLORS[h.kind] ?? '#fff');
    g.fillStyle = '#120a20';
    g.fillRect(at.x - 1, at.y - 1, BOX.w + 2, BOX.h + 2);
    g.fillStyle = color;
    g.fillRect(at.x, at.y, BOX.w, BOX.h);
    g.fillStyle = help ? '#6a1020' : '#2a1c44';
    g.fillRect(at.x + 2, at.y + 2, FACE.w, FACE.h);
    p.face(h, at.x + 2, at.y + 2);
    // a small arrow, one row of pixels after the other
    for (let k = 0; k < 5; k++) {
      const [ax, ay, aw, ah] = at.dx
        ? [at.dx > 0 ? at.x + BOX.w + 1 + k : at.x - 2 - k, at.y + BOX.h / 2 - 5 + k, 1, 10 - k * 2]
        : [at.x + BOX.w / 2 - 5 + k, at.dy > 0 ? at.y + BOX.h + 1 + k : at.y - 2 - k, 10 - k * 2, 1];
      g.fillStyle = color;
      g.fillRect(ax, ay, aw, ah);
    }
    if (help) drawText(g, 'HELP!', at.x + BOX.w / 2, at.y + BOX.h + 5, color, 1, 'center');
  });
}
