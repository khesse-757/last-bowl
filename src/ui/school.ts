import { button, el } from './dom';
import { pageScreen } from './page';

export interface SchoolWays {
  free: () => void;
  how: () => void;
  back: () => void;
}

/** Training: pick who you are, then one big door and a few small ones. */
export function trainingScreen(crew: HTMLElement, ways: SchoolWays): HTMLElement {
  const doors = el('div', 'doors', '', button('Free practice', ways.free), button('How to Play', ways.how));
  return pageScreen({ title: 'Training', back: ways.back, body: [crew, doors], name: 'school-page' });
}
