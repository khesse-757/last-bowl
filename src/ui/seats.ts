import { onPads, readPads } from '../input/gamepad';
import { everyoneCanPlay, shareOut } from '../input/seats';
import type { Sheet } from '../render/sheet';
import { HERO_SHEETS } from '../render/cast';
import type { Seat, Who } from './choices';
import { button, el } from './dom';
import { HERO_NAMES } from './playerCard';
import { act, drawScene, type Scene } from './scenes';

const NEXT: Record<Who, Who> = { off: 'robot', robot: 'me', me: 'off' };

export interface PickerWays {
  /** Only who you are, without friends. */
  solo?: boolean;
  /** A line under each name, such as his record. */
  note?: (hero: number) => string;
  changed?: () => void;
}

/** Everybody gets a hero of his own. Somebody from an older choice may have to move over. */
export function spread(seats: Seat[]): void {
  const taken = new Set<number>();
  for (const s of seats) {
    if (taken.has(s.hero)) s.hero = [0, 1, 2, 3].find((h) => !taken.has(h) && !seats.some((o) => o.hero === h)) ?? s.hero;
    taken.add(s.hero);
  }
}
/** You take this hero. Whoever had him gets yours. */
export function become(seats: Seat[], hero: number): void {
  const [me] = seats;
  const other = seats.find((s) => s.hero === hero);
  if (!me || !other || me === other) return;
  other.hero = me.hero;
  me.hero = hero;
}

/** The four of them, the same wherever somebody starts to play. Tap one and you are him. Below the others: a friend, a robot, or nobody. */
export function crewPicker(
  seats: Seat[],
  sheets: Readonly<Record<string, Sheet>>,
  ways: PickerWays = {},
): { root: HTMLElement; refresh: () => void } {
  spread(seats);
  const root = el('div', ways.solo ? 'crew-pick solo' : 'crew-pick');
  const seatOf = (hero: number): Seat => seats.find((s) => s.hero === hero) as Seat;
  const cards = HERO_NAMES.map((name, hero) => {
    const shot = el('canvas');
    Object.assign(shot, { width: 84, height: 62 });
    const note = el('small');
    const pick = button('', () => (become(seats, hero), refresh(), ways.changed?.()), 'pick');
    pick.append(shot, el('b', '', name), note);
    const who = button('', () => {
      const seat = seatOf(hero);
      seat.who = NEXT[seat.who];
      refresh();
      ways.changed?.();
    }, 'who'); // prettier-ignore
    const card = el('div', `pick-card hero-${hero}`, '', pick, ...(ways.solo ? [] : [who]));
    root.append(card);
    return { hero, name, card, g: shot.getContext('2d') as CanvasRenderingContext2D, pick, note, who };
  });
  const scenes: Scene[] = cards.map(({ hero }) => act(HERO_SHEETS[hero] ?? 'jarl', ['idle']));
  function refresh(): void {
    const people = seats.filter((s) => s.who === 'me').length;
    const held = shareOut(people, readPads().length);
    let person = 0;
    const words = seats.map((s, i) => {
      if (s.who !== 'me') return s.who === 'off' ? '+ Friend' : 'Robot';
      const mine = held[person++];
      return !i ? 'You' : mine && !mine.keys && mine.pad < 0 ? 'Needs a gamepad' : `Gamepad ${(mine?.pad ?? 0) + 1}`;
    });
    for (const { hero, name, card, pick, note, who } of cards) {
      const seat = seatOf(hero);
      const at = seats.indexOf(seat);
      const you = at === 0;
      card.classList.toggle('you', you);
      card.classList.toggle('off', !you && (ways.solo || seat.who === 'off'));
      pick.setAttribute('aria-pressed', String(you));
      pick.setAttribute('aria-label', you ? `You are ${name}` : `Play as ${name}`);
      note.textContent = ways.note?.(hero) ?? '';
      who.textContent = words[at] ?? '';
      who.disabled = you;
      who.classList.toggle('lost', words[at] === 'Needs a gamepad');
      who.setAttribute('aria-label', `${name}: ${words[at]}`);
    }
  }
  refresh();
  const quiet = onPads(() => refresh());
  let begun = 0;
  const tick = (now: number) => {
    if (begun && !root.isConnected) return quiet();
    begun ||= now;
    const t = Math.floor((now - begun) / 50) * 3;
    for (const { g, hero } of cards) drawScene(g, sheets, scenes[hero] as Scene, seatOf(hero) === seats[0] ? t : 0, 40, 60);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return { root, refresh };
}

export const seatsReady = (seats: readonly Seat[], pads = readPads().length): boolean =>
  everyoneCanPlay(seats.filter((s) => s.who === 'me').length, pads);
