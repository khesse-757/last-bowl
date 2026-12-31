import { hitFoe, hurtHero, spiceOf } from '../../combat';
import { FLOOR } from '../../rooms';
import { ACT, CAUSE, FOE, MODE, ZONE, type Foe, type Zone } from '../../state';
import type { World } from '../../world';
import { glide, thing, things, zone, zonesOf } from '../kit';
import { fire, putWok, stepBeams } from './beam';
import { cheered, flying, thick } from './guns';
import { dizzy, EYES, eyesOf, FROM, nerve, putEyes } from './eyes';
import { BOWL, CLAMPS, KIND, OWN, POOL, ROOM, TOLL, WORTH } from './plan';
import { dropIn } from './flights';
import { invite, regulars, WHO, WOK_AT } from './regulars';
import { chat, OUCH, talk, TALK, warns } from './voice';
import { curds, pods, puff, skyOf, slam, stepMold, stepSky, swat } from './weapons';

/** How much each clamp takes. The last one is only within reach while the Champ lifts, so it takes less. */
const CLAMP_HP = [1, 2.6, 2.6, 1.3] as const;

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
  else if (now.includes(KIND.slam) && k === 1 && !skyOf(w)) slam(w, 200 + ((w.run.a * 131) % 330), 140);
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

/** The ways that work: a beam for the first, fists for the second and the last, and no mold around the third. */
export function clampSoak(w: World, f: Foe, from: string): number {
  if (!isOpen(w, f)) return 0;
  if (from === 'beam') return 1;
  if (f.tag === KIND.beam)
    return from === 'back' ? (f.max * TOLL.curd) / w.tune.missiles.damage : from === 'signature' ? TOLL.big : TOLL.fist;
  if (f.tag === KIND.mold && zonesOf(w, ZONE.mold).some((z) => z.hp === 9)) return 0;
  return from === 'signature' ? 0.5 : 1;
}

/** The Champ holds the ceiling and pushes. Stand on it and you are up there. */
function ride(w: World): void {
  for (const z of zonesOf(w, ZONE.plat, OWN.chin)) {
    const t = z.t % 560;
    const to = t < 90 ? FLOOR - 2 : t < 380 ? 82 : FLOOR - 2;
    if (t === 60) w.emit('grunt', z.x, z.y);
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
