import { keyFor, type Action, type Guide } from '../input/layouts';
import { BTN } from '../sim/input';
import { cheers, LADLE, taskOf } from '../sim/scenes/school';
import { courseTask, drillTime, OF_DRILL, OF_HERO, roundOf } from '../sim/scenes/courses';
import { FOE, HERO } from '../sim/state';
import type { World } from '../sim/world';
import type { Desk } from './desk';
import { drawText, textWidth } from './text';

interface Says {
  /** Five words at most. */
  words: string;
  keys: readonly Action[];
  /** It wants to be held, not tapped. */
  hold?: boolean;
  /** How often, and how far he is. */
  count?: number;
  /** Which bar on his card it talks about. */
  bar?: 'gas' | 'special' | 'face';
}

export const SAYS: Readonly<Record<string, Says>> = {
  walk: { words: 'Walk into the light', keys: ['move'] },
  shelf: { words: 'Jump on the shelf', keys: ['jump'] },
  air: { words: 'Jump again in the air', keys: ['jump', 'jump'] },
  fly: { words: 'Hold it and fly', keys: ['jump'], hold: true },
  bag: { words: 'Smash it three times', keys: ['smash'], count: 3 },
  lantern: { words: 'Shoot the lantern', keys: ['shoot'] },
  fills: { words: 'Gas fills by itself', keys: [], bar: 'gas' },
  boost: { words: 'Three jumps: fart!', keys: ['jump', 'jump', 'jump'] },
  cloud: { words: 'Fart the perfume away', keys: ['jump', 'jump', 'jump'] },
  red: { words: 'Red? Get away!', keys: ['move'], count: LADLE.times },
  stars: { words: 'Gold stars? Hit now!', keys: ['smash'] },
  sock: { words: 'Smash the sock', keys: ['smash'] },
  duck: { words: 'Duck under the shots', keys: ['down'] },
  bug: { words: 'Now smash him', keys: ['smash'] },
  bar: { words: 'Hits fill this bar', keys: [], bar: 'special' },
  special: { words: 'Full? Let it out!', keys: ['special'] },
  help: { words: 'Stand by your friend', keys: ['move'] },
  eat: { words: 'Sit down and eat', keys: ['emote'] },
  // three swings, and the Special: everybody has his own
  three: { words: 'All three hits', keys: ['smash', 'smash', 'smash'], count: 3 },
  big: { words: 'Let it all out', keys: ['special'] },
  // only JARL
  bricks: { words: 'Two shots, then smash', keys: ['shoot', 'shoot', 'smash'], count: 2 },
  vault: { words: 'Jump again: up', keys: ['jump', 'jump'] },
  sky: { words: 'In the air: drop!', keys: ['jump', 'smash'] },
  wall: { words: 'Hold it: a wall', keys: ['down'], hold: true },
  laugh: { words: 'Too many? Laugh!', keys: ['support'] },
  // only SPIDER
  flick: { words: 'Jump off your ball', keys: ['jump', 'jump'] },
  kick: { words: 'Jump off the wall', keys: ['jump', 'jump'] },
  meteor: { words: 'Hold both, let go', keys: ['up', 'shoot'], hold: true },
  punt: { words: 'Hold, then let go', keys: ['shoot'], hold: true },
  again: { words: 'Kick it, kick it again', keys: ['shoot', 'shoot'] },
  car: { words: 'Call the car', keys: ['support'] },
  // only INK
  beat: { words: 'Smash to the beat', keys: ['smash', 'smash', 'smash'], count: 3 },
  dash: { words: 'Dash any way', keys: ['jump', 'jump'] },
  charge: { words: 'Hold, then let go', keys: ['shoot'], hold: true },
  ink: { words: 'Wake up the ink', keys: ['support'] },
  road: { words: 'In the air: ride!', keys: ['jump', 'special'] },
  // only COACH
  hop: { words: 'Tap twice, jump twice', keys: ['jump', 'jump'] },
  dive: { words: 'In the air: dive!', keys: ['jump', 'smash'] },
  cards: { words: 'Fly and throw cards', keys: ['jump', 'shoot'], count: 3 },
  camp: { words: 'Your camp heals. Stay', keys: ['support'] },
};
/** What beats each of them, in five words. */
export const DRILL_SAYS: Readonly<Record<number, Says>> = {
  [FOE.sock]: { words: 'Smash before he jumps', keys: ['smash'] },
  [FOE.cologne]: { words: 'Stay low and shoot', keys: ['down', 'shoot'] },
  [FOE.bug]: { words: 'Duck, then get him', keys: ['down', 'smash'] },
  [FOE.raccoon]: { words: 'Smash his eggs back', keys: ['smash'] },
  [FOE.rat]: { words: 'Jump over, hit his back', keys: ['jump', 'smash'] },
  [FOE.duster]: { words: 'Look up and shoot', keys: ['up', 'shoot'] },
  [FOE.can]: { words: 'Smash it, step away', keys: ['smash', 'move'] },
  [FOE.flies]: { words: 'One fart drops them', keys: ['jump', 'jump', 'jump'] },
  [FOE.washer]: { words: 'Smash the plates back', keys: ['smash'] },
  [FOE.crop]: { words: 'Dodge him, then hit', keys: ['move', 'smash'] },
  [FOE.cheese]: { words: 'Jump over the roll', keys: ['jump', 'smash'] },
  [FOE.porta]: { words: 'Door open? Go in!', keys: ['smash'] },
  [FOE.dog]: { words: 'Crouch beside him', keys: ['down'] },
};
const BITS: Readonly<Record<Action, number>> = {
  move: 0, up: 0, down: 0, jump: BTN.jump, smash: BTN.smash, shoot: BTN.shoot, support: BTN.support, emote: 0, special: BTN.special,
}; // prettier-ignore

export function saysOf(w: World): Says | null {
  const task = taskOf(w);
  if (!task) return null;
  const { id, kind } = task;
  if (kind !== undefined) return { ...DRILL_SAYS[kind], count: roundOf(kind) } as Says;
  return SAYS[id === 'air' && w.heroes[0]?.kind === HERO.coach ? 'fly' : id] ?? null;
}
/** The buttons on the glass that should glow now. */
export const pointsAt = (w: World): number => (cheers(w) ? 0 : (saysOf(w)?.keys.reduce((n, k) => n | BITS[k], 0) ?? 0));

const CAP = 20;

/** The cook's board: one line, the real button, and six bowls for the six lessons. */
export function lessonBoard(
  desk: Desk,
  g: CanvasRenderingContext2D,
  w: World,
  guide: Guide,
  left: number,
  right: number,
  top: number,
): void {
  const says = saysOf(w);
  const task = taskOf(w);
  if (!says || !task) return;
  const t = w.run.tick;
  const done = cheers(w);
  const names = says.keys.map((k) => keyFor(guide, k));
  const caps = names.map((n) => Math.max(CAP, textWidth(n, 2) + 12));
  const row = caps.reduce((n, c) => n + c + 6, -6);
  const wide = Math.max(textWidth(says.words, 2), row, 150) + 20;
  // his own moves have a name
  const title = task.name ? 11 : 0;
  const high = (says.keys.length ? 66 : 40) + title;
  const mid = Math.round(Math.max(left + wide / 2, Math.min(right - wide / 2, (left + right) / 2)));
  const x = Math.round(mid - wide / 2);
  desk.put('board', { x: x - 2, y: top - 2, w: wide + 4, h: high + 4 });
  g.fillStyle = '#120a20';
  g.fillRect(x - 2, top - 2, wide + 4, high + 4);
  g.fillStyle = done ? '#2f9a5c' : '#6b3620';
  g.fillRect(x, top, wide, high);
  g.fillStyle = done ? '#1f6a40' : '#2c140c';
  g.fillRect(x + 3, top + 3, wide - 6, high - 6);
  if (task.name) drawText(g, task.name, mid, top + 6, done ? '#8affb0' : '#ffd34d', 1, 'center');
  drawText(g, done ? 'Yes!' : says.words, mid, top + 7 + title, done ? '#8affb0' : '#fff6d8', 2, 'center');
  if (says.keys.length) {
    let at = mid - row / 2;
    // one after the other, in the rhythm they want to be pressed
    const beat = Math.floor((t % (says.keys.length * 16 + 26)) / 16);
    names.forEach((name, n) => {
      const pressed = says.hold ? t % 90 > 20 : beat === n && t % 16 < 9;
      cap(g, name, at, top + title + 27 + (pressed ? 2 : 0), caps[n] ?? CAP, pressed, guide.device !== 'keys');
      at += (caps[n] ?? CAP) + 6;
    });
  }
  if (says.count && !done)
    for (let n = 0; n < says.count; n++)
      pip(g, x + wide - 10 - (says.count - n) * 9, top + title + 34, w.run.a > n ? '#8affb0' : '#6a4a3a');
  // a drill has a clock, everything else has one bowl for each part of it
  if (task.lesson === OF_DRILL)
    return drawText(g, `${((done ? w.run.c : drillTime(w)) / 60).toFixed(1)}`, mid, top + high - 11, '#ffd34d', 1, 'center');
  const mine = task.lesson === OF_HERO;
  const many = mine ? Array.from({ length: 10 }, (_, n) => n).filter((n) => courseTask(w.run.mark + n)?.lesson === OF_HERO).length : 6;
  const here = mine ? w.run.part - w.run.mark : task.lesson;
  for (let n = 0; n < many; n++)
    pip(g, mid - many * 4.5 + n * 9, top + high - 10, n < here ? '#8affb0' : n === here ? '#ffd34d' : '#6a4a3a');
}

function cap(g: CanvasRenderingContext2D, name: string, x: number, y: number, wide: number, pressed: boolean, round: boolean): void {
  const [l, tt] = [Math.round(x), Math.round(y)];
  if (!pressed) {
    g.fillStyle = '#a3906a';
    g.fillRect(l + (round ? 2 : 0), tt + 3, wide - (round ? 4 : 0), CAP);
  }
  g.fillStyle = pressed ? '#ffd34d' : '#fff6d8';
  g.fillRect(l + (round ? 2 : 0), tt, wide - (round ? 4 : 0), CAP);
  if (round) g.fillRect(l, tt + 3, wide, CAP - 6);
  drawText(g, name, l + wide / 2, tt + 3, '#120a20', 2, 'center', false);
}
function pip(g: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  g.fillStyle = color;
  g.fillRect(Math.round(x), y, 6, 4);
  g.fillRect(Math.round(x) + 1, y + 4, 4, 1);
}

/** An arrow next to the bar on his card. `x` is where the card ends. */
export function barArrow(g: CanvasRenderingContext2D, w: World, left: number, x: number, top: number, touch: boolean): void {
  const says = saysOf(w);
  // the portrait is a button, but only on glass
  const bar = says?.bar ?? (touch && says?.keys[0] === 'emote' ? 'face' : undefined);
  if (!bar || cheers(w)) return;
  const hops = Math.round(Math.abs(Math.sin(w.run.tick * 0.1)) * 7);
  // from below, right under his face
  if (bar === 'face') {
    const mid = left + 21;
    for (const [color, more] of [
      ['#120a20', 2],
      ['#ffd34d', 0],
    ] as const) {
      g.fillStyle = color;
      for (let n = 0; n < 8 + more; n++) g.fillRect(mid - n, top + 30 + hops + n - more, n * 2 + 1, 2);
      g.fillRect(mid - 2 - more / 2, top + 38 + hops, 5 + more, 12 + more);
    }
    return;
  }
  const at = x + 4 + Math.round(Math.abs(Math.sin(w.run.tick * 0.1)) * 7);
  const y = top + (bar === 'gas' ? 18 : 25);
  for (const [color, more] of [['#120a20', 2], ['#ffd34d', 0]] as const) {
    g.fillStyle = color;
    for (let n = 0; n < 8 + more; n++) g.fillRect(at + n - more, y - n, 2, n * 2 + 1);
    g.fillRect(at + 8, y - 2 - more / 2, 12 + more, 5 + more);
  } // prettier-ignore
}
