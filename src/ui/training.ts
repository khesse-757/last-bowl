import type { Sheet } from '../render/sheet';
import { clearOut, PARTNERS, summon } from '../sim/training';
import type { World } from '../sim/world';
import { FOE_NAMES, FOE_PICTURES } from './foes';
import { button, el } from './dom';

/** A row of faces in the training room. Tap one and he comes in. Keys 1 to 9 and minus do the same, 0 sends everybody home. */
export function trainingRow(sheets: Readonly<Record<string, Sheet>>, world: () => World | undefined): HTMLElement {
  const row = el('div', 'training');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Practice against');
  PARTNERS.forEach((kind, n) => {
    const b = button('', () => {
      const w = world();
      if (w) summon(w, kind);
      b.blur();
    });
    b.setAttribute('aria-label', FOE_NAMES[kind] ?? '');
    b.title = `${FOE_NAMES[kind] ?? ''} (${n < 9 ? n + 1 : '-'})`;
    const shot = el('canvas');
    Object.assign(shot, { width: 40, height: 40 });
    portrait(shot, sheets[FOE_PICTURES[kind] ?? 'sock']);
    b.append(shot);
    row.append(b);
  });
  const home = button('Clear', () => {
    const w = world();
    if (w) clearOut(w);
    home.blur();
  });
  row.append(home);
  return row;
}

/** Their first drawing, feet at the bottom. */
function portrait(shot: HTMLCanvasElement, sheet: Sheet | undefined): void {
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
