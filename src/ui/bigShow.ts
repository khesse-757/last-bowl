import { CHAIN, medalOf, timesOf as airTimes, wild } from '../sim/scenes/fresh';
import { CHAIN_LIVES, fallsOf, OVER } from '../sim/scenes/rush';
import { FRESH, RUSH, STORM } from '../sim/scenes/rooms';
import { COMBO_LIVES, GONGS, stageOf, STORM as WENT, STORM_TIME, timesOf } from '../sim/scenes/storm';
import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import { drawText, textWidth } from './text';

const BEST = 150;
const NAME = 96;
/** What every gong brings. */
const NEWS = ['', 'RED ONES DIVE!', 'KICK THE CANS!', 'MORE LAUNDRY!', 'EVERYTHING!'] as const;
const HEAT = ['#fff6d8', '#ffd34d', '#ff9a4a', '#ff5f6b', '#ff6fd0'] as const;

/** The two loudest things the screen can say: a record, and the counter of a Sock Storm. */
export class BigShow {
  private best = { t: 0, text: '' };
  private pop = 0;
  /** Steps left of the biggest name in the game. */
  private name = 0;

  clear(): void {
    this.best.t = this.pop = this.name = 0;
  }
  on(e: SimEvent): void {
    if (e.type === 'cake') this.pop = 6;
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
    if (this.pop) this.pop--;
    if (this.name) this.name--;
  }

  draw(g: CanvasRenderingContext2D, w: World): void {
    const mid = g.canvas.width / 2;
    if (w.room.scene === STORM) this.storm(g, w, mid);
    if (w.room.scene === RUSH) this.rush(g, w, mid);
    if (w.room.scene === FRESH) this.fresh(g, w, mid);
    if (this.best.t) this.star(g, w, mid);
    if (this.name) this.moon(g, mid);
  }

  /** Two words, drawn as if they had weight. */
  private moon(g: CanvasRenderingContext2D, mid: number): void {
    const t = NAME - this.name;
    const y = Math.round(150 - 40 * Math.max(0, 1 - t / 8));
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

  /** The bar that runs out. Returns where the big number goes under it. */
  private clock(g: CanvasRenderingContext2D, w: World, mid: number, share: number): number {
    const wide = 200;
    // under the cards of a full crew
    const top = w.crew > 2 ? 40 : 8;
    if (!w.run.part) {
      const left = 1 - share;
      g.fillStyle = '#120a20';
      g.fillRect(mid - wide / 2 - 1, top, wide + 2, 8);
      g.fillStyle = left < 0.2 && w.run.tick % 20 < 10 ? '#ff5f6b' : '#ffd34d';
      g.fillRect(mid - wide / 2, top + 1, Math.round(wide * left), 6);
    }
    return top;
  }

  /** The same clock as on the roof, and what the next medal costs. */
  private fresh(g: CanvasRenderingContext2D, w: World, mid: number): void {
    const { a, b, c, d, part, partT, spawnT, tick, wave } = w.run;
    const top = w.crew > 2 ? 40 : 6;
    const left = Math.ceil(b / 60);
    drawText(g, part ? 'TIME!' : String(left), mid, top, part || (left <= 10 && tick % 20 < 10) ? '#ff5f6b' : '#ffd34d', 3, 'center');
    drawText(g, d.toLocaleString('en-US'), mid, top + 28, '#fff6d8', 2, 'center');
    if (part) {
      const won = medalOf(d);
      if (partT < 40) return;
      drawText(g, ['STILL SMELLS BETTER', 'BRONZE', 'SILVER', 'GOLD'][won] ?? '', mid, top + 50, '#ffd34d', won ? 4 : 2, 'center');
      return drawText(g, `LONGEST CHAIN ${c}`, mid, top + (won ? 86 : 72), '#ffffff', 2, 'center');
    }
    // one thing at a time: first flying, then the big one
    const mine = w.heroes[w.me];
    const free = !!mine && wild(w, mine);
    const words = free
      ? 'ENDLESS GAS!'
      : partT < 240
        ? 'HOLD JUMP AND FLY'
        : wave < 3 && partT < 560
          ? 'SMASH: BIG BLAST'
          : wave < 3 && partT < 800
            ? 'POP THEM TO FILL UP'
            : '';
    if (words) {
      const wide = textWidth(words, 2) + 16;
      g.fillStyle = 'rgba(18, 10, 32, 0.72)';
      g.fillRect(Math.round(mid - wide / 2), top + 62, wide, 24);
      drawText(g, words, mid, top + 66, tick % 20 < 10 ? '#8affb0' : '#ffffff', 2, 'center');
    }
    if (a < 2) return;
    const color = HEAT[Math.min(HEAT.length - 1, airTimes(a) >> 1)] ?? HEAT[0];
    drawText(g, `CHAIN ${a}  x${airTimes(a)}`, mid, top + 46, color, 1, 'center');
    const share = Math.round(70 * (spawnT / CHAIN));
    g.fillStyle = color;
    g.fillRect(Math.round(mid - share / 2), top + 57, share, 2);
  }

  /** The clock is the boss here, so it is the largest thing. */
  private rush(g: CanvasRenderingContext2D, w: World, mid: number): void {
    const { a, b, c, d, mark, part, partT, spawnT, tick } = w.run;
    const top = w.crew > 2 ? 40 : 6;
    const left = Math.ceil(b / 60);
    const late = left <= 10 && tick % 20 < 10;
    drawText(
      g,
      part === OVER.fell ? 'YOU FELL!' : part ? 'TIME!' : String(left),
      mid,
      top,
      late || part ? '#ff5f6b' : '#ffd34d',
      3,
      'center',
    );
    drawText(g, d.toLocaleString('en-US'), mid, top + 28, '#fff6d8', 2, 'center');
    // one square for every fall that is left
    const falls = fallsOf(w);
    for (let n = 0; n < falls; n++) {
      const x = Math.round(mid - falls * 6 + n * 12);
      g.fillStyle = '#120a20';
      g.fillRect(x, top + 46, 10, 7);
      g.fillStyle = n < falls - mark ? '#8affb0' : '#5a3a58';
      g.fillRect(x + 1, top + 47, 8, 5);
    }
    if (part) return drawText(g, `LONGEST CHAIN ${c}`, mid, top + 62, '#ffffff', 2, 'center');
    if (partT < 200 && !a) {
      const words = 'JUMP INTO THE LANTERNS!';
      const wide = textWidth(words, 2) + 16;
      g.fillStyle = 'rgba(18, 10, 32, 0.72)';
      g.fillRect(Math.round(mid - wide / 2), top + 56, wide, 24);
      drawText(g, words, mid, top + 60, tick % 20 < 10 ? '#ffd34d' : '#ffffff', 2, 'center');
    }
    if (a < 2) return;
    const color = HEAT[Math.min(HEAT.length - 1, Math.floor(a / 3))] ?? HEAT[0];
    drawText(g, `CHAIN x${a}`, mid, top + 58, color, 2, 'center');
    const share = Math.round(70 * (spawnT / CHAIN_LIVES));
    g.fillStyle = color;
    g.fillRect(Math.round(mid - share / 2), top + 77, share, 2);
  }

  private storm(g: CanvasRenderingContext2D, w: World, mid: number): void {
    const { a, b, c, d, part, partT, tick } = w.run;
    const top = this.clock(g, w, mid, partT / STORM_TIME);
    drawText(g, d.toLocaleString('en-US'), mid, top + 11, '#ffd34d', 2, 'center');
    if (part) return this.stormEnd(g, mid, top, part, c, partT);
    const stage = stageOf(w);
    const since = stage ? partT - (GONGS[stage - 1] ?? 0) : partT;
    if (since < 130) {
      const words = stage ? (NEWS[stage] ?? '') : 'HIT THEM. DO NOT GET HIT';
      const big = stage ? 3 : 2;
      const y = Math.round(top + 84 - Math.max(0, 8 - since) * 4);
      const wide = textWidth(words, big) + 20;
      g.fillStyle = 'rgba(18, 10, 32, 0.72)';
      g.fillRect(Math.round(mid - wide / 2), y - 4, wide, big * 9 + 10);
      drawText(g, words, mid, y + 1, tick % 20 < 10 ? '#ffd34d' : '#ffffff', big, 'center');
    }
    if (a < 2) return;
    const times = timesOf(a);
    const color = HEAT[Math.min(HEAT.length - 1, Math.floor(times / 2))] ?? HEAT[0];
    const wild = this.pop ? Math.min(4, 1 + a / 30) : 0;
    const x = mid + Math.round(Math.sin(tick * 2.3) * wild);
    const y = top + 30 + Math.round(Math.cos(tick * 1.7) * wild);
    const size = Math.min(5, 3 + Math.floor(a / 30)) + (this.pop > 3 ? 1 : 0);
    drawText(g, String(a), x, y, color, size, 'center');
    const words = times > 1 ? `COMBO x${times}` : 'COMBO';
    drawText(g, words, mid, y + size * 8 + 2, '#ffffff', 1, 'center');
    // how long it still lives
    const share = Math.round(60 * (b / COMBO_LIVES));
    g.fillStyle = color;
    g.fillRect(Math.round(mid - share / 2), y + size * 8 + 13, share, 2);
  }

  private stormEnd(g: CanvasRenderingContext2D, mid: number, top: number, part: number, best: number, t: number): void {
    const won = part === WENT.won;
    if (t < 10) return;
    drawText(g, won ? 'DOUBLE!' : 'WASHED OUT', mid, top + 34, won ? '#ffd34d' : '#ff9a4a', 5, 'center');
    drawText(g, `BIGGEST COMBO ${best}`, mid, top + 80, '#ffffff', 2, 'center');
  }
}
