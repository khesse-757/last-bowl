import { readPads } from './gamepad';
import { canTouch } from './glass';
import { Keyboard } from './keyboard';
import type { Device, Guide } from './layouts';
import { Hands } from './seats';
import { TouchControls } from './touch';

/** Every way to press a button, as one number. Also remembers which one was used last, so hints name the right keys. */
export class Controls {
  readonly touch: TouchControls;
  readonly guide: Guide = { device: canTouch() ? 'touch' : 'keys', layout: 0 };
  private readonly keyboard: Keyboard;
  private readonly hands = new Hands();
  private startHeld = false;

  constructor(
    root: HTMLElement,
    private readonly pause: () => void,
    /** Called when the player picks up something else. */
    private readonly changed: () => void,
  ) {
    this.keyboard = new Keyboard(pause);
    this.touch = new TouchControls(root);
    addEventListener('touchstart', () => this.use('touch'), { capture: true, passive: true });
    addEventListener('keydown', () => this.use('keys'), { capture: true });
    // a mouse says nothing about what plays the game, so clicking a menu changes no names
  }

  private use(device: Device): void {
    if (this.guide.device === device) return;
    this.guide.device = device;
    this.changed();
  }

  set layout(n: number) {
    this.guide.layout = this.keyboard.layout = n;
    this.keyboard.clear();
  }

  enable(on: boolean): void {
    // from one scene straight into the next: a thumb that holds right keeps holding right
    if (on && this.keyboard.enabled) return;
    this.keyboard.enabled = this.touch.enabled = on;
    this.keyboard.clear();
    this.touch.clear();
  }

  /** A run starts: everyone gets something to hold, and keeps it. */
  deal(people: number): void {
    this.hands.deal(people, readPads().map((p) => p.index)); // prettier-ignore
  }

  /** People whose gamepad is gone, first person is 0. */
  lost(): number[] {
    this.hands.update(readPads().map((p) => p.index));
    return this.hands.lost();
  }

  /** The buttons of everyone at this screen, first person first. */
  read(): number[] {
    const pads = readPads();
    this.hands.update(pads.map((p) => p.index));
    const held = this.hands.pads.map((n) => pads.find((p) => p.index === n));
    const [first] = held;
    if (first && (first.bits || first.start)) this.use('pad');
    const start = pads.some((p) => p.start);
    if (start && !this.startHeld) this.pause();
    this.startHeld = start;
    return held.map((pad, i) => (i ? 0 : this.keyboard.read() | this.touch.read()) | (pad?.bits ?? 0));
  }
}
