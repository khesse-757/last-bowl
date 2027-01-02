import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import type { Desk } from './desk';
import { drawText, textWidth } from './text';

const LAST = 78;
const TOPPINGS = [
  ['BURNING HITS', '#ff9a4a'],
  ['SHIELD', '#fff6d8'],
  ['BIGGER GAS', '#c8a8ff'],
] as const;

interface Word {
  /** A hero, or -1 for a word that hangs in the air at `x` and `y`. */
  who: number;
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  t: number;
}

/** What a thing gave you, in one or two big words above your head. */
export function wordFor(e: SimEvent): readonly [text: string, color: string, scale: number] | null {
  if (e.type === 'food') return [e.n > 1 ? '+MORE HEALTH' : '+HEALTH', '#8affb0', 2];
  if (e.type === 'whiff') return ['MISS', '#ffffff', 2];
  if (e.type === 'timewon') return [`+${(e.n / 60).toFixed(1)}`, '#8affb0', 2];
  if (e.type === 'turbo') return ['ENDLESS GAS!', '#5be3d8', 2];
  if (e.type === 'tumble') return ['OOPS!', '#ff5f6b', 3];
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
    const who = e.type === 'whiff' ? -1 : e.who;
    this.list = this.list.filter((o) => o.who !== who || (who < 0 && Math.abs(o.x - e.x) > 50));
    this.list.push({ who, x: e.x, y: e.y, text, color, scale, t: who < 0 ? LAST - 44 : 0 });
  }

  step(): void {
    for (const o of this.list) o.t++;
    this.list = this.list.filter((o) => o.t < LAST);
  }

  draw(desk: Desk, g: CanvasRenderingContext2D, w: World, cx: number, cy: number): void {
    for (const o of this.list) {
      const h = o.who < 0 ? undefined : w.heroes[o.who];
      if ((o.who >= 0 && !h?.on) || (o.t > LAST - 18 && o.t % 6 < 3)) continue;
      const half = textWidth(o.text, o.scale) / 2 + 4;
      const x = Math.max(half, Math.min(g.canvas.width - half, (h?.x ?? o.x) - cx));
      const y = h ? h.y - cy - 76 - Math.min(10, o.t) : o.y - cy - 34 - (o.t - LAST + 44) * 0.4;
      const at = desk.words('word', o.text, x, Math.max(44, y), o.scale);
      if (at) drawText(g, o.text, at.x, at.y, o.t < 8 && o.t % 4 < 2 ? '#ffffff' : o.color, o.scale, 'center');
    }
  }
}
