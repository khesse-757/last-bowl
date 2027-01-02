import type { Sheet } from '../render/sheet';
import { el } from './dom';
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
/** Seen where the street of the game is too wide: an upright phone or tablet, and a tablet on its side. */
export const POSTER: readonly Scene[] = [stands(0), stands(3), eats, eats, stands(1), stands(2), eats, eats];

/** The shop and the crew behind the menus. It only moves while somebody can see it. */
export function poster(sheets: Readonly<Record<string, Sheet>>): HTMLElement {
  const crew = el('canvas');
  Object.assign(crew, { width: FRAME.width, height: FRAME.height });
  const g = crew.getContext('2d') as CanvasRenderingContext2D;
  const root = el('div', 'poster', '', crew);
  root.setAttribute('aria-hidden', 'true');
  let from = 0;
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    if (!crew.offsetWidth) return;
    from ||= now;
    const t = Math.floor((now - from) / 50) * 3;
    const turn = Math.floor(t / TURN) % POSTER.length;
    // two in a row are one long dinner
    const since = POSTER[turn] === POSTER[turn - 1] ? TURN : 0;
    drawScene(g, sheets, POSTER[turn] as Scene, (t % TURN) + since, FRAME.width / 2, FRAME.ground);
  };
  requestAnimationFrame(tick);
  return root;
}
