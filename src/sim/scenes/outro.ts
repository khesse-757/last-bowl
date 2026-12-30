import { BTN, type Inputs } from '../input';
import { ACT, PHASE, type Hero } from '../state';
import type { World } from '../world';
import { EXIT } from './booth';
import { ROOF, ROOF_AT } from './escapeMap';
import { FLOOR } from '../rooms';
import { say } from './kit';
import { deckOf, right } from './convoy';

/** The end of a scene, in steps: a beat of quiet, a pose, one line between friends, somebody farts, and out through the door. */
export const OUTRO = { pose: 26, line: 54, fart: 146, leave: 176, run: 46, most: 330 } as const;
/** The first line of these is said after scene 1, the next one after scene 2, and so on. */
const FRIENDS = 36;

export interface Door {
  x: number;
  y: number;
}
/** The way out everybody can see. The last scene has none: that one ends right there. */
export function doorOf(w: World): Door | null {
  const { scene } = w.room;
  if (scene === 1) return { x: EXIT, y: FLOOR };
  if (scene === 2) return { x: w.room.width - 40, y: FLOOR };
  if (scene === 3) return { x: ROOF_AT.x + ROOF_AT.w - 14, y: ROOF };
  if (scene === 4) return { x: w.room.width - 30, y: FLOOR };
  if (scene === 5) return { x: right(deckOf(w)) - 26, y: deckOf(w).y };
  if (scene === 6) return { x: w.room.width - 44, y: FLOOR };
  if (scene === 7) return { x: 736, y: FLOOR };
  return null;
}

/** He is at the way out, and waits there for the others. */
export function isOut(w: World, h: Hero): boolean {
  const d = doorOf(w);
  return w.run.phase === PHASE.done && w.run.t > OUTRO.leave && !!d && Math.abs(h.x - d.x) < 12 && h.y > d.y - 30;
}

/** True once there is nobody left to look at. */
export function outroOver(w: World): boolean {
  if (w.run.t > OUTRO.most) return true;
  const d = doorOf(w);
  // nobody has to reach it: they are on their way, and the picture goes with them
  return w.run.t > OUTRO.leave + (d ? OUTRO.run : 50) || (!!d && w.run.t > OUTRO.leave + 4 && w.heroes.every((h) => !h.on || isOut(w, h)));
}

/** While a scene ends, everybody walks by himself. */
export function outroInputs(w: World): Inputs {
  const d = doorOf(w);
  return w.heroes.map((h) => {
    if (!h.on || !d || w.run.t <= OUTRO.leave || isOut(w, h)) return 0;
    const dx = d.x - h.x;
    const go = Math.abs(dx) < 5 ? 0 : dx > 0 ? BTN.right : BTN.left;
    // a floor too high: down through it, one floor at a time
    if (h.y < d.y - 20 && h.grounded) return w.run.t % 24 < 12 ? BTN.down : BTN.down | BTN.jump;
    // a step in the way
    return h.y > d.y + 6 && w.run.t % 40 === 0 ? go | BTN.jump : go;
  }) as unknown as Inputs;
}

export function stepOutro(w: World): void {
  const { t } = w.run;
  const crew = w.heroes.filter((h) => h.on);
  for (const h of crew) {
    h.safe = 0;
    if (h.act === ACT.down || h.act === ACT.hurt) Object.assign(h, { act: ACT.getUp, t: 0, hp: Math.max(h.hp, 40) });
    if (t >= OUTRO.pose && t < OUTRO.leave && h.act === ACT.free && h.grounded)
      Object.assign(h, { act: ACT.emote, t: 0, combo: 0, shootT: 0, crouch: 0, vx: 0 });
    // a flier comes down for the photo
    if (h.fly) h.fly = 0;
  }
  if (t === OUTRO.line) say(w, FRIENDS + (w.room.scene ?? 1) - 1);
  if (t === OUTRO.fart) {
    // it is never the same one twice in a row
    const n = w.run.tick % Math.max(1, crew.length);
    const h = crew[n];
    if (!h) return;
    const i = w.heroes.indexOf(h);
    w.emit('smell', h.x, h.y - 14, i);
    for (let k = 0; k < 7; k++) w.gas.emit(h.x - h.face * 12, h.y - 14, -h.face * (0.5 + k * 0.1), -0.3 - (k % 3) * 0.2, h.kind, 0.8, i, 0);
  }
}
