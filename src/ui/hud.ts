import type { GameView } from '../render/gameView';
import { isBoss } from '../sim/combat';
import { ACT, MODE, PHASE, PICKUP, type SimEvent } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { COLORS, Painter } from './painter';
import { playerCard } from './playerCard';
import { drawText } from './text';

export const TOPPING_NAMES = ['Chili Oil', 'Soft Egg', 'Garlic'] as const;
const TOPPING_NOTES = ['hits burn', 'blocks a hit', 'bigger clouds'] as const;

interface Pop {
  x: number;
  y: number;
  t: number;
  roll: number;
}

/** Meters and messages, drawn over the finished picture on the same pixel grid. */
export class Hud {
  readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  private readonly paint: Painter;
  private pops: Pop[] = [];
  private banner = { text: '', small: '', t: 0, color: '#ffd34d' };
  /** Screen edges to keep clear, in world pixels. */
  inset = { left: 0, right: 0, top: 0 };

  constructor(private readonly view: GameView) {
    this.canvas.className = 'hud';
    this.g = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    this.paint = new Painter(this.g, view);
  }

  resize(): void {
    const { width, scale, resolution, x, y } = this.view.view;
    this.canvas.width = width;
    this.canvas.height = 270;
    const css = scale / resolution;
    this.canvas.style.cssText = `left:${x / resolution}px;top:${y / resolution}px;width:${width * css}px;height:${270 * css}px`;
  }

  /** Middle of your own portrait, in page pixels. */
  portrait(): { x: number; y: number } {
    const { scale, resolution, x, y } = this.view.view;
    const page = (world: number, bar: number) => (world * scale + bar) / resolution;
    return { x: page(this.inset.left + 18, x), y: page(this.inset.top + 18, y) };
  }

  clear(): void {
    this.pops = [];
    this.banner.t = 0;
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  say(text: string, small = '', seconds = 1.5, color = '#ffd34d'): void {
    this.banner = { text, small, t: Math.round(seconds * 60), color };
  }

  on(e: SimEvent): void {
    switch (e.type) {
      case 'roll':
        // one die per spot, so a fast hand of cards stays readable
        this.pops = this.pops.filter((p) => p.roll === 20 || Math.abs(p.x - e.x) > 16);
        this.pops.push({ x: e.x, y: e.y - 8, t: 0, roll: e.n });
        return;
      case 'wave':
        return this.say(e.n % 5 === 0 ? 'THE OLD CHEESE' : `WAVE ${e.n}`, e.n % 5 === 0 ? 'Do not breathe in' : '', 1.6);
      case 'pick':
        return this.say('JUMP INTO A BOWL', '', 2.4);
      case 'cleared':
        return this.say('CLEARED!', 'It gets worse from here', 2.4, '#8affb0');
      case 'topping':
        return this.say(TOPPING_NAMES[e.n]?.toUpperCase() ?? '', TOPPING_NOTES[e.n], 1.6);
    }
  }

  step(): void {
    for (const p of this.pops) p.t++;
    this.pops = this.pops.filter((p) => p.t < (p.roll === 20 ? 70 : 38));
    if (this.banner.t > 0) this.banner.t--;
  }

  draw(w: World): void {
    const { g } = this;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    let slot = 0;
    const { x: camX, lift: camY } = this.view.camera;
    const cards = this.inset.left + 6 + w.crew * 122;
    // the cards step aside for anyone flying behind them
    g.globalAlpha = w.heroes.some((h) => h.on && h.y - camY < 100 && h.x - camX < cards + 16) ? 0.35 : 1;
    w.heroes.forEach((h, i) => {
      if (h.on) playerCard(this.paint, w, h, i, slot++, this.inset);
    });
    g.globalAlpha = 1;
    this.world(w);
    this.boss(w);
    this.warnings(w);
    const mid = this.canvas.width / 2;
    if (!w.room.practice && w.run.wave)
      drawText(g, `Wave ${w.run.wave}`, this.canvas.width - this.inset.right - 54, 8, '#fff6d8', 1, 'right');
    if (w.run.phase === PHASE.over) {
      g.fillStyle = 'rgba(12,6,24,0.6)';
      g.fillRect(0, 60, this.canvas.width, 76);
      drawText(g, 'OUT OF GAS', mid, 74, '#ff7a2f', 3, 'center');
      drawText(g, `You reached wave ${w.run.wave}. Jump to go again.`, mid, 110, '#fff6d8', 1, 'center');
    } else if (this.banner.t > 0) {
      const { text, small, color } = this.banner;
      // step aside for anyone flying through the words
      const { x, lift } = this.view.camera;
      const flying = w.heroes.some((h) => h.on && h.y - lift < 112 && Math.abs(h.x - x - mid) < 120);
      g.globalAlpha = flying ? 0.3 : 1;
      drawText(g, text, mid, 30, color, 2, 'center');
      if (small) drawText(g, small, mid, 49, '#fff6d8', 1, 'center');
      g.globalAlpha = 1;
    }
  }

  /** Labels that live in the world: dice, topping names, revive rings, player numbers. */
  private world(w: World): void {
    const { g } = this;
    const [cx, cy] = [Math.round(this.view.camera.x), Math.round(this.view.camera.lift)];
    for (const p of w.pickups) {
      if (p.kind !== PICKUP.topping || p.t < 0) continue;
      drawText(g, TOPPING_NAMES[p.sub] ?? '', p.x - cx, p.y - cy + 4, '#fff6d8', 1, 'center');
    }
    const down = w.tune.down;
    w.heroes.forEach((h, i) => {
      if (!h.on) return;
      const y = h.y - cy;
      // friends off screen leave their number at the edge
      const x = Math.max(16, Math.min(this.canvas.width - 16, h.x - cx));
      if (h.act === ACT.down && w.crew > 1) {
        drawText(g, 'HELP!', x, y - 68, w.run.tick % 40 < 20 ? '#fff6d8' : (COLORS[h.kind] ?? '#fff'), 1, 'center');
        if (h.revive) this.paint.bar(x - 16, y - 58, 32, 5, h.revive / steps(down.reviveMs), '#8affb0', '#2f9a5c');
      } else if (w.crew > 1) drawText(g, String(i + 1), x, y - (h.kind === 0 ? 68 : 62), COLORS[h.kind] ?? '#fff', 1, 'center');
      if (h.act === ACT.charge) this.paint.bar(x - 16, y - 64, 32, 5, h.t / steps(w.tune.bigOne.holdMs), '#fff3b8', '#ffc145');
    });
    for (const p of this.pops) {
      const gold = p.roll === 20;
      const rise = Math.min(1, p.t / 8) * 12;
      const sheet = this.view.sheets.fx;
      const [x, y] = [p.x - cx, p.y - cy - rise];
      if (gold && p.t % 8 < 4 && p.t < 40) drawText(g, 'NATURAL', x, y - 20, '#ffe27a', 1, 'center');
      if (sheet)
        this.paint.blit(
          sheet,
          sheet.info.clips[gold ? 'gold20' : 'd20']?.frames[0] ?? 0,
          0,
          0,
          sheet.info.w,
          sheet.info.h,
          x - sheet.info.footX,
          y - sheet.info.footY,
        );
      drawText(g, String(p.roll), x + 1, y - 3, p.roll === 1 ? '#ff9a9a' : '#ffffff', 1, 'center');
    }
  }

  /** Whoever is about to do something nasty off screen gets a sign at the edge. */
  private warnings(w: World): void {
    const { width } = this.canvas;
    for (const f of w.foes) {
      if (f.mode !== MODE.warn && f.mode !== MODE.warnSlam && !(isBoss(f) && f.mode === MODE.act)) continue;
      const x = f.x - this.view.camera.x;
      if (x > 6 && x < width - 6) continue;
      const y = f.y - this.view.camera.lift - 40;
      const left = x <= 6;
      this.g.fillStyle = '#120a20';
      this.g.fillRect(left ? 3 : width - 21, y - 3, 18, 21);
      this.g.fillStyle = w.run.tick % 12 < 6 ? '#ffd34d' : '#ff5f6b';
      this.g.fillRect(left ? 4 : width - 20, y - 2, 16, 19);
      drawText(this.g, '!', left ? 12 : width - 12, y, '#120a20', 2, 'center');
    }
  }

  private boss(w: World): void {
    const parts = w.foes.filter(isBoss);
    if (!parts.length) return;
    const share = parts.reduce((n, f) => n + Math.max(0, f.hp), 0) / parts.reduce((n, f) => n + f.max, 0);
    const width = 180;
    const x = Math.round((this.canvas.width - width) / 2);
    this.paint.bar(x, 38, width, 7, share, '#ffc145', '#d98a2f');
    drawText(
      this.g,
      parts.length > 1 || parts[0]?.kind === 4 ? 'Slightly Less Old Cheese' : 'The Old Cheese',
      this.canvas.width / 2,
      28,
      '#fff6d8',
      1,
      'center',
    );
  }
}
