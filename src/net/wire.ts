import type { SimEvent } from '../sim/events';

/** The first byte of a message on the fast channel. */
export const FAST = { input: 1, frame: 2, events: 3 } as const;
/** Every input comes with the ones before it, so one lost message costs nothing. */
export const REPEATS = 8;
/** A snapshot every third step: 20 a second. */
export const EVERY = 3;
/** All buttons there are. */
export const ALL_BUTTONS = 2047;

const HOST_ONLY: readonly SimEvent['type'][] = [
  'hurt', 'down', 'revived', 'getup', 'food', 'full', 'topping', 'kill', 'cake', 'bowl', 'helped', 'first', 'heal', 'link', 'bigone', 'fell', 'shield', 'feast',
]; // prettier-ignore
/** What somebody does himself is seen and heard at once. What it costs, and who falls over, the host says. */
export const atOnce = (e: SimEvent): boolean => !HOST_ONLY.includes(e.type);
