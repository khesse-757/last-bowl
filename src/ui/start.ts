import { button, el } from './dom';

export function logo(): HTMLElement {
  const h1 = el('h1', '', '', el('span', '', 'Fart'), document.createTextNode(' '), el('span', '', 'Boyz'));
  h1.append(el('small', '', 'The Last Bowl'));
  return h1;
}

/** The first thing anyone sees. One tap anywhere, or any key, starts the game. */
export function startScreen(words: string, go: () => void): HTMLElement {
  let begun = false;
  const begin = (e?: Event) => {
    if (begun) return;
    // the same key must not press what comes next as well
    if (e instanceof KeyboardEvent) e.preventDefault();
    begun = true;
    removeEventListener('keydown', begin);
    go();
  };
  addEventListener('keydown', begin);
  return el(
    'section',
    'screen title start',
    '',
    logo(),
    button(words, () => begin(), 'anywhere'),
  );
}
