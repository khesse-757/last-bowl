import { strength, type Puff } from './gas';

export const FOG = {
  cell: 8,
  /** How much of a hole closes each step. A full hole lasts about nine seconds. */
  creep: 0.0019,
  /** How hard one puff pushes, per step. */
  push: 0.11,
} as const;

/** Holes punched in the stink. 0 is thick fog, 1 is clean air. Wraps sideways with the street. */
export class FogHoles {
  readonly cols: number;
  readonly rows: number;
  readonly clear: Float32Array;

  constructor(width: number, height: number) {
    this.cols = Math.ceil(width / FOG.cell);
    this.rows = Math.ceil(height / FOG.cell);
    this.clear = new Float32Array(this.cols * this.rows);
  }

  punch(x: number, y: number, radius: number, power: number): void {
    const { cell } = FOG;
    const y0 = Math.max(0, Math.floor((y - radius) / cell));
    const y1 = Math.min(this.rows - 1, Math.floor((y + radius) / cell));
    const x0 = Math.floor((x - radius) / cell);
    const x1 = Math.floor((x + radius) / cell);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const d = Math.hypot((cx + 0.5) * cell - x, (cy + 0.5) * cell - y) / radius;
        if (d >= 1) continue;
        const i = cy * this.cols + (((cx % this.cols) + this.cols) % this.cols);
        this.clear[i] = Math.min(1, (this.clear[i] ?? 0) + power * (1 - d * d));
      }
    }
  }

  /** Clean air at a point, 0 to 1. */
  at(x: number, y: number): number {
    const cx = ((Math.floor(x / FOG.cell) % this.cols) + this.cols) % this.cols;
    return this.clear[Math.floor(y / FOG.cell) * this.cols + cx] ?? 0;
  }

  step(puffs: readonly Puff[]): void {
    const { clear } = this;
    for (let i = 0; i < clear.length; i++) if (clear[i]) clear[i] = Math.max(0, (clear[i] as number) - FOG.creep);
    for (const p of puffs) this.punch(p.x, p.y, p.radius * 1.7, FOG.push * strength(p));
  }
}
