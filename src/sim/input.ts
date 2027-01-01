/**
 * One player's controls in sixteen bits. Touch, keyboard, gamepad, bots and the network all speak this.
 */
export const BTN = {
  left: 1, right: 2, up: 4, down: 8, smash: 16, jump: 32, support: 64, emote: 128, shoot: 256, special: 512,
  /** Its own button, so nobody skips a scene by mashing. */
  skip: 1024,
} as const; // prettier-ignore

const FEET = 1 | 2 | 4 | 8 | 32;
/** Walking and flying, and one button for everything at once: any of the others will do. See `scenes/fresh.ts`. */
export const onlyGas = (inputs: Inputs): Inputs =>
  inputs.map((bits) => (bits & FEET) | (bits & (BTN.smash | BTN.shoot | BTN.support | BTN.special) ? BTN.special : 0)) as unknown as Inputs;

export const onlySpecial = (inputs: Inputs): Inputs => inputs.map((bits) => bits & BTN.special) as unknown as Inputs;

/** Held buttons for four players, two bytes each. */
export type Inputs = readonly [number, number, number, number];

export const dirX = (bits: number): number => (bits & BTN.right ? 1 : 0) - (bits & BTN.left ? 1 : 0);
export const dirY = (bits: number): number => (bits & BTN.down ? 1 : 0) - (bits & BTN.up ? 1 : 0);
