import { stepBowls } from '../bowls';
import { floorAt } from '../body';
import { newHero } from '../hero';
import { FLOOR } from '../rooms';
import { ACT, PHASE, type Foe } from '../state';
import type { World } from '../world';
import { block } from './block';
import { booth } from './booth';
import { cheeseFight } from './cheese';
import { escape } from './escape';
import { fresh } from './fresh';
import { kitchen } from './kitchen';
import { stepOutro } from './outro';
import { rooftops } from './rooftops';
import { storm } from './storm';
import { rush } from './rush';
import { school } from './school';
import { stoop } from './stoop';
import { truck } from './truck';
import { lead, type Goal, type Scene } from './kit';

/** Looked up when asked, not when loaded: enemies and scenes know each other, so whichever loads first must not matter. */
const at = (n: number): Scene | undefined =>
  [undefined, booth, kitchen, escape, rooftops, truck, block, stoop, cheeseFight, storm, fresh, school, rush][n];

export const sceneOf = (w: World): Scene | undefined => at(w.room.scene ?? 0);
export const goalFor = (w: World, i: number, stood?: number): Goal | null => sceneOf(w)?.guide(w, i, stood) ?? null;
export const sceneBrain = (w: World, f: Foe): boolean => sceneOf(w)?.brain?.(w, f) ?? false;

/** What a hero carries from one scene to the next. */
const KEPT = ['chili', 'egg', 'garlic', 'special', 'gas'] as const;

/** Puts everybody at the start of the scene, or of the part they lost in. */
export function startScene(w: World, part = 0): void {
  const { room, run } = w;
  w.foes = [];
  w.shots = [];
  w.missiles = [];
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
    firsts: run.firsts,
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
  startScene(w, sceneOf(w)?.parts ? w.run.part : w.run.mark);
  w.emit('restart', 0, 0);
}

export function stepScene(w: World): void {
  const { run } = w;
  run.t++;
  run.partT++;
  if (run.phase === PHASE.done) return stepOutro(w);
  stepBowls(w);
  sceneOf(w)?.step(w);
}

/** How much of the scene is behind the crew, 0 to 1. */
export function farOf(world: World): number {
  // with everybody on the ground, it counts from where they lie
  const down = !world.heroes.some((h) => h.on && h.act !== ACT.down);
  const heroes = world.heroes.map((h) => (h.on ? { ...h, act: ACT.free } : h));
  const w = down ? (Object.create(world, { heroes: { value: heroes } }) as World) : world;
  return Math.max(0, Math.min(1, sceneOf(w)?.far?.(w) ?? lead(w) / w.room.width));
}

/** On to the next one. Toppings, gas, Special, bowls and cakes come along. */
export function enterRoom(w: World, room: number): void {
  w.run.room = room;
  w.run.mark = 0;
  w.fog.clear.fill(0);
  startScene(w);
}
