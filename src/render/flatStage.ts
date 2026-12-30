import type { Easel, Look, Sheet } from './sheet';

const painted = new Map<string, HTMLCanvasElement>();

/** The whole sheet as one colored shadow, for rims and flashes. Made once per color. */
function shadowOf(sheet: Sheet, color: number): HTMLCanvasElement | undefined {
  const from = sheet.shape[0]?.source;
  if (!from) return undefined;
  const key = `${from.uid} ${color}`;
  let c = painted.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  [c.width, c.height] = [from.pixelWidth, from.pixelHeight];
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.drawImage(from.resource as CanvasImageSource, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  g.fillRect(0, 0, c.width, c.height);
  painted.set(key, c);
  return c;
}

const RIM = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const; // prettier-ignore

/** Draws the same cast as the game does, on a plain canvas, for the moving pictures in the menus. */
export class FlatStage implements Easel {
  constructor(private readonly g: CanvasRenderingContext2D) {}

  draw(look: Look): void {
    const { sheet, rim, flash } = look;
    const t = sheet.color[look.frame];
    if (!t) return;
    if (rim !== undefined) for (const [dx, dy] of RIM) this.blit(shadowOf(sheet, rim), look, dx, dy);
    this.blit(flash ? shadowOf(sheet, 0xffffff) : (t.source.resource as CanvasImageSource), look, 0, 0);
  }

  private blit(image: CanvasImageSource | undefined, look: Look, dx: number, dy: number): void {
    const { info, color } = look.sheet;
    const f = color[look.frame]?.frame;
    if (!image || !f) return;
    const { g } = this;
    g.save();
    g.globalAlpha = look.alpha ?? 1;
    g.translate(Math.round(look.x) + dx, Math.round(look.y) + dy);
    if (look.face === -1) g.scale(-1, 1);
    g.drawImage(image, f.x, f.y, info.w, info.h, -info.footX, -info.footY, info.w, info.h);
    g.restore();
  }
}
