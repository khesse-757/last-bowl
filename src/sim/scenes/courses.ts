import { spawnFoe } from '../enemies';
import { OPEN_ROAD } from '../openRoad';
import { FLOOR } from '../rooms';
import { ACT, FOE, FREE, MODE, SWING, type Foe, type Hero } from '../state';
import { statsOf } from '../stats';
import { PARTNERS } from '../partners';
import type { World } from '../world';
import { campAt } from '../zones';
import { did, type Task } from './tasks';

/** Where the lists begin in `run.part`. The six lessons are at 0. */
export const HERO_AT = 20;
const PER_HERO = 10;
export const DRILL_AT = 60;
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

/** Everything only he can do, from his fists to his Special. `name` is his card in Meet the Crew. */
export type Trick = Omit<Task, 'lesson' | 'hands'>;
/** A bag to hit, a few steps away. */
const bag = (w: World, me: Hero): void => void spawnFoe(w, FOE.dummy, me.x + (me.x < w.room.width / 2 ? 44 : -44), FLOOR);
/** All three swings, one after the other. `a` is how far he got. */
const three = (name: string): Trick => ({
  id: 'three',
  name,
  start: bag,
  step: (w, me) => {
    for (const e of w.events) if (e.type === 'swing' && e.who === 0 && e.n <= 3) w.run.a = e.n;
    return w.run.a >= 3 && me.act !== ACT.melee;
  },
});
/** The bar is full until he lets it out. */
const big = (name: string, id = 'big', n?: number): Trick => ({
  id,
  name,
  start: (w, me) => audience(w, me, 8),
  step: (w, me) => {
    if (!w.run.a) me.special = 100;
    return then(w, me, did(w, 'sign', n ?? me.kind), ACT.signature);
  },
});
const free = (id: string, name: string, move: number): Trick => ({ id, name, step: (w) => did(w, 'free', move) });
const TRICKS: readonly (readonly Trick[])[] = [
  [
    three('Hammer Combo'),
    {
      id: 'bricks', name: 'Quick Reload', start: bag,
      // both barrels, and then the hammer puts one back
      step: (w, me) => {
        if (did(w, 'shoot')) w.run.a = Math.min(2, w.run.a + 1);
        return w.run.a >= 2 && me.act === ACT.melee && did(w, 'snap');
      },
    },
    free('vault', 'Hammer Vault', FREE.vault),
    { id: 'sky', name: 'Sky Hammer', start: (w, me) => audience(w, me, 4), step: (w, me) => then(w, me, did(w, 'swing', SWING.air), ACT.melee) },
    { id: 'wall', name: 'Brick Wall', step: (w) => did(w, 'print') },
    { id: 'laugh', name: 'Belly Laugh', start: (w, me) => audience(w, me, 8), step: (w, me) => then(w, me, did(w, 'laugh', 0), ACT.support) },
    big('Thunderclap'),
  ],
  [
    three('Volley Combo'),
    free('flick', 'Flick Jump', FREE.flick),
    {
      ...free('kick', 'Wall Kick', FREE.wallKick),
      at: (w, me) => ({ x: me.x < w.room.width / 2 ? 34 : w.room.width - 34, y: FLOOR }),
    },
    { id: 'again', name: 'Keep It Up', step: (w) => did(w, 'strike') },
    { id: 'punt', name: 'The Punt', start: (w, me) => audience(w, me, 4), step: (w) => did(w, 'punt', 0) },
    {
      id: 'meteor', name: 'Meteor Punt', start: (w, me) => audience(w, me, 6),
      // up, out of sight, and down again
      step: (w) => {
        if (did(w, 'punt', 1)) w.run.a = 1;
        return w.run.a > 0 && did(w, 'crater');
      },
    },
    { id: 'car', name: 'Spider Run', start: (w, me) => audience(w, me, 8), step: (w, me) => then(w, me, did(w, 'car'), ACT.support) },
    big('Kickstart'),
  ],
  [
    {
      id: 'beat', name: 'Dance Combo', start: bag,
      step: (w, me) => {
        if (w.run.a < 3) w.run.a = me.beat;
        return w.run.a >= 3 && me.act !== ACT.melee;
      },
    },
    { id: 'charge', name: 'Full Charge', start: (w, me) => audience(w, me, 4), step: (w) => (w.run.a ||= did(w, 'charged') ? 1 : 0) > 0 && did(w, 'shoot') },
    free('dash', 'Petal Dash', FREE.dash),
    { id: 'ink', name: 'Living Ink', start: (w, me) => audience(w, me, 6), step: (w, me) => then(w, me, did(w, 'ink'), ACT.support) },
    big('Full Send'),
    big('Open Road', 'road', OPEN_ROAD),
  ],
  [
    three('Gadget Combo'),
    free('hop', 'Double Jump', FREE.hop),
    free('fly', 'Card Flight', FREE.fly),
    { id: 'cards', name: 'Card Rain', start: (w, me) => audience(w, me, 4), step: (w, me) => (w.run.a += did(w, 'shoot') && !me.grounded ? 1 : 0) >= 3 },
    { id: 'dive', name: 'Dive Punch', start: (w, me) => audience(w, me, 6), step: (w, me) => then(w, me, did(w, 'swing', SWING.air), ACT.melee) },
    {
      id: 'camp', name: 'Cozy Camp',
      step: (w, me) => {
        if (!w.run.b) me.hp = statsOf(w.tune, me.kind).health * 0.6;
        w.run.b = 1;
        return (w.run.a += campAt(w, me) ? 1 : 0) > 130;
      },
    },
    big('Silent But Deadly'),
  ],
]; // prettier-ignore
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
