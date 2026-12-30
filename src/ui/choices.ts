import { HERO } from '../sim/state';

export type Who = 'me' | 'robot' | 'off';
export interface Seat {
  hero: number;
  who: Who;
}

/** What the crew picked before a run: a room, and who plays whom. */
export interface Choices {
  room: number;
  seats: Seat[];
}

/** You alone in the Back Room. The other seats already have a different hero in mind. */
export function firstChoices(hero: number = HERO.jarl): Choices {
  return { room: 0, seats: [0, 1, 2, 3].map((i) => ({ hero: (hero + i) % 4, who: i ? 'off' : 'me' })) };
}

/** The same as the session wants it. */
export const seated = (seats: readonly Seat[]) => ({
  heroes: seats.map((s) => (s.who === 'off' ? -1 : s.hero)),
  robots: seats.flatMap((s, i) => (s.who === 'robot' ? [i] : [])),
});
