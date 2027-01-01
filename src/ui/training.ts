import type { Sheet } from '../render/sheet';
import { AT_ONCE, atOnce, clearOut, PARTNERS, picked, setAtOnce, toggle } from '../sim/training';
import type { World } from '../sim/world';
import { FOE_NAMES, FOE_PICTURES } from './foes';
import { button, el } from './dom';
import { pageScreen } from './page';

/** The keys that switch them, in the same order. */
export const PARTNER_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '=', '[', ']'] as const;

/** Who comes in the Back Room: a grid of faces. A gold one keeps coming until it is tapped again. The game waits behind it. */
export function callScreen(sheets: Readonly<Record<string, Sheet>>, w: World, done: () => void): HTMLElement {
  const faces = PARTNERS.map((kind) => {
    const b = button('', () => (toggle(w, kind), refresh()), 'guest');
    const shot = el('canvas');
    Object.assign(shot, { width: 40, height: 40 });
    portrait(shot, sheets[FOE_PICTURES[kind] ?? 'sock']);
    b.append(shot, el('small', '', FOE_NAMES[kind] ?? ''));
    return [kind, b] as const;
  });
  const counts = AT_ONCE.map((n) => {
    const b = button(`x${n}`, () => (setAtOnce(w, n), refresh()), 'count');
    b.setAttribute('aria-label', `${n} at a time`);
    return [n, b] as const;
  });
  const foot = el(
    'div',
    'call-foot',
    '',
    button('Fight', done, 'main'),
    el('div', 'counts', '', ...counts.map(([, b]) => b)),
    button('Nobody', () => (clearOut(w), refresh())),
  );
  function refresh(): void {
    for (const [kind, b] of faces) b.setAttribute('aria-pressed', String(picked(w, kind)));
    for (const [n, b] of counts) b.setAttribute('aria-pressed', String(atOnce(w) === n));
  }
  refresh();
  return pageScreen({
    title: 'Call somebody',
    back: done,
    body: [el('div', 'guests', '', ...faces.map(([, b]) => b))],
    foot,
    name: 'call-page',
  });
}

/** Their first drawing, feet at the bottom. */
export function portrait(shot: HTMLCanvasElement, sheet: Sheet | undefined): void {
  const texture = sheet?.color[sheet.info.clips.idle?.frames[0] ?? 0];
  const image = texture?.source.resource as CanvasImageSource | undefined;
  if (!sheet || !texture || !image) return;
  const { frame } = texture;
  const big = sheet.info.w > 90;
  if (big) {
    const s = 40 / Math.max(frame.width, frame.height);
    const [gw, gh] = [frame.width * s, frame.height * s];
    shot.getContext('2d')?.drawImage(image, frame.x, frame.y, frame.width, frame.height, (40 - gw) / 2, (40 - gh) / 2, gw, gh);
    return;
  }
  const { footX, footY } = sheet.info;
  shot.getContext('2d')?.drawImage(image, frame.x + footX - 20, frame.y + footY - 37, 40, 40, 0, 0, 40, 40);
}
