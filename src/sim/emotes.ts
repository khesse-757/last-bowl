import { toward } from './body';
import { BTN } from './input';
import { FLOOR } from './rooms';
import { ACT, HERO, PHASE, ZONE, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

/** Standing still with nothing else pressed. Costs nothing and does nothing, which is the point. */
export function tryEmote(w: World, i: number, pressed: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  if (!(pressed & BTN.emote) || bits & ~BTN.emote || !h.grounded || Math.abs(h.vx) > 0.6) return false;
  h.act = ACT.emote;
  h.t = h.combo = h.shootT = 0;
  w.emit('emote', h.x, h.y - 30, i, h.kind);
  return true;
}

export const emoteSteps = (w: World, h: Hero): number => steps(h.kind === HERO.jarl ? w.tune.emote.jarlMs : w.tune.emote.coachMs);

/** Any other button ends it on the spot. Returns true if this step still belongs to the emote. */
export function stepEmote(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  const last = h.act === ACT.feast ? steps(w.tune.emote.feastMs) : emoteSteps(w, h);
  // a table that was laid by the story keeps everybody in their seats until the story takes it away
  if (h.act === ACT.feast && w.zones.some((z) => z.kind === ZONE.table && z.life > last + 1)) return true;
  if (bits & ~BTN.emote || h.t >= last || !h.grounded) {
    h.act = ACT.free;
    return false;
  }
  if (h.act === ACT.emote) h.vx = toward(h.vx, 0, 0.3);
  return true;
}

/** When the whole crew emotes close together, somebody brings a table. */
export function stepFeast(w: World): void {
  const t = w.tune.emote;
  const crew = w.heroes.filter((h) => h.on);
  const table = w.zones.find((z) => z.kind === ZONE.table);
  if (table) {
    const eating = crew.filter((h) => h.act === ACT.feast);
    if (!eating.length) table.life = 0;
    // shuffle over to a cushion each, keeping the order they stood in
    eating.forEach((h) => {
      const seat = table.x + (h.combo - 1 - (table.hp - 1) / 2) * t.seatWidth;
      h.vx = Math.max(-2, Math.min(2, seat - h.x));
      h.face = seat < table.x ? 1 : -1;
    });
    return;
  }
  // at the end of a scene everybody poses, and dinner is still out there
  if (w.run.phase === PHASE.done || crew.length < 2 || crew.some((h) => h.act !== ACT.emote)) return;
  const middle = crew.reduce((n, h) => n + h.x, 0) / crew.length;
  const y = crew[0]?.y ?? FLOOR;
  if (crew.some((h) => Math.abs(h.x - middle) > t.feastRange || Math.abs(h.y - y) > 1)) return;
  const x = roomFor(w, middle, y, (crew.length * t.seatWidth) / 2);
  if (x === null) return;
  w.zones.push({ id: w.id(), kind: ZONE.table, owner: 255, x, y, w: 0, h: 0, t: 0, life: steps(t.feastMs) + 1, hp: crew.length });
  [...crew].sort((a, b) => a.x - b.x).forEach((h, n) => Object.assign(h, { act: ACT.feast, t: 0, combo: n + 1 }));
  w.emit('feast', x, y - 20, -1, crew.length);
}

/** Where the table fits, or null when the platform is too small for everyone. */
function roomFor(w: World, x: number, y: number, half: number): number | null {
  const p = w.room.platforms.find((o) => o.y === y && x > o.x - 6 && x < o.x + o.w + 6);
  if (!p && y !== FLOOR) return null;
  const [from, to] = p ? [p.x, p.x + p.w] : [24, w.room.width - 24];
  if (to - from < half * 2) return null;
  return Math.max(from + half, Math.min(to - half, x));
}
