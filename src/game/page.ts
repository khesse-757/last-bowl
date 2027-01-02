import { FLOOR, MENU } from '../sim/rooms';
import { HERO } from '../sim/state';
import { defaultTuning } from '../sim/tuning';
import { World } from '../sim/world';
import { canTouch, glass, layGlass, turnEdges, type Edges } from '../input/glass';
import { el } from '../ui/dom';
import { isFull } from './fullscreen';

/** Keeps a phone from zooming, scrolling or selecting, and passes on the page events the game cares about. */
export function guardPage(
  root: HTMLElement,
  on: { resize: () => void; tapped: () => void; hidden: () => void; shown: () => void; left: () => void },
): void {
  // toolbars slide and phones turn a moment after they say so
  const look = () => {
    on.resize();
    for (const ms of [120, 400]) setTimeout(on.resize, ms);
  };
  addEventListener('resize', look);
  addEventListener('orientationchange', look);
  visualViewport?.addEventListener('resize', look);
  for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
    document.addEventListener(type, () => {
      look();
      if (!isFull()) on.left();
    });
  // sound may only start inside a real tap. iPhones count the end of a touch, not its start.
  for (const type of ['touchend', 'click', 'keydown', 'pointerup'] as const) addEventListener(type, on.tapped, { capture: true });
  // no pinch, no double tap zoom, no long press menu
  for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart'] as const)
    root.addEventListener(type, (e) => {
      if (!(e.target as Element).closest?.('input, textarea')) e.preventDefault();
    });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) on.hidden();
    else on.shown();
  });
}

let otherWay = false;
/** Lays the game over the part of the page that can be seen, not the part under a toolbar. True if anything changed. */
export function fitPage(root: HTMLElement, probe: HTMLElement, mayTurn: boolean): boolean {
  const seen = visualViewport;
  const zoom = seen?.scale ?? 1;
  const width = Math.floor(seen ? seen.width * zoom : innerWidth);
  const height = Math.floor(seen ? seen.height * zoom : innerHeight);
  if (!width || !height) return false;
  const held = matchMedia('(pointer: coarse)').matches || (canTouch() && width <= 640);
  // the picture stays the way he last held it, whatever the phone thinks is up now
  if (width > height) otherWay = screen.orientation?.type === 'landscape-secondary';
  Object.assign(glass, layGlass(width, height, mayTurn && held, otherWay));
  const { width: w, height: h, turned, other } = glass;
  const e = safeArea(probe);
  const look = [w, h, turned, other, e.top, e.right, e.bottom, e.left, devicePixelRatio].join();
  if (root.dataset.look === look) return false;
  root.dataset.look = look;
  Object.assign(root.style, {
    width: `${w}px`,
    height: `${h}px`,
    transform: !turned ? '' : other ? `translateY(${height}px) rotate(-90deg)` : `translateX(${width}px) rotate(90deg)`,
  });
  for (const [name, px] of Object.entries(e)) root.style.setProperty(`--in-${name}`, `${px}px`);
  root.style.setProperty('--w', `${w}px`);
  root.style.setProperty('--h', `${h}px`);
  root.classList.toggle('turned', turned);
  root.classList.toggle('upright', h > w);
  root.classList.toggle('slim', h > w && w < 600);
  // too tall for the picture of the game: the poster stands behind the menus
  root.classList.toggle('posted', w / h < 1.6);
  // how large the menus are: a tablet lies a bit further away, a desk even more
  const unit = w >= 1100 && h >= 640 ? Math.min(2, Math.max(1, Math.min(w / 1280, h / 720))) : Math.min(w, h) >= 700 ? 1.25 : 1;
  root.style.setProperty('--u', String(Math.round(unit * 20) / 20));
  root.classList.toggle('low', h < 460);
  root.classList.toggle('short', h < 380);
  root.classList.toggle('tiny', h < 345);
  root.classList.toggle('big', w >= 1100 && h >= 640);
  return true;
}

/** Phones send no click for a second finger, so a button that matters mid game listens for the touch itself. */
export function onSecondFinger(target: HTMLElement, run: () => void): void {
  target.addEventListener(
    'touchend',
    (e) => {
      e.preventDefault(); // no click after this, so it runs once
      run();
    },
    { passive: false },
  );
}

/** An invisible box that measures the notch and the home bar. */
export function safeAreaProbe(): HTMLElement {
  const probe = el('div');
  const side = (name: string) => `env(safe-area-inset-${name})`;
  probe.style.cssText = `position:fixed;visibility:hidden;padding:${side('top')} ${side('right')} ${side('bottom')} ${side('left')}`;
  return probe;
}

export function safeArea(probe: HTMLElement): Edges {
  const s = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  const page = { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) };
  return glass.turned ? turnEdges(page, glass.other) : page;
}

/** The crew in front of the shop, behind the title. */
export function titleWorld(): World {
  const w = new World(3, MENU, [HERO.jarl, HERO.spider, HERO.ink, HERO.coach], defaultTuning());
  w.heroes.forEach((h, i) => Object.assign(h, { x: 525 + i * 50, y: FLOOR, grounded: 1, safe: 0 }));
  return w;
}

export function debugTools(current: () => World | undefined): [string, () => void][] {
  const use = (change: (w: World) => void) => () => {
    const w = current();
    if (w) change(w);
  };
  return [
    ['Fill gas', use((w) => w.heroes.forEach((h) => (h.gas = 100)))],
    ['No damage', use((w) => (w.safeMode = !w.safeMode))],
    ['Next wave', use((w) => !w.room.practice && ((w.foes = []), (w.run.spawned = 99)))],
  ];
}
