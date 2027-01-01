import { topOf } from './scenes/finale';
import { ACT, CAUSE, PHASE } from './state';
import { standUp } from './director';
import { restartScene, sceneOf } from './scenes';
import { FIRST, first } from './scenes/kit';
import { helped } from './special';
import { startRoom } from './director';
import { statsOf } from './stats';
import { steps } from './tuning';
import type { World } from './world';

/** What the crew starts with, and gets back when it tries again. */
export const fullBowls = (w: World): number => w.tune.bowls.start + Math.max(0, w.crew - 1);
/** In `run.robots`, above the four seats: friends play on many devices. */
export const APART = 16;
export const isRobot = (w: World, i: number): boolean => ((w.run.robots >> i) & 1) === 1;

/** Somebody can still pull him up in this life. Robots cost nothing, so they can always be helped. */
export const mayHelp = (w: World, i: number): boolean => isRobot(w, i) || !w.heroes[i]?.helped;

/** In a room without bowls: nobody is left standing. */
export const outNow = (w: World): boolean => w.heroes.every((h) => !h.on || h.act === ACT.down);

/** Fish cakes count for the whole crew. Enough of them fill a bowl. */
export function addCakes(w: World, i: number, count: number): void {
  const { run } = w;
  first(w, FIRST.cake, i);
  run.cakes += count;
  if (run.cakes < w.tune.bowls.cakes) return;
  run.cakes -= w.tune.bowls.cakes;
  run.bowls = Math.min(9, run.bowls + 1);
  const h = w.heroes[i];
  w.emit('bowl', h?.x ?? 0, (h?.y ?? 0) - 40, i, 1);
}

/** A bowl breaks and he is back on his feet. The last one ends the run. Robots never cost anybody a bowl. */
export function spendBowl(w: World, i: number): void {
  const h = w.heroes[i];
  if (w.guess || !h || w.run.phase === PHASE.over || w.run.phase === PHASE.done) return;
  if (!isRobot(w, i)) {
    w.run.last = h.hitBy;
    w.run.bowls--;
    w.emit('bowl', h.x, h.y - 40, i, -Math.max(1, h.hitBy));
    if (w.run.bowls <= 0) return gameOver(w);
    first(w, FIRST.bowl, i);
  }
  standUp(w, i, 'getup');
  Object.assign(h, { helped: 0, hp: statsOf(w.tune, h.kind).health, safe: steps(w.tune.bowls.safeMs) });
  sceneOf(w)?.rescue?.(w, h);
}

/** Falling off and the rising Stink do not bother with the health bar. */
export function lose(w: World, i: number, by: number): void {
  const h = w.heroes[i];
  if (!h?.on || h.act === ACT.signature || w.safeMode) return;
  h.hitBy = by;
  for (const f of w.foes) if (f.cling === i + 1) f.cling = 0;
  w.emit(by === CAUSE.stink ? 'splash' : 'fell', h.x, h.y, i);
  Object.assign(h, { x: h.homeX, y: h.homeY, vx: 0, vy: 0, grounded: 1, fly: 0, godT: 0, freeze: 0 });
  spendBowl(w, i);
}

function gameOver(w: World): void {
  w.run.bowls = 0;
  Object.assign(w.run, { phase: PHASE.over, t: 0 });
  w.emit('over', 0, 0, -1, w.run.wave);
}

/** From the last checkpoint, with every bowl back. Late Night starts over. */
export function tryAgain(w: World): void {
  w.run.bowls = fullBowls(w);
  w.run.phase = PHASE.fight;
  if (w.room.scene) return restartScene(w);
  startRoom(w);
  w.emit('restart', 0, 0);
}

/**
 * A friend can help you up for free, once in every life, and only while he does nothing else. The next time it costs a bowl, and so does waiting too long.
 * Otherwise a crew that stands together never loses anything, and the bowls mean nothing.
 */
export function stepBowls(w: World): void {
  const t = w.tune.down;
  const { bowls: b } = w.tune;
  const { out } = w.room;
  const standing = w.heroes.filter((h) => h.on && h.act !== ACT.down);
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act !== ACT.down) return;
    const near = (o: (typeof standing)[number]) => standing.includes(o) && Math.hypot(o.x - h.x, o.y - h.y) < t.reach;
    const helps = (o: (typeof standing)[number]) => near(o) && o.act !== ACT.melee && o.act !== ACT.hurt && !o.shootT;
    const may = out || mayHelp(w, i);
    h.revive = may && standing.some(helps) ? h.revive + 1 : Math.max(0, h.revive - 2);
    if (h.revive >= steps(t.reviveMs)) {
      w.heroes.forEach((o, n) => near(o) && helped(w, n, i, 'revive'));
      standUp(w, i, 'revived');
      h.helped = 1;
      return;
    }
    if (out) return;
    // nobody can climb back down into the Stink for a friend. Robots alone are not worth waiting for
    const people = w.heroes.some((o, n) => standing.includes(o) && !isRobot(w, n));
    const wait = topOf(w) ? b.climbMs : people || !isRobot(w, i) ? (w.crew > 2 ? b.crowdMs : b.waitMs) : b.climbMs;
    if (h.t >= steps(standing.length && may ? wait : b.aloneMs)) spendBowl(w, i);
  });
}
