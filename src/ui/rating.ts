import { SCENE_ROOMS } from '../sim/scenes/rooms';
import { button, el } from './dom';

const KEY = 'lastbowl.ratings.v1';
const TAGS = ['boring', 'too messy', 'too hard', 'too easy', 'loved it'] as const;

interface Rating {
  scene: number;
  score: number;
  tags: string[];
  crew: string;
}

export function loadRatings(): Rating[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? (list as Rating[]) : [];
  } catch {
    return [];
  }
}

function save(r: Rating): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...loadRatings(), r].slice(-200)));
  } catch {
    // no storage, no scores
  }
}

/** Every score on this device as plain text, ready to send. */
export function ratingsText(list: readonly Rating[] = loadRatings()): string {
  const rows = SCENE_ROOMS.map((room, i) => {
    const mine = list.filter((r) => r.scene === i + 1);
    if (!mine.length) return `${i + 1}. ${room.title}: not rated`;
    const scored = mine.filter((r) => r.score);
    const mean = scored.reduce((n, r) => n + r.score, 0) / Math.max(1, scored.length);
    const each = mine.map((r) => `${r.score || '-'}${r.tags.length ? ` (${r.tags.join(', ')})` : ''} ${r.crew}`).join('; ');
    return `${i + 1}. ${room.title}: ${scored.length ? mean.toFixed(1) : '-'} of 5. ${each}`;
  });
  return ['Last Call, how fun was that?', ...rows].join('\n');
}

export function copyButton(): HTMLButtonElement {
  const b = button('Copy scores', () => {
    const done = (word: string) => (b.textContent = word);
    const text = ratingsText();
    // some phones only allow this over https, so there is a box to copy from by hand
    const byHand = () => prompt('Copy this:', text);
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => done('Copied'), byHand);
    else byHand();
  });
  return b;
}

/** One small card after a scene. One tap on a number is enough, and Skip is always there. */
export function ratingScreen(scene: number, crew: string, last: boolean, go: () => void): HTMLElement {
  const tags = new Set<string>();
  let score = 0;
  const done = () => {
    if (score || tags.size) save({ scene, score, tags: [...tags], crew });
    go();
  };
  const next = button(last ? 'Done' : 'Next', done, 'main');
  const stars = el('div', 'row');
  const numbers = [1, 2, 3, 4, 5].map((n) => {
    const b = button(String(n), () => {
      score = n;
      for (const o of numbers) o.setAttribute('aria-pressed', String(o === b));
    });
    b.setAttribute('aria-label', `${n} of 5`);
    return b;
  });
  stars.append(...numbers);
  const words = el('div', 'row');
  for (const tag of TAGS) {
    const b = button(tag, () => {
      if (tags.has(tag)) tags.delete(tag);
      else tags.add(tag);
      b.setAttribute('aria-pressed', String(tags.has(tag)));
    });
    words.append(b);
  }
  const panel = el(
    'div',
    'panel rate',
    '',
    el('h2', '', 'How fun was that?'),
    el('h3', '', SCENE_ROOMS[scene - 1]?.title ?? ''),
    stars,
    words,
  );
  panel.append(el('div', 'row', '', copyButton(), button('Skip', go), next));
  return el('section', 'screen shade', '', panel);
}
