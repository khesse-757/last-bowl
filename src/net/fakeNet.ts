import { Rng } from '../sim/rng';
import type { Line, Weather } from './line';

class End implements Line {
  other!: End;
  open = true;
  /** When the last sure message arrives there. Nothing sure overtakes it. */
  private last = 0;
  constructor(private readonly net: FakeNet) {}
  onFast: Line['onFast'] = () => undefined;
  onSure: Line['onSure'] = () => undefined;
  onGone: Line['onGone'] = () => undefined;

  fast(bytes: Uint8Array): void {
    if (!this.open) return;
    const wait = this.net.trip();
    // a copy: whoever sends may use his bytes again
    const copy = bytes.slice();
    if (wait !== null) this.net.at(wait, () => this.other.open && this.other.onFast(copy));
  }
  sure(text: string): void {
    if (!this.open) return;
    // lost means again, one way there and back later. While nothing gets through at all it waits for the end of that
    const dead = Math.max(0, this.net.deadUntil - this.net.now);
    let tries = 0;
    while (this.net.lost()) tries++;
    const wait = dead + this.net.way();
    this.last = Math.max(this.last, this.net.now + wait + tries * this.net.weather.delay * 2);
    this.net.at(this.last - this.net.now, () => this.other.open && this.other.onSure(text));
  }
  close(): void {
    if (!this.open) return;
    this.open = false;
    this.net.at(this.net.weather.delay, () => {
      if (!this.other.open) return;
      this.other.open = false;
      this.other.onGone();
    });
  }
}

/** A network in a box with a clock of its own. The same seed loses the same messages. */
export class FakeNet {
  now = 0;
  /** Until then nothing gets through at all. */
  deadUntil = 0;
  private readonly rng: Rng;
  private count = 0;
  private queue: { at: number; n: number; run: () => unknown }[] = [];

  constructor(
    seed: number,
    public weather: Weather,
  ) {
    this.rng = new Rng(seed);
  }

  line(): [Line, Line] {
    const [a, b] = [new End(this), new End(this)];
    a.other = b;
    b.other = a;
    return [a, b];
  }

  /** How long a message takes, or null when it is lost. */
  trip(): number | null {
    if (this.lost()) return null;
    if (this.now < this.deadUntil) return null;
    return this.way();
  }
  lost(): boolean {
    return this.rng.next() < this.weather.loss;
  }
  way(): number {
    return this.weather.delay + this.rng.next() * this.weather.jitter;
  }

  at(wait: number, run: () => unknown): void {
    this.queue.push({ at: this.now + wait, n: this.count++, run });
  }

  pass(ms: number): void {
    this.now += ms;
    const due = this.queue.filter((q) => q.at <= this.now).sort((a, b) => a.at - b.at || a.n - b.n);
    this.queue = this.queue.filter((q) => q.at > this.now);
    for (const q of due) q.run();
  }
}
