import { BTN } from '../input';
import { toward } from '../body';
import { ACT, FOE, HERO, ZONE, type Foe } from '../state';
import type { World } from '../world';
import { arc, finish, lead, next, say, swirls, thing, zone, type Scene } from './kit';

export const POT = 372;
const DOOR = 800;
/** Steps: a smell, a look around, a verdict, a rattle, and dinner gets up. */
export const BEATS = { smell: 70, look: 130, not: 215, rattle: 285, out: 335 } as const;

function getUp(w: World): void {
  w.zones = w.zones.filter((z) => z.kind !== ZONE.table);
  for (const h of w.heroes) if (h.on) Object.assign(h, { act: ACT.free, t: 0, combo: 0, face: 1, safe: 40 });
  // three toppings climb out of the pot and leg it
  for (const n of [0, 1, 2])
    Object.assign(thing(w, FOE.topping, POT + n * 14, 196, 9999, n), { vx: 1.4 + n * 0.5, vy: -4 - n * 0.6, grounded: 0 });
  next(w, 1);
  w.emit('door', POT, 190, -1, 0, 1);
  say(w, 3, POT, 120);
}

/** Dinner goes very wrong. */
export const booth: Scene = {
  start(w) {
    const n = Math.max(2, w.crew);
    zone(w, ZONE.table, 250, 234, 0, 0, { hp: n, life: 60000 });
    let seat = 0;
    for (const h of w.heroes)
      if (h.on)
        Object.assign(h, { act: ACT.feast, t: 0, combo: ++seat, safe: 0, x: 250 + (seat - 1 - (n - 1) / 2) * w.tune.emote.seatWidth });
    swirls(w, [...arc(456, 178, 6, 19), ...arc(606, 178, 6, 19)]);
  },
  step(w) {
    const { run } = w;
    if (run.part === 0) {
      const t = run.partT;
      if (t === BEATS.smell) {
        w.emit('smell', POT, 180);
        for (let k = 0; k < 7; k++) w.gas.emit(POT + k * 6 - 20, 186, -0.6 - k * 0.12, -0.9 - (k % 3) * 0.3, HERO.coach, 0.8, 0, 0);
      }
      if (t === BEATS.look) say(w, 1, 250, 150);
      if (t === BEATS.not) say(w, 2, 250, 150);
      if (t === BEATS.rattle) w.emit('door', POT, 190, -1, 0, 0);
      // everybody looks at everybody
      if (t > BEATS.look && t < BEATS.not) w.heroes.forEach((h, i) => (h.face = Math.floor((t + i * 9) / 18) % 2 ? 1 : -1));
      // any button skips the talking
      if (t >= BEATS.out || (t > 25 && w.heroes.some((h) => h.on && h.held & (BTN.smash | BTN.jump | BTN.shoot | BTN.support)))) getUp(w);
      return;
    }
    if (lead(w) > DOOR - 30) finish(w);
  },
  brain: (w, f) => (f.kind === FOE.topping ? (flee(w, f, DOOR), true) : false),
  guide: (w) => (w.run.part ? { x: DOOR, y: 234, hurry: true } : null),
};

/** A topping on two legs. It keeps just out of reach, because it can hear you. */
export function flee(w: World, f: Foe, door: number): void {
  const near = f.x - lead(w);
  f.vx = toward(f.vx, near < 90 ? 3.3 : near > 230 ? 0.9 : 2.2, 0.12);
  f.face = near > 230 && w.run.tick % 60 < 30 ? -1 : 1;
  if (f.grounded && (w.run.tick + f.tag * 13) % 26 === 0) Object.assign(f, { vy: -2.8, grounded: 0 });
  if (f.x > door) w.foes = w.foes.filter((o) => o !== f);
}
