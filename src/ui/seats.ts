import { everyoneCanPlay, shareOut } from '../input/seats';
import type { Sheet } from '../render/sheet';
import { HERO_SHEETS } from '../render/cast';
import type { Seat, Who } from './choices';
import { button, el } from './dom';
import { HERO_NAMES } from './playerCard';
import { act, drawScene } from './scenes';

const NEXT: Record<Who, Who> = { off: 'robot', robot: 'me', me: 'off' };

/** Four seats in a row. Tap the hero to change him, tap below him to change who plays him. */
export function seatRow(
  seats: Seat[],
  sheets: Readonly<Record<string, Sheet>>,
  padCount: () => number,
  /** The best wave of a hero on his own, where that matters. */
  best?: (hero: number) => number,
): { root: HTMLElement; refresh: () => void } {
  const root = el('div', 'seats');
  const cards = seats.map((seat, i) => {
    const shot = el('canvas');
    Object.assign(shot, { width: 84, height: 62 });
    const name = el('span');
    const hero = button('', () => {
      if (seat.who === 'off') seat.who = 'robot';
      else seat.hero = (seat.hero + 1) % 4;
      refresh();
    });
    hero.className = 'seat-hero';
    hero.append(shot, name);
    const who = button('', () => {
      seat.who = NEXT[seat.who];
      refresh();
    });
    who.className = 'seat-who';
    if (i === 0) who.disabled = true;
    const card = el('div', 'seat', '', hero, who);
    root.append(card);
    return { card, shot, name, hero, who };
  });
  function refresh(): void {
    const people = seats.filter((s) => s.who === 'me').length;
    const pads = padCount();
    const held = shareOut(people, pads);
    let person = 0;
    seats.forEach((seat, i) => {
      const { card, shot, name, hero, who } = cards[i]!;
      const off = seat.who === 'off';
      card.classList.toggle('off', off);
      name.textContent = off ? 'Empty' : (HERO_NAMES[seat.hero] ?? '');
      const wave = off || !best ? 0 : best(seat.hero);
      if (wave) name.append(el('small', 'best', `Best wave ${wave}`));
      const mine = seat.who === 'me' ? held[person++] : undefined;
      const lost = !!mine && !mine.keys && mine.pad < 0;
      who.classList.toggle('lost', lost);
      who.textContent = off
        ? 'Add'
        : seat.who === 'robot'
          ? 'Robot'
          : i === 0
            ? 'You'
            : lost
              ? 'Needs a gamepad'
              : `Gamepad ${(mine?.pad ?? 0) + 1}`;
      hero.setAttribute('aria-label', off ? `Seat ${i + 1}, empty` : `Seat ${i + 1}, ${HERO_NAMES[seat.hero]}. Change hero`);
      who.setAttribute('aria-label', `Seat ${i + 1}, ${who.textContent}`);
      const g = shot.getContext('2d') as CanvasRenderingContext2D;
      if (off) g.clearRect(0, 0, 84, 62);
      else drawScene(g, sheets, act(HERO_SHEETS[seat.hero] ?? 'jarl', ['idle']), 0, 40, 60);
    });
  }
  refresh();
  return { root, refresh };
}

export const seatsReady = (seats: readonly Seat[], pads: number): boolean =>
  everyoneCanPlay(seats.filter((s) => s.who === 'me').length, pads);
