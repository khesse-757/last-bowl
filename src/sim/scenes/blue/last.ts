import { APART, isRobot } from '../../bowls';
import { FLOOR } from '../../rooms';
import { ACT, type Hero } from '../../state';
import type { World } from '../../world';
import { atLastBowl } from '../finale';
import { peace } from '../peace';
import { BOWL, END } from './plan';
import { talk, TALK } from './voice';

/** Where everybody stands for it. */
export const PLACES = [-78, 78, -126, 126] as const;

/** The bar of everybody fills in one gulp, this many steps long. */
const GULP = 26;
/** Nobody has to walk longer than this, whatever is in the way. */
const WALK = 260;
/** How long the first one waits for the others. Five seconds. */
export const FRIENDS = 300;
/** After this long it goes by itself. */
const PATIENCE = 1200;

const crewOf = (w: World): Hero[] => w.heroes.filter((h) => h.on);
const spot = (n: number): number => BOWL.x + (PLACES[n] ?? 0);

/** Everybody stands at the bowl and nobody has let go yet: now it is up to a Special. */
export const lastCall = (w: World): boolean =>
  atLastBowl(w) && !w.run.a && w.run.partT > 70 && (w.run.partT > WALK || crewOf(w).every((h, n) => Math.abs(h.x - spot(n)) < 2));

/** `a` counts from the moment somebody lets go, 0 while everybody waits for that. */
export function lastStart(w: World): void {
  // nothing left to pick up, only dinner
  w.pickups = [];
  for (const h of w.heroes) if (h.on) Object.assign(h, { gas: 100, hp: Math.max(h.hp, 60), act: ACT.free, t: 0, revive: 0 });
  talk(w, TALK.last[0]);
}

/** One last one, all four together. Then nothing at all. */
export function lastStep(w: World, gone: () => void): void {
  const { run } = w;
  peace(w);
  const crew = crewOf(w);
  // they come to the bowl by themselves, it is dinner after all
  crew.forEach((h, n) => {
    h.x += Math.max(-2.4, Math.min(2.4, spot(n) - h.x));
    // and down on the floor, however high they were
    h.y = run.a && run.a > END.in ? h.y : Math.min(FLOOR, h.y + (run.a > 1 ? 9 : 0));
    if (run.a) h.vy = 0;
    h.face = Math.sign(BOWL.x - h.x) || 1;
  });
  if (!run.a) {
    if (run.partT === 1) w.emit('gulp', BOWL.x, FLOOR - 40);
    for (const h of crew) h.special = Math.max(h.special, Math.min(100, (run.partT / GULP) * 100));
    // pressed on the way there, or still held from the fight: that was not meant for this
    if (!lastCall(w)) for (const h of crew) h.specialBuf = 0;
    // a robot does not take this one away from you
    const people = w.heroes.filter((h, i) => h.on && !isRobot(w, i));
    const all = people.length ? people : crew;
    // `b` is who has pressed, one bit each, and `c` when the first one did. At one screen one press is enough, on many devices it waits for all
    w.heroes.forEach((h, i) => all.includes(h) && h.specialBuf && (run.b |= 1 << i));
    if (run.b && !run.c) run.c = run.partT;
    const lets =
      run.b > 0 && (!(run.robots & APART) || w.heroes.every((h, i) => !all.includes(h) || (run.b >> i) & 1) || run.partT - run.c > FRIENDS);
    // whoever stands and looks for twenty seconds gets it anyway
    if (lets || run.partT > PATIENCE) {
      run.a = 1;
      for (const h of crew) h.special = 0;
      w.emit('breathein', BOWL.x, FLOOR - 40);
    }
    return;
  }
  run.a++;
  for (const h of crew)
    Object.assign(h, { vx: 0, act: ACT.free, jumpBuf: 0, smashBuf: 0, specialBuf: 0, supportBuf: 0, shootBuf: 0, combo: 0 });
  if (run.a === END.in) {
    w.emit('lastfart', BOWL.x, FLOOR - 20, -1, 4);
    w.emit('shake', BOWL.x, FLOOR, -1, 14, 0);
    // everybody in his own color, right where he stands, and those who are not here as well
    const here = crew.map((h) => h.kind);
    [...here, ...[0, 1, 2, 3].filter((k) => !here.includes(k))].slice(0, 4).forEach((kind, place) => {
      const x = BOWL.x + (PLACES[place] ?? 0);
      for (let n = 0; n < 12; n++) w.gas.emit(x, FLOOR - 16, Math.cos(n) * 3.4, -2 - (n % 4), kind, 1.3, 0, 0);
    });
  }
  if (run.a > END.in && run.a < END.out) for (const h of crew) Object.assign(h, { y: h.y - 1.1, vy: 0, grounded: 0 });
  else if (run.a >= END.out) for (const h of crew) Object.assign(h, { vy: 0, grounded: 0 });
  if (run.a === END.out) w.emit('hush', BOWL.x, 100);
  if (run.a === END.quiet) w.emit('moonlight', BOWL.x, 100);
  if (run.a >= END.light) gone();
}
