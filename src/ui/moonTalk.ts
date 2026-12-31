import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { BLUE_LINES } from './blueLines';
import { drawText, textWidth } from './text';

/** The voice of the moon: blue letters that wobble, one after the other, high up where it lives. */
export class MoonTalk {
  private text = '';
  private t = 0;

  /** While it speaks, nothing else is written there. */
  get busy(): boolean {
    return !!this.text;
  }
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
  /** On a phone the thumbs are left and right of it, so it speaks between them, in two lines if it has to. */
  draw(g: CanvasRenderingContext2D, w: World, y: number, touch = false): void {
    if (!this.text) return;
    const { width } = g.canvas;
    const lines = touch ? folded(this.text, width * PHONE.wide - 14) : [this.text];
    const wide = Math.max(...lines.map((l) => textWidth(l, 1))) + 14;
    const x = Math.round((touch ? width * PHONE.middle : width / 2) - wide / 2);
    const top = y - (lines.length - 1) * LINE;
    const high = 16 + (lines.length - 1) * LINE;
    g.globalAlpha = 0.82;
    g.fillStyle = '#0c1240';
    g.fillRect(x, top - 4, wide, high);
    g.globalAlpha = 1;
    g.fillStyle = '#5a86dc';
    g.fillRect(x, top - 5, wide, 1);
    g.fillRect(x, top + high - 4, wide, 1);
    let left = Math.floor(this.t / 1.7) + 1;
    lines.forEach((line, n) => {
      [...line.slice(0, Math.max(0, left))].forEach((c, i) => {
        const at = x + 7 + (i ? textWidth(line.slice(0, i), 1) + 1 : 0);
        drawText(g, c, at, top + n * LINE + Math.round(Math.sin(w.run.tick * 0.14 + i * 0.7)), '#a8d4ff', 1);
      });
      left -= line.length;
    });
  }
}

const LINE = 12;
/** The free strip between the stick and the buttons, in shares of the picture. */
const PHONE = { middle: 0.375, wide: 0.4 } as const;

/** Two lines of about the same length, or one if it fits. */
export function folded(text: string, room: number): string[] {
  if (textWidth(text, 1) <= room) return [text];
  const words = text.split(' ');
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const width = (pair: string[]): number => Math.max(...pair.map((l) => textWidth(l, 1)));
  return cuts.reduce((a, b) => (width(b) < width(a) ? b : a), cuts[0] ?? [text]);
}
