import { tryAgain } from '../sim/bowls';
import type { Inputs } from '../sim/input';
import { enterRoom } from '../sim/scenes';
import { fighters } from '../sim/scenes/kit';
import { FIRST_SCENE } from '../sim/scenes/rooms';
import { CAUSE, FOE, PHASE } from '../sim/state';
import { defaultTuning } from '../sim/tuning';
import { World } from '../sim/world';
import { Bot } from './bot';

export interface SceneResult {
  scene: number;
  done: boolean;
  seconds: number;
  /** Bowls spent and on what, times the crew ran out, most enemies at once. */
  bowls: number;
  causes: Record<string, number>;
  hurt: number;
  restarts: number;
  most: number;
  part: number;
  damage: number[];
  healed: number;
  /** Where everybody was at the end, for finding out why somebody is stuck. */
  at: string;
}

/** Twice as long as the longest scene should take. Whoever is not done by then is stuck. */
const LIMIT = 60 * 240;

const causeName = (n: number): string => Object.entries({ ...CAUSE, ...FOE }).find(([, v]) => v === n)?.[0] ?? String(n);

/** Robots play one scene in a world that is already in it. They only press buttons. */
export function playScene(w: World, bots: readonly Bot[]): SceneResult {
  const from = w.run.tick;
  const out: SceneResult = { scene: w.room.scene ?? 0, done: false, seconds: 0, bowls: 0, causes: {}, hurt: 0, restarts: 0, most: 0, part: 0, damage: [0, 0, 0, 0], healed: 0, at: '' }; // prettier-ignore
  // the last one is the Big Cheese and all four parts of Blue Moon
  const limit = w.room.scene === 8 ? LIMIT * 3 : LIMIT;
  while (w.run.tick - from < limit && w.run.phase !== PHASE.done) {
    const hp = w.heroes.map((h) => h.hp);
    w.step([0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs);
    out.most = Math.max(out.most, fighters(w).length);
    for (const e of w.events) {
      if ((e.type === 'hit' || e.type === 'gasbite') && e.who >= 0) out.damage[e.who]! += e.n;
      if (e.type === 'bowl' && e.n < 0) {
        out.bowls++;
        const why = causeName(-e.n);
        out.causes[why] = (out.causes[why] ?? 0) + 1;
      }
      if (e.type === 'hurt') out.hurt++;
      if (e.type === 'over') out.restarts++;
      if (e.type === 'heal') out.healed += e.n;
    }
    if (w.run.phase === PHASE.over) tryAgain(w);
    w.heroes.forEach((h, i) => h.hp > hp[i]! && h.hp - hp[i]! < 2 && (out.healed += h.hp - hp[i]!));
  }
  out.done = w.run.phase === PHASE.done;
  out.seconds = (w.run.tick - from) / 60;
  out.part = w.run.part;
  out.at = w.heroes.filter((h) => h.on).map((h) => `${Math.round(h.x)},${Math.round(h.y)}`).join(' '); // prettier-ignore
  return out;
}

/** The whole of Last Call, or some of it, with a robot in every seat. */
export function playJourney(seed: number, heroes: readonly number[], scenes: readonly number[], robots = 0, spice = 1): SceneResult[] {
  const w = new World(seed, FIRST_SCENE + scenes[0]! - 1, heroes, defaultTuning());
  // seats in this mask are robot friends, who pull their punches. The rest count as people
  w.run.robots = robots;
  w.run.spice = spice;
  const bots = heroes.map((_, i) => new Bot(i, seed + i * 101));
  const out: SceneResult[] = [];
  for (const s of scenes) {
    if (out.length) enterRoom(w, FIRST_SCENE + s - 1);
    const r = playScene(w, bots);
    out.push(r);
    if (!r.done) break;
  }
  return out;
}
