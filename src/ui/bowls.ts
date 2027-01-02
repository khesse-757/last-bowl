import type { GameView } from '../render/gameView';
import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';
import type { Painter } from './painter';
import { LIVES } from './clear';
import type { Desk } from './desk';
import { drawText, textWidth } from './text';

interface Flying {
  x: number;
  y: number;
  t: number;
}

const FLY = 34;
/** A life lost: the bowl shakes, breaks, and the number under it counts down. */
const LOST = 92;
const BREAKS = 26;
/** A life won: forty slices jump in, it slams down, and the words fill the screen. */
const WON = 124;
const SLAMS = 44;
/** Right under the cards of a full crew. */
const WIN_TOP = 47;
/** Room the lives need at the top right. */
export const LIVES_WIDE = 92;

/** The small bowl, row by row: rim, sides, foot. */
const BOWL = [
  [0, 1, 15, '#120a20'], [1, 2, 13, '#fff3b8'], [0, 3, 15, '#120a20'], [1, 4, 13, '#ff6a5a'], [1, 5, 13, '#e5384f'], [2, 6, 11, '#e5384f'],
  [3, 7, 9, '#c2283f'], [4, 8, 7, '#8f1c34'], [4, 9, 7, '#120a20'],
] as const; // prettier-ignore

/** Your lives: one big bowl and one big number, with the fish cakes on the way to the next one below. */
export class BowlShow {
  private flying: Flying[] = [];
  private bump = 0;
  private lost = 0;
  private won = 0;

  constructor(
    private readonly paint: Painter,
    private readonly view: GameView,
  ) {}

  clear(): void {
    this.flying = [];
    this.lost = this.won = this.bump = 0;
  }

  /** Something big is in the middle of the screen, so words can wait. */
  get busy(): boolean {
    return this.lost > 0 || this.won > 0;
  }

  on(e: SimEvent): void {
    if (e.type === 'cake') this.flying.push({ x: e.x - this.view.camera.x, y: e.y - this.view.camera.lift, t: 0 });
    else if (e.type === 'bowl' && e.n < 0) [this.lost, this.won] = [LOST, 0];
    else if (e.type === 'bowl' && e.n > 0) [this.lost, this.won] = [0, WON];
  }

  step(): void {
    if (this.lost) this.lost--;
    if (this.won) this.won--;
    if (this.bump) this.bump--;
    this.flying = this.flying.filter((f) => {
      if (++f.t < FLY) return true;
      this.bump = 8;
      return false;
    });
  }

  /** What the counter says right now. It changes at the moment the show gets there. */
  shown(w: World): { lives: number; cakes: number } {
    const { bowls, cakes } = w.run;
    const waiting = this.lost > LOST - BREAKS ? 1 : this.won > WON - SLAMS ? -1 : 0;
    return { lives: bowls + waiting, cakes: Math.max(0, waiting < 0 ? w.tune.bowls.cakes : cakes - this.flying.length) };
  }

  /** One small line for a fight: a bowl, the number, and nothing around it. */
  private line(w: World, right: number, y: number): void {
    const { g } = this.paint;
    const { lives, cakes } = this.shown(w);
    const x = right - LIVES.small.w;
    const low = lives <= 1 && w.run.tick % 40 < 20;
    for (const [dx, dy, wide, color] of BOWL) {
      g.fillStyle = color;
      g.fillRect(x + dx, y + dy, wide, 1);
    }
    drawText(g, `x${lives}`, x + 18, y, low || this.lost ? '#ff5f6b' : '#ffffff', 1);
    const to = { x: x + 7, y: y + 4 };
    for (const f of this.flying) {
      const u = (f.t / FLY) ** 2;
      this.slice(f.t * 3, f.x + (to.x - f.x) * u - 12, f.y + (to.y - f.y) * u - Math.sin(u * Math.PI) * 26 - 14);
    }
    if (this.bump) drawText(g, `${cakes}/${w.tune.bowls.cakes}`, right, y > 220 ? y - 11 : y + 11, '#ffd34d', 1, 'right');
  }

  /** `right` is the free edge of the screen, `y` the top of the row. */
  draw(desk: Desk, w: World, right: number, y: number, middle: number, small = false, alpha = 1): void {
    const { g } = this.paint;
    g.globalAlpha = alpha;
    if (small) this.line(w, right, y + 6);
    else this.corner(w, right, y);
    g.globalAlpha = 1;
    // the moon has an eye in the middle of the screen, and nothing may ever hide it
    if (small && w.room.scene === 8) return this.news(desk, right, y + 6);
    if (this.lost) this.loss(desk, middle, this.shown(w).lives);
    // in a Sock Storm the counter is the loudest thing there is
    if (this.won && !w.room.safe && !w.room.freeLives) this.win(desk, middle);
  }

  /** A life more or less, said right beside the number. */
  private news(desk: Desk, right: number, y: number): void {
    const t = this.won || this.lost;
    if (!t || t % 12 < 3) return;
    const text = this.won ? 'A LIFE!' : 'LOST ONE';
    const at = desk.words('news', text, this.view.raise > 0 ? right - 24 : right + 34, this.view.raise > 0 ? y + 20 : y);
    if (at) drawText(this.paint.g, text, at.x, at.y, this.won ? '#ffd34d' : '#ff5f6b', 1, 'center');
  }

  private corner(w: World, right: number, y: number): void {
    const { g } = this.paint;
    const { lives, cakes } = this.shown(w);
    const time = w.run.tick;
    const low = lives <= 1;
    const jolt = this.lost > 40 && this.lost < LOST - BREAKS + 14 ? (this.lost % 4 < 2 ? 2 : -2) : 0;
    const pop = this.won > 40 && this.won < WON - SLAMS ? -(this.won % 8 < 4 ? 3 : 0) : 0;
    const x = right - LIVES_WIDE;
    // a dark corner of its own, so nothing in the street can be mistaken for it
    g.fillStyle = 'rgba(18, 10, 32, 0.72)';
    g.fillRect(x - 5, y - 3, LIVES_WIDE + 5, 66);
    this.blit('bigbowl', 'full', time, x + jolt, y - 2 + pop);
    // what is left of the fire under the old pot: a little less after every scene
    if (w.room.scene && w.room.scene < 9) this.blit('ember', `at${Math.max(1, 9 - w.room.scene)}`, time, x + 6, y + 40);
    const color = jolt || (low && time % 40 < 20) ? '#ff5f6b' : pop ? '#ffd34d' : '#ffffff';
    drawText(g, `x${lives}`, x + 45 + jolt, y + 14 + pop, color, 3);
    // the slices on the way to the next one
    const words = `${cakes}/${w.tune.bowls.cakes}`;
    const at = right - 4 - textWidth(words, 1);
    this.slice(time, at - 31, y + 36 - (this.bump > 4 ? 3 : 0));
    drawText(g, words, at, y + 47, this.bump ? '#ffd34d' : '#ffc4de');
    for (const f of this.flying) {
      const u = (f.t / FLY) ** 2;
      this.slice(f.t * 3, f.x + (at - 19 - f.x) * u - 12, f.y + (y + 44 - f.y) * u - Math.sin(u * Math.PI) * 26 - 14);
    }
  }

  private loss(desk: Desk, middle: number, lives: number): void {
    desk.put('life', { x: middle - 64, y: WIN_TOP, w: 128, h: 112 });
    const t = LOST - this.lost;
    const x = middle - 66;
    if (t < BREAKS) return this.blit('hugebowl', 'full', 0, x + (t > 6 ? (t % 4 < 2 ? 3 : -3) : 0), 48);
    if (t < BREAKS + 30)
      this.blit('hugebowl', 'crack', Math.min(3, Math.floor((t - BREAKS) / 5)), x, 48 + Math.max(0, t - BREAKS - 14) * 1.6);
    if (t > LOST - 14 && t % 4 < 2) return;
    if (lives > 0) drawText(this.paint.g, `x${lives}`, middle, 52, t < BREAKS + 6 ? '#ffffff' : '#ff5f6b', 6, 'center');
  }

  private win(desk: Desk, middle: number): void {
    desk.put('life', { x: middle - 64, y: WIN_TOP, w: 128, h: 112 });
    const t = WON - this.won;
    const x = middle - 66;
    if (t < SLAMS) {
      // from both sides, one after the other, into the bowl
      this.blit('hugebowl', 'full', 0, x, WIN_TOP + 6 - (t % 6 < 3 ? 2 : 0));
      for (let i = 0; i < 40; i++) {
        const u = (t - i * 0.6) / 20;
        if (u <= 0 || u >= 1) continue;
        const side = i % 2 ? 1 : -1;
        const from = middle + side * (150 + ((i * 37) % 70));
        this.slice(
          t * 2 + i * 5,
          from + (middle + side * 14 - from) * u - 13,
          210 - 90 * u - Math.sin(u * Math.PI) * (70 + (i % 5) * 9) - 20,
        );
      }
      return;
    }
    const s = t - SLAMS;
    const drop = s < 5 ? -40 + s * 10 : s < 10 ? (s % 2 ? 4 : 0) : 0;
    if (t > WON - 14 && t % 4 < 2) return;
    this.blit('hugebowl', 'full', t, x, WIN_TOP + drop);
    // across the front of the bowl, so it fits between two thumbs as well
    if (s >= 5) drawText(this.paint.g, '+1 LIFE', middle, WIN_TOP + 80, s % 10 < 5 ? '#ffffff' : '#ffd34d', 3, 'center');
  }

  private slice(t: number, x: number, y: number): void {
    this.blit('cake', 'hop', t, x, y);
  }

  private blit(sheet: string, clip: string, t: number, x: number, y: number): void {
    const s = this.view.sheets[sheet];
    const c = s?.info.clips[clip];
    if (!s || !c) return;
    const frame = clip === 'crack' ? c.frames[t] : c.frames[Math.floor(t / (sheet === 'cake' ? 5 : 9)) % c.frames.length];
    this.paint.blit(s, frame ?? 0, 0, 0, s.info.w, s.info.h, x, y);
  }
}
