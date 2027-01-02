import type { Guide } from '../input/layouts';
import type { Sheet } from '../render/sheet';
import { el } from './dom';
import { DemoShow, runShows, type Show } from './demo';
import { HOW } from './howPages';
import { keycaps } from './keycaps';
import { pageScreen } from './page';
import { drawText } from './text';

/** The least a picture has to show, in pixels of the game. */
const LEAST = { w: 84, h: 62 } as const;

/** Two pictures that show the corner of the screen instead of a fight. */
class ScreenShow implements Show {
  private t = 0;
  private readonly g: CanvasRenderingContext2D;
  constructor(
    canvas: HTMLCanvasElement,
    private readonly sheets: Readonly<Record<string, Sheet>>,
    private readonly what: 'lives' | 'cakes',
  ) {
    this.g = canvas.getContext('2d') as CanvasRenderingContext2D;
  }
  step(): void {
    this.t++;
  }
  private blit(name: string, clip: string, n: number, x: number, y: number): void {
    const sheet = this.sheets[name];
    const frames = sheet?.info.clips[clip]?.frames ?? [0];
    const t = sheet?.color[frames[n % frames.length] ?? 0];
    const image = t?.source.resource as CanvasImageSource | undefined;
    if (sheet && t && image) this.g.drawImage(image, t.frame.x, t.frame.y, sheet.info.w, sheet.info.h, x, y, sheet.info.w, sheet.info.h);
  }
  draw(): void {
    const { g } = this;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#2c2050';
    const { width, height } = g.canvas;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillRect(0, 0, width, height);
    g.translate(Math.round((width - LEAST.w) / 2), Math.round((height - LEAST.h) / 2));
    const t = this.t % 200;
    const steam = Math.floor(t / 8);
    if (this.what === 'lives') {
      const lost = t > 90;
      const shake = t > 70 && t <= 90 ? (t % 4 < 2 ? 2 : -2) : 0;
      if (t > 90 && t < 122) this.blit('bigbowl', 'crack', Math.min(3, Math.floor((t - 90) / 8)), 0, 6 + (t - 90) / 3);
      else this.blit('bigbowl', 'full', steam, shake, 6);
      drawText(g, lost ? 'x2' : 'x3', 48 + shake, 22, t > 70 && t < 130 ? '#ff5f6b' : '#ffffff', 3);
      return;
    }
    const n = t < 100 ? 37 + Math.min(3, Math.floor(t / 28)) : 0;
    const won = t >= 100;
    if (!won) {
      this.blit('cake', 'hop', Math.floor(t / 5), 30, 4);
      drawText(g, `${n}/40`, 14, 36, n === 40 ? '#ffd34d' : '#ffc4de', 2);
    } else {
      this.blit('bigbowl', 'full', steam, 0, 6 - (t < 112 ? 4 : 0));
      drawText(g, '+1', 48, 22, t % 16 < 8 ? '#ffd34d' : '#ffffff', 3);
    }
  }
}

/** One page of moving pictures. Nobody has to read a sentence to play. */
export function howToScreen(sheets: Readonly<Record<string, Sheet>>, guide: Guide, back: () => void): HTMLElement {
  let shows: Show[] = [];
  const grid = el('div', 'how-grid');
  const pictures = HOW.map((tile) => {
    const c = el('canvas');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', tile.words);
    grid.append(el('figure', '', '', c, el('figcaption', '', tile.words)));
    return c;
  });
  const root = pageScreen({
    title: 'How to Play',
    back,
    body: [grid],
    side: keycaps(guide, '{jump} jump {smash} smash {shoot} shoot {support} help'),
    name: 'how',
  });
  // whole pixels on every screen: three in a row upright, two rows of eight on a wide one, and a list that scrolls on a small one
  const fit = () => {
    if (!root.isConnected) return;
    const dots = Math.max(1, Math.round(devicePixelRatio));
    const list = grid.parentElement as HTMLElement;
    const room = list.clientWidth - 16;
    const cols = list.clientWidth < 600 && list.clientHeight > 400 ? 3 : room < 720 ? 5 : room < 800 || list.clientHeight > 700 ? 5 : 8;
    const wide = Math.min(cols === 8 ? 210 : 300, Math.floor((room - (cols - 1) * 8) / cols));
    const high = Math.round(wide * 0.8);
    grid.style.gridTemplateColumns = `repeat(${cols}, ${wide}px)`;
    const zoom = Math.max(1, Math.floor(Math.min(wide / LEAST.w, high / LEAST.h) * dots) / dots);
    shows = pictures.map((c, i) => {
      Object.assign(c, { width: Math.floor(wide / zoom), height: Math.floor(high / zoom) });
      c.style.cssText = `width:${c.width * zoom}px;height:${c.height * zoom}px`;
      const tile = HOW[i]!;
      return tile.demo ? new DemoShow(c, sheets, tile.demo) : new ScreenShow(c, sheets, tile.screen ?? 'lives');
    });
  };
  requestAnimationFrame(fit);
  new ResizeObserver(fit).observe(root);
  runShows(root, () => shows);
  return root;
}
