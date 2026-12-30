import { keyFor, type Guide } from '../input/layouts';
import type { GameView } from '../render/gameView';
import { bossLeft } from '../sim/scenes/cheese';
import { isBoss } from '../sim/combat';
import { ACT, MODE, PHASE, PICKUP, type SimEvent } from '../sim/state';
import { steps } from '../sim/tuning';
import type { World } from '../sim/world';
import { Dice } from './dice';
import { COLORS, Painter } from './painter';
import { cardAt, playerCard } from './playerCard';
import { heroMarks } from './heroMarks';
import { Teacher } from './teacher';
import { FIRSTS, LINES } from './lines';
import { drawText } from './text';

export const TOPPING_NAMES = ['Chili Oil', 'Soft Egg', 'Garlic'] as const;
const TOPPING_NOTES = ['hits burn', 'blocks a hit', 'bigger clouds'] as const;

/** Meters and messages, drawn over the finished picture on the same pixel grid. */
export class Hud {
  readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D;
  private readonly paint: Painter;
  private readonly dice = new Dice();
  private readonly teacher: Teacher;
  private banner = { text: '', small: '', t: 0, color: '#ffd34d', solid: false };
  /** Screen edges to keep clear, in world pixels. */
  inset = { left: 0, right: 0, top: 0 };
  /** Room for the pause button, which does not shrink with the picture. */
  private corner = 54;

  constructor(
    private readonly view: GameView,
    private readonly guide: Guide,
  ) {
    this.teacher = new Teacher(guide, (...words) => this.say(...words, true));
    this.canvas.className = 'hud';
    this.g = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    this.paint = new Painter(this.g, view);
  }

  resize(): void {
    const { width, scale, resolution, x, y } = this.view.view;
    this.canvas.width = width;
    this.canvas.height = 270;
    const css = scale / resolution;
    this.corner = Math.max(54, Math.ceil(66 / css));
    this.canvas.style.cssText = `left:${x / resolution}px;top:${y / resolution}px;width:${width * css}px;height:${270 * css}px`;
  }

  /** Middle of your own portrait, in page pixels. */
  portrait(): { x: number; y: number } {
    const { scale, resolution, x, y } = this.view.view;
    const page = (world: number, bar: number) => (world * scale + bar) / resolution;
    return { x: page(this.inset.left + 18, x), y: page(this.inset.top + 18, y) };
  }

  clear(): void {
    this.dice.clear();
    this.teacher.clear();
    this.banner.t = 0;
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  say(text: string, small = '', seconds = 1.5, color = '#ffd34d', solid = false): void {
    this.banner = { text, small, t: Math.round(seconds * 60), color, solid };
  }

  on(e: SimEvent, w: World): void {
    this.teacher.on(e, w);
    switch (e.type) {
      case 'roll':
        return this.dice.add(e);
      case 'link':
        return this.say(e.n > 2 ? `LINK OF ${e.n}!` : 'LINK!', '', 0.9, '#fff3b8', true);
      case 'bigone':
        return this.say('THE BIG ONE', '', 1.8, '#ffd34d', true);
      case 'wave':
        return this.say(e.n % 5 === 0 ? 'THE OLD CHEESE' : `WAVE ${e.n}`, e.n % 5 === 0 ? 'Do not breathe in' : '', 1.6);
      case 'pick':
        return this.say('JUMP INTO A BOWL', '', 2.4);
      case 'cleared':
        return this.say('CLEARED!', 'It gets worse from here', 2.4, '#8affb0');
      case 'scene':
        this.banner.t = 0;
        return this.say(w.room.title.toUpperCase(), w.room.words ?? '', 1.7);
      case 'line':
        return this.say('', LINES[e.n] ?? '', 2.4, '#fff6d8', true);
      case 'first':
        return this.say('', FIRSTS[e.n] ?? '', 2.6, '#fff6d8', true);
      case 'bowl':
        if (e.n > 0) return this.say('A NEW BOWL!', '', 1.6, '#ff8fb8');
        return e.n ? undefined : this.say('NOT AGAIN', 'Three fresh bowls. Try that once more.', 2.2, '#ff7a2f', true);
      case 'topping':
        return this.say(TOPPING_NAMES[e.n]?.toUpperCase() ?? '', TOPPING_NOTES[e.n], 1.6);
    }
  }

  step(): void {
    this.dice.step();
    this.teacher.step();
    if (this.banner.t > 0) this.banner.t--;
  }

  draw(w: World): void {
    const { g } = this;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    let slot = 0;
    const { x: camX, lift: camY } = this.view.camera;
    const cards = this.inset.left + cardAt(w, w.crew);
    // the cards step aside for anyone flying behind them
    g.globalAlpha = w.heroes.some((h, i) => h.on && (w.crew < 3 || i === 0) && h.y - camY < 100 && h.x - camX < cards + 16) ? 0.35 : 1;
    w.heroes.forEach((h, i) => {
      if (h.on) playerCard(this.paint, w, h, i, slot++, this.inset, i === 0 ? `${keyFor(this.guide, 'special')}!` : 'Ready!');
    });
    g.globalAlpha = 1;
    this.world(w);
    this.boss(w);
    this.warnings(w);
    const mid = this.canvas.width / 2;
    if (w.room.scene) this.bowls(w);
    else if (!w.room.practice && w.run.wave)
      drawText(g, `Wave ${w.run.wave}`, this.canvas.width - this.inset.right - this.corner, 8, '#fff6d8', 1, 'right');
    if (w.run.phase === PHASE.over) {
      g.fillStyle = 'rgba(12,6,24,0.6)';
      g.fillRect(0, 60, this.canvas.width, 76);
      drawText(g, 'OUT OF GAS', mid, 74, '#ff7a2f', 3, 'center');
      drawText(g, `You reached wave ${w.run.wave}. Jump to go again.`, mid, 110, '#fff6d8', 1, 'center');
    } else if (this.banner.t > 0) {
      const { text, small, color, solid } = this.banner;
      // step aside for anyone flying through the words
      const { x, lift } = this.view.camera;
      const flying = w.heroes.some((h) => h.on && h.y - lift < 112 && Math.abs(h.x - x - mid) < 120);
      g.globalAlpha = flying && !solid ? 0.3 : 1;
      // a boss keeps his name, the words go below it
      const y = w.foes.some(isBoss) ? 70 : w.crew > 2 ? 46 : 30;
      drawText(g, text, mid, y, color, 2, 'center');
      if (small) drawText(g, small, mid, y + 19, '#fff6d8', 1, 'center');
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
      if (((w.run.people || 1) >> i) & 1) heroMarks(g, w, h, h.x - cx, y);
      // friends off screen leave their number at the edge
      const x = Math.max(16, Math.min(this.canvas.width - 16, h.x - cx));
      if (h.act === ACT.down && w.crew > 1) {
        drawText(g, 'HELP!', x, y - 68, w.run.tick % 40 < 20 ? '#fff6d8' : (COLORS[h.kind] ?? '#fff'), 1, 'center');
        if (h.revive) this.paint.bar(x - 16, y - 58, 32, 5, h.revive / steps(down.reviveMs), '#8affb0', '#2f9a5c');
      } else if (w.crew > 1) drawText(g, String(i + 1), x, y - (h.kind === 0 ? 68 : 62), COLORS[h.kind] ?? '#fff', 1, 'center');
    });
    this.teacher.draw(g, w, cx, cy, this.canvas.width - this.inset.right - 6);
    this.dice.draw(g, this.paint, this.view.sheets.fx, cx, cy);
  }

  /** The bowls the crew shares, and the swirls on the way to the next one. */
  private bowls(w: World): void {
    const right = this.canvas.width - this.inset.right - this.corner;
    const { g } = this;
    for (let i = 0; i < w.run.bowls; i++) {
      const x = right - 11 - i * 14;
      g.fillStyle = '#120a20';
      g.fillRect(x - 1, 7, 13, 8);
      g.fillStyle = '#e5384f';
      g.fillRect(x, 9, 11, 3);
      g.fillRect(x + 2, 12, 7, 2);
      g.fillStyle = '#ffe08a';
      g.fillRect(x, 8, 11, 1);
    }
    drawText(g, `${w.run.swirls} of ${w.tune.bowls.swirls}`, right, 20, '#ff8fb8', 1, 'right');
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
    const share = w.room.scene ? bossLeft(w) : parts.reduce((n, f) => n + Math.max(0, f.hp), 0) / parts.reduce((n, f) => n + f.max, 0);
    const width = 180;
    const x = Math.round((this.canvas.width - width) / 2);
    // under the cards of a full crew, not on top of them
    const y = w.crew > 2 ? 46 : 28;
    this.paint.bar(x, y + 10, width, 7, share, '#ffc145', '#d98a2f');
    drawText(
      this.g,
      parts.length > 1 || parts[0]?.kind === 4 ? 'Slightly Less Old Cheese' : 'The Old Cheese',
      this.canvas.width / 2,
      y,
      '#fff6d8',
      1,
      'center',
    );
  }
}
