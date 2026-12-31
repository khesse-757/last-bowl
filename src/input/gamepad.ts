import { BTN } from '../sim/input';

const DEAD = 0.35;

export interface PadState {
  bits: number;
  start: boolean;
}

/** A jumps, X smashes, Y shoots, B is support, right shoulder is the Special. Down on the d-pad emotes, the stick crouches. */
export function readPad(pad: Pick<Gamepad, 'axes' | 'buttons'>): PadState {
  const down = (i: number) => pad.buttons[i]?.pressed ?? false;
  const [x = 0, y = 0] = pad.axes;
  let bits = 0;
  if (x < -DEAD || down(14)) bits |= BTN.left;
  if (x > DEAD || down(15)) bits |= BTN.right;
  if (y < -DEAD - 0.1 || down(12)) bits |= BTN.up;
  if (y > DEAD + 0.1) bits |= BTN.down;
  if (down(13)) bits |= BTN.emote;
  if (down(0)) bits |= BTN.jump;
  if (down(2)) bits |= BTN.smash;
  if (down(3)) bits |= BTN.shoot;
  if (down(1)) bits |= BTN.support;
  if (down(5)) bits |= BTN.special;
  if (down(8)) bits |= BTN.skip;
  return { bits, start: down(9) };
}

/** Calls back whenever a gamepad shows up or goes away. Returns a way to stop listening. */
export function onPads(change: (gone: boolean) => void): () => void {
  const stop = new AbortController();
  addEventListener('gamepadconnected', () => change(false), stop);
  addEventListener('gamepaddisconnected', () => change(true), stop);
  return () => stop.abort();
}

/** Every gamepad there is, with the number the browser gave it. */
export function readPads(): (PadState & { index: number })[] {
  if (typeof navigator.getGamepads !== 'function') return [];
  return navigator
    .getGamepads()
    .filter((p): p is Gamepad => !!p?.connected)
    .map((p) => ({ ...readPad(p), index: p.index }));
}
