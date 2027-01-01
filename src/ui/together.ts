import { button, choice, el } from './dom';

export interface TogetherWays {
  host: () => void;
  join: (word: string) => void;
  test: () => void;
  back: () => void;
  people: (n: number) => void;
}

/** Host or Join. One box takes the code of tonight and every secret word. */
export function togetherScreen(ways: TogetherWays, people: number, word = '', news = ''): HTMLElement {
  const box = el('input', 'code-box');
  Object.assign(box, { type: 'text', maxLength: 12, autocomplete: 'off', spellcheck: false, placeholder: 'CODE', value: word, enterKeyHint: 'go' }); // prettier-ignore
  box.autocapitalize = 'characters';
  box.setAttribute('aria-label', 'Code or secret word');
  box.addEventListener('input', () => (box.value = box.value.toUpperCase().replace(/[^A-Z]/g, '')));
  const go = () => (box.value.length > 2 ? ways.join(box.value) : box.focus());
  // the letters belong to the box, not to the game
  for (const type of ['keydown', 'keyup'] as const)
    box.addEventListener(type, (e) => {
      e.stopPropagation();
      if (type === 'keydown' && e.key === 'Enter') go();
    });
  const say = el('p', 'news', news);
  const panel = el(
    'div',
    'panel together',
    '',
    el('div', 'rooms-top', '', button('Back', ways.back), el('h2', '', 'Play Together'), el('span')),
    el(
      'div',
      'two-ways',
      '',
      el('div', '', '', button('Host', ways.host, 'main'), el('p', '', 'You get a code for your friends. A laptop is the best host.')),
      el('div', '', '', el('div', 'row', '', box, button('Join', go, 'main')), el('p', '', 'Type the four letters of a friend.')),
    ),
    say,
    el(
      'div',
      'row',
      '',
      choice('People at this screen', [[1, 'Just me here'], [2, 'Two of us here']] as const, people, ways.people), // prettier-ignore
      button('Test my connection', ways.test),
    ),
  );
  return el('section', 'screen shade', '', panel);
}

/** A short word with at most a few ways on, over whatever is there. */
export function wordScreen(title: string, text: string, ways: readonly { text: string; go: () => void }[], wait = false): HTMLElement {
  const panel = el('div', 'panel word', '', el('h2', '', title), el('p', '', text));
  if (wait) panel.append(el('div', 'noodle', '', el('i'), el('i'), el('i')));
  if (ways.length) panel.append(el('div', 'row', '', ...ways.map((w, i) => button(w.text, w.go, i ? '' : 'main'))));
  return el('section', 'screen shade veil', '', panel);
}
