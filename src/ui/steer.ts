import { onGlass } from '../input/glass';
import { BTN } from '../sim/input';

const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
type Way = keyof typeof WAYS;
const KEYS: Readonly<Record<string, Way>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const BITS: readonly (readonly [number, Way])[] = [[BTN.up, 'up'], [BTN.down | BTN.emote, 'down'], [BTN.left, 'left'], [BTN.right, 'right']]; // prettier-ignore
/** Steps until a held stick moves again: the first time, and after that. */
const AGAIN = { first: 22, next: 8 } as const;
/** Milliseconds in which a thumb from the fight cannot move to another button. */
const EARLY = 700;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The nearest one in a direction. What lies in the same row or column wins over what is only close. */
export function nearest(from: Box, all: readonly Box[], way: Way): number {
  const [dx, dy] = WAYS[way];
  const gap = (a: number, al: number, b: number, bl: number) => Math.max(0, b - (a + al), a - (b + bl));
  // a wide button with a row to itself is below everybody in the row above
  const alone = (b: Box) => all.every((o) => o === b || gap(o.y, o.h, b.y, b.h) > 0) && gap(from.y, from.h, b.y, b.h) > 0;
  let best = -1;
  let least = Infinity;
  all.forEach((to, i) => {
    const along = dx ? (to.x + to.w / 2 - from.x - from.w / 2) * dx : (to.y + to.h / 2 - from.y - from.h / 2) * dy;
    // it has to lie on that side, not only a little
    const clear = dx ? (dx > 0 ? to.x - from.x - from.w : from.x - to.x - to.w) : dy > 0 ? to.y - from.y - from.h : from.y - to.y - to.h;
    if (along <= 1 || clear < -6) return;
    const row = !dx && alone(to);
    const aside = dx ? gap(from.y, from.h, to.y, to.h) : row ? 0 : gap(from.x, from.w, to.x, to.w);
    // sideways only means next to it, not somewhere up in a corner
    if (dx && aside > from.h) return;
    const off = row ? 0 : dx ? Math.abs(to.y + to.h / 2 - from.y - from.h / 2) : Math.abs(to.x + to.w / 2 - from.x - from.w / 2);
    const cost = Math.max(0, clear) + aside * 4 + off * 0.3;
    if (cost < least) [least, best] = [cost, i];
  });
  return best;
}

/** One way to move through every menu: arrows and Enter, or the stick and A. Escape and B go back. */
export class Steer {
  /** Somebody moves with keys or a gamepad right now, so there is a frame around what he is on. */
  private on = false;
  private was = 0;
  private wait = 0;
  /** What somebody pressed last on each screen, so coming back finds it again. */
  private readonly last = new Map<string, string>();

  /** What was held when this screen came up. It does nothing until it is let go. */
  private stale = 0;
  private arrived = true;
  private keyHeld = true;
  /** A screen that comes up in the middle of a fight: for a moment nothing moves, and it remembers nothing. */
  private calm = false;
  private since = 0;
  private taken = false;

  constructor(
    private readonly root: HTMLElement,
    /** `deaf`: pictures that only listen to Skip. `owned`: the game itself answers Escape. */
    private readonly ask: { deaf: () => boolean; owned: () => boolean } = { deaf: () => false, owned: () => false },
  ) {
    // asked before anybody answers: one Escape must not go back twice
    addEventListener('keydown', () => (this.taken = this.ask.owned()), { capture: true });
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('pointerdown', () => this.use(false), { capture: true });
    root.addEventListener(
      'click',
      (e) => {
        const b = (e.target as Element).closest?.('button');
        const layer = this.layer();
        if (b && layer && !this.calm && !b.matches('.back, .leave, .resume')) this.last.set(nameOf(layer), b.textContent ?? '');
      },
      { capture: true },
    );
  }

  /** True while A belongs to a button and not to the game behind it. */
  get aims(): boolean {
    return this.on && !!this.here();
  }

  /** What is on top: a card over a screen, or the screen. */
  private layer(): HTMLElement | null {
    return [...this.root.querySelectorAll<HTMLElement>('.screen, .vibe-veil')].at(-1) ?? null;
  }
  private all(): HTMLElement[] {
    const list = this.layer()?.querySelectorAll<HTMLElement>('button, input, select') ?? [];
    return [...list].filter((b) => !(b as HTMLButtonElement).disabled && b.getClientRects().length > 0);
  }
  private here(): HTMLElement | null {
    const now = document.activeElement as HTMLElement | null;
    return now && this.all().includes(now) ? now : null;
  }
  private use(on: boolean): void {
    this.on = on;
    this.root.classList.toggle('steered', on);
  }

  /** A new screen is up. Whoever does not use a finger is on something at once, unless a fight button would press it. */
  arrive(calm: boolean): void {
    Object.assign(this, { calm, arrived: true, keyHeld: true, since: performance.now() });
    if (!this.on || calm || this.here()) return;
    this.start();
  }
  /** The next time this page opens it starts on its first button. */
  forget(title: string): void {
    for (const name of this.last.keys()) if (name.endsWith(` ${title}`)) this.last.delete(name);
  }
  private start(): void {
    const all = this.all();
    const layer = this.layer();
    const known = layer && this.last.get(nameOf(layer));
    const to =
      all.find((b) => known && b.textContent === known) ??
      all.find((b) => b.classList.contains('main')) ??
      all.find((b) => !b.classList.contains('back')) ??
      all[0];
    if (to) this.go(to);
  }
  private go(to: HTMLElement): void {
    to.focus({ preventScroll: true });
    to.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // a page that only shows something opens as soon as you are on its name
    if ('look' in to.dataset) to.click();
  }

  private move(way: Way): void {
    this.use(true);
    const from = this.here();
    if (!from) return this.start();
    if (from instanceof HTMLInputElement && from.type === 'range' && (way === 'left' || way === 'right')) {
      if (way === 'left') from.stepDown();
      else from.stepUp();
      from.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const others = this.all().filter((b) => b !== from);
    const at = nearest(boxOf(from), others.map(boxOf), way);
    const to = others[at];
    if (to) this.go(to);
  }

  private get early(): boolean {
    return this.calm && performance.now() - this.since < EARLY;
  }

  private back(): void {
    this.layer()?.querySelector<HTMLElement>('button.back, button.resume')?.click();
  }

  /** A on a button presses it. On a list it takes the next one. */
  private press(b: HTMLElement): void {
    if (!(b instanceof HTMLSelectElement)) return b.click();
    b.selectedIndex = (b.selectedIndex + 1) % b.options.length;
    b.dispatchEvent(new Event('change', { bubbles: true }));
  }

  private key(e: KeyboardEvent): void {
    if (!this.layer() || e.ctrlKey || e.metaKey || e.altKey || this.ask.deaf()) return;
    if (!e.repeat) this.keyHeld = false;
    const at = e.target as HTMLElement;
    const typing = at instanceof HTMLSelectElement || (at instanceof HTMLInputElement && at.type !== 'range');
    const way = KEYS[e.key];
    if (way && !(typing && way !== 'up' && way !== 'down')) {
      e.preventDefault();
      return this.keyHeld || this.early ? undefined : this.move(way);
    }
    if (e.key === 'Enter' && this.keyHeld) return e.preventDefault();
    if (e.key === 'Tab' || e.key === 'Enter') this.use(true);
    if (e.key === 'Escape' && !this.taken) this.back();
  }

  /** Once a step: what all gamepads hold together. */
  pads(held: number): void {
    this.stale = this.arrived ? held : this.stale & held;
    this.arrived = false;
    const bits = held & ~this.stale;
    const fresh = bits & ~this.was;
    this.was = bits;
    if (!this.layer() || this.early) return;
    const way = BITS.find(([b]) => bits & b);
    if (!way) this.wait = 0;
    else if (fresh & way[0] || --this.wait <= 0) {
      this.wait = fresh & way[0] ? AGAIN.first : AGAIN.next;
      this.move(way[1]);
    }
    if (fresh & BTN.jump) {
      const here = this.here();
      if (this.on && here) this.press(here);
      else if (this.layer()?.querySelector('.anywhere')) this.layer()?.querySelector<HTMLElement>('.anywhere')?.click();
      if (!this.on) this.use(true);
    }
    if (fresh & BTN.support) this.back();
  }
}

const nameOf = (layer: HTMLElement): string => `${layer.className} ${layer.querySelector('h1, h2')?.textContent ?? ''}`;
function boxOf(b: HTMLElement): Box {
  const r = b.getBoundingClientRect();
  // on a phone that lies on its side the page is turned
  const [p, q] = [onGlass({ clientX: r.left, clientY: r.top }), onGlass({ clientX: r.right, clientY: r.bottom })];
  return { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(q.x - p.x), h: Math.abs(q.y - p.y) };
}
