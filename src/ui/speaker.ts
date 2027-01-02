import { el } from './dom';

/** The box and the cone, then the waves or a cross, on a grid of its own. */
const BOX = [
  '.....#......',
  '....##......',
  '######......',
  '######......',
  '######......',
  '######......',
  '....##......',
  '.....#......',
];
const WAVES = [
  '.........#..',
  '.......#..#.',
  '........#.#.',
  '........#.#.',
  '........#.#.',
  '........#.#.',
  '.......#..#.',
  '.........#..',
];
const CROSS = [
  '............',
  '............',
  '.......#...#',
  '........#.#.',
  '.........#..',
  '........#.#.',
  '.......#...#',
  '............',
];

function draw(g: CanvasRenderingContext2D, on: boolean): void {
  g.clearRect(0, 0, 12, 8);
  for (const [rows, color] of [[BOX, on ? '#fff3d6' : '#9d8fc0'], [on ? WAVES : CROSS, on ? '#ffd166' : '#ff5f6b']] as const) {
    g.fillStyle = color;
    rows.forEach((row, y) => [...row].forEach((c, x) => c === '#' && g.fillRect(x, y, 1, 1)));
  }
} // prettier-ignore

/** How long it has to be held, in milliseconds. */
const HOLD = 450;

/** A small button that turns all sound off and on, the same switch as in the settings. Held down it opens the vibes. */
export function speakerButton(on: () => boolean, turn: () => void, vibes: (closed: () => void) => HTMLElement): HTMLButtonElement {
  const picture = el('canvas');
  Object.assign(picture, { width: 12, height: 8 });
  const b = el('button', 'speaker', '', picture);
  b.type = 'button';
  const show = () => {
    const g = picture.getContext('2d');
    if (g) draw(g, on());
    b.setAttribute('aria-label', `${on() ? 'Sound is on. Turn it off' : 'Sound is off. Turn it on'}. Hold for the vibes`);
  };
  let timer = 0;
  // the finger that opened the list lifts a moment later, and that is not a tap
  let held = false;
  const open = () => {
    held = true;
    const card = vibes(() => (show(), b.focus({ preventScroll: true })));
    b.closest('.screen')?.append(card);
    card.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  };
  const stop = () => clearTimeout(timer);
  b.addEventListener('pointerdown', () => {
    held = false;
    stop();
    timer = window.setTimeout(open, HOLD);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(type, stop);
  b.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    // the press counts when it ends, so a long one can be something else
    e.preventDefault();
    if (e.repeat) return;
    held = false;
    stop();
    timer = window.setTimeout(open, HOLD);
  });
  b.addEventListener('keyup', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    stop();
    if (!held) b.click();
  });
  b.addEventListener('click', () => {
    if (held) return void (held = false);
    turn();
    show();
  });
  show();
  return b;
}
