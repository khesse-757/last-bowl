import { Graphics } from 'pixi.js';

/** Flat shapes on the pixel grid. Everything new in a rough scene is drawn with this. Positions are world pixels. */
export class Flat {
  readonly view = new Graphics();
  private cx = 0;
  private cy = 0;

  begin(cx: number, cy: number): void {
    this.view.clear();
    this.cx = cx;
    this.cy = cy;
  }

  /** A box from its top left corner. */
  box(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    if (w <= 0 || h <= 0) return;
    this.view.rect(Math.round(x - this.cx), Math.round(y - this.cy), Math.round(w), Math.round(h)).fill({ color, alpha });
  }

  /** A box with a lighter top edge and a darker foot, so it reads as something solid. */
  block(x: number, y: number, w: number, h: number, color: number, top: number, foot = 0x120a20, alpha = 1): void {
    this.box(x - 1, y - 1, w + 2, h + 2, foot, alpha);
    this.box(x, y, w, h, color, alpha);
    this.box(x, y, w, Math.min(3, h), top, alpha);
  }

  disc(x: number, y: number, r: number, color: number, alpha = 1): void {
    for (let row = -Math.round(r); row <= r; row++) {
      const half = Math.sqrt(Math.max(0, r * r - row * row));
      this.box(x - half, y + row, half * 2 + 1, 1, color, alpha);
    }
  }

  ring(x: number, y: number, r: number, color: number, alpha = 1, share = 1): void {
    const n = Math.max(8, Math.round(r * 4));
    for (let i = 0; i < n * share; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      this.box(x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 1, color, alpha);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, size: number, color: number, alpha = 1): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / Math.max(1, size * 0.7)));
    for (let i = 0; i <= n; i++)
      this.box(x0 + ((x1 - x0) * i) / n - size / 2, y0 + ((y1 - y0) * i) / n - size / 2, size, size, color, alpha);
  }

  /** Lightning: a crooked line that is different every time `seed` changes. */
  bolt(x0: number, y0: number, x1: number, y1: number, size: number, seed: number, wild = 9): void {
    const parts = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 18));
    const at = (i: number): [number, number] => {
      const u = i / parts;
      const off = i && i < parts ? Math.sin(seed * 12.9 + i * 78.2) * wild : 0;
      return [
        x0 + (x1 - x0) * u + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? off : 0),
        y0 + (y1 - y0) * u + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : off),
      ];
    };
    for (const [w, color] of [
      [size + 4, 0xff7a2f],
      [size + 1, 0xffe27a],
      [Math.max(1, size - 2), 0xffffff],
    ] as const)
      for (let i = 0; i < parts; i++) this.line(...at(i), ...at(i + 1), w, color);
  }
}
