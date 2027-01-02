import { ROOMS } from '../sim/rooms';
import { LEVELS } from './levels';

/** Everything that goes over the sure channel, as text. Only numbers, flags and our own words: nobody's name, nothing about anybody. */
export interface SeatState {
  hero: number;
  /** Which device plays it: `seenAs` of its random letters, because whoever knows the letters themselves gets the seat. Empty for nobody. */
  who: string;
  ready: boolean;
  /** Somebody belongs here, but right now a robot plays. */
  away: boolean;
}
export interface Show {
  /** Counts up, so the same screen twice is still two screens. */
  n: number;
  what: 'story' | 'payoff' | 'results' | 'over';
  data?: unknown;
}
/** The whole evening. The host sends all of it whenever something changes, so nobody can miss a part of it. */
export interface RoomState {
  /** Which device is the host, as in `SeatState.who`. */
  host: string;
  phase: 'booth' | 'count' | 'play';
  level: number;
  spice: number;
  robots: boolean;
  seats: SeatState[];
  /** Goes up with every new place. What is still under way from the old one is thrown away. */
  epoch: number;
  room: number;
  how: 'new' | 'walk';
  /** Everybody is there, and the game runs. */
  running: boolean;
  show: Show | null;
  /** The seat that asked for a break, or -1. */
  pause: number;
  /** The host looks at something else. */
  hostAway: boolean;
  skip: [have: number, need: number];
}

/** Who becomes the host when this one is gone, first in line first. Everybody works it out alone and gets the same answer. */
export const heirs = (s: RoomState): string[] => [
  ...new Set(s.seats.filter((o) => o.who && o.who !== s.host && !o.away).map((o) => o.who)),
];

/** The world moves: everybody is there, nobody has a break, and no picture covers it. */
export const moves = (s: RoomState): boolean =>
  s.phase === 'play' && s.running && s.pause < 0 && !s.hostAway && (!s.show || s.show.what === 'over');

export type Up =
  | { t: 'hi'; v: string; id: string; people: number }
  | { t: 'hero'; seat: number; hero: number }
  | { t: 'ready'; on: boolean }
  | { t: 'emote'; seat: number }
  | { t: 'skip' }
  | { t: 'pause'; on: boolean }
  | { t: 'here'; epoch: number }
  | { t: 'again' }
  | { t: 'ping'; at: number }
  | { t: 'bye' };
export type Down =
  | { t: 'no'; why: Refusal }
  | { t: 'you'; seats: number[] }
  | { t: 'state'; state: RoomState }
  | { t: 'emote'; seat: number }
  | { t: 'note'; what: Note; hero: number }
  | { t: 'skipped' }
  | { t: 'best'; wave: number; crew: number[] }
  | { t: 'pong'; at: number }
  | { t: 'bye' };
/** The room is full, the other side has another version, or this device sits here already, in another tab. */
export type Refusal = 'full' | 'version' | 'twin';
export type Note = 'joined' | 'left' | 'back';

/** What the others get to see of a device. Nobody can work out the letters from it. */
export function seenAs(id: string): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let round = 0; round < 3; round++)
    for (let i = 0; i < id.length; i++) {
      a = Math.imul(a ^ id.charCodeAt(i), 2654435761);
      b = Math.imul(b ^ id.charCodeAt(i), 1597334677);
      a ^= b >>> 15;
      b ^= a >>> 13;
    }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

const LONGEST = 6000;
const int = (v: unknown, from: number, to: number): v is number => Number.isInteger(v) && (v as number) >= from && (v as number) <= to;
const flag = (v: unknown): v is boolean => typeof v === 'boolean';
const text = (v: unknown, most: number): v is string => typeof v === 'string' && v.length <= most;
const ID = /^[a-z0-9]{6,16}$/;

type Any = Record<string, unknown>;
function parse(raw: unknown): Any | null {
  if (typeof raw !== 'string' || raw.length > LONGEST) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Any) : null;
  } catch {
    return null;
  }
}

const UP: Record<Up['t'], (m: Any) => boolean> = {
  hi: (m) => text(m.v, 40) && typeof m.id === 'string' && ID.test(m.id) && int(m.people, 1, 2),
  hero: (m) => int(m.seat, 0, 3) && int(m.hero, 0, 3),
  ready: (m) => flag(m.on),
  emote: (m) => int(m.seat, 0, 3),
  skip: () => true,
  pause: (m) => flag(m.on),
  here: (m) => int(m.epoch, 0, 1e6),
  again: () => true,
  ping: (m) => typeof m.at === 'number' && Number.isFinite(m.at),
  bye: () => true,
};
/** A message from a guest, or null if it makes no sense. */
export function readUp(raw: unknown): Up | null {
  const m = parse(raw);
  return m && typeof m.t === 'string' && Object.hasOwn(UP, m.t) && UP[m.t as Up['t']](m) ? (m as unknown as Up) : null;
}

const isSeat = (v: unknown): v is SeatState => {
  const s = v as SeatState;
  return !!s && typeof s === 'object' && int(s.hero, 0, 3) && text(s.who, 16) && flag(s.ready) && flag(s.away);
};
const COUNTS = ['damage', 'beaten', 'combo', 'lives', 'helped', 'farts'];
const isMember = (v: unknown): boolean => {
  const c = v as { kind: unknown; robot: unknown; line: Any };
  return !!c && int(c.kind, 0, 3) && flag(c.robot) && !!c.line && typeof c.line === 'object' && COUNTS.every((k) => Number.isFinite(c.line[k])); // prettier-ignore
};
const isTimes = (v: unknown): boolean => {
  const t = v as Any;
  const lap = (l: unknown) => Array.isArray(l) && l.length === 2 && int(l[0], 1, 8) && int(l[1], 0, 1e8);
  return !!t && typeof t === 'object' && Array.isArray(t.laps) && t.laps.length < 9 && t.laps.every(lap) && int(t.total, 0, 1e9) && typeof t.whole === 'boolean' && int(t.crew, 1, 4);
}; // prettier-ignore
const isResults = (v: unknown): boolean => {
  const r = v as Any;
  const words = (t: unknown) => text(t, 200);
  return !!r && typeof r === 'object' && words(r.title) && words(r.small) && (r.big === undefined || words(r.big)) && (r.medal === undefined || int(r.medal, 0, 3)) && (r.machine === undefined || (words(r.machine) && int(r.score, 0, 1e9))) && (r.times === undefined || isTimes(r.times)) && Array.isArray(r.crew) && r.crew.length > 0 && r.crew.length < 5 && r.crew.every(isMember); // prettier-ignore
};
export const isShow = (v: unknown): boolean => {
  if (v === null) return true;
  const s = v as Show;
  if (!s || typeof s !== 'object' || !int(s.n, 0, 1e6)) return false;
  return s.what === 'results' ? isResults(s.data) : ['story', 'payoff', 'over'].includes(s.what);
};
const isState = (v: unknown): v is RoomState => {
  const s = v as RoomState;
  return (
    !!s &&
    typeof s === 'object' &&
    text(s.host, 16) &&
    ['booth', 'count', 'play'].includes(s.phase) &&
    int(s.level, 0, LEVELS.length - 1) &&
    int(s.spice, 0, 2) &&
    flag(s.robots) &&
    Array.isArray(s.seats) &&
    s.seats.length === 4 &&
    s.seats.every(isSeat) &&
    int(s.epoch, 0, 1e6) &&
    int(s.room, 0, ROOMS.length - 1) &&
    (s.how === 'new' || s.how === 'walk') &&
    flag(s.running) &&
    isShow(s.show) &&
    int(s.pause, -1, 3) &&
    flag(s.hostAway) &&
    Array.isArray(s.skip) &&
    int(s.skip[0], 0, 4) &&
    int(s.skip[1], 0, 4)
  );
};
const DOWN: Record<Down['t'], (m: Any) => boolean> = {
  no: (m) => m.why === 'full' || m.why === 'version' || m.why === 'twin',
  you: (m) => Array.isArray(m.seats) && m.seats.length > 0 && m.seats.length < 3 && m.seats.every((s) => int(s, 0, 3)),
  state: (m) => isState(m.state),
  emote: (m) => int(m.seat, 0, 3),
  note: (m) => ['joined', 'left', 'back'].includes(m.what as string) && int(m.hero, 0, 3),
  skipped: () => true,
  best: (m) => int(m.wave, 1, 9999) && Array.isArray(m.crew) && m.crew.length > 0 && m.crew.length < 5 && m.crew.every((k) => int(k, 0, 3)),
  pong: (m) => Number.isFinite(m.at),
  bye: () => true,
};
/** A message from the host, or null if it makes no sense. */
export function readDown(raw: unknown): Down | null {
  const m = parse(raw);
  return m && typeof m.t === 'string' && Object.hasOwn(DOWN, m.t) && DOWN[m.t as Down['t']](m) ? (m as unknown as Down) : null;
}
