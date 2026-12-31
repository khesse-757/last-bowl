import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { BLUE_LINES } from './blueLines';
import { drawText, textWidth } from './text';

/** The voice of the moon: blue letters that wobble, one after the other, high up where it lives. */
export class MoonTalk {
  private text = '';
  private t = 0;

  clear(): void {
    this.t = 0;
    this.text = '';
  }
  on(e: SimEvent): void {
    if (e.type !== 'moontalk') return;
    this.text = BLUE_LINES[e.n] ?? '';
    this.t = 0;
  }
  step(): void {
    if (this.text && ++this.t > 90 + this.text.length * 3.4) this.clear();
  }
  draw(g: CanvasRenderingContext2D, w: World, y: number): void {
    if (!this.text) return;
    const shown = this.text.slice(0, Math.floor(this.t / 1.7) + 1);
    const wide = textWidth(this.text, 1) + 14;
    const x = Math.round((g.canvas.width - wide) / 2);
    g.globalAlpha = 0.82;
    g.fillStyle = '#0c1240';
    g.fillRect(x, y - 4, wide, 16);
    g.globalAlpha = 1;
    g.fillStyle = '#5a86dc';
    g.fillRect(x, y - 5, wide, 1);
    g.fillRect(x, y + 12, wide, 1);
    let at = x + 7;
    for (const [i, c] of [...shown].entries()) {
      drawText(g, c, at, y + Math.round(Math.sin(w.run.tick * 0.14 + i * 0.7)), '#a8d4ff', 1);
      at = x + 7 + textWidth(this.text.slice(0, i + 1), 1) + 1;
    }
  }
}
