import { isBoss } from './combat';
import { FOE, MODE } from './state';
import type { World } from './world';

const BUSY: readonly number[] = [MODE.warn, MODE.act, MODE.cling, MODE.warnSlam];

/** With three or more of you in the journey they come in pairs. Only a few of them go for somebody at the same time. The rest hop about and wait their turn. */
export function mayAttack(w: World): boolean {
  const { attackers, attackersPerFriend } = w.tune.waves;
  const busy = w.foes.filter((f) => !isBoss(f) && f.kind < FOE.lever && BUSY.includes(f.mode)).length;
  return busy < attackers + w.run.spice - 1 + (w.crew - 1) * attackersPerFriend * (w.room.scene && w.crew > 2 ? 2 : 1);
}
