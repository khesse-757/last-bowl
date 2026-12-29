import type { World } from '../sim/world';

/** Placeholder until the real one lands. Stands still. */
export class Bot {
  constructor(
    readonly seat: number,
    readonly seed: number,
  ) {}

  think(_w: World): number {
    return 0;
  }
}
