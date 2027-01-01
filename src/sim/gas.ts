import type { Rng } from './rng';

/** One soft ball of gas. Many of them overlap to make a cloud. */
export interface Puff {
  /** Counts up for the whole run, so a puff keeps its identity as others expire. */
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  life: number;
  /** Index of the hero color. */
  color: number;
  /** Player slot that made it. */
  owner: number;
  /** Damage multiplier. */
  bite: number;
}

export const GAS = {
  maxPuffs: 96,
  drag: 0.955,
  rise: -0.006,
  life: { min: 95, max: 170 },
  radius: { min: 15, max: 25 },
  growth: 0.075,
} as const;

/** Clouds as plain data. The renderer reads `puffs`, the fog reads `strength`. */
export class GasField {
  readonly puffs: Puff[] = [];
  made = 0;
  /** Going over old steps again: no new clouds. */
  still = false;

  constructor(private readonly rng: Rng) {}

  emit(x: number, y: number, vx: number, vy: number, color: number, size = 1, owner = 0, bite = 1): void {
    if (this.still) return;
    if (this.puffs.length >= GAS.maxPuffs) this.puffs.shift();
    const { radius, life } = GAS;
    this.puffs.push({
      id: this.made++ & 0xffff,
      x: x + (this.rng.next() - 0.5) * 8,
      y: y + (this.rng.next() - 0.5) * 8,
      vx: vx + (this.rng.next() - 0.5) * 0.5,
      vy: vy + (this.rng.next() - 0.5) * 0.4,
      radius: (radius.min + this.rng.next() * (radius.max - radius.min)) * size,
      age: 0,
      life: this.rng.int(life.min, life.max),
      color,
      owner,
      bite,
    });
  }

  step(floor = Infinity): void {
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      if (!p) continue;
      p.age++;
      if (p.age >= p.life) {
        this.puffs.splice(i, 1);
        continue;
      }
      p.vx *= GAS.drag;
      p.vy = p.vy * GAS.drag + GAS.rise;
      p.x += p.vx;
      p.y += p.vy;
      // gas rolls along the ground instead of sinking into it
      if (p.y > floor - p.radius * 0.45 && p.vy > 0) {
        p.y = floor - p.radius * 0.45;
        p.vx += Math.sign(p.vx || 1) * p.vy * 0.5;
        p.vy = 0;
      }
      p.radius += GAS.growth;
    }
  }
}

/** How dense a puff is right now, 0 to 1: a fast bloom, then a long fade. */
export function strength(p: Puff): number {
  const t = p.age / p.life;
  return Math.min(1, p.age / 7) * (1 - t * t);
}
