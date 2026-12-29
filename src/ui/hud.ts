import { CLOUDS } from '../render/gasView';
import type { GameView } from '../render/gameView';
import { HERO_SHEETS } from '../render/cast';
import type { Sheet } from '../render/sheet';
import { isBoss } from '../sim/combat';
import { statsOf } from '../sim/hero';
import { ACT, PHASE, PICKUP, TOPPING, type Hero, type SimEvent } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { drawText } from './text';

const COLORS = CLOUDS.map((c) => `#${c.toString(16).padStart(6, '0')}`);
const NAMES = ['JARL', 'SPIDER', 'INK', 'COACH'];
export const TOPPING_NAMES = ['Chili Oil', 'Soft Egg', 'Garlic'] as const;
const TOPPING_NOTES = ['hits burn', 'blocks a hit', 'bigger clouds'] as const;
const FACE = { w: 22, h: 20 };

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
  private pops: Pop[] = [];
  private banner = { text: '', small: '', t: 0, color: '#ffd34d' };
  /** Screen edges to keep clear, in world pixels. */
  inset = { left: 0, right: 0, top: 0 };

  constructor(private readonly view: GameView) {
    this.canvas.className = 'hud';
    this.g = this.canvas.getContext('2d') as CanvasRenderingContext2D;
  }

  resize(): void {
    const { width, scale, resolution, x, y } = this.view.view;
    this.canvas.width = width;
    this.canvas.height = 270;
    const css = scale / resolution;
    this.canvas.style.cssText = `left:${x / resolution}px;top:${y / resolution}px;width:${width * css}px;height:${270 * css}px`;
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
    w.heroes.forEach((h, i) => {
      if (h.on) this.player(w, h, i, slot++);
    });
    this.world(w);
    this.boss(w);
    const mid = this.canvas.width / 2;
    if (!w.room.practice && w.run.wave)
      drawText(g, `Wave ${w.run.wave}`, this.canvas.width - this.inset.right - 44, 8, '#fff6d8', 1, 'right');
    if (w.run.phase === PHASE.over) {
      g.fillStyle = 'rgba(12,6,24,0.6)';
      g.fillRect(0, 60, this.canvas.width, 76);
      drawText(g, 'OUT OF GAS', mid, 74, '#ff7a2f', 3, 'center');
      drawText(g, `You reached wave ${w.run.wave}. Jump to go again.`, mid, 110, '#fff6d8', 1, 'center');
    } else if (this.banner.t > 0) {
      const { text, small, color } = this.banner;
      drawText(g, text, mid, 52, color, 3, 'center');
      if (small) drawText(g, small, mid, 80, '#fff6d8', 1, 'center');
    }
  }

  private player(w: World, h: Hero, i: number, slot: number): void {
    const { g } = this;
    const x = this.inset.left + 6 + slot * 122;
    const y = 6 + this.inset.top;
    const color = COLORS[h.kind] ?? '#fff';
    g.fillStyle = '#120a20';
    g.fillRect(x, y, FACE.w + 2, FACE.h + 2);
    g.fillStyle = color;
    g.fillRect(x, y + FACE.h + 2, FACE.w + 2, 2);
    this.face(h, x + 1, y + 1);
    const bx = x + FACE.w + 5;
    const share = h.hp / statsOf(w.tune, h.kind).health;
    const danger = share < 0.3 && w.run.tick % 30 < 15;
    this.bar(bx, y, 82, 8, share, danger ? '#ffffff' : share < 0.3 ? '#ff3b4e' : '#8fe05a', danger ? '#ff3b4e' : '#4f9a3c');
    const g0 = w.tune.gas;
    const full = h.gas >= 99.5;
    const ready = h.gas >= g0.specialCost;
    this.bar(bx, y + 11, 82, 6, h.gas / 100, full && w.run.tick % 16 < 8 ? '#ffffff' : color, ready ? '#fff3b8' : '#5a3a6a');
    g.fillStyle = '#120a20';
    for (const cost of [g0.boostCost, g0.specialCost]) g.fillRect(bx + 1 + Math.round(0.8 * cost), y + 12, 1, 4);
    if (full) drawText(g, 'Hold Big!', bx, y + 21, '#fff3b8');
    else if (w.crew > 1) drawText(g, `${i + 1} ${NAMES[h.kind]}`, bx, y + 21, color);
    let tx = bx + (full || w.crew > 1 ? 50 : 0);
    if (w.crew === 1 && !w.room.practice) {
      for (let n = 0; n < w.run.lives; n++) {
        g.fillStyle = '#120a20';
        g.fillRect(tx, y + 20, 7, 7);
        g.fillStyle = '#ff5f6b';
        g.fillRect(tx + 1, y + 21, 5, 5);
        tx += 8;
      }
      tx += 4;
    }
    for (const [n, sub] of [
      [h.chili, TOPPING.chili],
      [h.egg, TOPPING.egg],
      [h.garlic, TOPPING.garlic],
    ] as const) {
      // prettier-ignore
      if (!n) continue;
      this.item(`topping${sub}`, tx, y + 18, 0.5);
      if (n > 1) drawText(g, String(n), tx + 12, y + 22, '#fff6d8');
      tx += n > 1 ? 22 : 15;
    }
  }

  private bar(x: number, y: number, w: number, h: number, share: number, light: string, dark: string): void {
    const { g } = this;
    g.fillStyle = '#120a20';
    g.fillRect(x, y, w, h);
    const fill = Math.round((w - 2) * Math.max(0, Math.min(1, share)));
    g.fillStyle = light;
    g.fillRect(x + 1, y + 1, fill, h - 2);
    g.fillStyle = dark;
    g.fillRect(x + 1, y + h - 2, fill, 1);
  }

  private blit(
    sheet: Sheet | undefined,
    frame: number,
    sx: number,
    sy: number,
    w: number,
    h: number,
    x: number,
    y: number,
    scale = 1,
  ): void {
    const t = sheet?.color[frame];
    const from = t?.source.resource as CanvasImageSource | undefined;
    if (!t || !from) return;
    this.g.imageSmoothingEnabled = false;
    this.g.drawImage(from, t.frame.x + sx, t.frame.y + sy, w, h, Math.round(x), Math.round(y), w * scale, h * scale);
  }

  private face(h: Hero, x: number, y: number): void {
    const sheet = this.view.sheets[HERO_SHEETS[h.kind] ?? 'jarl'];
    if (!sheet) return;
    const { info } = sheet;
    const top = info.footY - (h.kind === 0 ? 50 : 44);
    const clip = (h.act === ACT.down && info.clips.hurt) || info.clips.idle;
    this.blit(sheet, clip?.frames[0] ?? 0, info.footX - (h.kind === 0 ? 7 : 10), Math.max(0, top), FACE.w, FACE.h, x, y);
  }

  private item(name: string, x: number, y: number, scale: number): void {
    const sheet = this.view.sheets.items;
    if (sheet) this.blit(sheet, sheet.info.clips[name]?.frames[0] ?? 0, 0, 0, sheet.info.w, sheet.info.h, x, y, scale);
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
      const [x, y] = [h.x - cx, h.y - cy];
      if (h.act === ACT.down && w.crew > 1) {
        drawText(g, 'HELP!', x, y - 68, w.run.tick % 40 < 20 ? '#fff6d8' : (COLORS[h.kind] ?? '#fff'), 1, 'center');
        if (h.revive) this.bar(x - 16, y - 58, 32, 5, h.revive / steps(down.reviveMs), '#8affb0', '#2f9a5c');
      } else if (w.crew > 1) drawText(g, String(i + 1), x, y - (h.kind === 0 ? 68 : 62), COLORS[h.kind] ?? '#fff', 1, 'center');
      if (h.act === ACT.charge) this.bar(x - 16, y - 64, 32, 5, h.t / steps(w.tune.bigOne.holdMs), '#fff3b8', '#ffc145');
    });
    for (const p of this.pops) {
      const gold = p.roll === 20;
      const rise = Math.min(1, p.t / 8) * 12;
      const sheet = this.view.sheets.fx;
      const [x, y] = [p.x - cx, p.y - cy - rise];
      if (gold && p.t % 8 < 4 && p.t < 40) drawText(g, 'NATURAL', x, y - 20, '#ffe27a', 1, 'center');
      if (sheet)
        this.blit(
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

  private boss(w: World): void {
    const parts = w.foes.filter(isBoss);
    if (!parts.length) return;
    const share = parts.reduce((n, f) => n + Math.max(0, f.hp), 0) / parts.reduce((n, f) => n + f.max, 0);
    const width = 180;
    const x = Math.round((this.canvas.width - width) / 2);
    this.bar(x, 38, width, 7, share, '#ffc145', '#d98a2f');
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
