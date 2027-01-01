import { LEVELS } from '../net/levels';
import type { RoomState } from '../net/talk';
import type { Sheet } from '../render/sheet';
import { HERO_SHEETS } from '../render/cast';
import { button, choice, el } from './dom';
import { HERO_NAMES } from './playerCard';
import { act, drawScene } from './scenes';

export interface LobbyWays {
  share: () => void;
  hero: (seat: number, hero: number) => void;
  emote: (seat: number) => void;
  ready: (on: boolean) => void;
  order: (what: { level?: number; spice?: number; robots?: boolean }) => void;
  leave: () => void;
}
const SPICES = ['Mild', 'Spicy', 'Ring of Fire'] as const;

/** The table at the shop: who is here, who is ready, what is for dinner. `update` paints whatever the host last said. */
export function lobbyScreen(
  code: string,
  sheets: Readonly<Record<string, Sheet>>,
  host: boolean,
  qr: HTMLCanvasElement | null,
  ways: LobbyWays,
): { root: HTMLElement; update: (s: RoomState, mine: readonly number[], left: number) => void; news: (text: string) => void } {
  const share = button('Share', ways.share);
  const card = el('div', 'code-card', '', el('small', '', 'The code for tonight'), el('strong', 'room-code', code), share);
  const order = el('div', 'order');
  const chips = [0, 1, 2, 3].map(() => {
    const pic = el('canvas');
    Object.assign(pic, { width: 40, height: 34 });
    const name = el('b');
    const who = el('small');
    return { root: el('div', 'chip', '', pic, el('span', '', '', name, who)), pic, name, who, hero: -1 };
  });
  const crew = el('div', 'chips', '', ...chips.map((c) => c.root));
  const mineRow = el('div', 'mine');
  const word = el('p', 'news');
  const ready = button('Ready', () => ways.ready(ready.getAttribute('aria-pressed') !== 'true'), 'main');
  const panel = el('div', 'lobby-panel', '', crew, mineRow, el('div', 'row lobby-go', '', order, ready));
  const sticks = el('div', 'sticks', '', el('i'), el('i'), el('b'));
  const root = el('section', 'screen lobby', '', el('div', 'lobby-top', '', button('Leave', ways.leave), word, el('div', 'tonight', '', ...(qr ? [qr] : []), card)), panel, sticks); // prettier-ignore

  let was = '';
  const picker = (seat: number, s: RoomState, many: boolean): HTMLElement => {
    const row = el('div', 'heroes', many ? `Player ${seat + 1}` : '');
    HERO_NAMES.forEach((name, hero) => {
      const pic = el('canvas');
      Object.assign(pic, { width: 44, height: 36 });
      drawScene(pic.getContext('2d') as CanvasRenderingContext2D, sheets, act(HERO_SHEETS[hero] ?? 'jarl', ['idle']), 0, 22, 56);
      const b = button('', () => ways.hero(seat, hero));
      b.append(pic, el('small', '', name));
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-pressed', String(s.seats[seat]?.hero === hero));
      row.append(b);
    });
    row.append(button('Emote', () => ways.emote(seat), 'emote'));
    return row;
  };
  const orders = (s: RoomState): Node[] => {
    if (!host)
      return [
        el('p', '', `${LEVELS[s.level]?.name ?? ''}, ${SPICES[s.spice]}. ${s.robots ? 'Robots take the empty seats.' : 'No robots.'}`),
      ];
    const level = el('select');
    level.setAttribute('aria-label', 'What we play');
    LEVELS.forEach((l, i) => level.append(new Option(l.name, String(i), i === s.level, i === s.level)));
    level.addEventListener('change', () => ways.order({ level: Number(level.value) }));
    return [
      level,
      choice('Spice level', SPICES.map((t, i) => [i, t] as const), s.spice, (spice) => ways.order({ spice })), // prettier-ignore
      choice('Empty seats', [[true, 'Robots'], [false, 'Nobody']] as const, s.robots, (robots) => ways.order({ robots })), // prettier-ignore
    ];
  };

  const update = (s: RoomState, mine: readonly number[], left: number) => {
    const counts = s.phase === 'count';
    sticks.classList.toggle('on', counts);
    sticks.lastElementChild!.textContent = counts ? String(Math.max(1, Math.ceil(left / 1000))) : '';
    const now = JSON.stringify([s.seats, s.level, s.spice, s.robots, s.phase, mine]);
    if (now === was) return;
    was = now;
    s.seats.forEach((seat, i) => {
      const c = chips[i]!;
      const empty = !seat.who && !s.robots;
      c.root.className = `chip hero-${seat.hero}${empty ? ' off' : ''}${mine.includes(i) ? ' me' : ''}${seat.ready ? ' ready' : ''}`;
      c.name.textContent = empty ? 'Empty' : (HERO_NAMES[seat.hero] ?? '');
      c.who.textContent = mine.includes(i) ? (seat.ready ? 'You. Ready!' : 'You') : !seat.who ? (empty ? 'Still free' : 'Robot, until a friend comes') : seat.away ? 'Gone for a moment' : seat.ready ? 'Ready!' : 'Is looking at the menu'; // prettier-ignore
      const g = c.pic.getContext('2d') as CanvasRenderingContext2D;
      if (empty) g.clearRect(0, 0, 40, 34);
      else if (c.hero !== seat.hero) drawScene(g, sheets, act(HERO_SHEETS[seat.hero] ?? 'jarl', ['idle']), 0, 20, 54);
      c.hero = empty ? -1 : seat.hero;
    });
    mineRow.replaceChildren(...mine.map((i) => picker(i, s, mine.length > 1)));
    // an open list closes when it is painted again, so it stays while somebody chooses
    if (!order.contains(document.activeElement) || !host) order.replaceChildren(...orders(s));
    const on = mine.every((i) => s.seats[i]?.ready);
    ready.setAttribute('aria-pressed', String(on));
    ready.textContent = on ? 'Ready!' : 'Ready';
  };
  return { root, update, news: (text) => (word.textContent = text) };
}
