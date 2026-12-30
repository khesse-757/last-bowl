import { lose } from '../bowls';
import { ACT, CAUSE, FOE, ZONE, type Hero } from '../state';
import type { World } from '../world';
import { LINES_AT, ROOF } from './rooms';
import { arc, finish, FIRST, first, say, spawnIn, swirls, up, zone, type Goal, type Scene } from './kit';

/** Windows somebody may lean out of: x, y, and which way they come out. */
export const WINDOWS = [0, 1, 2, 3, 4, 5, 6].map((n) => [n % 2 ? 60 : 430, 26 - n * 246, n % 2 ? 1.4 : -1.4] as const);
const START = 330;
const BURP = 130;

const top = (w: World): number => Math.min(...up(w).map((h) => h.y), 234);

/** Climb or stink. The Stink rises, the way up is full of things that bounce, and nobody waits for the last one. */
export const escape: Scene = {
  start(w) {
    w.run.a = START;
    // awnings throw you two floors, laundry lines from one to the next, and air conditioners blow
    for (const [n, x] of [430, 36, 444, 36, 444].entries())
      zone(w, ZONE.spring, x, [88, -120, -330, -1010, -1220][n]!, 60, 9, { hp: 9.4, owner: 0 });
    for (const [x, y] of LINES_AT) zone(w, ZONE.spring, x, y, 150, 6, { hp: 9.2, owner: 1 });
    for (const [n, x] of [40, 450, 40, 450].entries()) zone(w, ZONE.fan, x, [176, -260, -900, -1360][n]!, 40, 150, { hp: 5.4 });
    for (let n = 0; n < 8; n++) swirls(w, arc(n % 2 ? 24 : 412, -10 - n * 205, 4, 15, 24));
    for (const [x, y] of LINES_AT) swirls(w, [[x, y - 60], [x, y - 84]]); // prettier-ignore
  },
  step(w) {
    const { run } = w;
    if (run.t === 100) say(w, 6);
    // it follows whoever is last: close behind, it takes its time
    const gap = run.a - Math.max(...up(w).map((h) => h.y), top(w));
    const pace = run.t < 150 ? 0 : (0.46 + Math.min(1, run.t / 2400) * 0.35) * (gap < 60 ? 0.6 : 1) + Math.max(0, (gap - 210) * 0.008);
    // it always chases the slowest, so with friends it goes easier
    run.a -= w.crew > 1 ? pace * 0.85 : pace;
    w.heroes.forEach((h, i) => h.on && stink(w, i, h, run.a));
    pullUp(w);
    const open = WINDOWS[run.b];
    if (open && top(w) < open[1] + 70) {
      run.b++;
      // somebody is trying to sleep, and one of them has perfume
      if (run.b === 3) say(w, 7, open[0], open[1]);
      for (let n = 0; n < 2; n++)
        spawnIn(w, run.b === 3 && !n ? FOE.cologne : FOE.sock, open[0], open[1] - n * 12, open[2] * (1 + n * 0.4), -2.4);
    }
    w.foes = w.foes.filter((f) => f.y < run.a + 30);
    const there = up(w).filter((h) => h.y < ROOF + 4 && h.grounded);
    // nobody is left behind, but nobody has to wait forever either
    run.c = there.length ? run.c + 1 : 0;
    if (there.length && (there.length === up(w).length || run.c > 480)) finish(w);
  },
  // a bowl lifts you out of the Stink, onto the first landing with some air under it
  rescue(w, h) {
    const p = w.room.platforms.filter((o) => o.y < w.run.a - 110).sort((a, b) => b.y - a.y)[0];
    if (p) Object.assign(h, { x: p.x + p.w / 2, y: p.y, vx: 0, vy: 0, grounded: 1 });
  },
  floor: () => 900,
  guide: (w, i) => climb(w, w.heroes[i] as Hero, i),
};

/** Touch it and it has you, and that is a bowl. The beaten float on it. */
function stink(w: World, i: number, h: Hero, level: number): void {
  if (h.y < level) return;
  if (h.act === ACT.down) {
    Object.assign(h, { y: level, vy: 0, vx: 0, grounded: 1 });
    return;
  }
  if (h.act === ACT.ledge) h.act = ACT.free;
  lose(w, i, CAUSE.stink);
  // it swallows, burps and sinks back, so one mistake is one mistake
  w.run.a = level + BURP;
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

/** The next landing above him, seen from where he stands. */
export function climb(w: World, h: Hero, i: number): Goal {
  const lines = w.zones.filter((z) => z.kind === ZONE.spring && z.owner === 1).map((z) => ({ x: z.x - z.w / 2, y: z.y, w: z.w }));
  const all = [...w.room.platforms, ...lines];
  // what he last stood on decides what comes next, so nobody changes his mind in the air
  const from = h.y > h.homeY + 6 ? h.y : h.homeY;
  const next = (y: number) => all.filter((p) => p.y < y - 10).sort((a, b) => b.y - a.y)[0];
  let above = next(from);
  if (above && h.y < above.y - 40) above = next(h.y);
  if (!above) return { x: h.x, y: h.y };
  const edge = 14 + (i % 4) * 8;
  // too short: back over whatever is below him, for another go
  if (!h.grounded && h.vy > 1 && h.y - above.y > 24) {
    const below = all.filter((p) => p.y >= h.y).sort((a, b) => a.y - b.y)[0];
    if (below) return { x: Math.max(below.x + edge, Math.min(below.x + below.w - edge, h.x)), y: h.y, hurry: true };
  }
  return { x: Math.max(above.x + edge, Math.min(above.x + above.w - edge, h.x)), y: above.y, hurry: true };
}
