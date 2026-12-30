import { ACT, PHASE } from './state';
import { standUp } from './director';
import { restartScene, sceneOf } from './scenes';
import { FIRST, first } from './scenes/kit';
import { helped } from './special';
import { steps } from './tuning';
import type { World } from './world';

/** Swirls count for the whole crew. Enough of them make a bowl. */
export function addSwirls(w: World, i: number, count: number): void {
  const { run } = w;
  first(w, FIRST.swirl, i);
  run.swirls += count;
  if (run.swirls < w.tune.bowls.swirls) return;
  run.swirls -= w.tune.bowls.swirls;
  run.bowls = Math.min(9, run.bowls + 1);
  const h = w.heroes[i];
  w.emit('bowl', h?.x ?? 0, (h?.y ?? 0) - 40, i, 1);
}

/** Friends help you up for free. Alone, or after ten seconds, a bowl does it. With no bowls left the scene starts again. */
export function stepBowls(w: World): void {
  const t = w.tune.down;
  const { bowls: b } = w.tune;
  const crew = w.heroes.filter((h) => h.on);
  const standing = crew.filter((h) => h.act !== ACT.down);
  let lost = false;
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act !== ACT.down) return;
    const near = (o: (typeof crew)[number]) => standing.includes(o) && Math.hypot(o.x - h.x, o.y - h.y) < t.reach;
    h.revive = standing.some(near) ? h.revive + 1 : Math.max(0, h.revive - 2);
    if (h.revive >= steps(t.reviveMs)) {
      w.heroes.forEach((o, n) => near(o) && helped(w, n, i, 'revive'));
      return standUp(w, i, 'revived');
    }
    // nobody can climb back down into the Stink for a friend
    const wait = w.room.top ? b.climbMs : b.waitMs;
    if (h.t < steps(standing.length ? wait : b.aloneMs)) return;
    if (w.run.bowls > 0) {
      w.run.bowls--;
      first(w, FIRST.bowl, i);
      w.emit('bowl', h.x, h.y - 40, i, -1);
      standUp(w, i, 'getup');
      // a bowl fills you all the way up
      h.hp *= 1 / w.tune.down.healthBack;
      sceneOf(w)?.rescue?.(w, h);
    } else lost = true;
  });
  // robots alone do not carry on without you, and a person who still stands can go and help
  const people = w.heroes.some((h, i) => standing.includes(h) && !((w.run.robots >> i) & 1));
  if (!lost || people) return;
  w.run.bowls = b.start;
  w.run.phase = PHASE.fight;
  w.emit('bowl', 0, 0, -1, 0);
  restartScene(w);
}
