/** Something the game says in the middle of the screen. */
export interface Says {
  text: string;
  small: string;
  /** Steps it stays. */
  t: number;
  color: string;
  /** Nobody flying past makes it fade. */
  solid: boolean;
  scale: number;
  /** Who goes first, see `RANK`. */
  rank: number;
  /** Where it stands, so it does not jump around while somebody moves behind it. */
  y?: number;
}

/** What is more important than what. */
export const RANK = { chat: 0, hint: 1, title: 2, moment: 3, now: 4 } as const;

/** What was cut off comes back if there is this much of it left. What waits longer than `STALE` is old news. */
const WORTH = 40;
const STALE = 200;
const MOST = 3;

/** One thing at a time. The more important one goes first, and the others wait for their turn. */
export class Queue {
  now: Says | null = null;
  private waits: (Says & { old: number })[] = [];

  clear(): void {
    this.now = null;
    this.waits = [];
  }

  say(s: Says): void {
    if (this.now?.text === s.text && this.now.small === s.small) return void (this.now.t = Math.max(this.now.t, s.t));
    if (this.waits.some((o) => o.text === s.text && o.small === s.small)) return;
    if (!this.now) return void (this.now = s);
    // the same kind of news: the newer one counts. Two that matter wait for each other
    const over = s.rank > this.now.rank || (s.rank === this.now.rank && s.rank < RANK.moment);
    if (over) {
      if (s.rank > this.now.rank && this.now.t > WORTH) this.wait(this.now);
      this.now = s;
    } else this.wait(s);
  }

  private wait(s: Says): void {
    this.waits.push({ ...s, old: 0, y: undefined });
    this.waits.sort((a, b) => b.rank - a.rank);
    this.waits.length = Math.min(this.waits.length, MOST);
  }

  /** `held`: something else has the middle of the screen, so nobody's time runs. */
  step(held = false): void {
    for (const o of this.waits) o.old++;
    this.waits = this.waits.filter((o) => o.old < STALE);
    if (held) return;
    if (this.now && --this.now.t <= 0) this.now = null;
    this.now ??= this.waits.shift() ?? null;
  }
}
