import { isRobot, lose } from '../bowls';
import { spiceOf } from '../combat';
import { spawnFoe } from '../enemies';
import { ACT, CAUSE, FOE, MODE, ZONE, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { bar, BOARD, swingAt, bubble, bubbles, boards, furnish, gapsAt, grates, inBubble, opened, through, windows } from './escapeParts';
import { ESCAPE_PLATFORMS, FIXTURES, floorY, MOODS, ROOF, ROOF_AT } from './escapeMap';
import { checkpoint, finish, HOLE, lastHit, FIRST, first, might, next, say, up, zonesOf, type Goal, type Scene } from './kit';

/** How far below the crew it starts, how far it sinks back after a catch, and how high an arm reaches. */
const START = 150;
const BURP = 130;
/** Air under somebody who just lost a life. Falling off that landing once must not be the next one. */
const AIR = 170;
export const ARM = 104;
/** The arm: a quiet time, a warning where it will come up, and the reach. */
/** `partT` when the helicopter is scrap. A second later the way over it is open. */
export const WRECKED = 100;
export const LUNGE = { rest: 400, warn: 48, up: 44 } as const;
/** How far apart two people at one screen can climb. */
export const SHARED = 176;
/** How fast it rises in each mood. */
const PACE = [0.52, 0.41, 0.46] as const;

const highest = (w: World): number => Math.min(...up(w).map((h) => h.y), floorY(MOODS[w.run.part] ?? 0) + 52);

/** Climb or stink. `a` is how high it is, `c` runs the arm, `d` is where the arm comes up. */
export const escape: Scene = {
  start(w, part) {
    const y = part ? floorY(MOODS[part] ?? 0) : 234;
    w.run.a = y + (part ? START : 96);
    if (part) w.heroes.forEach((h, i) => h.on && Object.assign(h, { x: 200 + i * 26, y, homeX: 200 + i * 26, homeY: y }));
    // nothing below the checkpoint is needed any more
    while ((FIXTURES[w.run.b]?.n ?? 999) < (MOODS[part] ?? 0)) w.run.b++;
    bar(w);
  },
  step(w) {
    const { run } = w;
    if (run.t === 100 && !run.part) say(w, 6);
    furnish(w, highest(w));
    windows(w);
    boards(w);
    grates(w);
    bubbles(w);
    pullUp(w);
    if (run.part < 3) rise(w);
    else roof(w);
    w.heroes.forEach((h, i) => h.on && stink(w, i, h));
    w.foes = w.foes.filter((f) => f.y < run.a + 30 || (f.kind === FOE.crop && f.mode !== MODE.dying));
    w.zones = w.zones.filter((z) => z.y < run.a + 60 || z.kind === ZONE.bubble);
    w.pickups = w.pickups.filter((p) => p.y < run.a + 20);
    const mood = MOODS[run.part + 1];
    const there = up(w).filter((h) => mood !== undefined && h.y < floorY(mood) + 4 && h.grounded);
    // the roof waits for everybody, the other moods for nobody
    if (!there.length || (run.part === 2 && there.length < up(w).length)) return;
    if (run.part >= 3) return;
    next2(w);
  },
  killed: (w, f, who) => opened(w, f, who),
  gaps: gapsAt,
  rescue(w, h) {
    const i = w.heroes.indexOf(h);
    if (w.crew > 1 && up(w).some((o, n) => o !== h && !inBubble(w, n))) return bubble(w, i);
    if (w.run.part === 3) return void Object.assign(h, { x: 245, y: ROOF, vx: 0, vy: 0, grounded: 1 });
    // alone, a bowl lifts you onto the first landing with some air under it
    const p = ESCAPE_PLATFORMS.filter((o) => o.y < w.run.a - 100).sort((a, b) => b.y - a.y)[0];
    if (!p) return;
    Object.assign(h, { x: p.x + p.w / 2, y: p.y, homeX: p.x + p.w / 2, homeY: p.y, vx: 0, vy: 0, grounded: 1 });
    w.run.a = Math.max(w.run.a, p.y + AIR);
  },
  floor: () => 900,
  far: (w) => (234 - highest(w)) / (234 - ROOF),
  guide: (w, i, stood) => (inBubble(w, i) ? null : w.run.part === 3 ? onTheRoof(w, i) : climb(w, w.heroes[i] as Hero, i, stood)),
};

/** The next mood, without touching what `next` would reset. */
function next2(w: World): void {
  const { a, b } = w.run;
  next(w, w.run.part + 1);
  Object.assign(w.run, { a, b });
  checkpoint(w, w.run.part);
}

/** Close behind it takes its time, far behind it hurries. It never gets out of sight. */
function rise(w: World): void {
  const { run } = w;
  const last = Math.max(...up(w).filter((h) => !inBubble(w, w.heroes.indexOf(h))).map((h) => h.y), highest(w)); // prettier-ignore
  const gap = run.a - last;
  // a slow start on the first floors, so there is time to look at it
  const wake = run.part ? 1 : Math.min(1, 0.45 + run.t / 1500);
  const pace = run.t < 130 ? 0 : (PACE[run.part] ?? 0.5) * wake * (gap < 56 ? 0.55 : 1) + Math.max(0, (gap - 122) * 0.013) * wake * wake;
  // it can be heard before it can be touched, and faster the closer it is
  if (gap < 100 && run.t % (gap < 50 ? 18 : 36) === 0) w.emit('gurgle', run.d || 245, run.a, -1, Math.round(gap));
  run.a -= (w.crew > 1 ? pace * 0.9 : pace) * spiceOf(w).climb;
  lunge(w, last);
}

/** An arm comes up right where somebody stands, after the surface has boiled there long enough to leave. */
function lunge(w: World, last: number): void {
  const { run } = w;
  if (run.c < LUNGE.rest && (run.t < 300 || run.a - last > 240)) return;
  // on Mild the arm needs longer to come back. How long it warns is the same for everybody
  if (run.c < LUNGE.rest && spiceOf(w).climb < 1 && run.t % 2) return;
  run.c++;
  if (run.c === LUNGE.rest) {
    const low = up(w).sort((a, b) => b.y - a.y)[0];
    run.d = Math.max(20, Math.min(470, low?.x ?? 245));
    w.emit('boil', run.d, run.a);
  }
  if (run.c === LUNGE.rest + LUNGE.warn) w.emit('lunge', run.d, run.a - 40);
  if (run.c > LUNGE.rest + LUNGE.warn + LUNGE.up) run.c = 0;
}
/** How far the arm is out, in pixels above the surface. */
export function armUp(w: World): number {
  const t = w.run.c - LUNGE.rest - LUNGE.warn;
  return w.run.part > 2 || t < 0 ? 0 : ARM * Math.min(1, t / 9, Math.max(0, (LUNGE.up - t) / 12));
}

/** Touch it and it has you, and that is a bowl. With friends around, falling far behind only means a ride in a bubble. */
function stink(w: World, i: number, h: Hero): void {
  const { run } = w;
  if (inBubble(w, i) || h.act === ACT.signature) return;
  const caught = h.y > run.a || (h.safe <= 0 && Math.abs(h.x - run.d) < 17 && h.y > run.a - armUp(w) + 6 && armUp(w) > 0);
  if (!caught) {
    const friends = up(w).filter((o) => o !== h);
    // two people at one screen: the picture holds about four floors, so the bubble comes before either of them leaves it
    const mine = (n: number): boolean => ((run.people >> n) & 1) === 1;
    const seen = mine(i) ? friends.filter((o) => mine(w.heroes.indexOf(o)) && !inBubble(w, w.heroes.indexOf(o))) : [];
    const under = (all: readonly Hero[]): number => h.y - Math.min(...all.map((o) => o.y));
    const lost = (seen.length > 0 && under(seen) > SHARED) || (friends.length > 0 && under(friends) > 330 && h.y > run.a - 90);
    if (run.part < 3 && lost) {
      if (h.act === ACT.ledge || h.act === ACT.down) Object.assign(h, { act: ACT.free, hp: Math.max(h.hp, 40) });
      bubble(w, i);
    }
    return;
  }
  if (h.act === ACT.ledge) h.act = ACT.free;
  lose(w, i, CAUSE.stink);
  // it swallows, burps and sinks back, so one mistake is one mistake
  if (run.part < 3)
    run.a = Math.max(
      run.a,
      Math.min(...w.heroes.filter((o) => o.on).map((o) => o.y), h.y) + (isRobot(w, i) ? 60 : BURP / spiceOf(w).climb),
    );
  run.c = Math.min(run.c, 100);
}

/** The Stink stays just below the edge, and somebody very proud is waiting. */
function roof(w: World): void {
  const { run } = w;
  run.a += (ROOF + 52 - run.a) * 0.03;
  const it = w.foes.find((f) => f.kind === FOE.crop);
  // a swing or a dive of your own never carries you off the edge
  for (const h of w.heroes)
    if (h.on && h.act === ACT.melee && h.y > ROOF - 70 && h.y < ROOF + 2)
      h.x = Math.max(ROOF_AT.x + 4, Math.min(ROOF_AT.x + ROOF_AT.w - 4, h.x));
  if (!run.c && run.partT > 40) {
    const f = spawnFoe(w, FOE.crop, 520, ROOF - 150);
    f.hp = f.max = w.tune.crop.health * (0.45 + might(w) * 0.55);
    Object.assign(f, { rest: 80, face: -1, grounded: 0 });
    run.c = 1;
    w.emit('bossin', 400, ROOF - 120, -1, f.kind);
    return;
  }
  if (run.c === 1 && !it) {
    Object.assign(run, { c: 2, partT: WRECKED });
    lastHit(w, 245, ROOF - 60);
    w.missiles = [];
  }
  // over the wreck and onto the next roof
  if (run.c === 2) wave(w);
  if (run.c === 2 && run.partT > WRECKED + 60 && up(w).some((h) => h.x > ROOF_AT.x + ROOF_AT.w - 60)) finish(w);
}

/** Robots who are already there wave everybody else over. */
function wave(w: World): void {
  if (!person(w)) return;
  w.heroes.forEach((h, i) => {
    if (!h.on || !isRobot(w, i) || h.act !== ACT.free || !h.grounded || Math.abs(h.x - WAIT) > 40 || w.run.partT < WRECKED + 60) return;
    Object.assign(h, { act: ACT.emote, t: 0, combo: 0, shootT: 0, vx: 0, face: -1 });
  });
}
const person = (w: World): boolean => up(w).some((h) => !isRobot(w, w.heroes.indexOf(h)));
const WAIT = ROOF_AT.x + ROOF_AT.w - 100;

function onTheRoof(w: World, i: number): Goal | null {
  if (w.run.c === 2) return { x: isRobot(w, i) && person(w) ? WAIT + (i - 2) * 16 : ROOF_AT.x + ROOF_AT.w - 30, y: ROOF, hurry: true };
  const h = w.heroes[i] as Hero;
  // away from the edge first
  return h.x < 90 || h.x > 400 ? { x: 245, y: ROOF, hurry: true } : null;
}

/** Somebody who hangs next to a friend is up in no time. */
function pullUp(w: World): void {
  for (const h of w.heroes) {
    if (!h.on || h.act !== ACT.ledge || h.combo) continue;
    const friend = w.heroes.some(
      (o) => o !== h && o.on && o.act === ACT.free && o.grounded && Math.abs(o.y - h.ledgeY) < 4 && Math.abs(o.x - h.x) < 70,
    );
    if (!friend || h.t < 4) continue;
    Object.assign(h, { combo: 1, t: 6 });
    w.emit('pull', h.x, h.ledgeY, w.heroes.indexOf(h), 0, h.face);
    first(w, FIRST.pull, w.heroes.indexOf(h));
  }
}

const swings = (z: Zone): boolean => z.kind === ZONE.plat && (z.owner === BOARD.sign || z.owner === BOARD.washers);

/** The next landing above him, seen from where he stands. */
export function climb(w: World, h: Hero, i: number, stood = h.homeY): Goal {
  const loose = w.zones
    .filter((z) => (z.kind === ZONE.plat && z.w > 0) || (z.kind === ZONE.spring && z.owner === 1))
    .map((z) => ({ x: (swings(z) ? swingAt(z, 22) : z.x) - z.w / 2, y: z.y, w: z.w, swings: swings(z) }));
  const all = [...ESCAPE_PLATFORMS, ...loose];
  const away = (p: { x: number; w: number }) => Math.max(0, p.x - h.x, h.x - p.x - p.w);
  // what he last stood on decides what comes next, so nobody changes his mind in the air
  const from = h.grounded || h.y > stood + 6 ? h.y : stood;
  const above = (y: number) => {
    const ups = all.filter((p) => p.y < y - 10).sort((a, b) => b.y - a.y);
    const lowest = ups[0]?.y ?? 0;
    return ups.filter((p) => p.y > lowest - 6).sort((a, b) => away(a) - away(b))[0];
  };
  let goal = above(from);
  if (goal && h.y < goal.y - 40) goal = above(h.y);
  if (!goal) return { x: h.x, y: h.y };
  // up through a hole, and then off to the side of it before he comes down again
  const hole = all.flatMap((p) => (p.y < h.y + 40 && p.y > h.y - 4 ? gapsAt(w, p.y).filter((s) => Math.abs(s - h.x) < HOLE + 10) : []))[0];
  if (hole !== undefined && !h.grounded) return { x: hole + (hole > 300 ? -44 : 44), y: h.y, hurry: true };
  const shut = zonesOf(w, ZONE.grate).find((z) => Math.abs(z.y - goal.y) < 2);
  if (shut && h.y > shut.y + 8) {
    const way = through(w, shut, h.x);
    return way.broken ? { x: way.x, y: shut.y, hurry: true } : { x: way.x - 10, y: shut.y + 40, hit: true, hurry: true };
  }
  // it swings: walk to the edge and wait until it comes back
  const under = h.grounded ? all.find((p) => Math.abs(p.y - h.y) < 2 && away(p) < 6) : undefined;
  if (under && away(goal) > 62) {
    const x = goal.x > h.x ? under.x + under.w - 8 : under.x + 8;
    if ('swings' in goal && goal.swings) return { x, y: h.y, hurry: true };
  }
  const edge = Math.min(goal.w / 2, 14 + (i % 4) * 8);
  // too short: back over whatever is below him, for another go
  if (!h.grounded && h.vy > 1 && h.y - goal.y > 24) {
    const below = all.filter((p) => p.y >= h.y && p.y < h.y + 160).sort((a, b) => away(a) - away(b))[0];
    if (below) return { x: Math.max(below.x + edge, Math.min(below.x + below.w - edge, h.x)), y: h.y, hurry: true };
  }
  return { x: Math.max(goal.x + edge, Math.min(goal.x + goal.w - edge, h.x)), y: goal.y, hurry: true };
}
