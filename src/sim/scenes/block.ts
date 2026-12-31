import { toward } from '../body';
import { spawnFoe } from '../enemies';
import { FLOOR } from '../rooms';
import { ACT, FOE, MODE, ZONE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { peace } from './peace';
import { CHAMP_SEES, CHAMP_TALE } from './beats';
import { ashamed, tell } from './tales';
import { champ, champSoak, CHAMP, MIDDLE, RING, theChamp, WAVE } from './champ';
import { guards, litter, lung, pump, VENT } from './guards';
import {  arc, cakes, checkpoint, fighters, finish, first, FIRST, lastHit, might, next, say, SHOOK, spawnIn, thing, things, up, zonesOf, type Goal, type Scene } from './kit'; // prettier-ignore

/** Hunt, the dark walk, the match, and shaking hands. */
export const PART = { hunt: 0, dark: 1, match: 2, friend: 3 } as const;
/** He walks in, and everybody gets a look at him. */
export const ENTRANCE = CHAMP_TALE.end + 14;
/** After the last bell: down, up, a handshake, a shower, and off. */
export const AFTER = { up: 50, shake: CHAMP_SEES.gone + 6, shower: CHAMP_SEES.gone + 146, done: CHAMP_SEES.gone + 286 } as const;

export const block: Scene = {
  start(w, part) {
    if (part >= PART.match) {
      next(w, PART.match);
      let n = 0;
      for (const h of w.heroes) if (h.on) Object.assign(h, { x: RING.from + 90 + n++ * 34, homeX: MIDDLE - 80, homeY: FLOOR });
      return enter(w);
    }
    const hp = 230 + (might(w) - 1) * 250;
    thing(w, FOE.vent, 350, 126, hp, VENT.guarded);
    thing(w, FOE.vent, 760, FLOOR, hp, VENT.breathing);
    thing(w, FOE.vent, 1240, 126, hp * 0.6, VENT.legs);
    // the lids stand in front of the Pump, and the nest is one floor down
    for (const x of [240, 296]) stand(w, FOE.rat, x, 126, -1);
    stand(w, FOE.bug, 330, 180, -1);
    stand(w, FOE.porta, 520, FLOOR, 1);
    stand(w, FOE.porta, 985, FLOOR, -1);
    stand(w, FOE.dog, 610, FLOOR, 1);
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
    if (run.part === PART.hunt) {
      if (run.t === 100) say(w, 14);
      if (things(w, FOE.vent).length) guards(w);
      else if (++run.d === 70) darkness(w);
      // nobody walks into the ring before the match
      for (const h of w.heroes) if (h.on) h.x = Math.min(h.x, 1486);
    } else if (run.part === PART.dark) dark(w);
    else if (run.part === PART.match) match(w);
    else friend(w);
  },
  brain(w, f) {
    if (f.kind === FOE.champ) return (w.run.part === PART.match && w.run.partT > ENTRANCE && champ(w, f), true);
    if (f.kind !== FOE.vent) return false;
    if (f.tag === VENT.breathing) lung(w, f);
    else if (f.tag === VENT.legs) {
      sneak(w, f);
      litter(w, f);
    } else pump(w, f);
    return true;
  },
  soak: (w, f, from, who) =>
    f.kind !== FOE.champ ? 1 : w.run.part === PART.match && w.run.partT > ENTRANCE ? champSoak(w, f, from, who) : 0,
  spared: (w, f) => f.kind === FOE.champ && !w.run.b,
  killed(w, f, who) {
    if (f.kind === FOE.champ) return void ((w.run.d = 1), lastHit(w, f.x, f.y - 50));
    if (f.kind !== FOE.vent) return;
    first(w, FIRST.vent, Math.max(0, who));
    w.emit('crack', f.x, f.y - 20);
    w.emit('lights', f.x, f.y - 60);
    w.fog.punch(f.x, f.y - 40, 260, 1);
    const left = things(w, FOE.vent).filter((v) => v !== f).length;
    if (!left) lastHit(w, f.x, f.y - 20);
    say(w, left ? 14 + 3 - left : 17);
  },
  far: (w) =>
    [0.2 * (3 - things(w, FOE.vent).length), 0.62, 0.65 + 0.3 * (1 - (theChamp(w)?.hp ?? 0) / (theChamp(w)?.max ?? 1)), 1][w.run.part] ?? 1,
  guide,
};

function stand(w: World, kind: number, x: number, y: number, face: number): void {
  const f = spawnIn(w, kind, x, y, 0, 0);
  if (f) Object.assign(f, { face, grounded: 1 });
}

/** The third one is gone. Out go the lights, and whoever is left runs home. */
function darkness(w: World): void {
  for (const f of fighters(w)) w.emit('poof', f.x, f.y - 14);
  const gone = fighters(w);
  w.foes = w.foes.filter((f) => !gone.includes(f));
  w.missiles = [];
  next(w, PART.dark);
  w.emit('dark', 0, 0);
  w.emit('rumble', MIDDLE, FLOOR);
}

/** One lamp after the other, all the way to a ring that was not there before. */
function dark(w: World): void {
  const { run } = w;
  if (run.partT === 80) w.emit('rumble', MIDDLE, FLOOR);
  if (run.partT === 110) say(w, 45);
  const crew = up(w);
  if (crew.length && crew.every((h) => h.x > RING.from + 34) && run.partT > 90) {
    next(w, PART.match);
    checkpoint(w, PART.match);
    enter(w);
  }
}

function enter(w: World): void {
  const f = Object.assign(spawnFoe(w, FOE.champ, RING.to + 60, FLOOR), { face: -1, rest: 30 });
  // more hands need a little more to do, and he gets another trick instead of a longer bar
  f.max = f.hp = f.max * (1 + 0.32 * (w.crew - 1));
  w.emit('ropes', MIDDLE, FLOOR - 40, -1, 1);
}

function match(w: World): void {
  const { run } = w;
  const f = theChamp(w);
  if (run.partT === 30) say(w, 46);
  tell(w, CHAMP_TALE);
  if (run.partT === ENTRANCE - 8) w.emit('gong', MIDDLE, 100);
  if (f && run.partT <= ENTRANCE) f.x = Math.max(RING.to - 110, f.x - 2.2);
  ropes(w);
  if (!run.d) return;
  // down he goes. He does not break, he is only impressed
  const [x, face] = [f?.x ?? MIDDLE, f?.face ?? -1];
  w.foes = w.foes.filter((o) => o.kind !== FOE.champ);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.hazard);
  next(w, PART.friend);
  Object.assign(spawnFoe(w, FOE.champ, Math.max(RING.from + 60, Math.min(RING.to - 60, x)), FLOOR), { face, hp: 1, tag: SHOOK });
}

function ropes(w: World): void {
  for (const h of w.heroes) {
    if (!h.on) continue;
    const x = Math.max(RING.from + 14, Math.min(RING.to - 14, h.x));
    if (x === h.x) continue;
    // ropes give, and then they give back
    if (!w.run.a && Math.abs(h.vx) > 2 && h.act !== ACT.down) w.emit('twang', x, h.y - 24, -1, 0, Math.sign(h.vx));
    h.x = x;
  }
}

/** Up, a handshake that lifts you off the floor, and the first shower in eleven years. The drawing reads `partT`. */
function friend(w: World): void {
  const f = theChamp(w);
  const { partT } = w.run;
  ropes(w);
  peace(w);
  if (!f) return finish(w);
  f.hp = 1;
  const h = up(w).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
  // he stays with his pot until he has understood it. Then he comes over, slowly
  if (partT > CHAMP_SEES.gone - 70 && partT < AFTER.shake && h) {
    f.face = Math.sign(h.x - f.x) || f.face;
    const gap = Math.abs(h.x - f.x);
    f.vx = gap > 52 ? f.face * 2.4 : gap < 44 ? -f.face * 1.6 : 0;
    f.x = Math.max(RING.from + 40, Math.min(RING.to - 40, f.x + f.vx));
  } else f.vx = 0;
  if (partT === CHAMP_SEES.breaks) {
    // the last of his machines gives up, right next to him, and this is what was in it
    w.run.c = Math.max(RING.from + 50, Math.min(RING.to - 50, f.x + (f.x > MIDDLE ? 1 : -1) * (Math.abs(f.x - MIDDLE) > 110 ? -76 : 76)));
    w.emit('cratebreak', w.run.c, FLOOR - 20);
    w.emit('splat', w.run.c, FLOOR - 10);
  }
  if (partT > CHAMP_SEES.breaks && partT < CHAMP_SEES.tin) f.face = Math.sign(w.run.c - f.x) || f.face;
  ashamed(w, f, CHAMP_SEES, 47);
  if (partT === AFTER.shake) {
    if (h) w.emit('friend', f.x, f.y - 60, w.heroes.indexOf(h), FOE.champ);
  }
  if (partT === AFTER.shower) w.emit('shower', f.x, 40);
  if (partT === AFTER.done) finish(w);
}

function guide(w: World, i: number): Goal | null {
  const h = w.heroes[i] as Hero;
  const { part } = w.run;
  if (part === PART.dark) return { x: RING.from + 80 + i * 40, y: FLOOR, hurry: true };
  if (part === PART.friend) return { x: h.x, y: h.y };
  if (part === PART.match) return ringside(w, h, i);
  // be nice to the dog, it only takes a moment
  const dog = w.foes.find((f) => f.kind === FOE.dog && !f.tag && f.mode === MODE.calm);
  if (dog && i === 0 && Math.abs(dog.x - h.x) < 90 && Math.abs(dog.y - h.y) < 10)
    return Math.abs(dog.x - h.x) < 38 ? { x: h.x, y: h.y, duck: true } : { x: dog.x, y: dog.y, hurry: true };
  const left = things(w, FOE.vent);
  if (!left.length) return null;
  if (fighters(w).some((f) => f.kind !== FOE.porta && Math.abs(f.x - h.x) < 90 && Math.abs(f.y - h.y) < 30)) return null;
  const goal = left[i % left.length] as Foe;
  // one floor at a time, inside the building the machine is in
  const dy = h.y - goal.y;
  if (dy > 60) {
    const p = w.room.platforms.filter((o) => o.y < h.y - 10 && o.y >= goal.y - 2 && goal.x > o.x - 40 && goal.x < o.x + o.w + 40).sort((a, b) => b.y - a.y)[0]; // prettier-ignore
    if (p) return { x: Math.max(p.x + 20, Math.min(p.x + p.w - 20, h.x)), y: p.y, hurry: true };
  }
  return { x: goal.x - Math.sign(goal.x - h.x) * 22, y: goal.y, hit: goal.mode !== MODE.warnSlam };
}

function ringside(w: World, h: Hero, i: number): Goal | null {
  const f = theChamp(w);
  if (!f || w.run.partT < ENTRANCE) return { x: MIDDLE - 120 + i * 30, y: FLOOR };
  const gap = h.x - f.x;
  const over: Goal = { x: h.x, y: h.y - 60, hurry: true };
  const wave = zonesOf(w, ZONE.hazard, WAVE).find((z) => (h.x - z.x) * z.hp > 0 && Math.abs(h.x - z.x) < 56);
  if (wave) return over;
  if (f.mode === MODE.act && f.bounces === CHAMP.charge && gap * f.face > 0 && Math.abs(gap) < 120) return over;
  if (f.mode === MODE.act && f.bounces === CHAMP.hug && Math.abs(gap) < 74) return { x: h.x, y: h.y, duck: true };
  if (f.mode === MODE.slam && Math.abs(f.x + f.vx * Math.max(0, 40 - f.t) - h.x) < 70)
    return { x: h.x + (gap > 0 ? 90 : -90), y: h.y, hurry: true };
  // out of the way of the big one, to the side he looks at
  if (f.bounces === CHAMP.gas && (f.mode === MODE.warn || f.mode === MODE.act) && gap * f.face < 30)
    return { x: f.x + f.face * 70, y: h.y, hurry: true };
  if (f.mode === MODE.dazed || f.mode === MODE.calm) return { x: f.x + (Math.sign(gap) || 1) * 34, y: FLOOR, hit: true };
  return null;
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
