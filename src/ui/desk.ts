import type { Box } from './clear';
import { textWidth } from './text';

/** Something that has its place on the screen right now. */
export interface Piece extends Box {
  id: string;
}

export const meets = (a: Box, b: Box, gap = 0): boolean =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/** The box of a line of words, dark edge included. `x` is its middle. */
export const wordBox = (text: string, x: number, y: number, scale = 1): Box => {
  const w = textWidth(text, scale) + 2;
  return { x: Math.round(x - w / 2), y: y - 1, w, h: 8 * scale + 3 };
};

/**
 * One desk for everything that is drawn over the game. Whoever wants to show something asks for a place first, the important ones
 * before the others. Nobody ever gets a place that is taken.
 */
export class Desk {
  pieces: Piece[] = [];
  width = 480;
  height = 270;

  /** `taken` is what the page itself puts over the picture: the pause button, and the buttons under a thumb. */
  begin(width: number, height: number, taken: readonly Piece[]): void {
    Object.assign(this, { width, height, pieces: [...taken] });
  }

  free(box: Box, gap = 1): boolean {
    return (
      box.x >= 0 &&
      box.x + box.w <= this.width &&
      box.y >= 0 &&
      box.y + box.h <= this.height &&
      !this.pieces.some((p) => meets(p, box, gap))
    );
  }

  /** It is here, whatever anybody says. Only for what never moves. */
  put(id: string, box: Box): Box {
    this.pieces.push({ id, x: box.x, y: box.y, w: box.w, h: box.h });
    return box;
  }

  /** Exactly here, if nobody is there. */
  ask(id: string, box: Box): Box | null {
    return this.free(box) ? this.put(id, box) : null;
  }

  /** In the middle of the screen, or of what is free of it, in the first row from `from` on that has room. */
  row(id: string, w: number, h: number, mids: readonly number[], from: number, to = this.height): Box | null {
    for (let y = from; y + h <= to; y += 2)
      for (const mid of mids) {
        const box = { x: Math.round(mid - w / 2), y, w, h };
        if (this.free(box)) return this.put(id, box);
      }
    return null;
  }

  /** Something that belongs to a spot in the world: as close to it as there is room, above it first. Null if there is none. */
  near(id: string, box: Box, reach = 44): Box | null {
    const x = Math.round(Math.max(1, Math.min(this.width - box.w - 1, box.x)));
    for (let d = 0; d <= reach; d += 2)
      for (const way of d ? [-d, d] : [0]) {
        const at = { x, y: Math.round(box.y) + way, w: box.w, h: box.h };
        if (this.free(at)) return this.put(id, at);
      }
    return null;
  }

  /** A line of words near a spot. Gives back where to write it, as its middle and its top. */
  words(id: string, text: string, x: number, y: number, scale = 1, reach = 44): { x: number; y: number } | null {
    const at = this.near(id, wordBox(text, x, y, scale), reach);
    return at && { x: at.x + at.w / 2, y: at.y + 1 };
  }
}
