import { onGlass } from '../input/glass';
import { button, el } from './dom';

const GAP = 10;

/** How many whole cards fit in a space. Always at least one. */
export function cardsPerPage(width: number, height: number, narrowest: number, tallest: number): { cols: number; rows: number } {
  const count = (room: number, size: number) => Math.max(1, Math.floor((room + GAP) / (size + GAP)));
  return { cols: count(width, narrowest), rows: count(height, tallest) };
}

/** Whole cards only, a page at a time: arrow buttons, dots, a swipe, or the left and right keys. */
export function pager(cards: HTMLElement[]): HTMLElement {
  const grid = el('div', 'moves', '', ...cards);
  const dots = el('span', 'dots');
  dots.setAttribute('role', 'status');
  const back = button('<', () => turn(-1));
  const next = button('>', () => turn(1));
  back.setAttribute('aria-label', 'Previous moves');
  next.setAttribute('aria-label', 'More moves');
  const root = el('div', 'pager', '', grid, el('nav', 'pages', '', back, dots, next));
  let first = 0;
  let size = 1;
  let across = 1;

  /** The largest picture that leaves room for these cards. Pixels stay whole on every screen. Returns the tallest card. */
  const scale = (shown: HTMLElement[], cols: number, height: number): number => {
    const dots = Math.max(1, Math.round(devicePixelRatio));
    const room = (grid.clientWidth - GAP * (cols - 1)) / cols;
    let tallest = 0;
    for (let k = 2 * dots; k > 0; k--) {
      // the outer edge of a picture is empty, so a little of it may be cut
      if ((k / dots) * 130 > room && k > 1) continue;
      grid.style.setProperty('--s', String(k / dots));
      tallest = Math.max(...shown.map((c) => c.offsetHeight));
      if (tallest <= height) break;
    }
    return tallest;
  };
  const show = () => {
    const pages = Math.ceil(cards.length / size);
    const page = Math.floor(first / size);
    cards.forEach((c, i) => (c.hidden = Math.floor(i / size) !== page));
    const rows = size / across;
    scale(cards.filter((c) => !c.hidden), across, (grid.clientHeight - GAP * (rows - 1)) / rows); // prettier-ignore
    dots.setAttribute('aria-label', `Page ${page + 1} of ${pages}`);
    dots.dataset.at = `${page + 1}/${pages}`;
    dots.replaceChildren(...Array.from({ length: pages }, (_, i) => el('i', i === page ? 'on' : '')));
    back.disabled = page === 0;
    next.disabled = page === pages - 1;
  };
  const turn = (by: number) => {
    const to = (Math.floor(first / size) + by) * size;
    if (to < 0 || to >= cards.length) return;
    first = to;
    show();
  };
  const fit = () => {
    const { clientWidth: width, clientHeight: height } = grid;
    if (!width || !height) return;
    for (const c of cards) c.hidden = false;
    across = cardsPerPage(width, height, width > 900 ? 288 : 168, 1).cols;
    grid.style.gridTemplateColumns = `repeat(${across}, minmax(0, 1fr))`;
    size = across * cardsPerPage(width, height, 1, scale(cards, across, height)).rows;
    show();
  };

  new ResizeObserver(fit).observe(grid);
  // button names change length when the player picks up something else
  new MutationObserver(fit).observe(grid, { childList: true, subtree: true });
  void document.fonts.ready.then(fit);

  let from: { x: number; y: number } | null = null;
  grid.addEventListener('pointerdown', (e) => (from = onGlass(e)));
  addEventListener('pointerup', function lift(e) {
    if (!root.isConnected) return removeEventListener('pointerup', lift);
    const to = onGlass(e);
    const dx = from ? to.x - from.x : 0;
    if (from && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(to.y - from.y)) turn(dx < 0 ? 1 : -1);
    from = null;
  });
  addEventListener('keydown', function press(e) {
    if (!root.isConnected) return removeEventListener('keydown', press);
    if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
    e.preventDefault();
    turn(e.code === 'ArrowRight' ? 1 : -1);
  });
  return root;
}
