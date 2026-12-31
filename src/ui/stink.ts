import type { Sheet } from '../render/sheet';
import { button, el } from './dom';
import { DemoShow, runShows, type Demo } from './demo';
import { FOE_NAMES, FOE_PICTURES } from './foes';
import { HERO_NAMES } from './playerCard';
import { drawScene, type Scene } from './scenes';
import { BOSSES, hasMet } from './bossPages';
import { STINK, type StinkPage } from './stinkPages';

import { portrait } from './training';

const SHOT = { w: 208, h: 116 } as const;
/** What he does when nobody is looking: a bit of everything. */
const HABITS = ['idle', 'idle', 'walk', 'walk', 'warn', 'act', 'idle', 'warn0', 'act0', 'crouch', 'roll', 'spray', 'dazed'];

export interface StinkParts {
  sheets: Readonly<Record<string, Sheet>>;
  tryIt: (page: StinkPage) => void;
  back: () => void;
  first?: number;
}

/** Meet the Stink: one page for everybody who wants your dinner. What he does, what beats him, and a button to try it. */
/** Everybody, and the four you have to meet first. */
export const PAGES: readonly StinkPage[] = [...STINK, ...BOSSES];

export function stinkScreen({ sheets, tryIt, back, first = 0 }: StinkParts): HTMLElement {
  const root = el('section', 'screen crew stink');
  root.setAttribute('aria-label', 'Meet the Stink');
  let shows: DemoShow[] = [];
  let me: { g: CanvasRenderingContext2D; scene: Scene; foot: number } | null = null;
  let page = PAGES[first] as StinkPage;
  const show = (demo: Demo, label: string): HTMLElement => {
    const c = el('canvas');
    const k = demo.wide ?? 1;
    Object.assign(c, { width: Math.round(SHOT.w * k), height: Math.round(SHOT.h * k) });
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', label);
    shows.push(new DemoShow(c, sheets, demo));
    return c;
  };
  const body = el('div', 'crew-body');
  const open = (next: StinkPage) => {
    page = next;
    shows = [];
    const name = FOE_NAMES[page.kind] ?? '';
    for (const b of tabs.querySelectorAll<HTMLElement>('button[data-kind]'))
      b.setAttribute('aria-pressed', String(b.dataset.kind === String(page.kind)));
    const sheet = sheets[FOE_PICTURES[page.kind] ?? 'sock'];
    const face = el('canvas');
    const high = (sheet?.info.h ?? 60) + 6;
    const tall = Math.max(78, Math.min(page.scene ? 170 : 108, high));
    Object.assign(face, { width: page.scene ? 210 : 150, height: tall, className: page.scene ? 'huge' : '' });
    const clips = HABITS.filter((c) => sheet?.info.clips[c]);
    me = {
      g: face.getContext('2d') as CanvasRenderingContext2D,
      scene: { layers: [{ sheet: FOE_PICTURES[page.kind] ?? 'sock', clips: clips.flatMap((c) => [c, c]) }] },
      foot: tall - 6 - Math.max(0, (sheet?.info.h ?? 0) - (sheet?.info.footY ?? 0)),
    };
    const about = el(
      'aside',
      'about',
      '',
      face,
      el('h2', '', name),
      el('p', '', page.line),
      button('Try it', () => tryIt(page), 'main'),
    );
    const great = el('p', 'great', 'Great: ');
    if (page.great.length === 4) great.append(el('b', '', 'everybody'));
    else for (const k of page.great) great.append(el('b', `hero-${k}`, HERO_NAMES[k] ?? ''));
    body.replaceChildren(
      about,
      el('div', 'answers', '',
        el('article', 'move watch', '', el('h3', '', 'Watch for'), show(page.watching, page.watch), el('p', '', page.watch)),
        el('article', 'move beat', '', el('h3', '', 'Beat it with'), show(page.beating, page.beat), el('p', '', page.beat), great),
      ),
    ); // prettier-ignore
  };
  const tabs = el('nav', 'crew-tabs');
  const known = PAGES.filter((p) => hasMet(p.kind));
  for (const p of PAGES) {
    const met = known.includes(p);
    const b = button('', () => met && open(p), met ? 'face' : 'face unmet');
    b.dataset.kind = String(p.kind);
    b.setAttribute('aria-label', met ? (FOE_NAMES[p.kind] ?? '') : 'Somebody you have not met yet');
    b.toggleAttribute('disabled', !met);
    const c = el('canvas');
    Object.assign(c, { width: 40, height: 40 });
    portrait(c, sheets[FOE_PICTURES[p.kind] ?? 'sock']);
    b.append(c);
    tabs.append(b);
  }
  tabs.append(button('Back', back, 'back'));
  root.append(tabs, body);
  open(page);
  addEventListener('keydown', function press(e) {
    if (!root.isConnected) return removeEventListener('keydown', press);
    const by = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0;
    if (by) open(known[(known.indexOf(page) + by + known.length) % known.length] as StinkPage);
  });
  let time = 0;
  runShows(root, () => {
    time += 1;
    if (me) drawScene(me.g, sheets, me.scene, time, me.g.canvas.width / 2, me.foot);
    return shows;
  });
  return root;
}
