import { medalFor, MEDAL_NAMES, type Machine } from '../game/machines';
import type { Sheet } from '../render/sheet';
import { SCREEN } from './arcadeScreens';
import { button, el } from './dom';
import { pageScreen } from './page';
import { drawScene } from './scenes';

/** The corner with the machines. Each one plays by itself until somebody comes. */
export function arcadeScreen(
  machines: readonly Machine[],
  sheets: Readonly<Record<string, Sheet>>,
  best: (id: string) => number,
  open: (m: Machine) => void,
  back: () => void,
): HTMLElement {
  const list = el('div', 'machines');
  const screens = machines.map((m, n) => {
    const b = button('', () => open(m), `machine machine-${m.id}`);
    const shot = el('canvas');
    Object.assign(shot, { width: SCREEN.width, height: SCREEN.height });
    const score = best(m.id);
    const medal = medalFor(m, score);
    const won = el('i', `medal medal-${medal}`);
    won.setAttribute('aria-label', medal ? `${MEDAL_NAMES[medal]} medal` : 'No medal yet');
    const record = el('span', 'record', '', won, el('span', '', score ? `Best: ${m.says(score)}` : 'No score yet'));
    b.append(shot, el('span', 'about', '', el('b', '', m.title), el('small', '', m.words), record));
    list.append(b);
    return { m, n, g: shot.getContext('2d') as CanvasRenderingContext2D };
  });
  const root = pageScreen({ title: 'Arcade', back, body: [list], name: 'arcade-page' });
  let begun = 0;
  const tick = (now: number): void => {
    if (begun && !root.isConnected) return;
    begun ||= now;
    for (const s of screens) {
      const t = Math.floor((now - begun) / 50) * 3 + s.n * 17;
      drawScene(s.g, sheets, s.m.picture, t, SCREEN.x, SCREEN.ground - s.m.behind(s.g, t), true);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return root;
}
