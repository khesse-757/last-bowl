/** One player's controls in eight bits. Touch, keyboard, gamepad, bots and the network all speak this. */
export const BTN = { left: 1, right: 2, up: 4, down: 8, attack: 16, jump: 32, special: 64, emote: 128 } as const;

/** Held buttons for four players, one byte each. */
export type Inputs = readonly [number, number, number, number];

export const dirX = (bits: number): number => (bits & BTN.right ? 1 : 0) - (bits & BTN.left ? 1 : 0);
export const dirY = (bits: number): number => (bits & BTN.down ? 1 : 0) - (bits & BTN.up ? 1 : 0);
