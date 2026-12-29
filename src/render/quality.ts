export type Tier = 0 | 1 | 2;
export const TIERS = ['low', 'medium', 'high'] as const;

/** Watches real frame times. Starts at medium, drops after two slow seconds, climbs only after a calm stretch. */
export class AutoQuality {
  tier: Tier = 1;
  fps = 60;
  /** Slowest one frame in twenty, in milliseconds. */
  worst = 16.7;
  private frames: number[] = [];
  private calm = 0;
  private slow = 0;
  /** A tier that proved too slow is not tried again. */
  private ceiling: Tier = 2;

  /** Feed one frame. Returns true once per second, when the numbers are fresh. */
  frame(ms: number): boolean {
    this.frames.push(ms);
    const total = this.frames.reduce((a, b) => a + b, 0);
    if (total < 1000) return false;
    const sorted = [...this.frames].sort((a, b) => a - b);
    this.fps = (this.frames.length * 1000) / total;
    this.worst = sorted[Math.floor(sorted.length * 0.95)] ?? ms;
    this.frames = [];
    this.adjust();
    return true;
  }

  private adjust(): void {
    // one bad second is a hiccup, two in a row is a slow device
    this.slow = this.fps < 54 ? this.slow + 1 : 0;
    if (this.slow >= 2 && this.tier > 0) {
      this.slow = 0;
      this.tier = (this.tier - 1) as Tier;
      this.ceiling = this.tier;
      this.calm = 0;
    } else if (this.fps > 57 && ++this.calm >= 4 && this.tier < this.ceiling) {
      this.tier = (this.tier + 1) as Tier;
      this.calm = 0;
    }
  }
}
