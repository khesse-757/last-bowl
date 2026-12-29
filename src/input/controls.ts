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
  ) {
    this.keyboard = new Keyboard(pause);
    this.touch = new TouchControls(root);
    const use = (device: Device) => () => (this.guide.device = device);
    addEventListener('touchstart', use('touch'), { capture: true, passive: true });
    addEventListener('keydown', use('keys'), { capture: true });
    addEventListener('mousedown', () => canTouch() || use('keys')(), { capture: true });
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
    if (pads.some((p) => p.bits || p.start)) this.guide.device = 'pad';
    const start = pads.some((p) => p.start);
    if (start && !this.startHeld) this.pause();
    this.startHeld = start;
    return this.keyboard.read() | this.touch.read() | (pads[0]?.bits ?? 0);
  }
}
