import { addCakes, isRobot } from '../bowls';
import { heroHigh } from '../body';
import { BTN, dirX } from '../input';
import { FLOOR } from '../rooms';
import { ACT, AIR, FOE, MODE, type Foe, type Hero } from '../state';
import type { World } from '../world';
import { finish, thing, things, up, type Goal, type Scene } from './kit';

/**
 * Clear the Air: you fly on your own fart. Hold Jump and it carries you, and whatever it touches bursts.
 * Gas has to be earned: standing is good for a hop, every burst stinker fills the gauge, and a full gauge is endless gas until it runs out.
 * Big stinkers split into two smaller ones, and those into two small ones. Smash lets everything out at once.
 */
export const FRESH_TIME = 60 * 60;
export const MEDALS = [10000, 40000, 120000] as const;
export const medalOf = (score: number): number => MEDALS.filter((n) => score >= n).length;
/** Sizes of a stinker, in `tag`. */
export const WIDE = [0, 13, 21, 32] as const;
const PAYS = [0, 200, 100, 50] as const;
const AFTER = 190;
/** How high stink gets. */
const TOP = 56;
/** How long a chain waits, and how long endless gas lasts. `special` of a hero counts it down, because nobody has one in here. */
export const CHAIN = 170;
export const TURBO = 300;
/** Per step: what flying costs, and what standing gives back, up to a hop. */
const FLY = { cost: 0.7, back: 0.6, hop: 42, push: 0.62, top: 3.3, side: 0.22 } as const;
/** What a burst stinker puts in the gauge, by size, and what is left when endless is over. */
const FILLS = [0, 9, 12, 16] as const;
const AFTERWARDS = 20;
/** Everything out at once: what it takes at least, and how far it reaches from there to a full belly. */
export const BLAST = { from: 25, near: 46, far: 104 } as const;

/** Nobody flies behind the clock. */
export const CEILING = 118;

/** Flying for free right now. */
export const wild = (w: World, h: Hero): boolean => !w.run.part && h.special > 0;
/** His Special waits in `mark` until the round is over, seven bits for each of them. */
const PACK = 128;
export const timesOf = (chain: number): number => Math.min(10, 1 + Math.floor(chain / 3));

/** `a` the chain, `b` steps left, `c` the longest chain, `d` the score, `spawnT` how long the chain waits, `wave` which group this is. */
export const fresh: Scene = {
  start(w) {
    Object.assign(w.run, { b: FRESH_TIME, spawnT: 0, wave: 0 });
    w.run.mark = w.heroes.reduce((all, h, i) => all + (h.on ? Math.floor(h.special) * PACK ** i : 0), 0);
    for (const h of w.heroes) if (h.on) Object.assign(h, { gas: 60, special: 0 });
    group(w);
  },
  step(w) {
    const { run } = w;
    if (run.part) {
      if (run.partT <= AFTER) return;
      // on into the next level with what he came with
      w.heroes.forEach((h, i) => h.on && (h.special = Math.floor(run.mark / PACK ** i) % PACK));
      finish(w);
      return;
    }
    if (run.spawnT > 0 && --run.spawnT === 0) run.a = 0;
    w.heroes.forEach((h, i) => h.on && flies(w, h, i));
    for (const f of [...w.foes]) if (f.kind === FOE.crate && f.mode !== MODE.dying) meets(w, f);
    w.foes = w.foes.filter((f) => f.mode !== MODE.dying);
    if (!things(w, FOE.crate).length) cleared(w);
    if (--run.b > 0) return;
    const medal = medalOf(run.d);
    Object.assign(run, { part: 1, partT: 0, b: 0 });
    for (const h of w.heroes) h.special = 0;
    for (const f of w.foes) w.emit('freshair', f.x, f.y);
    w.foes = [];
    for (const x of [90, 240, 400, 550]) w.fog.punch(x, 130, 200, 1);
    w.emit('storm', 320, 100, -1, 40 + medal * 50);
  },
  brain(w, f) {
    if (f.kind !== FOE.crate) return false;
    const r = WIDE[f.tag] ?? 13;
    f.x += f.vx;
    f.y += f.vy + Math.sin(f.t * 0.05 + f.id) * 0.25;
    if (f.x < r || f.x > w.room.width - r) f.vx = Math.abs(f.vx) * (f.x < r ? 1 : -1);
    if (f.y < TOP + r || f.y > FLOOR - r) f.vy = Math.abs(f.vy) * (f.y < TOP + r ? 1 : -1);
    f.grounded = 0;
    return true;
  },
  /** Fists go right through stink. */
  soak: () => 0,
  guide: (w, i) => {
    const h = w.heroes[i] as Hero;
    const f = nearest(w, h);
    return f && !w.run.part ? ({ x: f.x, y: f.y, hurry: true } satisfies Goal) : null;
  },
  far: (w) => (w.run.part ? 1 : Math.max(0, 1 - w.run.b / FRESH_TIME)),
};

export function nearest(w: World, h: Hero): Foe | undefined {
  const far = (f: Foe) => Math.abs(f.x - h.x) + Math.abs(f.y - h.y) * 0.8;
  return things(w, FOE.crate).sort((a, b) => far(a) - far(b))[0];
}

/** Hold Jump in the air and the gas carries him. It comes out on the other side of where he is going. */
function flies(w: World, h: Hero, i: number): void {
  const turbo = wild(w, h);
  // no tricks in the air in here, only this one
  h.airUsed |= AIR.free | AIR.boost;
  if (turbo) {
    h.special = Math.max(0, h.special - 100 / TURBO);
    h.gas = h.special ? h.special : AFTERWARDS;
    if (!h.special) w.emit('cough', h.x, h.y - 34, i);
  } else if (h.grounded && h.gas < FLY.hop) h.gas = Math.min(FLY.hop, h.gas + FLY.back);
  if (h.act === ACT.down) return;
  // the clock hangs up there
  if (h.y < CEILING) Object.assign(h, { y: CEILING, vy: Math.max(0, h.vy) });
  const dir = dirX(h.held);
  const wants = !!(h.held & BTN.jump) && !h.grounded && h.act !== ACT.hurt;
  if (wants && h.gas > 0 && h.vy > -FLY.top) {
    h.vy = Math.max(-FLY.top, h.vy - FLY.push);
    h.vx = Math.max(-4, Math.min(4, h.vx + dir * FLY.side));
    if (!turbo) h.gas = Math.max(0, h.gas - FLY.cost);
    if (w.run.partT % 3 === 0) w.gas.emit(h.x - dir * 9, h.y - 2, -dir * 1.6, 2, h.kind, turbo ? 1.05 : 0.72, i);
    if (w.run.partT % 16 === 0) w.emit('toot', h.x, h.y - 6, i, 1, dir);
  }
  // the filter in `input.ts` turns every other button into this one
  const now = !!(h.held & BTN.special);
  if (now && !h.specialBuf && (turbo || h.gas >= BLAST.from) && !h.freeze) {
    blast(w, h, i);
    h.specialBuf = 24;
  } else h.specialBuf = Math.max(now ? 2 : 0, h.specialBuf - 1);
}

/** Everything at once. The fuller he is, the further it goes. */
function blast(w: World, h: Hero, i: number): void {
  const share = wild(w, h) ? 0.8 : h.gas / 100;
  const reach = BLAST.near + (BLAST.far - BLAST.near) * share;
  // it is gone before the first one bursts, so what they give is his to keep
  if (!wild(w, h)) h.gas = 0;
  h.vy = Math.min(h.vy, -3.6);
  h.grounded = 0;
  for (let n = 0; n < 16; n++) {
    const a = (n / 16) * Math.PI * 2;
    w.gas.emit(h.x + Math.cos(a) * 12, h.y - 20 + Math.sin(a) * 12, Math.cos(a) * reach * 0.05, Math.sin(a) * reach * 0.05, h.kind, 1, i);
  }
  w.emit('boost', h.x, h.y - 20, i, 4 + share * 5);
  w.emit('airblast', h.x, h.y - 20, i, reach);
  for (const f of things(w, FOE.crate)) if (Math.hypot(f.x - h.x, f.y - h.y + 20) < reach + (WIDE[f.tag] ?? 16)) burst(w, f, i);
}

/** Gas first, then noses. */
function meets(w: World, f: Foe): void {
  const r = WIDE[f.tag] ?? 13;
  const by = (h: Hero): boolean =>
    h.act !== ACT.down && Math.abs(f.x - h.x) < r + 7 && f.y + r * 0.8 > h.y - heroHigh(w, h) && f.y - r * 0.8 < h.y;
  const i = w.heroes.findIndex((h) => h.on && by(h));
  // a fresh piece needs a moment before it can burst, so one cloud never eats a whole big one
  if (f.t > 16) {
    const p = w.gas.puffs.find((o) => o.age > 2 && o.age < 70 && Math.hypot(o.x - f.x, o.y - f.y) < r + o.radius * 0.55);
    if (p) return burst(w, f, p.owner);
  }
  const h = w.heroes[i];
  // whoever has endless gas goes right through
  if (h && wild(w, h)) return burst(w, f, i);
  if (!h || h.safe || f.t < 24) return;
  // right into the nose: no damage, but the chain is gone and so is some of the gas
  Object.assign(h, { safe: 70, coughT: 60, gas: Math.max(0, h.gas - 30), vx: Math.sign(h.x - f.x || 1) * 2.6, vy: -2.4, grounded: 0 });
  w.emit('cough', h.x, h.y - 34, i);
  if (isRobot(w, i)) return;
  if (w.run.a > 2) w.emit('broke', h.x, h.y - 30, i, w.run.a);
  w.run.a = w.run.spawnT = 0;
}

/** Enough of them, and nothing holds him down for a while. */
function fills(w: World, h: Hero, i: number, size: number): void {
  if (wild(w, h)) return;
  h.gas += FILLS[size] ?? 9;
  if (h.gas < 100) return;
  Object.assign(h, { gas: 100, special: 99 });
  w.emit('turbo', h.x, h.y - 40, i);
}

/** One big one makes two, and two make four. */
function burst(w: World, f: Foe, who: number): void {
  const { run } = w;
  f.mode = MODE.dying;
  run.a++;
  run.c = Math.max(run.c, run.a);
  run.spawnT = CHAIN;
  run.d += (PAYS[f.tag] ?? 50) * timesOf(run.a);
  const h = w.heroes[who];
  if (h?.on) fills(w, h, who, f.tag);
  addCakes(w, who, 1);
  w.fog.punch(f.x, f.y, 50 + f.tag * 30, 1);
  w.emit('stinkpop', f.x, f.y, who, f.tag);
  if (run.a % 10 === 0) w.emit('storm', f.x, f.y, who, run.a * 4);
  if (f.tag < 2) return;
  for (const s of [-1, 1]) float(w, f.tag - 1, f.x + s * 12, f.y, s * (0.7 + 0.25 * (3 - f.tag)) * pace(w), -0.5 - w.rng.next() * 0.5);
}

const pace = (w: World): number => 1 + Math.min(1, w.run.wave * 0.12);

function float(w: World, size: number, x: number, y: number, vx: number, vy: number): void {
  Object.assign(thing(w, FOE.crate, x, y, 1, size), { vx, vy, grounded: 0 });
}

/** The next group comes in from both sides, one more every time. */
function group(w: World): void {
  w.run.wave++;
  const many = Math.min(7, 1 + w.run.wave + Math.floor(w.crew / 2));
  for (let n = 0; n < many; n++) {
    const s = n % 2 ? -1 : 1;
    float(w, n % 4 === 3 ? 2 : 3, s > 0 ? 34 : w.room.width - 34, 84 + ((n * 47) % 92), s * (0.55 + w.rng.next() * 0.35) * pace(w), 0.35);
  }
}

/** The air is clean for a moment, and the clock gets something back. Less and less, so it always ends. */
function cleared(w: World): void {
  const more = Math.max(0, 11 - w.run.wave - (w.crew > 2 ? 2 : 0)) * 60;
  w.run.b += more;
  w.run.d += 500 * w.run.wave;
  const x = up(w)[0]?.x ?? 320;
  w.emit('freshair', x, 110);
  if (more) w.emit('timewon', x, 110, 0, more);
  for (const at of [90, 240, 400, 550]) w.fog.punch(at, 130, 160, 1);
  group(w);
}
