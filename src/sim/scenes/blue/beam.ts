import { HERO_SIZE, heroHigh } from '../../body';
import { hitFoe, hurtHero } from '../../combat';
import { FLOOR } from '../../rooms';
import { ACT, CAUSE, FOE, MODE, ZONE, type Foe, type Zone } from '../../state';
import type { World } from '../../world';
import { thing, things, up, zone, zonesOf } from '../kit';
import { nerve } from './eyes';
import { BACK, BEAM, MOLD, WOK } from './plan';
import { clash, clashOf, pin, stepClash, turnedBy } from './turning';

/** A beam starts at `x`, `y` and ends at `w`, `h`. The owner is the tag of whatever fired it, `hp` says how it was sent back, see BACK. */
export function fire(w: World, from: { x: number; y: number }, tag: number, to?: { x: number; y: number }): Zone {
  const crew = up(w);
  const h = crew[(w.run.t + tag) % Math.max(1, crew.length)];
  const end = to ?? { x: h?.x ?? from.x, y: FLOOR };
  w.emit('beamwarn', from.x, from.y, -1, tag);
  return zone(w, ZONE.beam, from.x, from.y, end.x, end.y, { owner: tag, life: BEAM.out });
}

/** How far a point is from the line of a beam, and how far along it that is, 0 to 1. */
export function nearBeam(z: Zone, x: number, y: number): { off: number; at: number } {
  const [dx, dy] = [z.w - z.x, z.h - z.y];
  const at = Math.max(0, Math.min(1, ((x - z.x) * dx + (y - z.y) * dy) / Math.max(1, dx * dx + dy * dy)));
  return { off: Math.hypot(z.x + dx * at - x, z.y + dy * at - y), at };
}

export const woksOf = (w: World): Foe[] => things(w, FOE.wok);
export const isUp = (f: Foe): boolean => f.mode === MODE.act;
export const putWok = (w: World, x: number, y: number, tag: number): Foe => thing(w, FOE.wok, x, y, 9999, tag);
/** It just caught a laser. Nobody touches it until it has cooled down, so the next one belongs to the other wok. */
export const isHot = (f: Foe): boolean => !isUp(f) && f.rest > 0;
/** One hit and it stands up. */
export function flip(w: World, f: Foe): void {
  if (isHot(f)) return w.emit('moldhiss', f.x, f.y - 20, -1, 1);
  if (!isUp(f)) w.emit('wokup', f.x, f.y - WOK.high, -1, f.tag);
  Object.assign(f, { mode: MODE.act, t: 0 });
}
export function stepWok(f: Foe): void {
  if (f.rest && !isUp(f)) f.rest--;
  if (isUp(f) && f.t > WOK.up) Object.assign(f, { mode: MODE.calm, t: 0 });
  if (f.y < FLOOR) f.y = Math.min(FLOOR, f.y + 5);
}

/** The wok that this beam meets on its way, standing up or not. */
export function wokIn(w: World, z: Zone, only = true): Foe | undefined {
  return woksOf(w).find((f) => {
    if (only && !isUp(f)) return false;
    const { off, at } = nearBeam(z, f.x, f.y - WOK.high);
    return off < WOK.half + 6 && at > 0.2;
  });
}

/** What to do when a beam goes back: which one, who did it, and how, see BACK. */
export type Back = (z: Zone, who: number, how: number) => void;

/** Its way back is as long as this, however it was turned. */
const HOME = 34;
/** Steps a wild beam needs to swing all the way round. */
const SWINGS = 14;

/** `back` is called once for every beam that goes back, whether it hit a wok, a hammer or a card. */
export function stepBeams(w: World, back: Back): void {
  for (const z of zonesOf(w, ZONE.beam)) {
    // aimed at a spot and not at somebody
    const fixed = z.owner >= 10 && z.owner < 30;
    if (z.t < BEAM.follows && !fixed) {
      const crew = up(w);
      const h = crew.length ? crew.reduce((a, b) => (Math.abs(a.x - z.w) < Math.abs(b.x - z.w) ? a : b)) : undefined;
      if (h) z.w += Math.max(-4.4, Math.min(4.4, (h.x - z.w) * 0.12));
    }
    if (z.t === BEAM.follows) w.emit('beamlock', z.w, z.h, -1, z.owner);
    if (!z.hp && pushes(w, z, back)) continue;
    if (z.t < BEAM.fires) continue;
    if (z.t === BEAM.fires) {
      w.emit('beamfire', z.x, z.y, -1, z.owner);
      w.emit('shake', z.x, z.y, -1, 4, 0);
    }
    if (z.hp === BACK.wild) wild(w, z, back);
    if (z.hp > BACK.wok) continue;
    const wok = wokIn(w, z);
    if (wok && !z.hp) {
      Object.assign(z, { hp: BACK.wok, life: Math.min(z.life, z.t + HOME) });
      const crew = up(w);
      const who = crew.length ? w.heroes.indexOf(crew.reduce((a, b) => (Math.abs(a.x - wok.x) < Math.abs(b.x - wok.x) ? a : b))) : -1;
      w.emit('beamback', wok.x, wok.y - WOK.high, who, z.owner);
      // long enough for this one beam, and then it lies down and glows
      wok.t = WOK.up - 36;
      wok.rest = zonesOf(w, ZONE.sky).length || woksOf(w).length < 2 ? WOK.hotInside : WOK.hot;
      back(z, who, BACK.wok);
    }
    burn(w, z, wok);
    if (z.t === BEAM.fires + 8 && !wok && !fixed)
      for (const s of [-1, 0, 1]) zone(w, ZONE.mold, z.w + s * 26, FLOOR, 24, 14, { owner: 1, life: MOLD.burns + s * 14 });
  }
}

/** Somebody meets it with what he has. True while two beams push against each other. */
function pushes(w: World, z: Zone, back: Back): boolean {
  const c = clashOf(w, z);
  const by = c ? null : turnedBy(w, z);
  if (by?.how === BACK.push) return (clash(w, z, by.who), true);
  const held = c ? stepClash(w, z, c) : 0;
  if (c && held === 0) return true;
  const how = by?.how ?? (held > 0 ? BACK.push : 0);
  const who = by?.who ?? c?.owner ?? -1;
  if (!how) return false;
  Object.assign(z, { hp: how, t: BEAM.fires, life: BEAM.fires + HOME });
  pin(w, z, who);
  w.emit('beamback', z.w, z.h, who, z.owner);
  w.emit('turned', z.w, z.h, who, how);
  back(z, who, how);
  return false;
}

/** It sweeps across the picture and ends in one of its own. */
function wild(w: World, z: Zone, back: Back): void {
  const to = nerve(w, z.owner);
  const t = z.t - BEAM.fires;
  if (to && t <= SWINGS) {
    z.w += (to.x - z.w) / Math.max(1, SWINGS - t + 1);
    z.h += (to.y - 16 - z.h) / Math.max(1, SWINGS - t + 1);
  }
  if (t === SWINGS) back(z, w.nearestHero(z.x, z.y), BACK.wild);
}

/** A thick line, and everybody in it. Behind a wok there is no line. */
function burn(w: World, z: Zone, wok: Foe | undefined): void {
  const end = wok ? nearBeam(z, wok.x, wok.y - WOK.high).at : 1;
  const hot = BEAM.reach + (HERO_SIZE[3]?.half ?? 9) - 4;
  w.heroes.forEach((h, i) => {
    if (!h.on || h.act === ACT.down || h.act === ACT.signature) return;
    for (const y of [h.y - 6, h.y - heroHigh(w, h) / 2]) {
      const { off, at } = nearBeam(z, h.x, y);
      if (off > hot || at > end - 0.02) continue;
      return void hurtHero(w, i, BEAM.damage / (1 + (w.crew - 1) * 0.12), Math.sign(h.x - z.w) || 1, false, CAUSE.beam);
    }
  });
  for (const f of [...w.foes]) {
    if (f.kind >= FOE.lever || f.freeze || (z.t - BEAM.fires) % 9) continue;
    const { off, at } = nearBeam(z, f.x, f.y - 12);
    if (off < BEAM.reach + 8 && at < end)
      hitFoe(w, f, { damage: 40, dir: Math.sign(f.x - z.x) || 1, push: 180, lift: 180, stunMs: 500, who: -1, from: 'support' });
  }
}
