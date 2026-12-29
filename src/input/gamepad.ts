import { BTN } from '../sim/input';

const DEAD = 0.35;

export interface PadState {
  bits: number;
  start: boolean;
}

/** Standard mapping: X attacks, A jumps, Y is the special. Shoulder buttons work too. Down on the d-pad emotes, the stick crouches. */
export function readPad(pad: Pick<Gamepad, 'axes' | 'buttons'>): PadState {
  const down = (i: number) => pad.buttons[i]?.pressed ?? false;
  const [x = 0, y = 0] = pad.axes;
  let bits = 0;
  if (x < -DEAD || down(14)) bits |= BTN.left;
  if (x > DEAD || down(15)) bits |= BTN.right;
  if (y < -DEAD - 0.1 || down(12)) bits |= BTN.up;
  if (y > DEAD + 0.1) bits |= BTN.down;
  if (down(13)) bits |= BTN.emote;
  if (down(2) || down(5)) bits |= BTN.attack;
  if (down(0) || down(1)) bits |= BTN.jump;
  if (down(3) || down(7)) bits |= BTN.special;
  return { bits, start: down(9) };
}

export function readPads(): PadState[] {
  if (typeof navigator.getGamepads !== 'function') return [];
  return navigator
    .getGamepads()
    .filter((p): p is Gamepad => !!p?.connected)
    .map(readPad);
}
