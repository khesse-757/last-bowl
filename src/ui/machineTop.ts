import { CHAIN, medalOf, timesOf as airTimes, wild } from '../sim/scenes/fresh';
import { FRESH, RUSH, STORM } from '../sim/scenes/rooms';
import { CHAIN_LIVES, fallsOf, OVER } from '../sim/scenes/rush';
import { COMBO_LIVES, GONGS, stageOf, STORM as WENT, STORM_TIME, timesOf } from '../sim/scenes/storm';
import type { World } from '../sim/world';
import type { Top } from './hudTop';
import { drawText, textWidth } from './text';

const HEAT = ['#fff6d8', '#ffd34d', '#ff9a4a', '#ff5f6b', '#ff6fd0'] as const;
const NEWS = ['', 'RED ONES DIVE!', 'KICK THE CANS!', 'MORE LAUNDRY!', 'EVERYTHING!'] as const;

/** What a machine shows while it runs: the seconds, the score, and the chain. Everything else it has to say waits for its turn below. */
interface Shows {
  clock: string;
  /** The last seconds. */
  late: boolean;
  score: string;
  chain: string;
  /** How long the chain still lives, 0 to 1, and how hot it is. */
  lives: number;
  heat: number;
  /** One line under it, while there is something to say. */
  words: string;
  color: string;
}

const points = (n: number): string => n.toLocaleString('en-US');

function showsOf(w: World): Shows | null {
  const { a, b, c, d, mark, part, partT, spawnT, wave } = w.run;
  if (w.room.scene === RUSH) {
    const left = Math.ceil(b / 60);
    return {
      clock: part === OVER.fell ? 'YOU FELL!' : part ? 'TIME!' : String(left), late: left <= 10 || !!part, score: points(d),
      chain: part || a < 2 ? '' : `CHAIN x${a}`, lives: spawnT / CHAIN_LIVES, heat: Math.floor(a / 3),
      words: part ? `LONGEST CHAIN ${c}` : partT < 200 && !a ? 'JUMP INTO THE LANTERNS!' : mark ? `FALLS LEFT: ${fallsOf(w) - mark}` : '', color: '#fff6d8',
    }; // prettier-ignore
  }
  if (w.room.scene === FRESH) {
    const left = Math.ceil(b / 60);
    const mine = w.heroes[w.me];
    const words = part
      ? (['STILL SMELLS BETTER', 'BRONZE', 'SILVER', 'GOLD'][medalOf(d)] ?? '')
      : mine && wild(w, mine)
        ? 'ENDLESS GAS!'
        : partT < 240
          ? 'HOLD JUMP AND FLY'
          : wave < 3 && partT < 560
            ? 'SMASH: BIG BLAST'
            : '';
    return {
      clock: part ? 'TIME!' : String(left), late: left <= 10 || !!part, score: points(d), chain: part || a < 2 ? '' : `CHAIN ${a}  x${airTimes(a)}`,
      lives: spawnT / CHAIN, heat: airTimes(a) >> 1, words, color: '#8affb0',
    }; // prettier-ignore
  }
  if (w.room.scene === STORM) {
    const left = Math.ceil((STORM_TIME - partT) / 60);
    const stage = stageOf(w);
    const since = stage ? partT - (GONGS[stage - 1] ?? 0) : partT;
    const words = part ? `BIGGEST COMBO ${c}` : since < 130 ? (stage ? (NEWS[stage] ?? '') : 'HIT THEM. DO NOT GET HIT') : '';
    return {
      clock: part === WENT.won ? 'DOUBLE!' : part ? 'WASHED OUT' : String(left), late: left <= 10 || !!part, score: points(d),
      chain: part || a < 2 ? '' : `COMBO ${a}  x${timesOf(a)}`, lives: b / COMBO_LIVES, heat: timesOf(a) >> 1, words, color: '#ffd34d',
    }; // prettier-ignore
  }
  return null;
}

/** Gives back the first free row below. */
export function machineTop(t: Top, from: number): number {
  const { desk, g, w } = t;
  const s = showsOf(w);
  if (!s) return from;
  const { tick } = w.run;
  const size = s.clock.length > 2 ? 2 : 3;
  const wide = Math.max(textWidth(s.clock, size), textWidth(s.score, 2), textWidth('000', 3)) + 4;
  const clock = desk.row('clock', wide, size * 8 + 3, t.mids, from);
  if (!clock) return from;
  const mid = clock.x + clock.w / 2;
  drawText(g, s.clock, mid, clock.y + 1, s.late && tick % 20 < 10 ? '#ff5f6b' : '#ffd34d', size, 'center');
  let y = clock.y + clock.h + 1;
  const score = desk.row('score', textWidth(s.score, 2) + 4, 19, [mid], y);
  if (score) {
    drawText(g, s.score, mid, score.y + 1, '#fff6d8', 2, 'center');
    y = score.y + score.h + 1;
  }
  if (s.chain) {
    const color = HEAT[Math.min(HEAT.length - 1, s.heat)] ?? HEAT[0];
    const box = desk.row('chain', Math.max(74, textWidth(s.chain, 1) + 4), 15, [mid], y);
    if (box) {
      drawText(g, s.chain, mid, box.y + 1, color, 1, 'center');
      const share = Math.round(70 * Math.max(0, Math.min(1, s.lives)));
      g.fillStyle = color;
      g.fillRect(Math.round(mid - share / 2), box.y + 12, share, 2);
      y = box.y + box.h + 1;
    }
  }
  if (s.words) {
    const big = textWidth(s.words, 2) + 16 < desk.width - 20 ? 2 : 1;
    const box = desk.row('words', textWidth(s.words, big) + 16, big * 8 + 8, [desk.width / 2], y + 4);
    if (box) {
      g.fillStyle = 'rgba(18, 10, 32, 0.72)';
      g.fillRect(box.x, box.y, box.w, box.h);
      drawText(g, s.words, desk.width / 2, box.y + 4, tick % 20 < 10 ? s.color : '#ffffff', big, 'center');
      y = box.y + box.h + 2;
    }
  }
  return y;
}
