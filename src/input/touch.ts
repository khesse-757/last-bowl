import type { Settings } from '../game/settings';
import { BTN } from '../sim/input';
import { onGlass } from './glass';
import { TouchReader, type Pad, type TouchLayout } from './touchReader';

const BUTTONS = [
  { name: 'jump', bit: BTN.jump, label: 'Jump', size: 78 },
  { name: 'smash', bit: BTN.smash, label: 'Smash', size: 78 },
  { name: 'shoot', bit: BTN.shoot, label: 'Shoot', size: 78 },
  { name: 'support', bit: BTN.support, label: 'Support', size: 66 },
] as const;
/** The one button above the row, in the dip between Smash and Shoot. */
const SPECIAL = { name: 'special', bit: BTN.special, label: 'Special', size: 62 } as const;

/** How much Special grows when it is the only thing left to press. */
const CALL = 1.6;

interface Inset {
  left: number;
  right: number;
  bottom: number;
}

/** One row of buttons along the bottom, and Special above it. The stick gets its half of the screen, or what the buttons leave of it. */
export function arrange(width: number, height: number, inset: Inset, s: Settings, call = false): Omit<TouchLayout, 'spots'> {
  const gap = 10;
  let edge = (s.leftHanded ? inset.left : inset.right) + 12;
  const pads: Pad[] = BUTTONS.map((b) => {
    const size = b.size * s.buttonSize;
    const x = s.leftHanded ? edge + size / 2 : width - edge - size / 2;
    edge += size + gap;
    return { bit: b.bit, x, y: height - Math.max(8, inset.bottom * 0.6) - size / 2, r: size / 2 };
  });
  const [jump, smash, shoot] = pads as [Pad, Pad, Pad];
  // on a short screen it would sit on the lane, so it shrinks a little
  const r = (SPECIAL.size * s.buttonSize * Math.max(0.84, Math.min(1, height / 375)) * (call ? CALL : 1)) / 2;
  // the big one moves a step to the edge, or it would sit on whoever stands at the end of the bowl
  const x = (smash.x + (call ? jump : shoot).x) / 2;
  // as low as it goes without touching its neighbors
  pads.push({ bit: SPECIAL.bit, x, y: smash.y - Math.sqrt((smash.r + r + 7) ** 2 - (smash.x - x) ** 2), r });
  const half = width / 2;
  return s.leftHanded
    ? { pads, stickFrom: Math.max(half, edge), stickTo: width }
    : { pads, stickFrom: 0, stickTo: Math.min(half, width - edge) };
}

/** Buttons, panels and the tuning drawer handle their own touches. */
const onMenu = (target: EventTarget | null): boolean => !!(target as Element | null)?.closest?.('button, input, .panel, .debug');

/** On screen controls: a stick that appears under the left thumb and five buttons under the right one. */
export class TouchControls {
  readonly root = document.createElement('div');
  private readonly reader = new TouchReader();
  private readonly base = document.createElement('div');
  private readonly knob = document.createElement('div');
  private readonly buttons = new Map<number, HTMLElement>();
  private tapped = 0;
  private calls = false;
  private placed: Parameters<TouchControls['place']> | null = null;
  private last = 0;
  enabled = false;

  constructor(surface: HTMLElement) {
    this.root.className = 'touch';
    this.root.setAttribute('aria-hidden', 'true');
    this.base.className = 'stick';
    this.knob.className = 'knob';
    this.base.append(this.knob);
    this.root.append(this.base);
    for (const b of [...BUTTONS, SPECIAL]) {
      const el = document.createElement('div');
      el.className = `pad pad-${b.name}`;
      el.innerHTML = `<i></i><span>${b.label}</span>`;
      this.buttons.set(b.bit, el);
      this.root.append(el);
    }
    const read = (e: TouchEvent) => {
      if (!this.enabled || onMenu(e.target)) return;
      // stops scrolling, zooming, text selection and the long press menu
      if (e.cancelable) e.preventDefault();
      const fingers = [...e.touches].filter((t) => !onMenu(t.target)).map((t) => ({ id: t.identifier, ...onGlass(t) }));
      const bits = this.reader.update(fingers);
      this.tapped |= bits & ~this.last;
      this.last = bits;
      this.show();
    };
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const)
      surface.addEventListener(type, read, { passive: false });
    addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => this.clear());
  }

  clear(): void {
    this.reader.clear();
    this.tapped = this.last = 0;
    this.show();
  }

  /** Taps shorter than a step still count once. */
  read(): number {
    const bits = this.reader.bits | this.tapped;
    this.tapped = 0;
    return this.enabled ? bits : 0;
  }

  /** Buttons in one row along the bottom, below the lane. Tapping your own portrait emotes. */
  place(width: number, height: number, inset: Inset, s: Settings, portrait: { x: number; y: number }): void {
    this.placed = [width, height, inset, s, portrait];
    const { pads, stickFrom, stickTo } = arrange(width, height, inset, s, this.calls);
    for (const p of pads) {
      const el = this.buttons.get(p.bit);
      if (el) el.style.cssText = `width:${p.r * 2}px;height:${p.r * 2}px;left:${p.x - p.r}px;top:${p.y - p.r}px`;
    }
    this.reader.layout = { stickFrom, stickTo, pads, spots: [{ bit: BTN.emote, ...portrait, r: 30 }] };
    const x = s.leftHanded ? width - inset.right - 92 : inset.left + 92;
    this.base.style.setProperty('--rest-x', `${x}px`);
    this.base.style.setProperty('--rest-y', `${height - Math.max(8, inset.bottom * 0.6) - 46}px`);
  }

  /** Lights the support button and fills the ring around Special. `gas` and `special` are 0 to 100. */
  meter(gas: number, support: number, boost: number, special: number): void {
    const ring = this.buttons.get(BTN.special);
    ring?.classList.toggle('ready', special >= 100);
    ring?.style.setProperty('--fill', String(special / 100));
    const pad = this.buttons.get(BTN.support);
    pad?.classList.toggle('ready', gas >= support);
    pad?.classList.toggle('full', gas >= 99.5);
    pad?.style.setProperty('--fill', String(Math.min(1, gas / support)));
    this.buttons.get(BTN.jump)?.classList.toggle('ready', gas >= boost);
  }

  /** Special is the only thing left to press: it grows, and the thumb that rests there has to press again. */
  call(on: boolean): void {
    if (on === this.calls) return;
    this.calls = on;
    this.root.classList.toggle('call', on);
    if (this.placed) this.place(...this.placed);
    if (on) {
      this.reader.rest();
      this.tapped = this.last = 0;
      this.show();
    }
  }

  /** In some rooms only a few buttons do anything. The others look switched off. */
  works(bits: number): void {
    for (const [bit, el] of this.buttons) el.classList.toggle('off', !(bits & bit));
  }

  /** What the lesson is about glows. */
  point(bits: number): void {
    for (const [bit, el] of this.buttons) el.classList.toggle('now', !!(bits & bit));
  }

  private show(): void {
    const { stick, bits } = this.reader;
    this.base.classList.toggle('held', !!stick);
    if (stick) {
      this.base.style.transform = `translate(${stick.x0}px, ${stick.y0}px)`;
      this.knob.style.transform = `translate(${stick.x - stick.x0}px, ${stick.y - stick.y0}px)`;
    } else this.base.style.transform = this.knob.style.transform = '';
    for (const [bit, el] of this.buttons) el.classList.toggle('held', !!(bits & bit));
  }
}
