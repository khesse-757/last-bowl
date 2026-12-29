import { HERO } from '../sim/state';
import { defaultTuning } from '../sim/tuning';
import { World } from '../sim/world';
import { el } from '../ui/dom';

export interface Edges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Keeps a phone from zooming, scrolling or selecting, and passes on the page events the game cares about. */
export function guardPage(root: HTMLElement, on: { resize: () => void; tapped: () => void; hidden: () => void }): void {
  addEventListener('resize', on.resize);
  addEventListener('orientationchange', () => setTimeout(on.resize, 200));
  // sound may only start inside a real tap. iPhones count the end of a touch, not its start.
  for (const type of ['touchend', 'click', 'keydown', 'pointerup'] as const) addEventListener(type, on.tapped, { capture: true });
  // no pinch, no double tap zoom, no long press menu
  for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart'] as const)
    root.addEventListener(type, (e) => {
      if (!(e.target as Element).closest?.('input, textarea')) e.preventDefault();
    });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) on.hidden();
  });
}

/** The same rule that shows the "turn your phone" cover in style.css. */
export const isTall = (): boolean => matchMedia('(orientation: portrait) and (max-width: 640px)').matches;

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
  return { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) };
}

/** The crew standing on the fall street, behind the title. */
export function titleWorld(): World {
  const w = new World(3, 2, [HERO.jarl, HERO.spider, HERO.ink, HERO.coach], defaultTuning());
  w.heroes.forEach((h, i) => Object.assign(h, { x: 370 + i * 74, safe: 0 }));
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
