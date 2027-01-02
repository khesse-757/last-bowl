import { bestDrill, drillMedal, secondsText } from '../game/drills';
import { MEDAL_NAMES } from '../game/machines';
import type { Sheet } from '../render/sheet';
import { PARTNERS } from '../sim/training';
import { button, el } from './dom';
import { FOE_NAMES, FOE_PICTURES } from './foes';
import { DRILL_SAYS } from './lessonBoard';
import { pageScreen } from './page';
import { portrait } from './training';

/** One card for everybody who wants your dinner: his face, what beats him, and how fast you were. */
export function drillsScreen(sheets: Readonly<Record<string, Sheet>>, open: (kind: number) => void, back: () => void): HTMLElement {
  const list = el('div', 'drills');
  for (const kind of PARTNERS) {
    const b = button('', () => open(kind), 'drill');
    const shot = el('canvas');
    Object.assign(shot, { width: 40, height: 40 });
    portrait(shot, sheets[FOE_PICTURES[kind] ?? 'sock']);
    const best = bestDrill(kind);
    const medal = drillMedal(kind, best);
    const won = el('i', `medal medal-${medal}`);
    won.setAttribute('aria-label', medal ? `${MEDAL_NAMES[medal]} medal` : 'No medal yet');
    b.append(
      shot,
      el('span', 'about', '', el('b', '', FOE_NAMES[kind] ?? ''), el('small', '', DRILL_SAYS[kind]?.words ?? '')),
      el('span', 'record', '', won, el('span', '', best ? secondsText(best) : '')),
    );
    list.append(b);
  }
  return pageScreen({ title: 'Drills', back, body: [list], name: 'drills-page' });
}
