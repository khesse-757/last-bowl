import type { Sheet } from '../render/sheet';
import { HERO_SHEETS } from '../render/cast';
import { button, el } from './dom';
import { HERO_NAMES } from './playerCard';
import { act, drawScene } from './scenes';

const BELTS = ['Belt of the Hammer', 'Belt of the Ball', 'Belt of the Ink', 'Belt of the Cards'] as const;

/** His face on paper, with a stamp. */
export function diploma(sheets: Readonly<Record<string, Sheet>>, hero: number, belt = false): HTMLElement {
  const shot = el('canvas');
  Object.assign(shot, { width: 84, height: 62 });
  const card = el('div', `diploma hero-${hero}${belt ? ' belt' : ''}`, '', shot, el('small', '', belt ? 'Only he can do that' : 'Noodle School'), el('b', '', belt ? BELTS[hero] : 'Certified Fart Boy'), el('span', '', HERO_NAMES[hero] ?? ''));
  const scene = act(HERO_SHEETS[hero] ?? 'jarl', ['idle']);
  const g = shot.getContext('2d') as CanvasRenderingContext2D;
  let begun = 0;
  const tick = (now: number) => {
    if (begun && !card.isConnected) return;
    begun ||= now;
    drawScene(g, sheets, scene, Math.floor((now - begun) / 50) * 3, 40, 60);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return card;
} // prettier-ignore

export interface DiplomaWays {
  /** The story from its first level. */
  dinner: () => void;
  /** Where the story was left, if there is one. */
  goOn?: { text: string; go: () => void };
  /** Pick a hero, friends and how spicy. */
  menu: () => void;
  back: () => void;
}

/** School is out. One big button, straight to dinner. */
export function diplomaScreen(sheets: Readonly<Record<string, Sheet>>, hero: number, ways: DiplomaWays): HTMLElement {
  const root = el('section', 'screen menu passed', '', diploma(sheets, hero));
  root.append(
    el(
      'div',
      'foot-row',
      '',
      button('Dinner is ready', ways.dinner, 'main'),
      ...(ways.goOn ? [button(ways.goOn.text, ways.goOn.go)] : []),
      button('Play menu', ways.menu),
      button('Back to school', ways.back, 'back'),
    ),
  );
  root.setAttribute('aria-label', 'Certified Fart Boy');
  return root;
}

/** He can do what only he can do. */
export function beltScreen(
  sheets: Readonly<Record<string, Sheet>>,
  hero: number,
  ways: { drills: () => void; menu: () => void; back: () => void },
): HTMLElement {
  const row = el(
    'div',
    'foot-row',
    '',
    button('Back to school', ways.back, 'main'),
    button('Drills', ways.drills),
    button('Play menu', ways.menu),
  );
  const root = el('section', 'screen menu passed', '', diploma(sheets, hero, true), row);
  root.setAttribute('aria-label', BELTS[hero] ?? '');
  return root;
}
