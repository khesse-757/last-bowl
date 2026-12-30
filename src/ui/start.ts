import type { Sheet } from '../render/sheet';
import { button, el } from './dom';
import { drawScene, type Scene } from './scenes';

const hero = (sheet: string, x: number, y: number, face = 1) => ({ sheet, clips: ['idle'], x, y, face, stay: true });
/** The crew as on a team photo. Only seen on an upright phone, where the street is too wide. */
const POSTER: Scene = { layers: [hero('spider', -25, -34), hero('ink', 24, -34), hero('jarl', -22, 0), hero('coach', 32, 0, -1)] };

export function logo(): HTMLElement {
  const h1 = el('h1', '', 'Fart Boyz');
  h1.append(el('small', '', 'The Last Bowl'));
  return h1;
}

/** The first thing anyone sees. One tap anywhere, or any key, starts the game. */
export function startScreen(sheets: Readonly<Record<string, Sheet>>, words: string, go: () => void): HTMLElement {
  const crew = el('canvas');
  Object.assign(crew, { width: 144, height: 104 });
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
    drawScene(g, sheets, POSTER, Math.floor(now / 50) * 3, 72, 100);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return root;
}
