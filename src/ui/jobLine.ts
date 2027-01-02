import { folded } from './moonTalk';
import type { World } from '../sim/world';
import { jobOf, type Job, type Spot } from './job';
import { covers, VEIL, type Screen } from './clear';
import type { Desk } from './desk';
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

  /** In the first free row from `y` on, or exactly there if it is `low`. Gives back the first free row below. */
  draw(
    at: { desk: Desk; g: CanvasRenderingContext2D; w: World; screen: Screen },
    mids: readonly number[],
    y: number,
    low = false,
    limit = Infinity,
  ): number {
    const { job } = this;
    const { desk, g, w, screen } = at;
    if (!job) return y;
    const count = job.all ? ` ${Math.min(job.done ?? 0, job.all)}/${job.all}` : '';
    // between two thumbs, or next to the cards, there may only be room for half of it, so it takes a second row
    const rows = folded(job.text + count, Math.min(limit, desk.width - 24) - 14);
    const wide = Math.max(...rows.map((r) => textWidth(r, 1))) + 14;
    const high = 4 + rows.length * 11;
    const box = low
      ? desk.ask('job', { x: Math.round((mids[0] ?? 240) - wide / 2), y: y - (rows.length - 1) * 11, w: wide, h: high })
      : desk.row('job', wide, high, mids, y, 130);
    if (!box) return y;
    if (!low && covers(w, screen, box)) g.globalAlpha = VEIL;
    const hot = this.fresh > 0 && this.fresh % 10 < 6;
    g.fillStyle = hot ? '#ffd34d' : '#120a20';
    g.fillRect(box.x, box.y, wide, high);
    g.fillStyle = '#2c1e4a';
    g.fillRect(box.x + 1, box.y + 1, wide - 2, high - 2);
    if (rows.length > 1)
      rows.forEach((r, n) => drawText(g, r, box.x + wide / 2, box.y + 3 + n * 11, hot ? '#ffd34d' : '#fff6d8', 1, 'center'));
    else {
      drawText(g, job.text, box.x + 7, box.y + 3, hot ? '#ffd34d' : '#fff6d8', 1);
      if (count) drawText(g, count.trim(), box.x + wide - 7, box.y + 3, '#ffd34d', 1, 'right');
    }
    g.globalAlpha = 1;
    return low ? y : box.y + high + 2;
  }

  /** Where the next one is. Last of all, because an arrow finds another spot more easily than words do. */
  arrows(desk: Desk, g: CanvasRenderingContext2D, w: World, cx: number, cy: number): void {
    const goals = this.job?.goals ?? [];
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
      if (foot - 34 < 48) point(desk, g, x > 70 ? x - 44 + hop : x + 44 - hop, foot, x > 70 ? 1 : -1, 0, 7);
      else point(desk, g, x, y + hop, 0, 1, 6);
    }
    if (seen || !me || !goals.length) return;
    const goal = [...goals].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] as Spot;
    const beat = Math.floor(w.run.tick / 8) % 3;
    const off = goal.x > cx + width - 10 ? 1 : goal.x < cx + 10 ? -1 : 0;
    if (off) return point(desk, g, off > 0 ? width - 26 + beat * 2 : 26 - beat * 2, Math.max(84, Math.min(200, goal.y - cy)), off, 0);
    const down = goal.y > cy + 262;
    point(desk, g, Math.max(20, Math.min(width - 20, goal.x - cx)), down ? 246 + beat * 2 : 84 - beat * 2, 0, down ? 1 : -1);
  }
}

/** A fat gold arrow with a dark edge. */
function point(desk: Desk, g: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, big = 11): void {
  // it hops a little, and its place does not
  const r = big + 4;
  const spot = desk.near('arrow', { x: Math.round(x - r), y: Math.round(y - r), w: r * 2, h: r * 2 }, big > 8 ? 90 : 0);
  if (!spot) return;
  y = spot.y + r;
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
