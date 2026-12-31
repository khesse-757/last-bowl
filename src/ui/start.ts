import type { Sheet } from '../render/sheet';
import { button, el } from './dom';
import { drawScene, type Scene } from './scenes';

const hero = (sheet: string, x: number) => ({ sheet, clips: ['idle'], x, y: 0, face: 1, stay: true });
/** How wide the picture of the crew is, and where their feet are in it. */
export const FRAME = { width: 192, height: 68, ground: 64 } as const;
/** All four next to each other with both feet on the street, and nobody in front of anybody. Only seen on an upright phone, where the street is too wide. */
export const POSTER: Scene = { layers: [hero('jarl', -57), hero('spider', -17), hero('ink', 21), hero('coach', 67)] };

export function logo(): HTMLElement {
  const h1 = el('h1', '', 'Fart Boyz');
  h1.append(el('small', '', 'The Last Bowl'));
  return h1;
}

/** The first thing anyone sees. One tap anywhere, or any key, starts the game. */
export function startScreen(sheets: Readonly<Record<string, Sheet>>, words: string, go: () => void): HTMLElement {
  const crew = el('canvas');
  Object.assign(crew, { width: FRAME.width, height: FRAME.height });
  const tap = button(words, () => begin(), 'anywhere');
  const root = el('section', 'screen title start', '', el('div', 'poster', '', crew), logo(), tap);
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    removeEventListener('keydown', begin);
    go();
  };
  addEventListener('keydown', begin);
  const g = crew.getContext('2d') as CanvasRenderingContext2D;
  const tick = (now: number) => {
    if (begun) return;
    drawScene(g, sheets, POSTER, Math.floor(now / 50) * 3, FRAME.width / 2, FRAME.ground);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return root;
}
