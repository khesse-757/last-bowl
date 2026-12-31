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

/** A small button that turns all sound off and on. The same switch as the one in the settings. */
export function speakerButton(on: () => boolean, turn: () => void): HTMLButtonElement {
  const picture = el('canvas');
  Object.assign(picture, { width: 12, height: 8 });
  const b = el('button', 'speaker', '', picture);
  b.type = 'button';
  const show = () => {
    const g = picture.getContext('2d');
    if (g) draw(g, on());
    b.setAttribute('aria-label', on() ? 'Sound is on. Turn it off' : 'Sound is off. Turn it on');
  };
  b.addEventListener('click', () => {
    turn();
    show();
  });
  show();
  return b;
}
