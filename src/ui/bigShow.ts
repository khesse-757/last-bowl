import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import type { Desk } from './desk';
import { drawText } from './text';

const BEST = 150;
const NAME = 96;

/** The two loudest things the screen can say: a record, and the name of the moon. While one of them is up, nobody else speaks. */
export class BigShow {
  private best = { t: 0, text: '' };
  /** Steps left of the biggest name in the game. */
  private name = 0;

  clear(): void {
    this.best.t = this.name = 0;
  }
  on(e: SimEvent): void {
    if (e.type === 'moonrise') this.name = NAME;
  }
  /** NEW BEST gets a moment of its own. */
  record(text: string): void {
    this.best = { t: BEST, text };
  }
  get busy(): boolean {
    return this.best.t > 0 || this.name > 0;
  }
  step(): void {
    if (this.best.t) this.best.t--;
    if (this.name) this.name--;
  }

  draw(desk: Desk, g: CanvasRenderingContext2D, w: World): void {
    const mid = desk.width / 2;
    if (this.best.t) {
      desk.put('best', { x: mid - 130, y: 84, w: 260, h: 74 });
      this.star(g, w, mid);
    }
    if (this.name) {
      // higher up where thumbs are
      const top = desk.pieces.some((p) => p.id.startsWith('pad')) ? 62 : 110;
      desk.put('name', { x: mid - 140, y: top - 4, w: 284, h: 90 });
      this.moon(g, mid, top);
    }
  }

  /** Two words, drawn as if they had weight. */
  private moon(g: CanvasRenderingContext2D, mid: number, top: number): void {
    const t = NAME - this.name;
    const y = Math.round(top + 40 - 40 * Math.max(0, 1 - t / 8));
    for (const [d, color] of [[3, '#120b2b'], [0, t < 6 ? '#ffffff' : '#a8d4ff']] as const) drawText(g, 'BLUE MOON', mid + d, y + d, color, 5, 'center'); // prettier-ignore
  }

  private star(g: CanvasRenderingContext2D, w: World, mid: number): void {
    const t = BEST - this.best.t;
    if (this.best.t < 16 && this.best.t % 4 < 2) return;
    const grow = Math.min(1, t / 10);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + w.run.tick * 0.02;
      const far = (60 + (i % 2) * 34) * grow + (w.run.tick % 10 < 5 ? 3 : 0);
      g.fillStyle = i % 2 ? '#ffd34d' : '#ff9a4a';
      for (let k = 0; k < 7; k++)
        g.fillRect(Math.round(mid + Math.cos(a) * (far + k * 9) * 1.5), Math.round(112 + Math.sin(a) * (far + k * 9) * 0.6), 5, 5);
    }
    drawText(g, 'NEW BEST!', mid, 92 + (t < 8 ? (8 - t) * 6 : 0), w.run.tick % 16 < 8 ? '#ffd34d' : '#ffffff', 5, 'center');
    drawText(g, this.best.text, mid, 138, '#fff6d8', 2, 'center');
  }
}
