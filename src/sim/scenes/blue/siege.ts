import { lose } from '../../bowls';
import { hitFoe, hurtHero, spiceOf } from '../../combat';
import { FLOOR } from '../../rooms';
import { ACT, CAUSE, FOE, MODE, ZONE, type Foe, type Zone } from '../../state';
import type { World } from '../../world';
import { arc, cakes, zonesOf } from '../kit';
import { fire, putWok, stepBeams } from './beam';
import { cheered, flying, gunsOf, holeOf, putGuns, stepSlabs, tear } from './guns';
import { GUNS, MIDDLE, OWN, rindAt, SLAB_FALLS, TOLL, WOKS } from './plan';
import { chat, OUCH, talk, TALK, warns } from './voice';
import { curds, lowAt, pods, puff, skyOf, slam, stepMold, stepSky } from './weapons';

const [BEAMS, CURDS, PODS, BREATH, SLAMS] = [0, 1, 2, 3, 4];
/** What it does with no gun broken, with one, with two and with three. Each verse adds something. */
const VERSES = [
  [BEAMS, BEAMS, CURDS, BEAMS, CURDS],
  [BEAMS, CURDS, PODS, BEAMS, BREATH],
  [SLAMS, BEAMS, CURDS, BREATH, BEAMS, PODS],
  [SLAMS, BEAMS, CURDS, BEAMS, BREATH, PODS],
] as const;
const PAUSE = [150, 136, 122, 104] as const;

/** Four bits in `firsts`, one for each gun: the two that are gone when somebody loses. */
const GONE = 26;
export const broken = (w: World): number => GUNS.length - gunsOf(w).length;

/** `a` counts the verses, `b` is how low the moon hangs, `c` is when it may talk, `d` is the pause. */
export function siegeStart(w: World): void {
  putGuns(w);
  const lost = (w.run.firsts >> GONE) & 15;
  if (lost) {
    // these bits remember which two are gone for good, and what fell off with them
    w.foes = w.foes.filter((f) => f.kind !== FOE.gun || !((lost >> (f.tag - 1)) & 1));
    for (const n of [1, 2]) tear(w, n);
    for (const z of w.zones) if (z.owner > OWN.slab && z.owner <= OWN.slab + 2) z.t = SLAB_FALLS;
  }
  WOKS.forEach((x, n) => putWok(w, x, FLOOR, n));
  cakes(w, [...arc(320, 170, 5), ...arc(600, 170, 4)]);
  w.run.d = 90;
}

/** Where a crater is deep enough to stand in: not where its eye is. */
const DEEP = [196, 570, 150, 610] as const;

/** Never more than two things at once for one player, three for a full crew. */
export const busy = (w: World): number =>
  zonesOf(w, ZONE.beam).length +
  zonesOf(w, ZONE.sky).length * 2 +
  (flying(w) ? 1 : 0) +
  zonesOf(w, ZONE.mold).filter((z) => !z.owner && z.t < 200).length;
export const most = (w: World): number => (w.crew > 2 ? 3 : 2);

export function siege(w: World, done: () => void): void {
  const { run } = w;
  const n = broken(w);
  if (n === GUNS.length) {
    run.firsts &= ~(15 << GONE);
    return done();
  }
  stepMold(w);
  stepBeams(w, (z, who) => sendBack(w, z, who));
  stepSlabs(w, (x, wide) => crush(w, x, wide));
  stepSky(w, () => undefined);
  const sky = skyOf(w);
  run.b = sky ? lowAt(sky.t) : run.b * 0.9;
  for (const f of gunsOf(w)) Object.assign(f, { y: rindAt(f.x, run.b), mode: aims(w, f) ? MODE.warn : MODE.calm, vx: 0, vy: 0 });
  holes(w);
  chat(w, TALK.siege);
  run.d -= spiceOf(w).pace;
  if (run.d > 0 || busy(w) >= most(w)) return;
  const verse = VERSES[n] ?? VERSES[0];
  attack(w, verse[run.a % verse.length] ?? BEAMS!);
  run.a++;
  run.d = (PAUSE[n] ?? 120) * (w.crew > 2 ? 0.8 : 1);
}

const aims = (w: World, f: Foe): boolean => zonesOf(w, ZONE.beam, f.tag).length > 0;

function attack(w: World, what: number): void {
  const { run } = w;
  // out of the crater that is closest to somebody, and the next time out of another one
  const h = w.heroes[w.nearestHero(MIDDLE, FLOOR)];
  const guns = gunsOf(w).filter((f) => !aims(w, f)).sort((a, b) => Math.abs(a.x - (h?.x ?? MIDDLE)) - Math.abs(b.x - (h?.x ?? MIDDLE))); // prettier-ignore
  const gun = guns[run.a % Math.min(2, Math.max(1, guns.length))];
  if (!gun) return;
  if (what === BEAMS) {
    fire(w, gun, gun.tag);
    const other = guns.find((f) => f !== gun);
    if (w.crew > 2 && other) fire(w, other, other.tag);
  } else if (what === CURDS) curds(w, gun, 2 + (w.crew > 2 ? 2 : 0) + (broken(w) > 1 ? 1 : 0));
  else if (what === PODS) pods(w, gun, run.a, w.crew > 2 ? 2 : 1);
  else if (what === BREATH) puff(w, Math.max(110, Math.min(650, gun.x)));
  else if (!warns(w)) slam(w, DEEP[(run.a + Math.floor((h?.x ?? 0) / 90)) % DEEP.length]!);
}

/** Back up where it came from. */
function sendBack(w: World, z: Zone, who: number): void {
  const f = gunsOf(w).find((o) => o.tag === z.owner);
  if (!f) return;
  w.emit('gunhit', f.x, f.y - 16, who, f.tag);
  hitFoe(w, f, { damage: f.max * TOLL.beam, dir: 1, push: 0, lift: 0, stunMs: 0, shake: 6, who, from: 'beam' });
  // it only complains about it now and then
  if (f.hp > 0 && !warns(w) && w.run.partT > w.run.c - 500) {
    talk(w, OUCH.turned);
    w.run.c = w.run.partT + 1400;
  }
}

/** One gun less. It takes a piece of the rind along. */
export function gunGone(w: World, f: Foe): void {
  const n = GUNS.length - w.foes.filter((o) => o.kind === FOE.gun && o !== f && o.mode !== MODE.dying).length;
  w.zones = w.zones.filter((z) => z.kind !== ZONE.beam || z.owner !== f.tag);
  w.emit('gunbreak', f.x, f.y - 14, -1, n);
  w.emit('shake', f.x, f.y, -1, 9, 0);
  tear(w, n);
  cheered(w);
  if (n === 2) {
    const left = gunsOf(w)
      .filter((o) => o !== f)
      .map((o) => o.tag);
    for (let tag = 1; tag <= GUNS.length; tag++) if (!left.includes(tag)) w.run.firsts |= 1 << (GONE + tag - 1);
    w.emit('checkpoint', 0, 0, -1, w.run.part);
  }
  talk(w, OUCH.guns[n - 1] ?? 6);
  // a breath for everybody
  Object.assign(w.run, { a: 0, d: 170, c: w.run.partT + 500 });
}

function crush(w: World, x: number, wide: number): void {
  w.heroes.forEach((h, i) => {
    if (h.on && h.act !== ACT.down && Math.abs(h.x - x) < wide / 2) hurtHero(w, i, 16, Math.sign(h.x - x) || 1, false, CAUSE.crumb);
  });
}

/** The street has a hole now. Whoever is over it has no street. */
export function holes(w: World): void {
  const hole = holeOf(w);
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    if (h.grounded && (!hole || Math.abs(h.x - hole.x) > 60)) Object.assign(h, { homeX: h.x, homeY: Math.min(h.y, FLOOR) });
    if (h.y > FLOOR + 80 && h.act !== ACT.signature) lose(w, i, CAUSE.fall);
  });
  w.foes = w.foes.filter((f) => f.y < FLOOR + 120);
}
export const floorWithHole = (w: World, x: number): number => {
  const z = zonesOf(w, ZONE.plat).find((o) => o.owner === 63 && o.hp > 0);
  return z && Math.abs(x - z.x) < z.h / 2 ? FLOOR + 400 : FLOOR;
};
