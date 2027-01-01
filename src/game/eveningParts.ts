import type { Trouble } from '../net/peer';
import type { Note, Refusal, Show } from '../net/talk';
import type { Sheet } from '../render/sheet';
import type { World } from '../sim/world';
import type { CodeResult } from './codes';
import type { NetGame } from './session';

/** What the evening needs from the app. Everything else is its own business. */
export interface Stage {
  readonly sheets: Readonly<Record<string, Sheet>>;
  show: (screen: HTMLElement | null) => void;
  /** Lies over everything else: a break, a host who is away, a lost friend. */
  veil: (screen: HTMLElement | null) => void;
  title: () => void;
  secret: (what: CodeResult) => void;
  /** Looks at the booth. */
  booth: (world: World) => Promise<void>;
  /** The host starts a game. `made` is called as soon as its world is there, before the pictures have loaded. */
  play: (net: NetGame, room: number, part: number, crew: { heroes: number[]; robots: number[]; spice: number; from?: World }, made: (w: World) => void) => Promise<void>; // prettier-ignore
  /** A guest goes where the host is. */
  follow: (net: NetGame, room: number, how: 'new' | 'walk') => Promise<void>;
  present: (show: Show, host: boolean) => void;
  skipped: () => void;
  again: () => void;
  arrives: (seat: number, hero: number) => void;
  best: (wave: number, crew: number[]) => void;
  note: (text: string) => void;
  sound: (what: 'sits' | 'farts', hero: number) => void;
  settings: (back: () => void) => void;
  test: (back: () => void) => void;
  hero: () => number;
}

export const TROUBLE: Record<Trouble | Refusal, [string, string]> = {
  nobody: ['Nobody at that table', 'No room has this code right now. Check the four letters with your friend.'],
  offline: ['No way to the shop', 'This device cannot reach the meeting place. Check your internet, then try again.'],
  blocked: ['So close', 'Your two networks cannot reach each other. Join the same Wi-Fi as your friend, then try again.'],
  taken: ['That table is taken', 'Somebody else has this code. Try again and you get a new one.'],
  full: ['The booth is full', 'Four people already sit here. Ask somebody to make room, then try again.'],
  version: ['There is a newer bowl', 'You and your friend have different versions. Tap to refresh. The host sees the same button.'],
  twin: ['You sit here already', 'This game is open in another tab. Close one of them, then try again.'],
};
export const NOTES: Record<Note, string> = { joined: 'sits down', left: 'dropped out. A robot plays until he is back', back: 'is back' };
const KEY = 'lastbowl.seat';
/** How long a ring may take when the others were here a moment ago. */
export const QUICK = 4500;
/** A host who says goodbye may only be loading the page again. In the booth he gets this long. */
export const BYE = { play: 600, booth: 10000 } as const;
/** Whoever opens the page again, while his friends are still finding a new host, rings for this long. */
export const KNOWN = 25000;
/** How long between two tries to find the others again. */
export const RETRY = 700;

/** A few random letters, good for this tab only. They say which seat is yours when you come back, and nothing about you. */
export function myself(): string {
  const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => (n % 36).toString(36)).join('');
  try {
    const old = sessionStorage.getItem(KEY);
    if (old) return old;
    const id = fresh();
    sessionStorage.setItem(KEY, id);
    return id;
  } catch {
    return fresh();
  }
}

const SAT = 'lastbowl.sat';
/** The table this tab sat at last. */
export function satAt(code?: string): string {
  try {
    if (code) sessionStorage.setItem(SAT, code);
    return sessionStorage.getItem(SAT) ?? '';
  } catch {
    return '';
  }
}

const TABLE = 'lastbowl.table';
/** The host refreshes his page: remember the table, so the same code opens again. Only this tab knows. */
export function keepTable(code: string, people: number): void {
  try {
    sessionStorage.setItem(TABLE, `${code}${people}`);
  } catch {
    // then it is a new code
  }
}
/** How many people sat at this table of mine before the refresh, or 0. Asked once. */
export function myTable(code: string): number {
  try {
    const kept = sessionStorage.getItem(TABLE) ?? '';
    sessionStorage.removeItem(TABLE);
    return kept.slice(0, -1) === code ? Number(kept.slice(-1)) || 0 : 0;
  } catch {
    return 0;
  }
}
