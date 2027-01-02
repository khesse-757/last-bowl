import { hurtHero } from '../combat';
import { spawnFoe } from '../enemies';
import { newHero } from '../hero';
import { BTN, type Inputs } from '../input';
import { FLOOR } from '../rooms';
import { ACT, CAUSE, FOE, FREE, HERO, MODE, ZONE, type Hero } from '../state';
import { statsOf } from '../stats';
import type { World } from '../world';
import { courseTask, drillTime, OF_DRILL, OF_HERO, OUT } from './courses';
import { thing, things, zone, type Scene } from './kit';
import { did, type Task } from './tasks';

/** The shelf of the first lesson, and where things stand in the room. */
export const SHELF = { x: 318, y: 184, w: 104 } as const;
export const SPOT = 410;
/** Well away from the shelf, or a beginner swings above it. */
const BAG = 210;
/** Steps of applause after each one, before the next begins. */
export const CHEER = 48;
/** The ladle: how long the red spot is there, how wide, and how long it lies on the floor after that. */
export const LADLE = { warn: 84, half: 40, lies: 26, times: 2 } as const;
const FILLS = 150;
const SHOWS = 130;
const SLOW_SHOT = 1.9;

const { left, right, up, down, jump, smash, shoot, support, emote, special } = BTN;
const WALK = left | right;
const FEET = WALK | up | down | jump;
const HANDS = FEET | smash | shoot;
const ALL = HANDS | support | special | emote;

const first = (w: World, kind: number) => w.foes.find((f) => f.kind === kind && f.mode !== MODE.dying);
/** Comes in slowly from the far side, one at a time, until he is beaten. */
function guest(w: World, me: Hero, kind: number): boolean {
  const f = first(w, kind);
  if (f) {
    f.speed = 0.6;
    w.run.c = 1;
    return false;
  }
  if (w.run.c) return !w.foes.some((o) => o.kind === kind);
  w.run.c = 1;
  // from the right if there is room, the cook stands on the left
  const side = me.x < w.room.width - 170 ? 1 : -1;
  const n = spawnFoe(w, kind, side > 0 ? w.room.width - 40 : 90, FLOOR);
  Object.assign(n, { face: -side, speed: 0.6 });
  if (kind === FOE.sock) n.hp = n.max = 16;
  w.emit('rustle', n.x, n.y - 10);
  return false;
}
/** Nobody gets through this in one go. */
const TOUGH = 999;
/** His shots are slow in here, so there is time to see them come. */
function slowShots(w: World): void {
  for (const m of w.missiles) m.vx = Math.sign(m.vx) * Math.min(Math.abs(m.vx), SLOW_SHOT);
}
const friendOf = (w: World): Hero => w.heroes[1] as Hero;

export const TASKS: readonly Task[] = [
  {
    id: 'walk', lesson: 0, hands: WALK,
    step: (_w, me) => me.grounded === 1 && Math.abs(me.x - SPOT) < 20,
    at: () => ({ x: SPOT, y: FLOOR }),
  },
  {
    id: 'shelf', lesson: 0, hands: FEET,
    step: (_w, me) => me.grounded === 1 && me.y === SHELF.y,
    at: () => ({ x: SHELF.x + SHELF.w / 2, y: SHELF.y }),
  },
  {
    id: 'air', lesson: 0, hands: FEET,
    // COACH can also just hop a second time. His own move is the long one
    step: (w, me) => (me.kind === HERO.coach ? did(w, 'free', FREE.fly) : did(w, 'free')),
  },
  {
    id: 'bag', lesson: 1, hands: FEET | smash,
    start: (w) => void spawnFoe(w, FOE.dummy, BAG, FLOOR),
    step: (w, me) => (w.run.a += did(w, 'hit') && me.act === ACT.melee ? 1 : 0) >= 3,
    at: () => ({ x: BAG, y: FLOOR }),
  },
  {
    id: 'lantern', lesson: 1, hands: HANDS,
    start: (w, me) => void thing(w, FOE.lantern, me.x < w.room.width / 2 ? w.room.width - 60 : 60, FLOOR - 8, 1),
    step: (w) => things(w, FOE.lantern).every((f) => f.rest > 0),
    at: (w) => things(w, FOE.lantern)[0] ?? null,
  },
  {
    id: 'fills', lesson: 2, hands: HANDS,
    step: (w, me) => {
      me.gas = Math.min(100, (w.run.partT / FILLS) * 100);
      return me.gas >= 100;
    },
  },
  { id: 'boost', lesson: 2, hands: HANDS, step: (w) => did(w, 'boost') },
  {
    id: 'cloud', lesson: 2, hands: HANDS,
    start: (w, me) => void zone(w, ZONE.scent, me.x < w.room.width / 2 ? me.x + 110 : me.x - 110, FLOOR, 60, 54),
    // gas eats it. See gasBites
    step: (w) => w.zones.every((z) => z.kind !== ZONE.scent || z.life < 60000 - 12),
    at: (w) => w.zones.find((z) => z.kind === ZONE.scent) ?? null,
  },
  { id: 'red', lesson: 3, hands: HANDS, step: ladle },
  {
    id: 'stars', lesson: 3, hands: HANDS,
    start: (w, me) => {
      const side = me.x < w.room.width / 2 ? 1 : -1;
      Object.assign(spawnFoe(w, FOE.rat, me.x + side * 110, FLOOR), { mode: MODE.dazed, face: side, hp: 30, max: 30 });
    },
    step: (w) => {
      const f = first(w, FOE.rat);
      // he stays dizzy until somebody does something about it
      if (f) Object.assign(f, { mode: MODE.dazed, t: f.t % 60 });
      return !f;
    },
    at: (w) => first(w, FOE.rat) ?? null,
  },
  { id: 'sock', lesson: 3, hands: HANDS, step: (w, me) => guest(w, me, FOE.sock) },
  {
    id: 'duck', lesson: 3, hands: HANDS,
    step: (w, me) => {
      // he can take anything until somebody ducks, and if he is gone all the same there is another one
      if (guest(w, me, FOE.bug)) w.run.c = 0;
      slowShots(w);
      const f = first(w, FOE.bug);
      if (f) f.hp = f.max = TOUGH;
      return me.crouch > 0 && w.missiles.some((m) => Math.abs(m.x - me.x) < 12);
    },
  },
  {
    id: 'bug', lesson: 3, hands: HANDS,
    step: (w, me) => {
      // he is out of shots. One thing at a time
      const f = first(w, FOE.bug);
      if (f) f.rest = 60;
      if (f && f.max === TOUGH) f.hp = f.max = w.tune.bug.health;
      return guest(w, me, FOE.bug);
    },
  },
  {
    id: 'bar', lesson: 4, hands: HANDS,
    start: (w) => {
      for (let n = 0; n < 8; n++) Object.assign(spawnFoe(w, FOE.sock, n % 2 ? 84 + n * 16 : w.room.width - 40 - n * 16, FLOOR), { hp: 10, max: 10 });
    },
    step: (w, me) => {
      me.special = Math.min(100, (w.run.partT / SHOWS) * 100);
      return me.special >= 100;
    },
  },
  {
    id: 'special', lesson: 4, hands: ALL & ~emote,
    step: (w, me) => {
      if (did(w, 'sign')) w.run.a = 1;
      if (!w.run.a) me.special = 100;
      return w.run.a > 0 && me.act !== ACT.signature;
    },
  },
  {
    id: 'help', lesson: 5, hands: ALL & ~emote,
    start: (w, me) => {
      w.foes = [];
      const x = me.x < w.room.width / 2 ? me.x + 120 : me.x - 120;
      Object.assign(friendOf(w), newHero((me.kind + 1) % 4, w.tune), { on: 1, x, y: FLOOR, act: ACT.down, hp: 0, face: -1 });
      // like a robot he costs nobody a bowl
      w.run.robots |= 2;
      w.emit('down', x, FLOOR - 20, 1);
    },
    step: (w) => {
      const f = friendOf(w);
      if (f.act === ACT.down) f.t = Math.min(f.t, 60);
      return w.events.some((e) => e.type === 'revived' && e.who === 1);
    },
    at: (w) => friendOf(w),
  },
  {
    id: 'eat', lesson: 5, hands: ALL,
    step: (w, me) => {
      const f = friendOf(w);
      const far = me.x - f.x;
      const free = f.act === ACT.free && f.grounded;
      // he comes over, and when you sit down he does too
      if (free && Math.abs(far) > 46) Object.assign(f, { vx: Math.sign(far) * 1.8, face: Math.sign(far) });
      // beside you, not in you
      else if (free && Math.abs(far) < 26) f.vx = (far > 0 ? -1 : 1) * 1.5;
      else if (free && me.act === ACT.emote) Object.assign(f, { act: ACT.emote, t: 0, vx: 0 });
      return me.act === ACT.feast && me.t > 110;
    },
    at: (w) => friendOf(w),
  },
]; // prettier-ignore

/** `c` is where it comes down, `b` the steps since the spot went red. */
function ladle(w: World, me: Hero): boolean {
  const { run } = w;
  if (run.b === 0) run.c = me.x;
  run.b++;
  if (run.b === LADLE.warn) {
    w.emit('slam', run.c, FLOOR, -1, 1);
    if (Math.abs(me.x - run.c) > LADLE.half) run.a++;
    else hurtHero(w, 0, 4, Math.sign(me.x - run.c) || 1, false, CAUSE.bag);
  }
  if (run.b < LADLE.warn + LADLE.lies) return false;
  run.b = 0;
  return run.a >= LADLE.times;
}

const KEEPS: readonly string[] = ['bug', 'special'];

/** What is being taught, or nothing once it is over. */
export const taskOf = (w: World): Task | undefined => TASKS[w.run.part] ?? courseTask(w.run.part);
export const schoolOut = (w: World): boolean => !taskOf(w);
/** Steps since this one was done, 0 while it is not. */
export const cheers = (w: World): number => w.run.d;

/** Only what was taught so far does anything. */
export const learned = (w: World, given: Inputs): Inputs => {
  const hands = taskOf(w)?.hands ?? 0;
  return given.map((bits, i) => (i ? 0 : bits & hands)) as unknown as Inputs;
};

/** `part` is the task, `d` the applause. `a`, `b` and `c` belong to the task. Nobody can lose in here. */
export const school: Scene = {
  parts: true,
  start(w, part) {
    const me = w.heroes[0] as Hero;
    // and he does not blink: this is the first time somebody sees who he is
    Object.assign(me, { gas: part >= 6 ? 100 : 0, special: 0, safe: 0 });
    // where this course began, for whoever wants to know which one it was
    w.run.mark = part;
    taskOf(w)?.start?.(w, me);
  },
  step(w) {
    const { run } = w;
    const me = w.heroes[0] as Hero;
    const task = taskOf(w);
    if (!task) return;
    me.hp = Math.max(me.hp, statsOf(w.tune, me.kind).health * 0.6);
    if (task.lesson < 2) me.gas = 0;
    else if (task.id !== 'fills') me.gas = 100;
    if (task.lesson < 4) me.special = 0;
    if (!run.d) {
      if (!task.step(w, me)) return;
      if (task.lesson === OF_DRILL) run.c = drillTime(w);
      run.d = 1;
      if (task.id === 'cloud') {
        for (const z of w.zones) if (z.kind === ZONE.scent) w.emit('poof', z.x, z.y - 30);
        w.zones = w.zones.filter((z) => z.kind !== ZONE.scent);
      }
      return w.emit('lesson', me.x, me.y - 50, 0, run.part);
    }
    if (++run.d < CHEER) return;
    w.missiles = [];
    const next = run.part + 1;
    // a drill is one round, and what it took stays in `c`
    if (task.lesson === OF_DRILL) return void Object.assign(run, { part: OUT });
    Object.assign(run, {
      part: next === TASKS.length || !(TASKS[next] ?? courseTask(next)) ? OUT : next,
      partT: 0,
      a: 0,
      b: 0,
      c: 0,
      d: 0,
    });
    // the bag and the lantern go home, the bug and the eight socks stay for what comes next
    if (!KEEPS.includes(taskOf(w)?.id ?? '')) w.foes = [];
    taskOf(w)?.start?.(w, me);
  },
  brain(w, f) {
    if (f.kind === FOE.lantern) {
      if (f.rest) f.y = Math.min(FLOOR, f.y + 3);
      return true;
    }
    // the rat is dizzy, and the socks wait for their big moment
    const lesson = taskOf(w)?.lesson;
    if (lesson === OF_DRILL) return false;
    const waits = (lesson === 4 || lesson === OF_HERO) && f.kind === FOE.sock && f.mode !== MODE.thrown && f.mode !== MODE.stunned;
    return f.mode === MODE.dazed || waits;
  },
  /** The lantern is for shooting, and the big moment is for the Special. */
  soak: (w, f, from) =>
    f.kind === FOE.lantern ? (from === 'shot' || from === 'snap' ? 1 : 0) : taskOf(w)?.lesson === 4 && from !== 'signature' ? 0 : 1,
  guide: (w) => {
    const at = taskOf(w)?.at?.(w, w.heroes[0] as Hero);
    return at ? { x: at.x, y: at.y } : null;
  },
  far: (w) => Math.min(1, w.run.part / TASKS.length),
};
