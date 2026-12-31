import type { Sheet } from '../render/sheet';
import { button, el } from './dom';
import { drawScene, type Scene } from './scenes';

/** How wide the picture of the crew is, and where their feet are in it. */
export const FRAME = { width: 192, height: 72, ground: 64 } as const;
const CREW = [['jarl', -57], ['spider', -17], ['ink', 21], ['coach', 67]] as const; // prettier-ignore
/** How long each picture stays, in steps. Long enough for anybody's joke. */
export const TURN = 180;
/** All four next to each other with both feet on the street, and nobody in front of anybody. One of them shows off, or nobody. */
const stands = (who = -1): Scene => ({
  layers: CREW.map(([sheet, x], i) => ({ sheet, clips: i === who ? ['emote', 'idle', 'idle'] : ['idle'], x, y: 0, stay: true })),
});
const eats: Scene = {
  layers: [
    ...CREW.map(([sheet], i) => ({ sheet, clips: ['eat'], x: Math.round((i - 1.5) * 38), y: 0, face: i < 2 ? 1 : -1, stay: true })),
    { sheet: 'table', clips: ['seats4'], stay: true },
  ],
};
/** Only seen on an upright phone, where the street is too wide. */
export const POSTER: readonly Scene[] = [stands(0), stands(3), eats, eats, stands(1), stands(2), eats, eats];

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
  let from = 0;
  const tick = (now: number) => {
    if (begun) return;
    from ||= now;
    const t = Math.floor((now - from) / 50) * 3;
    const turn = Math.floor(t / TURN) % POSTER.length;
    // two in a row are one long dinner
    const since = POSTER[turn] === POSTER[turn - 1] ? TURN : 0;
    drawScene(g, sheets, POSTER[turn] as Scene, (t % TURN) + since, FRAME.width / 2, FRAME.ground);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return root;
}
