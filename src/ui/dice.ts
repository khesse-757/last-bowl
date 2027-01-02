import type { Sheet } from '../render/sheet';
import type { SimEvent } from '../sim/state';
import type { Painter } from './painter';
import type { Desk } from './desk';
import { drawText, textWidth } from './text';

interface Pop {
  x: number;
  y: number;
  t: number;
  roll: number;
}

/** High enough for its rays, its name and the bars at the top. */
export const GOLD_TOP = 104;

const life = (p: Pop): number => (p.roll === 20 ? 84 : 34);

/** COACH's rolls, floating up from whoever got hit. A natural 20 takes its time. */
export class Dice {
  pops: Pop[] = [];

  clear(): void {
    this.pops = [];
  }

  add(e: SimEvent): void {
    // one at a time, or it is not special
    if (e.n === 20 && this.pops.some((p) => p.roll === 20)) return;
    // nothing covers a natural 20
    if (e.n !== 20 && this.pops.some((p) => p.roll === 20 && Math.abs(p.x - e.x) < 70)) return;
    // one die per spot, so a fast hand of cards stays readable
    this.pops = this.pops.filter((p) => (p.roll === 20 && e.n !== 20) || Math.abs(p.x - e.x) > (e.n === 20 ? 70 : 16));
    this.pops.push({ x: e.x, y: e.y - 8, t: 0, roll: e.n });
  }

  step(): void {
    for (const p of this.pops) p.t++;
    this.pops = this.pops.filter((p) => p.t < life(p));
  }

  draw(desk: Desk, g: CanvasRenderingContext2D, paint: Painter, sheet: Sheet | undefined, cx: number, cy: number): void {
    if (!sheet) return;
    for (const p of this.pops) {
      const gold = p.roll === 20;
      const scale = gold ? 2 : 1;
      const edge = gold ? textWidth('NATURAL 20!', 2) / 2 + 6 : 0;
      const x = Math.max(edge, Math.min(g.canvas.width - edge, p.x - cx));
      const top = Math.max(gold ? GOLD_TOP : 20, p.y - cy - Math.min(1, p.t / 8) * (gold ? 22 : 12));
      const { w, h, footX, footY, clips } = sheet.info;
      // a number that would lie on other words is better not there
      const [half, above, below] = gold ? [edge, 50, 34] : [9, 10, 9];
      const box = { x: Math.round(x - half), y: Math.round(top - above), w: half * 2, h: above + below };
      const at = gold ? desk.near('dice', box, 90) : desk.ask('dice', box);
      if (!at) continue;
      const y = at.y + above;
      if (gold) {
        // rays turn behind the die in four steps
        g.fillStyle = p.t % 16 < 8 ? '#ffe27a' : '#ff9a4a';
        const spin = (Math.floor(p.t / 4) % 4) * 0.2;
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + spin;
          for (let r = 20; r < 32; r += 3) g.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 3, 3);
        }
        drawText(g, 'NATURAL 20!', x, y - 48, p.t % 10 < 5 ? '#ffffff' : '#ffd34d', 2, 'center');
      }
      paint.blit(sheet, clips[gold ? 'gold20' : 'd20']?.frames[0] ?? 0, 0, 0, w, h, x - footX * scale, y - footY * scale, scale);
      drawText(g, String(p.roll), x + 1, y - 3 * scale, p.roll === 1 ? '#ff9a9a' : '#ffffff', scale, 'center');
    }
  }
}
