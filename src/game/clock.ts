import type { World } from '../sim/world';
import { PHASE } from '../sim/state';
import { SCENE_ROOMS } from '../sim/scenes/rooms';
import { loadSave, storeTimes, storeRun } from './settings';

/** Steps per level, level 1 first. */
export type Laps = number[];
const LEVELS = SCENE_ROOMS.length;
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1e8 ? Math.floor(v) : 0);
export const readLaps = (v: unknown, size = LEVELS): Laps => Array.from({ length: size }, (_, i) => count(Array.isArray(v) ? v[i] : 0));

/** 1:02.4, and hours only for the very patient. */
export function timeText(steps: number, tenths = false): string {
  const all = Math.floor(steps / 6) / 10;
  const [h, m, s] = [Math.floor(all / 3600), Math.floor(all / 60) % 60, all % 60];
  const sec = tenths ? s.toFixed(1).padStart(4, '0') : String(Math.floor(s)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** What a results screen says about time. It goes over the wire as it is. */
export interface Times {
  /** Level, its steps, and whether that is a record on the device that shows it. */
  laps: [level: number, steps: number][];
  /** The whole story so far, if it was played from the first level on. */
  total: number;
  /** True when the last level is in it. */
  whole: boolean;
  crew: number;
}

/** Counts while somebody plays. Pictures, menus, pauses and the way from one level to the next are free. Falling and trying again are not. */
export class Clock {
  laps: Laps = readLaps(null);
  /** From level 1, without skipping any. */
  run = false;

  /** Somebody began in the middle of this level, so its time says nothing. 0 for none. */
  private torn = 0;

  /** `telling`: the story goes on from where it was left. `middle`: not from the start of that level. */
  begin(level: number, telling: boolean, middle = false): void {
    const saved = loadSave().run;
    this.torn = middle ? level : 0;
    this.run = !middle && (level === 1 || (telling && !!saved));
    this.laps = level > 1 && this.run ? readLaps(saved) : readLaps(null);
    // whoever starts in the middle has no total
    if (this.laps.slice(0, level - 1).some((n) => !n)) this.run = false;
    this.enter(level);
  }
  enter(level: number): void {
    for (let n = level; n <= LEVELS; n++) this.laps[n - 1] = 0;
  }
  step(w: World): void {
    const level = w.room.scene ?? 0;
    if (level < 1 || level > LEVELS || w.run.phase === PHASE.done || w.run.phase === PHASE.over) return;
    this.laps[level - 1]!++;
  }
  lap(level: number): number {
    return this.laps[level - 1] ?? 0;
  }
  get total(): number {
    return this.run ? this.laps.reduce((a, b) => a + b, 0) : 0;
  }
  /** A level is over. The story remembers it for the next evening. */
  keep(telling: boolean): void {
    if (telling) storeRun(this.run ? this.laps : undefined);
  }
  /** From one level to another, both included. */
  times(from: number, to: number, crew: number): Times {
    const laps = this.laps.map((n, i): [number, number] => [i + 1, n]).filter(([l, n]) => l >= from && l <= to && n > 0 && l !== this.torn);
    return { laps, total: this.total, whole: this.run && to === LEVELS, crew };
  }
}

/** Best times by crew size: a list of levels, and the whole story at the end of it. */
const SIZE = LEVELS + 1;
const listFor = (crew: number): Laps => readLaps(loadSave().times?.[crew], SIZE);
const bestLap = (level: number, crew: number): number => listFor(crew)[level - 1] ?? 0;

/** What the results show: every level, and the whole story if it was played from the start. Call it after `saveTimes`. */
export function clocksOf(t: Times, fresh: readonly number[]): { name: string; time: string; fresh: boolean; main?: boolean }[] {
  const one = (name: string, steps: number, at: number, best: number) => ({
    name: fresh.includes(at) || !best ? name : `${name}, best ${timeText(best)}`,
    time: timeText(steps, true),
    fresh: fresh.includes(at),
  });
  const laps = t.laps.map(([l, n]) => one(SCENE_ROOMS[l - 1]?.title ?? '', n, l, bestLap(l, t.crew)));
  if (!t.total) return laps;
  return [
    ...laps,
    { ...one(t.whole ? 'Whole story' : 'Total so far', t.total, t.whole ? 0 : -1, t.whole ? bestLap(LEVELS + 1, t.crew) : 0), main: true },
  ];
}

/** Keeps what was faster than ever. Returns the levels, and 0 for the whole story. */
export function saveTimes(t: Times): number[] {
  const list = listFor(t.crew);
  const fresh: number[] = [];
  const beats = (at: number, n: number) => n > 0 && (!list[at] || n < list[at]);
  for (const [level, n] of t.laps) {
    if (!beats(level - 1, n)) continue;
    fresh.push(level);
    list[level - 1] = n;
  }
  if (t.whole && beats(LEVELS, t.total)) {
    fresh.push(0);
    list[LEVELS] = t.total;
  }
  if (fresh.length) storeTimes(t.crew, list);
  return fresh;
}
