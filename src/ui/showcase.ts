import type { Guide } from '../input/layouts';
import { HERO_SHEETS } from '../render/cast';
import { CLOUDS } from '../render/gasView';
import type { Sheet } from '../render/sheet';
import type { Tuning } from '../sim/tuning';
import { button, el } from './dom';
import { keycaps } from './keycaps';
import { pager } from './pager';
import { isReady, PAGES, ROLE_NAMES, type MoveCard, type Page } from './roster';
import { act, drawScene, type Scene } from './scenes';

export interface ShowcaseParts {
  sheets: Readonly<Record<string, Sheet>>;
  tune: Tuning;
  guide: Guide;
  /** Hero to open on. */
  hero: number;
  tryIt: (hero: number) => void;
  back: () => void;
  /** A run is waiting behind this screen, so leaving it takes a second tap. */
  midRun: boolean;
}

interface Moving {
  g: CanvasRenderingContext2D;
  scene: Scene;
  x: number;
  y: number;
}

const CARD = { w: 144, h: 78, x: 58, y: 70 } as const;
const HERO_VIEW = { w: 84, h: 62, x: 44, y: 58 } as const;

/** Meet the Crew: one page per hero, and a looping card for every move. */
export function showcaseScreen(parts: ShowcaseParts): HTMLElement {
  const { sheets, tune, guide } = parts;
  let moving: Moving[] = [];
  const canvas = (scene: Scene, v: { w: number; h: number; x: number; y: number }, label: string): HTMLCanvasElement => {
    const c = el('canvas');
    Object.assign(c, { width: v.w, height: v.h });
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', label);
    moving.push({ g: c.getContext('2d') as CanvasRenderingContext2D, scene, x: v.x, y: v.y });
    return c;
  };
  const moveCard = (m: MoveCard): HTMLElement => {
    const cost = el('span', m.cost === 'Free' ? 'cost' : 'cost paid', m.cost);
    return el(
      'article',
      'move',
      '',
      el('div', 'shot', '', canvas(m.scene, CARD, m.name), cost),
      el('h3', '', m.name),
      keycaps(guide, m.keys),
      el('p', '', m.text),
    );
  };
  const body = el('div', 'crew-body');
  const tabs = el('nav', 'crew-tabs');
  const open = (page: Page) => {
    moving = [];
    const color = `#${(CLOUDS[page.kind] ?? 0xffffff).toString(16).padStart(6, '0')}`;
    root.style.setProperty('--hero', color);
    for (const b of tabs.querySelectorAll('button[data-hero]')) b.setAttribute('aria-pressed', String(b.textContent === page.name));
    const ready = isReady(page);
    const roles = el('dl', 'roles');
    page.roles.forEach((n, i) => {
      const pips = el('dd');
      pips.setAttribute('aria-label', `${n} of 5`);
      for (let k = 1; k <= 5; k++) pips.append(el('i', k <= n ? 'on' : ''));
      roles.append(el('dt', '', ROLE_NAMES[i]), pips);
    });
    const about = el('aside', 'about', '', canvas(act(HERO_SHEETS[page.kind] ?? 'jarl', ['idle']), HERO_VIEW, page.name));
    about.append(el('h2', '', page.title), el('p', '', page.line), roles);
    if (ready) {
      let sure = !parts.midRun;
      const go = button('Try it', () => {
        if (sure) return parts.tryIt(page.kind);
        sure = true;
        go.textContent = 'End this run?';
      }, 'main'); // prettier-ignore
      about.append(go);
    }
    const soon = () => el('div', 'soon', '', el('h2', '', 'Coming soon'), el('p', '', `${page.name} joins in the next update.`));
    const moves = ready ? pager(page.moves(tune).map(moveCard)) : soon();
    body.replaceChildren(about, moves);
    draw(0);
  };
  for (const page of PAGES) {
    const b = button(page.name, () => open(page));
    b.dataset.hero = String(page.kind);
    tabs.append(b);
  }
  tabs.append(button('Back', parts.back, 'back'));
  const root = el('section', 'screen crew', '', tabs, body);
  root.setAttribute('aria-label', 'Meet the Crew');

  const draw = (steps: number) => {
    for (const m of moving) drawScene(m.g, sheets, m.scene, steps, m.x, m.y);
  };
  let begun = 0;
  let last = -1;
  const tick = (now: number) => {
    // stops by itself when the screen is taken down
    if (begun && !root.isConnected) return;
    begun ||= now;
    const drawing = Math.floor((now - begun) / 50);
    if (drawing !== last) draw((last = drawing) * 3);
    requestAnimationFrame(tick);
  };
  open(PAGES.find((p) => p.kind === parts.hero) ?? (PAGES[0] as Page));
  requestAnimationFrame(tick);
  return root;
}
