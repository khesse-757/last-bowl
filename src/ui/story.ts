import { loadNearest } from '../render/sheet';
import { el } from './dom';
import { drawText, textWidth } from './text';

const files = import.meta.glob<string>('../assets/scene/story-*.png', { eager: true, query: '?url', import: 'default' });
const [W, H] = [640, 270];

interface Shot {
  art: string;
  /** Steps it stays. */
  last: number;
  /** Which of its drawings, by how long it has been there. */
  frame: (t: number) => number;
  /** One short line, and when it comes. */
  words?: string;
  at?: number;
  /** When it goes again, if the picture has more to say. */
  until?: number;
  /** Large, over the second half. */
  end?: string;
}
/** Spring, a puff, one on the sill, summer, fall, winter, eyes, and the look they give. */
const NIGHTS = [36, 78, 114, 150, 186, 226, 272] as const;
/** Two pictures of quiet before it goes wrong. The rest of the story happens in the shop itself. */
export const SHOTS: readonly Shot[] = [
  { art: 'street', last: 165, frame: (t) => Math.floor(t / 14) % 4, words: 'One pot. A hundred years.', at: 40 },
  { art: 'pot', last: 140, frame: (t) => Math.floor(t / 7) % 4, words: 'It has never gone cold.', at: 34 },
  { art: 'nights', last: 340, frame: (t) => NIGHTS.filter((at) => t >= at).length, words: 'Every Wednesday.', at: 20, until: 118 },
  { art: 'last', last: 90, frame: (t) => Math.floor(t / 13) % 2 },
  { art: 'last', last: 115, frame: (t) => 2 + (Math.floor(t / 20) % 2), words: '"Last bowl."', at: 14 },
  { art: 'table', last: 188, frame: (t) => Math.max(0, Math.min(4, Math.floor((t - 20) / 24))), words: 'The last bowl is always shared.', at: 126 },
]; // prettier-ignore
/** A gap, a chair, somebody on it, the regulars, a bite, joy, a fart, a silence, and a light across the water. */
const FIFTH = [0, 96, 160, 262, 430, 480, 548, 572, 612, 720] as const;
function fifth(t: number): number {
  const n = FIFTH.filter((at) => t >= at).length - 1;
  // they never sit quite still
  const twice = Math.floor(t / 16) % 2;
  return n < 3 ? n : n === 3 ? 3 + twice : n < 9 ? n + 1 : 10 + twice;
}
/** After the last fight. One spoon is enough, if somebody kept the fire. */
export const PAYOFF: readonly Shot[] = [
  { art: 'payoff-spoon', last: 330, frame: (t) => (t < 100 ? 0 : t < 130 ? 1 : t < 160 ? 2 : t < 205 ? 3 : t < 235 ? 4 : 5 + (Math.floor(t / 7) % 2)), words: 'One spoon was left.', at: 24 },
  { art: 'payoff-lights', last: 170, frame: (t) => (t < 60 ? 0 : 1 + (Math.floor(t / 14) % 2)) },
  { art: 'payoff-shared', last: 150, frame: (t) => Math.max(0, Math.min(4, Math.floor((t - 20) / 24))) },
  { art: 'payoff-fifth', last: 860, frame: fifth, words: '"Noodle Boyz for life."', at: 292, until: 420 },
  { art: 'payoff-fort', last: 480, frame: (t) => (t < 56 ? 0 : t < 84 ? 1 : t < 120 ? 2 : t < 150 ? 3 : 4 + (Math.floor((t - 150) / 44) % 2)), words: 'Something bigger smells dinner.', at: 130, until: 222, end: 'TO BE CONTINUED' },
]; // prettier-ignore
export const STORY_STEPS = SHOTS.reduce((n, s) => n + s.last, 0);
const FADE = 14;

/** Which picture is up after so many steps, and for how long it has been. */
export function shotAt(t: number, shots = SHOTS): { n: number; t: number } | null {
  let left = t;
  for (let n = 0; n < shots.length; n++) {
    const { last } = shots[n]!;
    if (left < last) return { n, t: left };
    left -= last;
  }
  return null;
}

/** The opening. `cue` makes the sounds: the number of the picture and what happens in it. One tap or key ends all of it. */
const QUIET = 700;

export function storyScreen(
  cue: (shot: number, beat: number) => void,
  done: (skipped: boolean) => void,
  shots = SHOTS,
): { root: HTMLElement; skip: () => void } {
  const canvas = el('canvas', 'story-pic');
  Object.assign(canvas, { width: W, height: H });
  const root = el('section', 'screen story', '', canvas, el('span', 'story-skip', 'Tap to skip'));
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const art = new Map<string, CanvasImageSource>();
  let over = false;
  const end = (skipped: boolean) => {
    if (over) return;
    over = true;
    removeEventListener('keydown', key);
    done(skipped);
  };
  // whoever is still hammering the buttons from the fight has not seen a thing yet: a tap counts after a moment of quiet
  let tapped = performance.now();
  const skip = () => {
    const now = performance.now();
    const quiet = now - tapped > QUIET;
    tapped = now;
    if (quiet) end(true);
  };
  const key = (e: KeyboardEvent) => !e.repeat && skip();
  void Promise.all(
    [...new Set(shots.map((s) => s.art))].map(async (name) => {
      const t = await loadNearest(files[`../assets/scene/story-${name}.png`] as string);
      art.set(name, t.source.resource as CanvasImageSource);
    }),
  ).then(
    () => {
      tapped = performance.now();
      root.addEventListener('pointerdown', skip);
      addEventListener('keydown', key);
      let start = 0;
      let was = -1;
      const tick = (now: number) => {
        if (over) return;
        start ||= now;
        const t = Math.floor((now - start) / (1000 / 60));
        const at = shotAt(t, shots);
        if (!at) return end(false);
        const shot = shots[at.n]!;
        const frame = shot.frame(at.t);
        const beat =
          at.n * 100 +
          (['table', 'last', 'nights', 'payoff-spoon', 'payoff-shared', 'payoff-fifth', 'payoff-fort'].includes(shot.art) ? frame : 0);
        if (beat !== was) cue(at.n, frame);
        was = beat;
        draw(g, art.get(shot.art), shot, frame, at.t);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    () => end(true),
  );
  return { root, skip };
}

function draw(g: CanvasRenderingContext2D, image: CanvasImageSource | undefined, shot: Shot, frame: number, t: number): void {
  if (!image) return;
  g.imageSmoothingEnabled = false;
  g.drawImage(image, 0, frame * H, W, H, 0, 0, W, H);
  if (shot.art === 'street' || shot.art === 'payoff-lights') {
    drawText(g, 'Dandelion', 292, 86, '#ffe9a0', 1);
    snow(g, t);
  }
  if (shot.words && t >= (shot.at ?? 0) && t < (shot.until ?? 1e9)) {
    const wide = textWidth(shot.words, 2);
    g.fillStyle = 'rgba(18, 10, 32, 0.82)';
    g.fillRect(W / 2 - wide / 2 - 12, 228, wide + 24, 27);
    drawText(g, shot.words, W / 2, 233, '#fff6d8', 2, 'center');
  }
  if (shot.end && t > shot.last / 2 - 10) {
    drawText(g, shot.end, W / 2 + 3, 155, '#120b2b', 4, 'center');
    drawText(g, shot.end, W / 2, 152, '#ffd34d', 4, 'center');
  }
  // the same picture twice in a row does not blink
  const dark = Math.max(shot.art === 'last' ? 0 : 1 - t / FADE, 0);
  if (dark) {
    g.fillStyle = `rgba(7, 6, 13, ${Math.ceil(dark * 5) / 5})`;
    g.fillRect(0, 0, W, H);
  }
}

function snow(g: CanvasRenderingContext2D, t: number): void {
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) {
    const size = i % 5 === 0 ? 2 : 1;
    const x = (i * 97 + Math.sin(t * 0.02 + i) * 12 + t * 0.12 * size + W) % W;
    g.fillRect(Math.round(x), Math.round((i * 53 + t * (0.35 + size * 0.2)) % H), size, size);
  }
}
