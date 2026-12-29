import { readPads } from './gamepad';
import { Keyboard } from './keyboard';
import type { Device, Guide } from './layouts';
import { TouchControls } from './touch';

export const canTouch = (): boolean => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

/** Every way to press a button, as one number. Also remembers which one was used last, so hints name the right keys. */
export class Controls {
  readonly touch: TouchControls;
  readonly guide: Guide = { device: canTouch() ? 'touch' : 'keys', layout: 0 };
  private readonly keyboard: Keyboard;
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
    this.keyboard.enabled = this.touch.enabled = on;
    this.keyboard.clear();
    this.touch.clear();
  }

  read(): number {
    const pads = readPads();
    if (pads.some((p) => p.bits || p.start)) this.use('pad');
    const start = pads.some((p) => p.start);
    if (start && !this.startHeld) this.pause();
    this.startHeld = start;
    return this.keyboard.read() | this.touch.read() | (pads[0]?.bits ?? 0);
  }
}
