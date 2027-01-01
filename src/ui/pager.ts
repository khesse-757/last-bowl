import { onGlass } from '../input/glass';
import { button, el } from './dom';

const GAP = 10;

/** How many whole cards fit in a space. Always at least one. */
export function cardsPerPage(width: number, height: number, narrowest: number, tallest: number): { cols: number; rows: number } {
  const count = (room: number, size: number) => Math.max(1, Math.floor((room + GAP) / (size + GAP)));
  return { cols: count(width, narrowest), rows: count(height, tallest) };
}

/**
 * Whole cards only, a page at a time: arrow buttons, dots, or a swipe. `everybody` holds the cards of all heroes. They are measured
 * and never seen, so every hero and every page has the same layout.
 */
export function pager(cards: HTMLElement[], everybody: HTMLElement[]): HTMLElement {
  const grid = el('div', 'moves', '', ...cards);
  const ruler = el('div', 'moves ruler', '', ...everybody);
  ruler.setAttribute('aria-hidden', 'true');
  const dots = el('span', 'dots');
  dots.setAttribute('role', 'status');
  const back = button('<', () => turn(-1));
  const next = button('>', () => turn(1));
  back.setAttribute('aria-label', 'Previous moves');
  next.setAttribute('aria-label', 'More moves');
  const root = el('div', 'pager', '', ruler, grid, el('nav', 'pages', '', back, dots, next));
  let first = 0;
  let size = 1;

  /** The largest picture that leaves room for everybody's cards. Pixels stay whole on every screen. */
  const scale = (cols: number, height: number): { tallest: number; zoom: number } => {
    const dots = Math.max(1, Math.round(devicePixelRatio));
    const room = (grid.clientWidth - GAP * (cols - 1)) / cols;
    let tallest = 0;
    for (let k = 4 * dots; k > 0; k--) {
      // the outer edge of a picture is empty, so a little of it may be cut
      if ((k / dots) * 130 > room && k > 1) continue;
      ruler.style.setProperty('--s', String(k / dots));
      tallest = Math.max(...everybody.map((c) => c.offsetHeight));
      if (tallest <= height || k === 1) return { tallest, zoom: k / dots };
    }
    return { tallest, zoom: 1 };
  };
  const show = () => {
    const pages = Math.ceil(cards.length / size);
    const page = Math.floor(first / size);
    cards.forEach((c, i) => (c.hidden = Math.floor(i / size) !== page));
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
    // a few large cards or many small ones: whatever leaves the least of the screen empty
    let best = 0;
    const unit = parseFloat(getComputedStyle(grid).getPropertyValue('--u')) || 1;
    const most = cardsPerPage(width, height, width > 700 ? 230 * unit : 168, 1).cols;
    let shown = 0;
    // one wide card is only for a screen where two would have pictures of half a size
    for (let cols = most; cols > 0 && (cols >= Math.min(2, most) || shown < 1); cols--) {
      ruler.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      const { tallest, zoom } = scale(cols, height);
      const { rows } = cardsPerPage(width, height, 1, tallest);
      const full = Math.min(1, (rows * tallest) / height) + 0.02 * cols * rows;
      const clearer = best > 0 && shown < 1 && zoom >= 1 && tallest <= height;
      if (!clearer && (tallest > height ? best : full <= best)) continue;
      best = full;
      shown = zoom;
      size = cols * rows;
      grid.style.gridTemplateColumns = ruler.style.gridTemplateColumns;
      grid.style.gridAutoRows = `${Math.min(tallest, height)}px`;
      grid.style.setProperty('--s', String(zoom));
    }
    show();
  };

  new ResizeObserver(fit).observe(grid);
  // button names change length when the player picks up something else
  new MutationObserver(fit).observe(ruler, { childList: true, subtree: true });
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
  return root;
}
