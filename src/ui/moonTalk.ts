import type { SimEvent } from '../sim/state';
import { warns } from '../sim/scenes/blue/voice';
import type { World } from '../sim/world';
import type { Desk } from './desk';
import { BLUE_LINES } from './blueLines';
import { moldy } from './job';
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
  /** Who is speaking. */
  private face(g: CanvasRenderingContext2D, x: number, y: number): void {
    const row = Math.round(y);
    MOON.forEach(([a, b], n) => {
      g.fillStyle = '#0c1240';
      g.fillRect(x + a - 1, row + n - 1, b - a + 2, 3);
    });
    MOON.forEach(([a, b], n) => {
      g.fillStyle = n < 6 ? '#8fc0ff' : '#5a86dc';
      g.fillRect(x + a, row + n, b - a, 1);
    });
    for (const eye of [3, 9]) {
      g.fillStyle = '#fff6d8';
      g.fillRect(x + eye, row + 5, 4, 4);
      g.fillStyle = '#c2203a';
      g.fillRect(x + eye + 1, row + 6, 2, 2);
    }
    g.fillStyle = '#0c1240';
    g.fillRect(x + 5, row + 11, 6, this.t % 10 < 5 ? 2 : 1);
  }
  /** On a phone the thumbs are left and right of it, so it speaks between them, in two lines if it has to. */
  draw(desk: Desk, g: CanvasRenderingContext2D, w: World, y: number, touch = false): void {
    if (!this.text) return;
    // it had its say, and now there is something red on the floor
    if (this.t > 30 && (warns(w) || moldy(w, false))) return this.clear();
    const { width } = g.canvas;
    const lines = touch ? folded(this.text, strip(width).room - 14) : [this.text];
    const wide = Math.max(...lines.map((l) => textWidth(l, 1))) + 14;
    const high = 16 + (lines.length - 1) * LINE;
    const left0 = Math.round((touch ? strip(width).middle : width / 2) - wide / 2);
    // its face belongs to it, and looks out a little on the left
    const box = desk.near('moon', { x: left0 - 18, y: y - (lines.length - 1) * LINE - 5, w: wide + 19, h: high + 2 }, 30);
    if (!box) return;
    const [x, top] = [box.x + 18, box.y + 5];
    g.globalAlpha = 0.82;
    g.fillStyle = '#0c1240';
    g.fillRect(x, top - 4, wide, high);
    g.globalAlpha = 1;
    g.fillStyle = '#5a86dc';
    g.fillRect(x, top - 5, wide, 1);
    g.fillRect(x, top + high - 4, wide, 1);
    this.face(g, x - 16, top + (high - 8) / 2 - 8);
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

/** Row by row, from where to where: a small round moon. */
const MOON = [[5, 11], [3, 13], [2, 14], [1, 15], [1, 15], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [1, 15], [1, 15], [2, 14], [3, 13], [5, 11]] as const; // prettier-ignore

const LINE = 12;
/** The free strip between the stick and the buttons. They are as large on a small phone as on a big one, so it is the strip that shrinks. */
export const strip = (width: number): { middle: number; room: number } => ({
  middle: Math.round(167 + (width - 480) * 0.56),
  room: Math.max(120, Math.min(250, width - 366)),
});

/** Two lines of about the same length, or one if it fits. */
export function folded(text: string, room: number): string[] {
  if (textWidth(text, 1) <= room) return [text];
  const words = text.split(' ');
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const width = (pair: string[]): number => Math.max(...pair.map((l) => textWidth(l, 1)));
  return cuts.reduce((a, b) => (width(b) < width(a) ? b : a), cuts[0] ?? [text]);
}
