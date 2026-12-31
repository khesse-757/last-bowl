import type { Inputs } from '../sim/input';
import { FOE, HERO, PHASE, type EventType } from '../sim/state';
import { defaultTuning, type Tuning } from '../sim/tuning';
import { World } from '../sim/world';
import { FOE_KEYS } from '../sim/combat';
import { Bot } from './bot';

export interface Result {
  /** Steps until each wave began. */
  waves: number[];
  /** Waves 1 to 5 beaten. */
  cleared: boolean;
  /** Beat the boss wave without going down in it. */
  bossFirstTry: boolean;
  reachedBoss: boolean;
  minutes: number;
  downs: Record<string, number>;
  revives: number;
  gasUsed: number;
  counts: Partial<Record<EventType, number>>;
  /** Longest time in seconds that nobody hurt anybody while foes were around. */
  quietest: number;
  stuck: boolean;
  bytes: number;
}

const LIMIT = 60 * 60 * 12;

/** One whole run of the waves room with bots in every seat. Same seed, same result. */
export function playWaves(seed: number, heroes: readonly number[], tune: Tuning = defaultTuning()): Result {
  const w = new World(seed, 2, heroes, tune);
  const bots = heroes.map((_, i) => new Bot(i, seed + i * 101));
  const out: Result = {
    waves: [0], cleared: false, bossFirstTry: false, reachedBoss: false, minutes: 0, downs: {}, revives: 0, gasUsed: 0, counts: {}, quietest: 0,
    stuck: false, bytes: 0,
  }; // prettier-ignore
  let quiet = 0;
  let bossDown = false;
  let before = w.heroes.map((h) => h.gas);
  while (w.run.tick < LIMIT) {
    const bits = [0, 1, 2, 3].map((i) => bots[i]?.think(w) ?? 0) as unknown as Inputs;
    w.step(bits);
    let action = false;
    for (const e of w.events) {
      out.counts[e.type] = (out.counts[e.type] ?? 0) + 1;
      if (e.type === 'hit' || e.type === 'hurt' || e.type === 'gasbite' || e.type === 'cling' || e.type === 'kill') action = true;
      if (e.type === 'revived') out.revives++;
      if (e.type === 'wave' && e.n > out.waves.length) out.waves.push(w.run.tick);
      if (e.type === 'cleared' && e.n === 6) out.cleared = true;
      if (e.type === 'down') {
        const near = w.foes.reduce((a, b) => (Math.abs(b.x - e.x) < Math.abs((a?.x ?? 1e9) - e.x) ? b : a), w.foes[0]);
        const cause = FOE_KEYS[near?.kind ?? 1] ?? 'other';
        out.downs[cause] = (out.downs[cause] ?? 0) + 1;
        if (w.run.wave === 6) bossDown = true;
      }
    }
    before.forEach((g, i) => (out.gasUsed += Math.max(0, g - (w.heroes[i]?.gas ?? 0))));
    before = w.heroes.map((h) => h.gas);
    quiet = action || !w.foes.length ? 0 : quiet + 1;
    out.quietest = Math.max(out.quietest, quiet / 60);
    if (w.run.wave === 6 && w.foes.some((f) => f.kind === FOE.cheese)) out.reachedBoss = true;
    if (out.cleared || w.run.phase === PHASE.over) break;
  }
  out.minutes = w.run.tick / 3600;
  out.bossFirstTry = out.cleared && !bossDown;
  out.stuck = out.quietest > 20 || w.run.tick >= LIMIT;
  return out;
}

export const CREWS: readonly { name: string; heroes: readonly number[] }[] = [
  { name: 'JARL alone', heroes: [HERO.jarl] },
  { name: 'SPIDER alone', heroes: [HERO.spider] },
  { name: 'INK alone', heroes: [HERO.ink] },
  { name: 'COACH alone', heroes: [HERO.coach] },
  { name: 'two players', heroes: [HERO.jarl, HERO.coach] },
  { name: 'SPIDER and INK', heroes: [HERO.spider, HERO.ink] },
  { name: 'four players', heroes: [HERO.jarl, HERO.spider, HERO.ink, HERO.coach] },
];
