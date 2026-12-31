import type { Guide } from '../input/layouts';
import type { Sheet } from '../render/sheet';
import { button, el } from './dom';
import { DemoShow, runShows, type Show } from './demo';
import { HOW } from './howPages';
import { keycaps } from './keycaps';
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
  const root = el(
    'section',
    'screen shade how',
    '',
    el(
      'header',
      '',
      '',
      button('Back', back),
      el('h2', '', 'How to Play'),
      keycaps(guide, '{jump} jump {smash} smash {shoot} shoot {support} help'),
    ),
    grid,
  );
  root.setAttribute('aria-label', 'How to Play');
  // whole pixels on every screen, as large as two rows of eight fit, next to a notch as well
  const fit = () => {
    if (!root.isConnected) return;
    const dots = Math.max(1, Math.round(devicePixelRatio));
    const head = (root.firstElementChild as HTMLElement).offsetHeight;
    const pad = getComputedStyle(root);
    const sides = parseFloat(pad.paddingLeft) + parseFloat(pad.paddingRight);
    const wide = Math.min(210, Math.floor((root.clientWidth - sides - 7 * 8) / 8));
    const high = Math.min(Math.round(wide * 0.86), Math.floor((root.clientHeight - head - 40) / 2 - 26));
    const zoom = Math.max(1, Math.floor(Math.min(wide / LEAST.w, high / LEAST.h) * dots) / dots);
    shows = pictures.map((c, i) => {
      Object.assign(c, { width: Math.floor(wide / zoom), height: Math.floor(high / zoom) });
      c.style.cssText = `width:${c.width * zoom}px;height:${c.height * zoom}px`;
      const tile = HOW[i]!;
      return tile.demo ? new DemoShow(c, sheets, tile.demo) : new ScreenShow(c, sheets, tile.screen ?? 'lives');
    });
  };
  requestAnimationFrame(fit);
  addEventListener('resize', function again() {
    if (!root.isConnected) return removeEventListener('resize', again);
    fit();
  });
  addEventListener('keydown', function key(e) {
    if (!root.isConnected) return removeEventListener('keydown', key);
    if (e.code === 'Escape' || e.code === 'Backspace') back();
  });
  runShows(root, () => shows);
  return root;
}
