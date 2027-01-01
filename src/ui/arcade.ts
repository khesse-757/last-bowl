import type { Machine } from '../game/machines';
import { button, el } from './dom';
import { pageScreen } from './page';

/** The corner with the machines. */
export function arcadeScreen(machines: readonly Machine[], open: (m: Machine) => void, back: () => void): HTMLElement {
  const list = el('div', 'machines');
  for (const m of machines) {
    const b = button('', () => open(m), 'machine');
    b.append(el('b', '', m.title), el('small', '', m.words));
    list.append(b);
  }
  return pageScreen({ title: 'Arcade', back, body: [list], name: 'arcade-page' });
}
