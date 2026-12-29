import { HERO_SHEETS } from '../render/cast';
import type { GameView } from '../render/gameView';
import { CLOUDS } from '../render/gasView';
import type { Sheet } from '../render/sheet';
import type { Hero } from '../sim/state';

export const COLORS = CLOUDS.map((c) => `#${c.toString(16).padStart(6, '0')}`);
export const FACE = { w: 22, h: 20 };

/** Small drawing helpers for the HUD: bars, and pieces of the game's own sprites. */
export class Painter {
  constructor(
    readonly g: CanvasRenderingContext2D,
    private readonly view: GameView,
  ) {}

  bar(x: number, y: number, w: number, h: number, share: number, light: string, dark: string): void {
    const { g } = this;
    g.fillStyle = '#120a20';
    g.fillRect(x, y, w, h);
    const fill = Math.round((w - 2) * Math.max(0, Math.min(1, share)));
    g.fillStyle = light;
    g.fillRect(x + 1, y + 1, fill, h - 2);
    g.fillStyle = dark;
    g.fillRect(x + 1, y + h - 2, fill, 1);
  }

  blit(sheet: Sheet | undefined, frame: number, sx: number, sy: number, w: number, h: number, x: number, y: number, scale = 1): void {
    const t = sheet?.color[frame];
    const from = t?.source.resource as CanvasImageSource | undefined;
    if (!t || !from) return;
    this.g.imageSmoothingEnabled = false;
    this.g.drawImage(from, t.frame.x + sx, t.frame.y + sy, w, h, Math.round(x), Math.round(y), w * scale, h * scale);
  }

  face(h: Hero, x: number, y: number): void {
    const sheet = this.view.sheets[HERO_SHEETS[h.kind] ?? 'jarl'];
    if (!sheet) return;
    const { info } = sheet;
    const top = info.footY - (h.kind === 0 ? 50 : 44);
    const clip = info.clips.idle;
    this.blit(sheet, clip?.frames[0] ?? 0, info.footX - (h.kind === 0 ? 7 : 10), Math.max(0, top), FACE.w, FACE.h, x, y);
  }

  item(name: string, x: number, y: number, scale: number): void {
    const sheet = this.view.sheets.items;
    if (sheet) this.blit(sheet, sheet.info.clips[name]?.frames[0] ?? 0, 0, 0, sheet.info.w, sheet.info.h, x, y, scale);
  }
}
