import { button, el } from './dom';
import { pageScreen } from './page';

export interface SchoolWays {
  learn: () => void;
  /** What only he can do. */
  hero: () => void;
  drills: () => void;
  free: () => void;
  how: () => void;
  back: () => void;
}

/** Training: pick who you are, then one big door and a few small ones. */
export function trainingScreen(crew: HTMLElement, ways: SchoolWays): HTMLElement {
  const learn = button('Learn to play', ways.learn, 'main');
  const doors = el(
    'div',
    'doors',
    '',
    button('Hero moves', ways.hero),
    button('Drills', ways.drills),
    button('Free practice', ways.free),
    button('How to Play', ways.how),
  );
  const foot = el('div', 'school-foot', '', learn, doors);
  return pageScreen({ title: 'Training', back: ways.back, body: [crew], foot, name: 'school-page start-page' });
}
