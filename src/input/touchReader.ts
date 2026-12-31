import { BTN } from '../sim/input';

export interface Finger {
  id: number;
  x: number;
  y: number;
}

export interface Pad {
  bit: number;
  x: number;
  y: number;
  r: number;
}

export interface TouchLayout {
  /** The half of the screen the stick lives in. */
  stickFrom: number;
  stickTo: number;
  pads: readonly Pad[];
  /** Small targets that win over the stick, such as your own portrait. No generous edge. */
  spots?: readonly Pad[];
}

export const STICK = { dead: 9, reach: 30, followX: 24, up: 15 } as const;

/**
 * Turns the full list of fingers into buttons. It is given every finger on the glass each time, so a lost "touch end"
 * can never leave a button held down.
 */
export class TouchReader {
  layout: TouchLayout = { stickFrom: 0, stickTo: 0, pads: [] };
  stick: { id: number; x0: number; y0: number; x: number; y: number } | null = null;
  bits = 0;
  private readonly buttons = new Set<number>();
  private readonly spots = new Map<number, number>();
  /** Fingers that count again once they have been lifted. */
  private readonly idle = new Set<number>();

  update(fingers: readonly Finger[]): number {
    const here = new Map(fingers.map((f) => [f.id, f]));
    if (this.stick && !here.has(this.stick.id)) this.stick = null;
    for (const id of this.buttons) if (!here.has(id)) this.buttons.delete(id);
    for (const id of this.spots.keys()) if (!here.has(id)) this.spots.delete(id);
    for (const id of this.idle) if (!here.has(id)) this.idle.delete(id);
    let bits = 0;
    for (const f of fingers) {
      if (this.stick?.id === f.id || this.idle.has(f.id)) continue;
      if (!this.buttons.has(f.id)) {
        const onSide = f.x >= this.layout.stickFrom && f.x < this.layout.stickTo;
        const spot = this.layout.spots?.find((p) => Math.hypot(f.x - p.x, f.y - p.y) < p.r);
        if (spot) this.spots.set(f.id, spot.bit);
        else if (onSide && !this.stick) {
          this.stick = { id: f.id, x0: f.x, y0: f.y, x: f.x, y: f.y };
          continue;
        }
        this.buttons.add(f.id);
      }
      bits |= this.spots.get(f.id) ?? this.padAt(f);
    }
    if (this.stick) bits |= this.steer(here.get(this.stick.id) as Finger);
    this.bits = bits;
    return bits;
  }

  /** The buttons move: whoever rests on one of them has to press again. */
  rest(): void {
    for (const id of this.buttons) this.idle.add(id);
    this.bits = 0;
  }

  clear(): void {
    this.idle.clear();
    this.stick = null;
    this.buttons.clear();
    this.spots.clear();
    this.bits = 0;
  }

  /** The closest button, with a generous edge, so a thumb can slide from one to the next. */
  private padAt(f: Finger): number {
    let best = 0;
    let near = Infinity;
    for (const p of this.layout.pads) {
      const d = Math.hypot(f.x - p.x, f.y - p.y) / p.r;
      if (d < 1.55 && d < near) [best, near] = [p.bit, d];
    }
    return best;
  }

  /** The middle of the stick trails the thumb, so turning around is always a short move. */
  private steer(f: Finger): number {
    const s = this.stick;
    if (!s) return 0;
    s.x = f.x;
    s.y = f.y;
    s.x0 = Math.max(f.x - STICK.followX, Math.min(f.x + STICK.followX, s.x0));
    s.y0 = Math.max(f.y - STICK.reach, Math.min(f.y + STICK.reach, s.y0));
    const [dx, dy] = [s.x - s.x0, s.y - s.y0];
    let bits = 0;
    if (Math.abs(dx) > STICK.dead && Math.abs(dx) > Math.abs(dy) * 0.4) bits |= dx < 0 ? BTN.left : BTN.right;
    if (Math.abs(dy) > STICK.up && Math.abs(dy) > Math.abs(dx) * 0.75) bits |= dy < 0 ? BTN.up : BTN.down;
    return bits;
  }
}
