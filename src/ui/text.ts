import font from './font.json';

const GLYPHS = font as Record<string, number[]>;
const SPACE = 3;
const cache = new Map<string, HTMLCanvasElement>();

export function textWidth(text: string, scale = 1): number {
  let w = 0;
  for (const ch of text) w += ch === ' ' ? SPACE : (GLYPHS[ch]?.length ?? 0) + 1;
  return Math.max(0, w - 1) * scale;
}

/** For tests: hears about every line of words that is really drawn, and where. */
export const ears: { hear: ((text: string, x: number, y: number, w: number, h: number, alpha: number) => void) | null } = { hear: null };

/** Draws pixel text on the world's grid, with a dark edge so it reads on anything. */
export function drawText(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  align: 'left' | 'center' | 'right' = 'left',
  edge = true,
): void {
  const w = textWidth(text, scale);
  const key = `${text}|${color}|${scale}|${edge}`;
  let made = cache.get(key);
  if (!made) {
    if (cache.size > 240) cache.clear();
    made = render(text, color, scale, w, edge);
    cache.set(key, made);
  }
  const left = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w;
  g.drawImage(made, Math.round(left) - 1, Math.round(y) - 1);
  ears.hear?.(text, Math.round(left), Math.round(y), w, 8 * scale, g.globalAlpha);
}

function render(text: string, color: string, scale: number, w: number, edge: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w + 2;
  c.height = 8 * scale + 3;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const pass = (fill: string, dx: number, dy: number) => {
    g.fillStyle = fill;
    let x = 0;
    for (const ch of text) {
      const cols = GLYPHS[ch];
      cols?.forEach((bits, i) => {
        for (let row = 0; row < 8; row++) if ((bits >> row) & 1) g.fillRect((x + i) * scale + dx, row * scale + dy, scale, scale);
      });
      x += ch === ' ' ? SPACE : (cols?.length ?? 0) + 1;
    }
  };
  if (edge) for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 2], [2, 2]] as const) pass('#120a20', dx, dy); // prettier-ignore
  pass(color, 1, 1);
  return c;
}
