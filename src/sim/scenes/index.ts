import { stepBowls } from '../bowls';
import { floorAt } from '../body';
import { newHero } from '../hero';
import { FLOOR } from '../rooms';
import { PHASE, type Foe } from '../state';
import type { World } from '../world';
import { block } from './block';
import { booth } from './booth';
import { cheeseFight } from './cheese';
import { escape } from './escape';
import { kitchen } from './kitchen';
import { rooftops } from './rooftops';
import { stoop } from './stoop';
import { truck } from './truck';
import type { Goal, Scene } from './kit';

const SCENES: readonly (Scene | undefined)[] = [undefined, booth, kitchen, escape, rooftops, truck, block, stoop, cheeseFight];

export const sceneOf = (w: World): Scene | undefined => SCENES[w.room.scene ?? 0];
export const goalFor = (w: World, i: number): Goal | null => sceneOf(w)?.guide(w, i) ?? null;
export const sceneBrain = (w: World, f: Foe): boolean => sceneOf(w)?.brain?.(w, f) ?? false;

/** What a hero carries from one scene to the next. */
const KEPT = ['chili', 'egg', 'garlic', 'special', 'gas'] as const;

/** Puts everybody at the start of the scene, or of the part they lost in. */
export function startScene(w: World, part = 0): void {
  const { room, run } = w;
  w.foes = [];
  w.shots = [];
  w.zones = [];
  w.pickups = [];
  w.gas.puffs.length = 0;
  w.heroes.forEach((h, i) => {
    if (!h.on) return;
    const kept = Object.fromEntries(KEPT.map((k) => [k, h[k]]));
    const n = w.heroes.slice(0, i).reduce((c, o) => c + o.on, 0);
    Object.assign(h, newHero(h.kind, w.tune), kept, {
      eggReady: h.egg ? 1 : 0,
      x: room.start - n * 30 + (w.crew - 1) * 12,
      y: 234,
      safe: 60,
    });
    // the fire escape has no ground, only a first landing
    h.y = Math.min(FLOOR, floorAt(w, h.x));
  });
  Object.assign(run, {
    phase: PHASE.fight,
    t: 0,
    part,
    partT: 0,
    a: 0,
    b: 0,
    c: 0,
    d: 0,
    wave: 0,
    picked: 0,
    linkMask: 0,
    linkT: 0,
    bigT: 0,
  });
  sceneOf(w)?.start(w, part);
  w.emit('scene', room.start, 100, -1, room.scene ?? 0);
}

export function restartScene(w: World): void {
  const part = sceneOf(w)?.parts ? w.run.part : 0;
  startScene(w, part);
  w.emit('restart', 0, 0);
}

export function stepScene(w: World): void {
  const { run } = w;
  run.t++;
  run.partT++;
  if (run.phase === PHASE.done) return;
  stepBowls(w);
  sceneOf(w)?.step(w);
}

/** On to the next one. Toppings, gas, Special, bowls and swirls come along. */
export function enterRoom(w: World, room: number): void {
  w.run.room = room;
  w.fog.clear.fill(0);
  startScene(w);
}
