import { folded, strip } from './moonTalk';
import { drawText, textWidth } from './text';

/** A line on a dark plate between the stick and the buttons, in two rows if it has to be. */
export function plate(g: CanvasRenderingContext2D, words: string, y: number): void {
  const { middle, room } = strip(g.canvas.width);
  const rows = folded(words, room - 12);
  const wide = Math.max(...rows.map((r) => textWidth(r, 1))) + 12;
  const top = y - (rows.length - 1) * 11;
  g.fillStyle = '#120a20';
  g.fillRect(Math.round(middle - wide / 2), top - 1, wide, 4 + rows.length * 11);
  rows.forEach((r, n) => drawText(g, r, middle, top + 2 + n * 11, '#fff6d8', 1, 'center'));
}
