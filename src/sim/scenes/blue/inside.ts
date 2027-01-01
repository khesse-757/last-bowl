import { hitFoe, hurtHero, spiceOf } from '../../combat';
import { FLOOR } from '../../rooms';
import { ACT, CAUSE, FOE, MODE, ZONE, type Foe, type Zone } from '../../state';
import type { World } from '../../world';
import { glide, thing, things, up, zone, zonesOf } from '../kit';
import { fire, putWok, stepBeams } from './beam';
import { cheered, flying, thick } from './guns';
import { dizzy, EYES, eyesOf, FROM, nerve, putEyes } from './eyes';
import { BOWL, CLAMPS, KIND, OWN, POOL, ROOM, SLAM, TOLL, WORTH } from './plan';
import { dropIn } from './flights';
import { invite, regulars, WHO, WOK_AT } from './regulars';
import { chat, OUCH, talk, TALK, warns } from './voice';
import { STEP } from '../finale';
import { curds, pods, puff, skyOf, slam, stepMold, stepSky, swat } from './weapons';

/** How much each clamp takes. The last one is only within reach while the Champ lifts, so it takes less. */
const CLAMP_HP = [1, 2.6, 2, 1.1] as const;

export const clampsOf = (w: World): Foe[] => things(w, FOE.clamp);
export const cut = (w: World): number => 4 - clampsOf(w).length;
/** One after the other alone, two at a time with friends. */
export const open = (w: World): number[] => {
  const left = clampsOf(w).map((f) => f.tag).sort(); // prettier-ignore
  const first = left[0] ?? 9;
  return left.filter((n) => n === first || (w.crew > 1 && Math.floor(n / 2) === Math.floor(first / 2)));
};
export const isOpen = (w: World, f: Foe): boolean => open(w).includes(f.tag);

/** `a` counts attacks, `b` is how far the floor tips, `c` is when it talks, `d` is the pause. */
export function insideStart(w: World, gone: number, fresh = true): void {
  CLAMPS.forEach((c, n) => {
    if (n >= gone) Object.assign(thing(w, FOE.clamp, c.x, c.y, thick(w) * CLAMP_HP[n]!, n), { grounded: 0 });
  });
  putEyes(w, EYES);
  zone(w, ZONE.plat, CLAMPS[1].x, CLAMPS[1].y, 116, 10, { owner: OWN.ledge });
  zone(w, ZONE.plat, 130, 168, 92, 10, { owner: OWN.ledge });
  zone(w, ZONE.plat, 374, 176, 84, 10, { owner: OWN.shelf });
  if (!fresh) dropIn(w);
  else w.heroes.filter((h) => h.on).forEach((h, n) => Object.assign(h, { x: 180 + n * 34, y: gone ? FLOOR : 20 - n * 24, vx: 0, vy: 0, grounded: 0, act: ACT.free, hp: Math.max(h.hp, 60), revive: 0, safe: 110, homeX: 180, homeY: FLOOR })); // prettier-ignore
  if (gone) putWok(w, WOK_AT, FLOOR, 0);
  w.run.d = fresh ? 130 : 210;
  prepare(w);
}

/** Everything the next string needs, and whoever brings it. */
function prepare(w: World, gone?: Foe): void {
  // with friends two are open at once: nothing new while the other one still holds
  const left = clampsOf(w).filter((f) => f !== gone).map((f) => f.tag); // prettier-ignore
  if (gone && w.crew > 1 && left.includes(gone.tag ^ 1)) return;
  for (const n of open(w)) {
    if (n === gone?.tag) continue;
    invite(w, [WHO.coo, WHO.hog, WHO.cook, WHO.champ][n] ?? 0);
    if (n === KIND.mold && !zonesOf(w, ZONE.mold).some((z) => z.hp === 9))
      zone(w, ZONE.mold, CLAMPS[2].x, FLOOR, 190, 62, { hp: 9, life: 60000, t: 1 });
  }
}

export function inside(w: World, done: () => void): void {
  const { run } = w;
  const n = cut(w);
  if (n > 3) return done();
  stepMold(w);
  regulars(w);
  stepBeams(w, (z, who, how) => sendBack(w, z, who, how));
  stepSky(w, () => undefined);
  hurryUp(w);
  ride(w);
  changes(w, n);
  swat(w);
  chat(w, TALK.inside);
  run.d -= spiceOf(w).pace;
  if (run.d > 0 || warns(w) || flying(w) > 2) return;
  attack(w, n);
  run.a++;
  run.d = [150, 134, 184, 176][n] ?? 170;
}

function attack(w: World, n: number): void {
  const now = open(w);
  const k = w.run.a % 4;
  const eye = EYES[w.run.a % 2]!;
  const mouth = { id: 0, x: BOWL.x, y: 96 };
  // for the first string it has to look at you, or nobody ever gets it down
  if (now.includes(KIND.beam) && k !== 2) fire(w, eye, FROM + (w.run.a % 2));
  else if (now.includes(KIND.slam) && k === 1 && !skyOf(w) && tired(w)) slam(w, 200 + ((w.run.a * 131) % 330), 140);
  else if (k === 0) fire(w, eye, FROM);
  else if (k === 1) curds(w, mouth, 2 + (w.crew > 2 ? 2 : 0) + (n > 1 ? 1 : 0));
  else if (k === 2) pods(w, mouth, w.run.a, w.crew > 2 ? 2 : 1);
  else if (n > 0) puff(w, 200 + ((w.run.a * 97) % 260));
  else curds(w, mouth, 2);
}

/** Into the string that is open, and its own eye sees stars. */
function sendBack(w: World, z: Zone, who: number, how: number): void {
  const eye = eyesOf(w).find((f) => f.tag === z.owner - FROM);
  if (eye) dizzy(w, eye);
  const f = nerve(w);
  if (!f) return;
  w.emit('gunhit', f.x, f.y - 12, who, f.tag);
  // all three pieces of a card find the same string in here
  const share = (f.tag === KIND.beam ? TOLL.beam : 0.3) * Math.max(1, WORTH[how] ?? 1);
  hitFoe(w, f, { damage: f.max * share, dir: 1, push: 0, lift: 0, stunMs: 0, shake: 6, who, from: 'beam' });
}

/** Cheese that hangs for a minute gets long and thin. Nobody is in here forever. */
const sag = (w: World): number => (w.run.part === STEP.deeper ? 1 + Math.max(0, w.run.partT - 2700) / 900 : 1);

/** The ways that work: a beam for the first, fists for the second and the last, and no mold around the third. */
export function clampSoak(w: World, f: Foe, from: string): number {
  if (!isOpen(w, f)) return 0;
  if (from === 'beam') return sag(w);
  if (f.tag === KIND.beam)
    return from === 'back' ? (f.max * TOLL.curd) / w.tune.missiles.damage : from === 'signature' ? TOLL.big : TOLL.fist;
  if (f.tag === KIND.mold && zonesOf(w, ZONE.mold).some((z) => z.hp === 9)) return 0;
  return (from === 'signature' ? 0.5 : 1) * sag(w);
}

/** Over the street the sky stays down, because its guns hang low then. In here there is nothing to hit meanwhile, so it goes right back up. */
function hurryUp(w: World): void {
  const z = skyOf(w);
  if (z && z.t > SLAM.sits && z.t < SLAM.up) z.t = SLAM.up;
  // the mold needs one good cloud. Nobody stands around with an empty tank for that
  if (zonesOf(w, ZONE.mold).some((m) => m.hp === 9 && m.t > 120)) for (const h of up(w)) if (h.gas < 40) h.gas += 0.3;
}

/** The sky comes down while he rests, never while somebody stands up there and hits the string. */
const tired = (w: World): boolean =>
  zonesOf(w, ZONE.plat, OWN.chin).every((z) => z.t % LIFTS.all > LIFTS.down - 110 || z.t % LIFTS.all < LIFTS.up);

/** His way up and down, in steps. `top` is when he is up there, for about four seconds. */
const LIFTS = { up: 50, top: 150, down: 340, all: 440 } as const;
/** The Champ holds the ceiling and pushes. Stand on it and you are up there. He waits for you, and he comes back for whoever missed him. */
function ride(w: World): void {
  for (const z of zonesOf(w, ZONE.plat, OWN.chin)) {
    // his bar lies two pixels above the floor. Whoever stands there comes along, or it goes up right through him
    if (z.y > FLOOR - 4)
      for (const h of w.heroes) if (h.on && h.grounded && !h.drop && h.y > z.y && Math.abs(h.x - z.x) < z.w / 2) h.y = z.y;
    const on = up(w).some((h) => Math.abs(h.x - z.x) < z.w / 2 + 8 && h.y > z.y - 70 && h.y < z.y + 4);
    const now = z.t % LIFTS.all;
    if (now < LIFTS.up - 24 && now > 12) z.t += on ? LIFTS.up - 24 - now : -1;
    else if (now > LIFTS.top && now < LIFTS.down && !on) z.t += LIFTS.down - now;
    const t = z.t % LIFTS.all;
    const to = t < LIFTS.up || t >= LIFTS.down ? FLOOR - 2 : 82;
    if (t === LIFTS.up - 24) w.emit('grunt', z.x, z.y);
    glide(w, z, 0, Math.max(-1.7, Math.min(1.7, to - z.y)));
  }
}

/** After each string the room is a different one. */
function changes(w: World, n: number): void {
  const [from, to] = n > 1 ? ROOM.tight : ROOM.wide;
  const { run } = w;
  // it tips one way, thinks about it, and tips the other way
  run.b = n > 2 ? Math.sin(run.partT * 0.009) : run.b * 0.95;
  const [chin] = zonesOf(w, ZONE.plat, OWN.chin);
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    // the Champ holds his end level, so nobody slides off him
    const held = h.act === ACT.down || (!!chin && h.grounded && Math.abs(h.x - chin.x) < chin.w / 2 + 6 && Math.abs(h.y - chin.y) < 4);
    h.x = Math.max(from + 9, Math.min(to - 9, h.x + (held ? 0 : run.b * 0.95)));
    if (h.grounded && (h.x < POOL.from - 14 || h.x > POOL.to + 14)) Object.assign(h, { homeX: h.x, homeY: Math.min(FLOOR, h.y) });
    // the floor melts in the middle
    if (n > 0 && h.grounded && h.y > FLOOR - 4 && h.x > POOL.from && h.x < POOL.to && h.act !== ACT.down && run.t % 20 === 0)
      hurtHero(w, i, 7, 1, true, CAUSE.fondue);
  });
  for (const f of w.foes) if (f.kind < FOE.lever) f.x = Math.max(from + 12, Math.min(to - 12, f.x + run.b * 0.6));
}

/** One string less. It sags, it changes the room, and somebody we know comes in. */
export function stringGone(w: World, f: Foe, half: () => void): void {
  const n = 4 - w.foes.filter((o) => o.kind === FOE.clamp && o !== f && o.mode !== MODE.dying).length;
  w.emit('snap', f.x, f.y - 10);
  w.emit('stringgone', f.x, f.y - 10, -1, n);
  w.emit('shake', f.x, f.y, -1, 9, 0);
  talk(w, OUCH.strings[n - 1] ?? 22);
  w.zones = w.zones.filter((z) => z.kind !== ZONE.beam && (z.kind !== ZONE.mold || z.hp !== 9 || f.tag !== KIND.mold));
  Object.assign(w.run, { d: 200, c: w.run.partT + 560 });
  f.mode = MODE.dying;
  cheered(w);
  if (n < 4) prepare(w, f);
  if (n === 2) half();
}
