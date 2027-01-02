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
/** The big word is always plain. Under it the joke, and then what it is. */
export const BOARD: readonly (readonly [way: keyof TitleWays, word: string, course: string, picture: Picture])[] = [
  ['play', 'Play', 'Main course: the story', 'bowl'],
  ['training', 'Training', 'Starters: learn the moves', 'ladle'],
  ['arcade', 'Arcade', 'Side dishes: beat a score', 'stick'],
  ['together', 'Play Together', 'To share: with friends', 'friends'],
];

/** The board of the shop: four ways to eat and two small ones. Everything else belongs to the crew. */
export function titleScreen(ways: TitleWays, speaker: HTMLElement, from = 0): HTMLElement {
  const planks = BOARD.map(([way, word, course, picture], i) => {
    const b = button('', ways[way], i ? 'plank' : 'plank main');
    b.append(
      icon(picture),
      el('span', '', '', el('b', '', word), el('small', '', '', ...course.split(/(?<=: )/).map((t) => el('span', '', t)))),
    );
    b.setAttribute('aria-label', word);
    return b;
  });
  const small = el('div', 'extras', '', button('Meet Everybody', ways.meet), button('Settings', ways.settings));
  const board = el('div', 'board', '', ...planks);
  if (from) {
    // the sign of the first screen was the top of this board
    board.append(el('i', 'roll'));
    board.style.setProperty('--from', `${from}px`);
  }
  const root = el('section', 'screen title front', '', logo(), board, small, speaker);
  root.classList.toggle('unrolls', from > 0);
  root.setAttribute('aria-label', 'Main menu');
  return root;
}
