import type { Hero } from '../sim/state';
import type { Frame } from './frame';
import { fromRow, HEROES, later, LIST_TABLES, type Row, type Table } from './shape';

/** How far behind the newest snapshot friends are shown: a tenth of a second. */
const BEHIND = 6;
const SHOTS = LIST_TABLES.findIndex((l) => l.name === 'shots');
const [X, Y] = [HEROES.findIndex((f) => f.key === 'x'), HEROES.findIndex((f) => f.key === 'y')];

/** What friends did a moment ago, without any gaps. */
export class Friends {
  private frames: Frame[] = [];
  /** The step that is shown. */
  at = 0;

  add(f: Frame): void {
    this.frames.push(f);
    this.frames.sort((a, b) => a.tick - b.tick);
    if (this.frames.length > 16) this.frames.shift();
    if (Math.abs(f.tick - BEHIND - this.at) > 45) this.at = f.tick - BEHIND;
  }
  clear(): void {
    this.frames = [];
    this.at = 0;
  }
  /** One step on. A little faster or slower when the snapshots come sooner or later than before. */
  step(): void {
    const newest = this.frames[this.frames.length - 1]?.tick ?? 0;
    this.at += 1 + Math.max(-0.25, Math.min(0.25, (newest - BEHIND + 1.5 - this.at) * 0.03));
  }

  private around(): [Frame, Frame] | null {
    const { frames, at } = this;
    if (!frames.length) return null;
    const next = frames.find((f) => f.tick > at) ?? frames[frames.length - 1]!;
    const now = [...frames].reverse().find((f) => f.tick <= at) ?? frames[0]!;
    return [now, next];
  }
  private between(t: Table, a: Row, b: Row | undefined, from: Frame, to: Frame, x: number, y: number): Row {
    const row = later(t, a, Math.round(Math.max(0, Math.min(8, this.at - from.tick))));
    const far = b ? Math.abs(b[x]! - a[x]!) + Math.abs(b[y]! - a[y]!) : Infinity;
    if (!b || to.tick <= from.tick || far > 8 * 120) return row;
    const u = Math.min(1, Math.max(0, (this.at - from.tick) / (to.tick - from.tick)));
    row[x] = a[x]! + (b[x]! - a[x]!) * u;
    row[y] = a[y]! + (b[y]! - a[y]!) * u;
    return row;
  }

  hero(i: number, into: Hero): Hero {
    const pair = this.around();
    const a = pair?.[0].heroes[i];
    if (!pair || !a) return into;
    return fromRow(HEROES, this.between(HEROES, a, pair[1].heroes[i] ?? undefined, ...pair, X, Y), { ...into });
  }

  /** What friends shot, as far as it has come in their time. */
  shots<T extends { owner: number }>(mine: readonly number[]): T[] {
    const pair = this.around();
    if (!pair) return [];
    const { table } = LIST_TABLES[SHOTS]!;
    const keys = table.map((f) => f.key);
    const [x, y] = [keys.indexOf('x'), keys.indexOf('y')];
    return pair[0].lists[SHOTS]!.map((a) => {
      const b = pair[1].lists[SHOTS]!.find((r) => r[0] === a[0]);
      return fromRow(table, this.between(table, a, b, ...pair, x, y), {}) as T;
    }).filter((s) => !mine.includes(s.owner));
  }
}
