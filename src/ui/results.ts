import { awards, type Line } from '../game/tally';
import type { Sheet } from '../render/sheet';
import { HERO_SHEETS } from '../render/cast';
import { button, el } from './dom';
import { HERO_NAMES } from './playerCard';
import { act, drawScene, type Scene } from './scenes';

const ROWS: readonly (readonly [keyof Line, string])[] = [
  ['damage', 'Damage'],
  ['beaten', 'Beaten'],
  ['combo', 'Best combo'],
  ['lives', 'Lives lost'],
  ['helped', 'Helped'],
  ['farts', 'Farts'],
];
/** Steps of a sixtieth: when the first number starts, how long each takes, and the gap to the next. */
const ROLL = { from: 24, last: 34, gap: 16 } as const;
export const ROLLED = ROLL.from + ROLL.gap * (ROWS.length - 1) + ROLL.last;

/** After the last number, how long everything stays up, and how long the buttons have to be quiet before one of them counts. */
export const REST = { stay: 60, quiet: 40 } as const;

/** What a press does: nothing for somebody still swinging, then the numbers land, then on. */
export function pressed(t: number, last: number): 'wait' | 'land' | 'on' {
  if (t - last < REST.quiet) return 'wait';
  return t < ROLLED ? 'land' : t < ROLLED + REST.stay ? 'wait' : 'on';
}

/** What a number shows while it rolls up. */
export function rolled(value: number, row: number, t: number): number {
  const u = Math.max(0, Math.min(1, (t - ROLL.from - row * ROLL.gap) / ROLL.last));
  return Math.round(Math.round(value) * (1 - (1 - u) ** 3));
}

export interface ResultParts {
  title: string;
  small: string;
  /** One big number on top, for a machine, and the medal it earned. */
  big?: string;
  medal?: number;
  /** How long it took: a name, a time, and whether nobody was faster. The last one is the largest. */
  clocks?: readonly { name: string; time: string; fresh: boolean; main?: boolean }[];
  /** Nobody on this device was ever better. */
  fresh?: boolean;
  crew: readonly { kind: number; robot: boolean; line: Line }[];
  sheets: Readonly<Record<string, Sheet>>;
  /** Called with every number that lands. */
  tick: () => void;
  ways: readonly { text: string; go: () => void }[];
  /** More buttons, but Jump and Smash never press them. */
  aside?: ResultParts['ways'];
}

/** A chapter is over: the crew poses, the numbers roll up, and everybody gets something silly. */
export function resultsScreen(p: ResultParts): { root: HTMLElement; press: () => void } {
  const prizes = awards(p.crew.map((c) => c.line));
  const cards = p.crew.map((c, i) => {
    const pic = el('canvas');
    Object.assign(pic, { width: 92, height: 66 });
    const sheet = HERO_SHEETS[c.kind] ?? 'jarl';
    const scene: Scene = act(sheet, ['emote', 'idle', 'idle']);
    const cells = ROWS.map(([key, name]) => {
      const value = el('b', '', '0');
      const row = el('li', '', name, value);
      // a machine without fists does not count punches
      row.hidden = !!p.big && p.crew.every((o) => !o.line[key]);
      return { row, value };
    });
    const prize = el('div', 'prize', '', el('strong', '', prizes[i]?.name ?? ''), el('span', '', prizes[i]?.why ?? ''));
    const card = el('article', `result hero-${c.kind}`, '', pic, el('h3', '', HERO_NAMES[c.kind] ?? ''), el('ul', '', '', ...cells.map((o) => o.row)), prize); // prettier-ignore
    if (c.robot) card.querySelector('h3')?.append(el('small', '', 'robot'));
    return { c, scene, card, cells, prize, g: pic.getContext('2d') as CanvasRenderingContext2D, turn: i * 11 };
  });
  const head = el('header', '', '', el('i', 'shop-sign', 'Dandelion'), el('h2', '', p.title), el('p', '', p.small));
  if (p.medal) head.append(el('i', `medal medal-${p.medal}`));
  if (p.big) head.append(el('strong', 'huge', p.big));
  if (p.fresh) head.append(el('strong', 'new-best', 'New best!'));
  const clocks = el(
    'ul',
    'clocks',
    '',
    ...(p.clocks ?? []).map((c) =>
      el('li', c.main ? 'main' : '', '', el('span', '', c.name), el('b', '', c.time), ...(c.fresh ? [el('i', '', 'Best!')] : [])),
    ),
  );
  const buttons = p.ways.map((o, i) => button(o.text, o.go, i ? '' : 'main'));
  buttons.push(...(p.aside ?? []).map((o) => button(o.text, o.go)));
  const root = el('section', 'screen shade results early', '', head, ...(p.clocks?.length ? [clocks] : []), el('div', 'result-cards', '', ...cards.map((o) => o.card)), el('div', 'row', '', ...buttons)); // prettier-ignore
  let t = 0;
  let landed = 0;
  let begun = false;
  let last = 0;
  const frame = (now: number) => {
    if (begun && !root.isConnected) return;
    begun ||= root.isConnected;
    if (last) t += Math.min(6, Math.round((now - last) / (1000 / 60)));
    last = now;
    // a thumb that is still smashing must not land on a button
    root.classList.toggle('early', t < REST.quiet);
    for (const o of cards) {
      drawScene(o.g, p.sheets, o.scene, t + o.turn, 46, 62);
      ROWS.forEach(([key], n) => (o.cells[n]!.value.textContent = String(rolled(o.c.line[key], n, t))));
      o.prize.classList.toggle('on', t >= ROLLED);
    }
    const now2 = Math.min(ROWS.length + 1, Math.max(0, Math.floor((t - ROLL.from - ROLL.last) / ROLL.gap) + 1));
    if (now2 > landed) p.tick();
    landed = Math.max(landed, now2);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  let pressAt = 0;
  const press = () => {
    const does = pressed(t, pressAt);
    pressAt = t;
    if (does === 'land') pressAt = t = ROLLED;
    else if (does === 'on') p.ways[0]?.go();
  };
  return { root, press };
}
