import { ACT, type Hero } from './state';
import type { World } from './world';

/**
 * The Special meter, 0 to 100. Hits given and taken fill it a little, helping a friend fills it a lot.
 * It is not gas: nothing spends it but a signature.
 */
export function addSpecial(w: World, i: number, amount: number): void {
  const h = w.heroes[i];
  if (!h?.on || h.act === ACT.down || h.act === ACT.signature || h.special >= 100) return;
  h.special = Math.min(100, h.special + amount * (w.room.practice ? w.tune.special.practice : 1));
  if (h.special >= 100) w.emit('ready', h.x, h.y - 30, i, h.kind);
}

export type Help = 'revive' | 'shield' | 'ride' | 'chai';

/** `i` did something nice for `friend`. Being nice to yourself does not count. */
export function helped(w: World, i: number, friend: number, how: Help): void {
  if (i === friend) return;
  addSpecial(w, i, w.tune.special[how]);
  w.emit('helped', w.heroes[i]?.x ?? 0, w.heroes[i]?.y ?? 0, i, friend);
}

export const isFull = (h: Hero): boolean => h.special >= 100;
