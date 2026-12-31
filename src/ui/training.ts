import type { Sheet } from '../render/sheet';
import { AT_ONCE, atOnce, clearOut, PARTNERS, picked, setAtOnce, toggle } from '../sim/training';
import type { World } from '../sim/world';
import { FOE_NAMES, FOE_PICTURES } from './foes';
import { button, el } from './dom';

/** The keys that switch them, in the same order. */
export const PARTNER_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '=', '[', ']'] as const;

/** A row of faces in the training room. A gold one keeps coming until it is tapped again. Next to them: how many at a time, and Clear. */
export function trainingRow(
  sheets: Readonly<Record<string, Sheet>>,
  world: () => World | undefined,
): { root: HTMLElement; refresh: () => void } {
  const root = el('div', 'training');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Practice against');
  const use = (change: (w: World) => void) => {
    const w = world();
    if (w) change(w);
    refresh();
  };
  const faces = PARTNERS.map((kind, n) => {
    const b = button('', () => (use((w) => toggle(w, kind)), b.blur()));
    b.setAttribute('aria-label', FOE_NAMES[kind] ?? '');
    b.title = `${FOE_NAMES[kind] ?? ''} (${PARTNER_KEYS[n]})`;
    const shot = el('canvas');
    Object.assign(shot, { width: 40, height: 40 });
    portrait(shot, sheets[FOE_PICTURES[kind] ?? 'sock']);
    b.append(shot);
    return [kind, b] as const;
  });
  const counts = AT_ONCE.map((n) => {
    const b = button(`x${n}`, () => (use((w) => setAtOnce(w, n)), b.blur()), 'count');
    b.setAttribute('aria-label', `${n} at a time`);
    return [n, b] as const;
  });
  const home = button('Clear', () => (use(clearOut), home.blur()), 'clear');
  root.append(...faces.map(([, b]) => b), ...counts.map(([, b]) => b), home);
  function refresh(): void {
    const w = world();
    if (!w) return;
    for (const [kind, b] of faces) b.setAttribute('aria-pressed', String(picked(w, kind)));
    for (const [n, b] of counts) b.setAttribute('aria-pressed', String(atOnce(w) === n));
  }
  refresh();
  return { root, refresh };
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
