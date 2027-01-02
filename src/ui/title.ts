import { button, el } from './dom';
import { icon, type Picture } from './icons';
import { logo } from './start';

export interface TitleWays {
  play: () => void;
  training: () => void;
  arcade: () => void;
  together: () => void;
  meet: () => void;
  settings: () => void;
}
/** The big word is always plain. The course under it is the joke. */
const BOARD: readonly (readonly [way: keyof TitleWays, word: string, course: string, picture: Picture])[] = [
  ['play', 'Play', 'Main course', 'bowl'],
  ['training', 'Training', 'Starters', 'ladle'],
  ['arcade', 'Arcade', 'Side dishes', 'stick'],
  ['together', 'Play Together', 'To share', 'friends'],
];

/** The board of the shop: four ways to eat and two small ones. Everything else belongs to the crew. */
export function titleScreen(ways: TitleWays, speaker: HTMLElement): HTMLElement {
  const planks = BOARD.map(([way, word, course, picture], i) => {
    const b = button('', ways[way], i ? 'plank' : 'plank main');
    b.append(icon(picture), el('span', '', '', el('b', '', word), el('small', '', course)));
    b.setAttribute('aria-label', word);
    return b;
  });
  const small = el('div', 'extras', '', button('Meet Everybody', ways.meet), button('Settings', ways.settings));
  const root = el('section', 'screen title front', '', logo(), el('div', 'board', '', ...planks), small, speaker);
  root.setAttribute('aria-label', 'Main menu');
  return root;
}
