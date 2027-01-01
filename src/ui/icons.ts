import { el } from './dom';

/** Small pictures for the menus, typed pixel by pixel. */
const INK: Readonly<Record<string, string>> = {
  c: '#fff6d8', g: '#ffd34d', o: '#ff7a2f', r: '#e5384f', d: '#8f1c24', w: '#d8862a', b: '#8a4a16', n: '#3bd671', v: '#a066ff', u: '#5be3d8', k: '#120a20', s: '#9db0c8',
}; // prettier-ignore

const PICTURES = {
  bowl: [
    '....c...c...',
    '...c...c....',
    '....c...c...',
    '............',
    'bb.gggggggg.',
    '.bbgcgcgcgc.',
    'rrrrrrrrrrrr',
    'rocccccccccr',
    '.rrrrrrrrrr.',
    '..rrrrrrrr..',
    '...dddddd...',
    '............',
  ],
  ladle: [
    '.........bb.',
    '........bbb.',
    '........bb..',
    '.......ss...',
    '......ss....',
    '.....ss.....',
    '.ssssss.....',
    'sgggggss....',
    'sgogggss....',
    'sssssss.....',
    '.sssss......',
    '............',
  ],
  stick: [
    '....rrr.....',
    '...rcrrr....',
    '...rrrrr....',
    '....rrr.....',
    '.....s......',
    '.....s...g..',
    '.....s..ggg.',
    '.vvvvvvvvvv.',
    'vvvvvvvvvvvv',
    'vkkkkkkkkkkv',
    'vvvvvvvvvvvv',
    '............',
  ],
  friends: [
    '.oo.......nn',
    'oooo.....nnn',
    'oooo.....nnn',
    '.oo.......nn',
    'oooo.....nnn',
    'oooogggggnnn',
    'oorrrrrrrrnn',
    'oorcccccconn',
    '...rrrrrr...',
    '....dddd....',
    'bbbbbbbbbbbb',
    '.bb......bb.',
  ],
} as const;
export type Picture = keyof typeof PICTURES;

/** A picture as a canvas. The stylesheet says how large. */
export function icon(name: Picture): HTMLCanvasElement {
  const rows = PICTURES[name];
  const c = el('canvas', 'icon');
  Object.assign(c, { width: rows[0].length, height: rows.length });
  c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d');
  rows.forEach((row, y) =>
    [...row].forEach((k, x) => {
      const color = INK[k];
      if (!g || !color) return;
      g.fillStyle = color;
      g.fillRect(x, y, 1, 1);
    }),
  );
  return c;
}
