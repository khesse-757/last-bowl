import { toward } from '../body';
import { FLOOR } from '../rooms';
import { FOE, MODE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { arc, fighters, finish, lastHit, lead, FIRST, first, might, say, spawnIn, cakes, thing, things, up, type Scene } from './kit';

/** What each vent is: guarded by perfume, breathing behind a shell, or on legs. */
export const VENT = { guarded: 0, breathing: 1, legs: 2 } as const;
/** Doors and manholes: x, y, and the way out. The vent nearby decides how busy they are. */
export const HOLES = [
  { x: 112, y: 126, vx: 1.6, vent: VENT.guarded },
  { x: 485, y: FLOOR, vx: -1, vent: VENT.guarded },
  { x: 590, y: 126, vx: 1.6, vent: VENT.breathing },
  { x: 950, y: FLOOR, vx: 1, vent: VENT.legs },
  { x: 1385, y: 180, vx: -1.6, vent: VENT.legs },
] as const;
const OPEN = 130;
const SHUT = 120;

/** Hunt the three vents, in any order. Each one is its own small puzzle. */
export const block: Scene = {
  start(w) {
    const hp = 240 + (might(w) - 1) * 300;
    thing(w, FOE.vent, 350, 72, hp, VENT.guarded);
    thing(w, FOE.vent, 760, FLOOR, hp, VENT.breathing);
    thing(w, FOE.vent, 1240, 126, hp * 0.6, VENT.legs);
    spawnIn(w, FOE.cologne, 230, 72, 0.4, -1);
    spawnIn(w, FOE.cologne, 280, 72, 0.4, -1);
    cakes(w, [
      ...arc(100, 106, 5),
      ...arc(180, 52, 6),
      ...arc(430, 132, 4, 14, 8),
      ...arc(600, 160, 6),
      ...arc(640, 104, 5),
      ...arc(900, 132, 4, 14, 8),
      ...arc(1100, 52, 7),
      ...arc(1300, 160, 5),
    ]);
  },
  step(w) {
    const { run } = w;
    if (run.t === 100) say(w, 14);
    const left = things(w, FOE.vent);
    if (!left.length) {
      // the gap between the houses that is closest to whoever did it
      if (!run.a) run.a = [485, 935, 1450].sort((x, y) => Math.abs(x - lead(w)) - Math.abs(y - lead(w)))[0] ?? 935;
      if (++run.d === 40) finish(w);
      return;
    }
    // only the holes next to a living vent let anybody out, and only when somebody is around to meet them
    HOLES.forEach((o, n) => {
      const vent = left.find((v) => v.tag === o.vent);
      const crowd = fighters(w).filter((f) => Math.abs(f.x - o.x) < 260).length;
      if (!vent || (run.t + n * 37) % 170 !== 0 || crowd > 2 || !up(w).some((h) => Math.abs(h.x - o.x) < 340)) return;
      spawnIn(w, FOE.sock, o.x, o.y - 8, o.vx, -4);
    });
  },
  brain(w, f) {
    if (f.kind !== FOE.vent) return false;
    if (f.tag === VENT.breathing) breathe(w, f);
    if (f.tag === VENT.legs) sneak(w, f);
    return true;
  },
  killed(w, f, who) {
    if (f.kind !== FOE.vent) return;
    first(w, FIRST.vent, Math.max(0, who));
    w.emit('crack', f.x, f.y - 20);
    const left = things(w, FOE.vent).filter((v) => v !== f).length;
    if (!left) lastHit(w, f.x, f.y - 20);
    say(w, left ? 14 + 3 - left : 17);
  },
  guide(w, i) {
    const h = w.heroes[i] as Hero;
    const left = things(w, FOE.vent);
    if (!left.length) return null;
    if (fighters(w).some((f) => Math.abs(f.x - h.x) < 90 && Math.abs(f.y - h.y) < 30)) return null;
    const goal = left[i % left.length] as Foe;
    // one floor at a time, inside the building the vent is in
    const dy = h.y - goal.y;
    if (dy > 60) {
      const p = w.room.platforms.filter((o) => o.y < h.y - 10 && o.y >= goal.y - 2 && goal.x > o.x - 40 && goal.x < o.x + o.w + 40).sort((a, b) => b.y - a.y)[0]; // prettier-ignore
      if (p) return { x: Math.max(p.x + 20, Math.min(p.x + p.w - 20, h.x)), y: p.y, hurry: true };
    }
    return { x: goal.x - Math.sign(goal.x - h.x) * 22, y: goal.y, hit: goal.mode !== MODE.warnSlam };
  },
};

/** Open, then shut. Hitting the shell only makes a noise. */
function breathe(w: World, f: Foe): void {
  const t = (w.run.t + 40) % (OPEN + SHUT);
  f.mode = t < OPEN ? MODE.calm : MODE.warnSlam;
  if (t === OPEN) w.emit('gate', f.x, f.y - 30);
}

/** Runs from whoever is closest, and jumps a floor when it has nowhere left to go. */
function sneak(w: World, f: Foe): void {
  const h = w.heroes[w.nearestHero(f.x, f.y)];
  const floors = w.room.platforms.filter((p) => p.x >= 1000);
  const p = floors.find((o) => Math.abs(o.y - f.y) < 3 && f.x > o.x - 10 && f.x < o.x + o.w + 10);
  const close = h && Math.abs(h.x - f.x) < 150 && Math.abs(h.y - f.y) < 60;
  if (f.rest > 0) f.rest--;
  const away = h ? Math.sign(f.x - h.x) || 1 : 1;
  f.vx = toward(f.vx, close && !f.rest ? away * 1.9 : 0, 0.14);
  if (f.vx) f.face = Math.sign(f.vx);
  f.x += f.vx;
  const [from, to] = p ? [p.x + 22, p.x + p.w - 22] : [1030, 1390];
  if (f.x > from && f.x < to) return;
  f.x = Math.max(from, Math.min(to, f.x));
  // cornered: out of breath for a moment, then up or down a floor
  if (f.rest) return;
  if (f.cling++ % 2 === 0) {
    f.rest = 95;
    return;
  }
  const other = floors
    .filter((o) => Math.abs(o.y - f.y) > 10 && f.x > o.x && f.x < o.x + o.w)
    .sort((a, b) => Math.abs(a.y - f.y) - Math.abs(b.y - f.y))[0];
  if (!other) return;
  w.emit('hop', f.x, f.y, -1, 1);
  f.y = other.y;
  f.rest = 12;
}
