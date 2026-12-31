import { spiceOf } from '../../combat';
import { FLOOR } from '../../rooms';
import { addSpecial } from '../../special';
import { ACT, FOE, MISSILE, ZONE, type Foe, type Zone } from '../../state';
import type { World } from '../../world';
import { fighters, spawnIn, thing, things, up, zone, zonesOf } from '../kit';
import { fire, stepBeams } from './beam';
import { boyzOf, missing, openBoyz, stepBoyz } from './boyz';
import { clap, eyeOf, stepClaps, stepSweeps, sweep } from './claps';
import { dizzy, EYES, eyesOf, FROM, putEyes } from './eyes';
import { cheered, flying } from './guns';
import { landed, nowOf, openNow, pieces, presses, stepNow, wantsNow } from './now';
import { BLISTERS, BOWL, GRAB, OWN, STAND } from './plan';
import { talk, TALK } from './voice';
import { curds, skyOf, slam, stepMold, stepSky } from './weapons';

const [SWEEPS, CLAPS, CURDS, SLAMS, BEAMS, BREATH] = [0, 1, 2, 3, 4, 5];
/** Three attacks and a breath. Every verse has something to jump, something to leave and something to hit back. */
const SONG = [
  SWEEPS,
  CURDS,
  CLAPS,
  BREATH,
  BEAMS,
  CLAPS,
  SLAMS,
  BREATH,
  CURDS,
  SWEEPS,
  BEAMS,
  BREATH,
  CLAPS,
  SLAMS,
  CURDS,
  BREATH,
] as const;

/** `a` counts attacks, `b` is who has landed what, see `now.ts`, `d` is the pause. With `fresh` the crew starts here after losing. */
export function standStart(w: World, fresh: boolean): void {
  putEyes(w, EYES);
  zone(w, ZONE.plat, 200, 172, 84, 10, { owner: OWN.ledge });
  zone(w, ZONE.plat, 560, 172, 84, 10, { owner: OWN.ledge });
  w.heroes.filter((h) => h.on).forEach((h, n) => {
    // nobody brings a full one. This one has to be earned
    Object.assign(h, { special: Math.min(h.special, STAND.cap), homeX: BOWL.x + (n % 2 ? 60 : -60), homeY: FLOOR });
    if (fresh) Object.assign(h, { x: BOWL.x - 90 + n * 60, y: FLOOR, vx: 0, vy: 0, grounded: 1, act: ACT.free, revive: 0, safe: 90 });
  }); // prettier-ignore
  cheered(w);
  // the last string has just gone, and it is not yours yet
  w.run.d = GRAB.starts;
  talk(w, TALK.stand[0]);
}

export function stand(w: World, done: () => void): void {
  const { run } = w;
  // the walls have come closer, and they push
  const most = run.partT < 60 ? 6 : 999;
  for (const h of w.heroes) if (h.on) h.x += Math.max(-most, Math.min(most, Math.max(STAND.from + 9, Math.min(STAND.to - 9, h.x)) - h.x));
  if (run.partT === GRAB.drops) w.emit('bowldrops', BOWL.x, BOWL.y);
  if (run.partT === GRAB.caught) w.emit('grabbed', BOWL.x, FLOOR - 60);
  const boyz = boyzOf(w);
  if (boyz) return stepBoyz(w, boyz) ? done() : undefined;
  stepMold(w);
  stepSweeps(w);
  stepBeams(w, (z, who) => sendBack(w, z, who));
  stepSky(w, () => undefined);
  stepClaps(w);
  earns(w);
  presses(w);
  const now = nowOf(w);
  if (now) {
    if (!stepNow(w, now)) return;
    run.d = 100;
  }
  const here = w.heroes.flatMap((h, i) => (h.on ? [i] : []));
  if (here.every((i) => landed(w, i)) && pieces(w) >= here.length) {
    if (w.heroes.some((h) => h.on && h.act === ACT.signature)) return;
    return missing(w).length ? openBoyz(w) : done();
  }
  if (busy(w)) return;
  // whoever is full gets his moment before anything else happens
  if (wantsNow(w)) return openNow(w);
  run.d -= spiceOf(w).pace;
  if (run.d > 0) return;
  attack(w, SONG[run.a % SONG.length] ?? BEAMS!);
  run.a++;
}

/** Something is still in the air. One thing after the other, so everything can be read. */
const busy = (w: World): boolean =>
  zonesOf(w, ZONE.beam).length + zonesOf(w, ZONE.clap).length + zonesOf(w, ZONE.sky).length + flying(w) > 0;

function attack(w: World, what: number): void {
  const { run } = w;
  const h = up(w)[run.a % Math.max(1, up(w).length)];
  const n = run.a % 2;
  run.d = STAND.pause * 0.35;
  if (what === SWEEPS) sweep(w, EYES[n]!, n);
  else if (what === CLAPS) clap(w, h?.x ?? BOWL.x);
  else if (what === CURDS) curds(w, { id: 0, x: BOWL.x, y: 196 }, 2 + Math.min(2, w.crew - 1));
  else if (what === SLAMS && !skyOf(w)) slam(w, 230 + ((run.a * 131) % 300), 140);
  else if (what === BEAMS) fire(w, EYES[n]!, FROM + n);
  else {
    run.d = STAND.rests;
    w.emit('breathein', BOWL.x, 196);
    const spots = BLISTERS.filter((s) => !things(w, FOE.blister).some((f) => f.x === s.x));
    for (let k = 0; k < Math.min(spots.length, 2 + Math.floor(w.crew / 2)); k++) {
      const s = spots[(k + run.a) % spots.length]!;
      if (things(w, FOE.blister).some((f) => f.x === s.x)) continue;
      Object.assign(thing(w, FOE.blister, s.x, s.y, 26, k), { grounded: 0 });
    }
    for (const s of [-1, 1])
      if (fighters(w).length < 3 + w.crew) spawnIn(w, FOE.sock, s < 0 ? STAND.from + 14 : STAND.to - 14, 150, -s * 1.4, -2);
  }
}

/** Its own beam, right in its own eye. That is worth a lot. */
function sendBack(w: World, z: Zone, who: number): void {
  const eye = eyesOf(w).find((f) => f.tag === eyeOf(z));
  if (eye) dizzy(w, eye);
  share(w, who, STAND.turned);
}

/** For whoever did it, and about half of it for his friends. */
function share(w: World, who: number, much: number): void {
  w.heroes.forEach((h, i) => h.on && !landed(w, i) && addSpecial(w, i, i === who ? much : (much * STAND.friend) / STAND.blister));
}

function earns(w: World): void {
  w.heroes.forEach((h, i) => h.on && !landed(w, i) && addSpecial(w, i, STAND.drip));
  for (const e of w.events) if (e.type === 'splat' && e.who >= 0 && e.n === MISSILE.curd) share(w, e.who, STAND.curd);
}

/** A blister bursts, a sock is gone. */
export function standKill(w: World, f: Foe, who: number): void {
  if (f.kind === FOE.blister) {
    w.emit('blisterpop', f.x, f.y - 12, who);
    share(w, who, STAND.blister);
  } else share(w, who, STAND.sock);
}
