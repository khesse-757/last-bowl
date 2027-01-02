import type { Guide } from '../input/layouts';
import { button, el } from './dom';
import { named } from './keycaps';

/** The middle of the lantern next to the shop, in the picture of the street. */
export const LAMP = { x: 504, y: 132 } as const;
/** How long the sign stays down, in milliseconds. */
const DIP = 110;
const WORDS = { touch: 'TAP TO START', keys: 'CLICK TO START', pad: 'PRESS A TO START' } as const;

export function logo(): HTMLElement {
  const h1 = el('h1', '', '', el('span', '', 'Fart'), document.createTextNode(' '), el('span', '', 'Boyz'));
  h1.append(el('small', '', 'The Last Bowl'));
  return h1;
}

/**
 * The first thing anyone sees: a small sign, where the board will hang. One tap anywhere, or any key, starts the game.
 * The board is there already, only nobody sees it, so the sign hangs at the right height on every screen.
 */
export function startScreen(guide: Guide, go: (high: number) => void): HTMLElement {
  const words = el('span', 'wood');
  named(words, () => (words.textContent = WORDS[guide.device]));
  const sign = button('', () => undefined, 'anywhere');
  sign.append(words);
  let begun = false;
  const begin = (e?: Event) => {
    if (begun) return;
    // the same key must not press what comes next as well
    if (e instanceof KeyboardEvent) e.preventDefault();
    begun = true;
    removeEventListener('keydown', begin);
    sign.classList.add('down');
    setTimeout(() => go(sign.offsetHeight), DIP);
  };
  addEventListener('keydown', begin);
  const planks = [0, 1, 2, 3].map(() =>
    el('div', 'plank', '', el('i', 'icon'), el('span', '', '', el('b', '', 'Play'), el('small', '', 'x'))),
  );
  const root = el(
    'section',
    'screen title start',
    '',
    el('i', 'lamp'),
    logo(),
    el('div', 'board', '', ...planks, sign),
    el(
      'div',
      'extras',
      '',
      button('Settings', () => undefined),
    ),
  );
  root.addEventListener('click', begin);
  return root;
}
