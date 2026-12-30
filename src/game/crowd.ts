import { spawnFoe } from '../sim/enemies';
import { FLOOR } from '../sim/rooms';
import { ACT, FOE, PHASE } from '../sim/state';
import type { World } from '../sim/world';
import type { Choices } from '../ui/choices';

/** You and three robots in the street. */
export function crowdSeats(now: Choices): void {
  now.room = 2;
  now.seats.forEach((s, i) => (s.who = i ? 'robot' : 'me'));
}

/** `?crowd`: everything at once. Four heroes, twelve enemies and a boss, who all last long enough to be measured. */
export function fillCrowd(w: World): void {
  w.foes = [];
  Object.assign(w.run, { phase: PHASE.fight, wave: 6, spawned: 99, t: 0 });
  const mid = w.room.width / 2;
  w.heroes.forEach((h, i) => Object.assign(h, { x: mid - 60 + i * 40, special: 60 + i * 10 }));
  for (let i = 0; i < 12; i++) spawnFoe(w, i % 3 === 2 ? FOE.cologne : FOE.sock, mid + (i % 2 ? 1 : -1) * (110 + i * 14), FLOOR);
  spawnFoe(w, FOE.cheese, mid + 170, FLOOR);
  for (const f of w.foes) f.hp = f.max *= 6;
}

/** Keeps the room full: whoever went down gets up again. */
export function keepCrowd(w: World): void {
  if (w.foes.length < 13 && w.run.tick % 40 === 0) {
    const side = w.run.tick % 80 ? 1 : -1;
    const f = spawnFoe(
      w,
      w.foes.some((o) => o.kind === FOE.cheese) ? (w.run.tick % 3 ? FOE.sock : FOE.cologne) : FOE.cheese,
      w.room.width / 2 + side * 330,
      FLOOR,
    );
    f.hp = f.max *= 6;
  }
  for (const h of w.heroes) if (h.act === ACT.down && h.t > 90) h.revive = 9999;
}
