import { spawnFoe } from '../enemies';
import { OPEN_ROAD } from '../openRoad';
import { FLOOR } from '../rooms';
import { ACT, FOE, MODE, SWING, type Foe, type Hero } from '../state';
import { statsOf } from '../stats';
import { PARTNERS } from '../partners';
import type { World } from '../world';
import { campAt } from '../zones';
import { did, type Task } from './tasks';

/** Where the lists begin in `run.part`. The six lessons are at 0. */
export const HERO_AT = 20;
const PER_HERO = 5;
export const DRILL_AT = 40;
export const OUT = 99;
/** Lesson numbers, for the board and for what stands still. */
export const OF_HERO = 6;
export const OF_DRILL = 7;
/** What one hit in the face costs in a drill, in steps. */
export const OUCH = 120;

/** Socks that only stand there and wait for something wonderful. */
function audience(w: World, me: Hero, many: number): void {
  for (let n = 0; n < many; n++) {
    const side = n % 2 ? -1 : 1;
    const x = Math.max(40, Math.min(w.room.width - 40, me.x + side * (50 + n * 15)));
    Object.assign(spawnFoe(w, FOE.sock, x, FLOOR), { hp: 10, max: 10 });
  }
}
/** Once it happened he may finish it. `a` remembers. */
const then = (w: World, me: Hero, it: boolean, busy: number): boolean => {
  if (it) w.run.a = 1;
  return w.run.a > 0 && me.act !== busy;
};

/** Two or three things only he can do. */
type Trick = Omit<Task, 'lesson' | 'hands'>;
const TRICKS: readonly (readonly Trick[])[] = [
  [
    { id: 'sky', start: (w, me) => audience(w, me, 4), step: (w, me) => then(w, me, did(w, 'swing', SWING.air), ACT.melee) },
    { id: 'wall', step: (w) => did(w, 'print') },
    { id: 'laugh', start: (w, me) => audience(w, me, 8), step: (w, me) => then(w, me, did(w, 'laugh', 0), ACT.support) },
  ],
  [
    { id: 'punt', start: (w, me) => audience(w, me, 4), step: (w) => did(w, 'punt') },
    { id: 'again', step: (w) => did(w, 'strike') },
    { id: 'car', start: (w, me) => audience(w, me, 8), step: (w, me) => then(w, me, did(w, 'car'), ACT.support) },
  ],
  [
    { id: 'charge', start: (w, me) => audience(w, me, 4), step: (w) => (w.run.a ||= did(w, 'charged') ? 1 : 0) > 0 && did(w, 'shoot') },
    { id: 'ink', start: (w, me) => audience(w, me, 6), step: (w, me) => then(w, me, did(w, 'ink'), ACT.support) },
    {
      id: 'road',
      start: (w, me) => audience(w, me, 8),
      step: (w, me) => {
        if (!w.run.a) me.special = 100;
        return then(w, me, did(w, 'sign', OPEN_ROAD), ACT.signature);
      },
    },
  ],
  [
    { id: 'cards', start: (w, me) => audience(w, me, 4), step: (w, me) => (w.run.a += did(w, 'shoot') && !me.grounded ? 1 : 0) >= 3 },
    {
      id: 'camp',
      step: (w, me) => {
        if (!w.run.b) me.hp = statsOf(w.tune, me.kind).health * 0.6;
        w.run.b = 1;
        return (w.run.a += campAt(w, me) ? 1 : 0) > 130;
      },
    },
  ],
];
export const HEROES: readonly (readonly Task[])[] = TRICKS.map((list) => list.map((t) => ({ ...t, lesson: OF_HERO, hands: -1 })));

const BIG: readonly number[] = [FOE.washer, FOE.crop, FOE.cheese, FOE.porta];
/** How many of them one round has. */
export const roundOf = (kind: number): number => (BIG.includes(kind) || kind === FOE.dog ? 1 : 3);

/** One short round for everybody who wants your dinner. They come one at a time, and the clock runs. */
export const DRILLS: readonly Task[] = PARTNERS.map((kind) => ({
  id: 'drill',
  kind,
  lesson: OF_DRILL,
  hands: -1,
  step(w: World, me: Hero) {
    const { run } = w;
    if (w.events.some((e) => e.type === 'hurt' && e.who === 0)) run.b++;
    const here = w.foes.filter((f) => f.mode !== MODE.dying && f.kind < FOE.lever && f.kind !== FOE.dummy);
    // the dog is the only one you win over by being nice
    if (here.length && !here.every((f) => f.kind === FOE.dog && f.tag)) return false;
    if (run.c) run.a++;
    run.c = 0;
    if (run.a >= roundOf(kind)) return true;
    run.c = 1;
    comeIn(w, me, kind);
    return false;
  },
}));

function comeIn(w: World, me: Hero, kind: number): Foe {
  const side = me.x < w.room.width / 2 ? 1 : -1;
  const f = spawnFoe(w, kind, Math.max(30, Math.min(w.room.width - 30, me.x + side * 190)), FLOOR);
  f.face = -side;
  if (kind === FOE.duster || kind === FOE.crop || kind === FOE.flies) Object.assign(f, { y: FLOOR - 110, grounded: 0 });
  w.emit('rustle', f.x, f.y - 10);
  return f;
}

/** The time of a drill so far, hits included. Less is better. */
export const drillTime = (w: World): number => w.run.partT + w.run.b * OUCH;

export const heroPart = (hero: number): number => HERO_AT + hero * PER_HERO;
export const drillPart = (kind: number): number => DRILL_AT + PARTNERS.indexOf(kind as never);
export function courseTask(part: number): Task | undefined {
  if (part >= DRILL_AT) return DRILLS[part - DRILL_AT];
  return part >= HERO_AT ? HEROES[Math.floor((part - HERO_AT) / PER_HERO)]?.[(part - HERO_AT) % PER_HERO] : undefined;
}
