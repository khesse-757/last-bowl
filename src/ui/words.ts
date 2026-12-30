import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { drawText, textWidth } from './text';

const LAST = 78;
const TOPPINGS = [
  ['BURNING HITS', '#ff9a4a'],
  ['SHIELD', '#fff6d8'],
  ['BIGGER GAS', '#c8a8ff'],
] as const;

interface Word {
  who: number;
  text: string;
  color: string;
  scale: number;
  t: number;
}

/** What a thing gave you, in one or two big words above your head. */
export function wordFor(e: SimEvent): readonly [text: string, color: string, scale: number] | null {
  if (e.type === 'food') return [e.n > 1 ? 'MORE HEALTH' : 'HEALTH', '#8affb0', 2];
  if (e.type === 'full') return ['FULL', '#c9b8e8', 1];
  if (e.type === 'topping') return [...(TOPPINGS[e.n] ?? TOPPINGS[0]), 2];
  return null;
}

export class Words {
  private list: Word[] = [];

  clear(): void {
    this.list = [];
  }

  on(e: SimEvent): void {
    const word = wordFor(e);
    if (!word) return;
    const [text, color, scale] = word;
    // a hero has one thing to say at a time
    this.list = this.list.filter((o) => o.who !== e.who);
    this.list.push({ who: e.who, text, color, scale, t: 0 });
  }

  step(): void {
    for (const o of this.list) o.t++;
    this.list = this.list.filter((o) => o.t < LAST);
  }

  draw(g: CanvasRenderingContext2D, w: World, cx: number, cy: number): void {
    for (const o of this.list) {
      const h = w.heroes[o.who];
      if (!h?.on || (o.t > LAST - 18 && o.t % 6 < 3)) continue;
      const half = textWidth(o.text, o.scale) / 2 + 4;
      const x = Math.max(half, Math.min(g.canvas.width - half, h.x - cx));
      const y = h.y - cy - 76 - Math.min(10, o.t);
      drawText(g, o.text, x, Math.max(44, y), o.t < 8 && o.t % 4 < 2 ? '#ffffff' : o.color, o.scale, 'center');
    }
  }
}
