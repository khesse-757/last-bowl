/** Small seeded random generator (mulberry32). Same seed, same run, on every device. */
export class Rng {
  /** Public so a snapshot can carry it. */
  state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** A float from 0 up to, not including, 1. */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** A whole number from min to max, both included. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** A float between min and max. */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}
