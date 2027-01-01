import { BTN } from '../sim/input';

export type Device = 'touch' | 'keys' | 'pad';
export type Action = 'move' | 'up' | 'down' | 'jump' | 'smash' | 'shoot' | 'support' | 'emote' | 'special';

export interface KeyLayout {
  name: string;
  /** This key jumps, and aims up while Shoot is held. */
  up: string;
  keys: Readonly<Record<string, number>>;
  labels: Readonly<Record<Action, string>>;
}

export const LAYOUTS: readonly KeyLayout[] = [
  {
    name: 'Arrows and A S D',
    up: 'ArrowUp',
    keys: {
      ArrowLeft: BTN.left, ArrowRight: BTN.right, ArrowDown: BTN.down, Space: BTN.jump,
      KeyA: BTN.smash, KeyS: BTN.shoot, KeyD: BTN.support, KeyE: BTN.emote, Enter: BTN.skip, KeyF: BTN.special,
    }, // prettier-ignore
    labels: {
      move: 'Left / Right', up: 'Up', down: 'Down', jump: 'Up', smash: 'A', shoot: 'S', support: 'D', emote: 'E', special: 'F',
    }, // prettier-ignore
  },
  {
    name: 'W A S D and J K L',
    up: 'KeyW',
    keys: {
      KeyA: BTN.left, KeyD: BTN.right, KeyS: BTN.down, Space: BTN.jump,
      KeyJ: BTN.smash, KeyK: BTN.shoot, KeyL: BTN.support, KeyE: BTN.emote, Enter: BTN.skip, Semicolon: BTN.special,
    }, // prettier-ignore
    labels: {
      move: 'A / D', up: 'W', down: 'S', jump: 'W', smash: 'J', shoot: 'K', support: 'L', emote: 'E', special: ';',
    }, // prettier-ignore
  },
];

const TOUCH: KeyLayout['labels'] = {
  move: 'Stick', up: 'Stick up', down: 'Stick down', jump: 'Jump', smash: 'Smash', shoot: 'Shoot', support: 'Support',
  emote: 'Tap your face', special: 'Special',
}; // prettier-ignore
const PAD: KeyLayout['labels'] = {
  move: 'Left stick', up: 'Stick up', down: 'Stick down', jump: 'A', smash: 'X', shoot: 'Y', support: 'B',
  emote: 'D-pad down', special: 'Right shoulder',
}; // prettier-ignore

/** What the player is holding right now. Every screen that names a button reads this. */
export interface Guide {
  device: Device;
  layout: number;
}

export const layoutOf = (n: number): KeyLayout => LAYOUTS[n] ?? (LAYOUTS[0] as KeyLayout);

export function keyFor(g: Guide, action: Action): string {
  const labels = g.device === 'touch' ? TOUCH : g.device === 'pad' ? PAD : layoutOf(g.layout).labels;
  return labels[action];
}

/** Splits "{down} + {smash}" into plain words and button names. */
export function keyParts(g: Guide, pattern: string): { text: string; key: boolean }[] {
  return pattern
    .split(/(\{\w+\})/)
    .filter(Boolean)
    .map((s) => (s.startsWith('{') ? { text: keyFor(g, s.slice(1, -1) as Action), key: true } : { text: s, key: false }));
}
export const keyText = (g: Guide, pattern: string): string =>
  keyParts(g, pattern)
    .map((p) => p.text)
    .join('');
