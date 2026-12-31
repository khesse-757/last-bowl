import { folded } from './moonTalk';
import type { World } from '../sim/world';
import { jobOf, type Job, type Spot } from './job';
import { covers, VEIL, type Screen } from './clear';
import { drawText, textWidth } from './text';

const GLOW = 40;

/** One line at the top that says the job, with a count, and an arrow at the edge to the next one that is out of sight. */
export class JobLine {
  private was = '';
  private count = 0;
  private fresh = 0;
  private job: Job | null = null;

  clear(): void {
    this.was = '';
    this.fresh = 0;
    this.job = null;
  }

  /** Lights up when the job is new, and every time a part of it is done. */
  step(w: World): void {
    this.job = w.room.practice ? null : jobOf(w);
    const { text = '', done = 0 } = this.job ?? {};
    if (text !== this.was || done > this.count) this.fresh = GLOW;
    [this.was, this.count] = [text, done];
    if (this.fresh > 0) this.fresh--;
  }

  /** `middle` and `y` say where the line goes, the rest where the picture is. */
  draw(g: CanvasRenderingContext2D, w: World, middle: number, y: number, cx: number, cy: number, screen?: Screen, limit = Infinity): void {
    const { job } = this;
    if (!job) return;
    const count = job.all ? ` ${Math.min(job.done ?? 0, job.all)}/${job.all}` : '';
    const whole = textWidth(job.text + count, 1) + 12;
    // between two thumbs there may only be room for half of it, so it takes a second row
    const rows = whole > limit ? folded(job.text + count, limit - 12) : null;
    if (rows) return this.rows(g, w, rows, middle, y, cx, cy);
    const wide = whole;
    const x = Math.round(middle - wide / 2);
    if (screen && covers(w, screen, { x, y, w: wide, h: 14 })) g.globalAlpha = VEIL;
    const hot = this.fresh > 0 && this.fresh % 10 < 6;
    g.fillStyle = hot ? '#ffd34d' : '#120a20';
    g.fillRect(x - 1, y - 1, wide + 2, 15);
    g.fillStyle = '#2c1e4a';
    g.fillRect(x, y, wide, 13);
    drawText(g, job.text, x + 6, y + 2, hot ? '#ffd34d' : '#fff6d8', 1);
    if (count) drawText(g, count, x + wide - 6, y + 2, '#ffd34d', 1, 'right');
    g.globalAlpha = 1;
    this.arrow(g, w, job.goals ?? [], cx, cy);
  }

  private rows(g: CanvasRenderingContext2D, w: World, rows: readonly string[], middle: number, y: number, cx: number, cy: number): void {
    const wide = Math.max(...rows.map((r) => textWidth(r, 1))) + 12;
    const x = Math.round(middle - wide / 2);
    const top = y - (rows.length - 1) * 11;
    const hot = this.fresh > 0 && this.fresh % 10 < 6;
    g.fillStyle = hot ? '#ffd34d' : '#120a20';
    g.fillRect(x - 1, top - 1, wide + 2, 4 + rows.length * 11);
    g.fillStyle = '#2c1e4a';
    g.fillRect(x, top, wide, 2 + rows.length * 11);
    rows.forEach((r, n) => drawText(g, r, middle, top + 2 + n * 11, hot ? '#ffd34d' : '#fff6d8', 1, 'center'));
    this.arrow(g, w, this.job?.goals ?? [], cx, cy);
  }

  /** Only the arrows, while somebody else is speaking. */
  arrows(g: CanvasRenderingContext2D, w: World, cx: number, cy: number): void {
    if (this.job) this.arrow(g, w, this.job.goals ?? [], cx, cy);
  }

  private arrow(g: CanvasRenderingContext2D, w: World, goals: readonly Spot[], cx: number, cy: number): void {
    const { width } = g.canvas;
    const seen = goals.some((s) => s.x > cx + 10 && s.x < cx + width - 10 && s.y > cy + 10 && s.y < cy + 262);
    const me = w.heroes.find((h) => h.on);
    // on the screen: a small one that hops above it, so nobody has to guess what is meant
    for (const s of goals) {
      const [x, foot] = [s.x - cx, s.y - cy];
      const y = Math.max(48, foot - 34);
      const hop = (Math.floor(w.run.tick / 8) % 3) * 2;
      if (x < 10 || x > width - 10 || foot < 10 || y >= 240) continue;
      // no room above it: from the side, so the arrow never sits on its face
      if (foot - 34 < 48) point(g, x > 70 ? x - 44 + hop : x + 44 - hop, foot, x > 70 ? 1 : -1, 0, 7);
      else point(g, x, y + hop, 0, 1, 6);
    }
    if (seen || !me || !goals.length) return;
    const goal = [...goals].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] as Spot;
    const beat = Math.floor(w.run.tick / 8) % 3;
    const off = goal.x > cx + width - 10 ? 1 : goal.x < cx + 10 ? -1 : 0;
    if (off) return point(g, off > 0 ? width - 26 + beat * 2 : 26 - beat * 2, Math.max(84, Math.min(200, goal.y - cy)), off, 0);
    const down = goal.y > cy + 262;
    point(g, Math.max(20, Math.min(width - 20, goal.x - cx)), down ? 246 + beat * 2 : 84 - beat * 2, 0, down ? 1 : -1);
  }
}

/** A fat gold arrow with a dark edge. */
function point(g: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, big = 11): void {
  const at = (along: number, across: number, size: number) => {
    const [px, py] = dx ? [x + dx * along, y + across] : [x + across, y + dy * along];
    g.fillRect(Math.round(px - size / 2), Math.round(py - size / 2), size, size);
  };
  const shape = (size: number) => {
    for (let i = 0; i <= big; i++) for (let k = -i; k <= i; k++) at(big - i, k, size);
    for (let i = 0; i <= big - 2; i++) for (let k = -Math.floor(big / 2.6); k <= big / 2.6; k++) at(-1 - i, k, size);
  };
  g.fillStyle = '#120a20';
  shape(big > 8 ? 5 : 3);
  g.fillStyle = '#ffd34d';
  shape(1);
}
