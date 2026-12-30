import type { Painter } from './painter';
import type { GameView } from '../render/gameView';
import type { SimEvent } from '../sim/state';
import type { World } from '../sim/world';

interface Flying {
  x: number;
  y: number;
  t: number;
}

const FLY = 34;
const BIG = 58;
const SLAM = 26;
const WIDE = 40;

/** The bowls that are lives, big, at the top. Swirls fly into the empty one, and a lost one breaks where everybody can see it. */
export class BowlShow {
  private flying: Flying[] = [];
  private shown = 0;
  private bump = 0;
  private lost = 0;
  private slam = 0;

  constructor(
    private readonly paint: Painter,
    private readonly view: GameView,
  ) {}

  clear(): void {
    this.flying = [];
    this.lost = this.slam = this.bump = 0;
  }

  on(e: SimEvent): void {
    if (e.type === 'swirl') this.flying.push({ x: e.x - this.view.camera.x, y: e.y - this.view.camera.lift, t: 0 });
    else if (e.type === 'bowl' && e.n < 0) this.lost = BIG;
    else if (e.type === 'bowl' && e.n > 0) this.slam = SLAM;
  }

  step(w: World): void {
    if (this.lost) this.lost--;
    if (this.slam) this.slam--;
    if (this.bump) this.bump--;
    this.flying = this.flying.filter((f) => {
      if (++f.t < FLY) return true;
      this.bump = 6;
      return false;
    });
    this.shown = Math.max(0, w.run.swirls - this.flying.length);
  }

  /** `right` is the free edge of the screen, `y` the top of the row. */
  draw(w: World, right: number, y: number, middle: number): void {
    const { bowls, swirls } = w.run;
    const sheet = this.view.sheets.bigbowl;
    if (!sheet) return;
    const { w: fw, h: fh, clips } = sheet.info;
    const put = (clip: string, n: number, x: number, top: number, scale = 1) => {
      const c = clips[clip];
      this.paint.blit(sheet, c?.frames[n % c.frames.length] ?? 0, 0, 0, fw, fh, x, top, scale);
    };
    const gap = bowls > 6 ? 21 : bowls > 4 ? 26 : 33;
    const time = w.run.tick;
    // the empty one, filling up
    const need = w.tune.bowls.swirls;
    const level = Math.min(4, Math.floor((this.shown / need) * 5));
    const ex = right - WIDE;
    put(`fill${this.shown || swirls ? level : 0}`, 0, ex, y - (this.bump > 3 ? 2 : 0));
    this.paint.bar(ex + 5, y + 34, 30, 4, this.shown / need, '#ff8fc0', '#c2305a');
    for (let i = 0; i < bowls; i++) {
      const fresh = i === bowls - 1 && this.slam > 0;
      const u = this.slam / SLAM;
      const x = ex - 6 - (i + 1) * gap;
      if (fresh && u > 0.3) put('fill5', 0, x - fw * u, y - 8 - fh * u * 0.4, 1 + Math.ceil(u * 2));
      else put('fill5', Math.floor(time / 9 + i), x, y + (fresh ? 2 : 0));
    }
    for (const f of this.flying) {
      const u = (f.t / FLY) ** 2;
      const swirl = this.view.sheets.swirl;
      const x = f.x + (ex + 20 - f.x) * u;
      const at = f.y + (y + 14 - f.y) * u - Math.sin(u * Math.PI) * 26;
      if (swirl) this.paint.blit(swirl, Math.floor(f.t / 3) % 8, 0, 0, swirl.info.w, swirl.info.h, x - 13, at - 13);
    }
    if (!this.lost) return;
    // it holds for a moment, then it is in pieces
    const t = BIG - this.lost;
    const shake = t < 14 ? (t % 4 < 2 ? 3 : -3) : 0;
    const clip = t < 14 ? ['fill5', 0] : ['crack', Math.min(3, Math.floor((t - 14) / 6))];
    if (t > 40 && t % 4 < 2) return;
    put(String(clip[0]), Number(clip[1]), middle - (fw * 3) / 2 + shake, 62 + Math.max(0, t - 30) * 1.4, 3);
  }
}
