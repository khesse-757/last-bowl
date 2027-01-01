import type { World } from '../sim/world';
import { Host, type Far } from './host';
import { LEVELS } from './levels';
import type { Line } from './line';
import { moves, readUp, seenAs, type Down, type Note, type Refusal, type RoomState, type Show, type Up } from './talk';

/** Milliseconds. Somebody who says nothing for this long has dropped out. */
export const SILENT = 2500;
/** In the booth he keeps his seat a little longer. */
const SEAT_KEPT = 15000;
/** The longest the others wait for somebody who is still loading. */
const LOADS = 12000;
export const COUNTDOWN = 3200;
const BREAK = 10000;
const NEXT_BREAK = 60000;
/** A press of Skip counts this long. */
const VOTE = 8000;
/** More than this in one second is not a person playing. */
const MOST_FAST = 240;
const MOST_SURE = 40;
/** People who sit down within one second. More is not a noodle night. */
const MOST_HI = 6;

interface Device {
  /** What the others see of it, and its own letters. Without letters it has not been back since the last host left. */
  id: string;
  own: string;
  line: Line | null;
  seats: number[];
  heard: number;
  gone: boolean;
  /** The last place he has loaded. */
  here: number;
  lastBreak: number;
  far: Far | null;
  fast: number;
  sure: number;
  /** His last ping. Answered by `tick`, so a game that stands still does not look alive. */
  ping?: number;
}
export interface HostHooks {
  /** Something in `state` is different. */
  changed: () => void;
  note: (what: Note, hero: number) => void;
  emote: (seat: number) => void;
  /** Everybody wants to skip this. */
  skipped: () => void;
  /** The chopsticks are down: load the level. */
  go: () => void;
  /** A guest wants another try after the last bowl. */
  again: () => void;
  /** Somebody with another version was at the door. */
  otherVersion: () => void;
  /** Somebody sits down in the middle of a game: put his hero next to the others. */
  arrives: (seat: number, hero: number) => void;
}

/** The evening as the host keeps it: who sits where, what is played, and who has to wait for whom. No timers: `tick` gets the time. */
export class HostRoom {
  readonly state: RoomState;
  game: Host | null = null;
  private readonly devices = new Map<string, Device>();
  private readonly votes = new Map<string, number>();
  private now = 0;
  private counted = 0;
  private loads = 0;
  private breakEnds = 0;
  private second = 0;
  private shows = 0;
  private his = 0;

  /** This device, as the others see it. */
  readonly me: string;

  constructor(
    own: string,
    people: number,
    private readonly version: string,
    private readonly hooks: HostHooks,
    heroes: readonly number[] = [0, 1],
  ) {
    const me = (this.me = seenAs(own));
    const empty = (hero: number) => ({ hero, who: '', ready: false, away: false });
    this.state = { host: me, phase: 'booth', level: 0, spice: 1, robots: true, seats: [0, 1, 2, 3].map(empty), epoch: 0, room: 0, how: 'new', running: false, show: null, pause: -1, hostAway: false, skip: [0, 0] }; // prettier-ignore
    const mine = Array.from({ length: people }, (_, i) => i);
    for (const i of mine) Object.assign(this.state.seats[i]!, { who: me, hero: heroes[i] ?? i });
    this.devices.set(me, { id: me, own, line: null, seats: mine, heard: 0, gone: false, here: 0, lastBreak: -NEXT_BREAK, far: null, fast: 0, sure: 0 }); // prettier-ignore
  }

  /** Somebody else was the host and is gone. Everybody keeps his hero, and a robot plays for all who are not back yet. */
  static after(old: RoomState, own: string, people: number, version: string, hooks: HostHooks, now: number): HostRoom {
    const room = new HostRoom(own, people, version, hooks);
    const { me } = room;
    const mine = old.seats.flatMap((s, i) => (s.who === me ? [i] : []));
    Object.assign(room.state, { level: old.level, spice: old.spice, robots: old.robots, epoch: old.epoch, room: old.room });
    room.state.seats = old.seats.map((s) => ({ hero: s.hero, who: s.who, ready: false, away: !!s.who && s.who !== me }));
    room.now = now;
    room.devices.get(me)!.seats = mine;
    for (const who of new Set(old.seats.map((s) => s.who)))
      if (who && who !== me)
        room.devices.set(who, { id: who, own: '', line: null, seats: old.seats.flatMap((s, i) => (s.who === who ? [i] : [])), heard: now, gone: true, here: 0, lastBreak: -NEXT_BREAK, far: null, fast: 0, sure: 0 }); // prettier-ignore
    return room;
  }

  /** Who shares a screen: two pairs at most, four bits each. */
  get pairs(): number {
    const masks = [...this.devices.values()]
      .filter((d) => !d.gone && d.seats.length > 1)
      .map((d) => d.seats.reduce((n, i) => n | (1 << i), 0));
    return (masks[0] ?? 0) | ((masks[1] ?? 0) << 4);
  }
  get seats(): number[] {
    return this.devices.get(this.me)!.seats;
  }
  /** Seats that a robot plays right now. */
  get robots(): number[] {
    return this.state.seats.flatMap((s, i) => ((s.who ? s.away : this.state.robots) ? [i] : []));
  }
  /** Hero per seat, or -1 for an empty one. */
  get heroes(): number[] {
    return this.state.seats.map((s) => (s.who || this.state.robots ? s.hero : -1));
  }
  /** What the connections are like, for the overlay. */
  get fars(): Far[] {
    return [...this.devices.values()].flatMap((d) => (d.far ? [d.far] : []));
  }

  private send(d: Device, m: Down): void {
    d.line?.sure(JSON.stringify(m));
  }
  private all(m: Down): void {
    for (const d of this.devices.values()) this.send(d, m);
  }
  /** Tell everybody how things are now. */
  tell(): void {
    this.all({ t: 'state', state: this.state });
    this.hooks.changed();
  }
  note(what: Note, hero: number): void {
    this.all({ t: 'note', what, hero });
    this.hooks.note(what, hero);
  }

  /** Somebody rang. He has to say who he is before he counts. */
  accept(line: Line): void {
    let device: Device | null = null;
    line.onSure = (raw) => {
      const m = readUp(raw);
      if (!m) return;
      if (!device) {
        if (m.t !== 'hi') return;
        // too many at once: whoever means it rings again
        if (++this.his > MOST_HI) return line.close();
        device = this.arrive(line, m);
        return;
      }
      if (!this.knows(device, line) || ++device.sure > MOST_SURE) return;
      this.hear(device);
      this.on(device, m);
    };
    line.onFast = (bytes) => {
      if (!device || !this.knows(device, line) || ++device.fast > MOST_FAST) return;
      this.hear(device);
      if (!device.far || !this.game || bytes[0] !== (this.state.epoch & 255)) return;
      try {
        device.far.hear(bytes.subarray(1), this.game.world.run.tick);
      } catch {
        // made up, or broken on the way
      }
    };
    line.onGone = () => {
      if (device && this.knows(device, line)) this.drop(device);
    };
  }
  /** False when he has come back through another door, or when his seat is somebody else's by now. Then he has to ring again. */
  private knows(d: Device, line: Line): boolean {
    if (d.line !== line) return false;
    if (this.devices.get(d.id) === d) return true;
    line.close();
    return false;
  }

  private arrive(line: Line, m: Extract<Up, { t: 'hi' }>): Device | null {
    const no = (why: Refusal) => {
      line.sure(JSON.stringify({ t: 'no', why }));
      return null;
    };
    if (m.v !== this.version) {
      this.hooks.otherVersion();
      return no('version');
    }
    // nobody else can be the host
    const id = seenAs(m.id);
    const old = this.devices.get(id);
    if (id === this.me || (old?.own && old.own !== m.id)) return no('twin');
    // he is one person more or less than last time: he gives his seats back first
    if (old && old.line !== line) {
      // the same tab twice: the newer one plays, and the other one hears why, so they do not fight over the seat
      if (old.line) old.line.sure(JSON.stringify({ t: 'no', why: 'twin' }));
      old.line?.close();
    }
    if (old && old.seats.length !== m.people) this.free(old);
    const seats = old && old.seats.length === m.people ? old.seats : this.seatsFor(m.people);
    if (seats.length < m.people) return no('full');
    if (old) this.cut(old);
    const device: Device = { id, own: m.id, line, seats, heard: this.now, gone: false, here: 0, lastBreak: old?.lastBreak ?? -NEXT_BREAK, far: null, fast: 0, sure: 0 }; // prettier-ignore
    this.devices.set(id, device);
    const back = seats.some((i) => this.state.seats[i]!.away);
    for (const i of seats) {
      const seat = this.state.seats[i]!;
      const empty = !seat.who && !this.state.robots;
      Object.assign(seat, { who: id, ready: false, away: false });
      if (this.state.phase === 'play' && empty) this.hooks.arrives(i, seat.hero);
    }
    if (this.game) this.join(device);
    this.send(device, { t: 'you', seats: [...seats] });
    this.note(back ? 'back' : 'joined', this.state.seats[seats[0]!]!.hero);
    this.recount();
    this.tell();
    return device;
  }

  /** Free ones and those of robots first. The seat of somebody who dropped out waits for him as long as there is another one. */
  private seatsFor(people: number): number[] {
    const gone = [...this.devices.values()].filter((d) => d.gone);
    const free = this.state.seats.flatMap((s, i) => (s.who ? [] : [i]));
    const left = [...free, ...gone.flatMap((d) => d.seats)];
    if (left.length < people) return [];
    const mine = left.slice(0, people);
    for (const d of gone) {
      const rest = d.seats.filter((i) => !mine.includes(i));
      if (rest.length === d.seats.length) continue;
      // one of two: they ring again when they are back, and get what is free then
      d.seats = rest;
      this.cut(d);
      d.line?.close();
      d.line = null;
      if (!rest.length) this.devices.delete(d.id);
    }
    return mine.sort((a, b) => a - b);
  }

  private hear(d: Device): void {
    d.heard = this.now;
    if (!d.gone) return;
    d.gone = false;
    if (d.far && this.game) {
      d.far.fresh();
      this.game.far.add(d.far);
    }
    for (const i of d.seats) this.state.seats[i]!.away = false;
    this.note('back', this.state.seats[d.seats[0]!]!.hero);
    this.tell();
  }

  /** A robot takes over until he is back. */
  private drop(d: Device): void {
    if (d.gone || d.id === this.me) return;
    d.gone = true;
    // nothing piles up for somebody who does not listen
    if (d.far) this.game?.far.delete(d.far);
    this.votes.delete(d.id);
    // he had a break, and now he is not here to end it
    if (d.seats.includes(this.state.pause)) this.state.pause = -1;
    for (const i of d.seats) Object.assign(this.state.seats[i]!, { away: true, ready: false });
    this.note('left', this.state.seats[d.seats[0]!]!.hero);
    this.recount();
    this.recall();
    this.tell();
  }

  private on(d: Device, m: Up): void {
    const { state } = this;
    switch (m.t) {
      case 'hero':
        return d.seats.includes(m.seat) ? this.hero(m.seat, m.hero) : undefined;
      case 'ready':
        return this.ready(d.id, m.on);
      case 'emote':
        return d.seats.includes(m.seat) && state.phase !== 'play' ? this.emote(m.seat) : undefined;
      case 'skip':
        return this.vote(d.id);
      case 'pause':
        return this.pause(m.on, d.id);
      case 'here':
        if (m.epoch === state.epoch) d.here = m.epoch;
        return;
      case 'again':
        return state.show?.what === 'over' ? this.hooks.again() : undefined;
      case 'ping':
        d.ping = m.at;
        return;
      case 'bye':
        return this.drop(d);
    }
  }

  // ---- the booth

  hero(seat: number, hero: number): void {
    if (this.state.phase !== 'booth') return;
    Object.assign(this.state.seats[seat]!, { hero, ready: false });
    this.tell();
  }
  emote(seat: number): void {
    this.all({ t: 'emote', seat });
    this.hooks.emote(seat);
  }
  order(what: Partial<Pick<RoomState, 'level' | 'spice' | 'robots'>>): void {
    if (this.state.phase !== 'booth') return;
    Object.assign(this.state, what);
    this.tell();
  }
  ready(id: string, on: boolean): void {
    if (this.state.phase === 'play') return;
    for (const i of this.devices.get(id)?.seats ?? []) this.state.seats[i]!.ready = on;
    this.recount();
    this.tell();
  }
  /** Whoever is at the table is ready: then it starts. Also when the last one who was not ready has left. */
  private recount(): void {
    const { state } = this;
    if (state.phase === 'play') return;
    const all = state.seats.every((s) => !s.who || s.away || s.ready) && state.seats.some((s) => s.ready);
    if (all && state.phase === 'booth') this.counted = this.now;
    state.phase = all ? 'count' : 'booth';
  }

  // ---- the game

  /** Everybody goes there. The game waits until all of them have arrived. */
  go(room: number, how: 'new' | 'walk', world: World): void {
    const { state } = this;
    Object.assign(state, { phase: 'play', room, how, running: false, show: null, pause: -1, epoch: state.epoch + 1, skip: [0, 0] });
    this.votes.clear();
    if (this.game?.world !== world) this.game = new Host(world);
    this.game.far.clear();
    for (const d of this.devices.values()) if (d.line) this.join(d);
    this.loads = this.now;
    this.tell();
  }
  private join(d: Device): void {
    const line = d.line!;
    const epoch = this.state.epoch & 255;
    const fast = (bytes: Uint8Array) => {
      const out = new Uint8Array(bytes.length + 1);
      out[0] = epoch;
      out.set(bytes, 1);
      line.fast(out);
    };
    if (d.far) this.game!.far.delete(d.far);
    d.far = this.game!.add({ fast }, d.seats);
  }
  /** The host himself stands there. */
  here(): void {
    this.devices.get(this.me)!.here = this.state.epoch;
  }
  show(what: Show['what'] | null, data?: unknown): void {
    this.state.show = what ? { n: ++this.shows, what, data } : null;
    this.votes.clear();
    this.count();
    this.tell();
  }
  /** Back to the booth, all of them. */
  home(): void {
    // a new number, so whoever is still loading the old place knows that it is over
    Object.assign(this.state, { phase: 'booth', epoch: this.state.epoch + 1, running: false, show: null, pause: -1, skip: [0, 0] });
    for (const s of this.state.seats) s.ready = false;
    this.game = null;
    for (const d of this.devices.values()) d.far = null;
    this.tell();
  }
  best(wave: number, crew: number[]): void {
    this.all({ t: 'best', wave, crew });
  }

  // ---- what everybody has a say in

  private count(): void {
    const there = [...this.devices.values()].filter((d) => !d.gone);
    const sum = (list: Device[]) => list.reduce((n, d) => n + d.seats.length, 0);
    this.state.skip = [sum(there.filter((d) => this.votes.has(d.id))), sum(there)];
  }
  /** Skip needs everybody. `force` is the host, who held it down. */
  vote(id: string, force = false): void {
    if (this.state.phase !== 'play') return;
    this.votes.set(id, this.now);
    this.recall(force);
    this.tell();
  }
  /** Counts the votes. Also when somebody has left: the others may have been waiting only for him. */
  private recall(force = false): void {
    this.count();
    const [have, need] = this.state.skip;
    if (!force && (!have || have < need)) return;
    this.votes.clear();
    this.count();
    this.all({ t: 'skipped' });
    this.hooks.skipped();
  }
  /** Ten seconds, once a minute. Whoever asked can also end it. */
  pause(on: boolean, id: string): void {
    const d = this.devices.get(id);
    const { state } = this;
    if (!d || state.phase !== 'play') return;
    if (on && state.pause < 0 && this.now - d.lastBreak >= NEXT_BREAK) {
      d.lastBreak = this.now;
      state.pause = d.seats[0]!;
      this.breakEnds = this.now + BREAK;
      this.tell();
    } else if (!on && state.pause >= 0 && d.seats.includes(state.pause)) this.resume();
  }
  private resume(): void {
    this.state.pause = -1;
    this.tell();
  }
  away(on: boolean): void {
    if (this.state.hostAway === on) return;
    this.state.hostAway = on;
    // while he was away nobody else could be heard
    for (const d of this.devices.values()) if (!d.gone) d.heard = this.now;
    this.tell();
  }
  bye(): void {
    this.all({ t: 'bye' });
    for (const d of this.devices.values()) d.line?.close();
  }

  /** There were friends, and now there is nobody. Perhaps they are somewhere else. */
  get alone(): boolean {
    // without letters he was never at this door, so he is not missed here
    const others = [...this.devices.values()].filter((d) => d.id !== this.me && d.own);
    return others.length > 0 && others.every((d) => d.gone);
  }

  /** The world may move. */
  get runs(): boolean {
    return moves(this.state);
  }
  get countLeft(): number {
    return Math.max(0, COUNTDOWN - (this.now - this.counted));
  }
  get breakLeft(): number {
    return Math.max(0, this.breakEnds - this.now);
  }

  tick(now: number): void {
    // the page slept. Nobody else did anything wrong in that time
    if (now - this.now > 1500) for (const d of this.devices.values()) if (!d.gone) d.heard = now;
    this.now = now;
    if (now - this.second >= 1000) {
      this.second = now;
      for (const d of this.devices.values()) d.fast = d.sure = 0;
      this.his = 0;
    }
    const { state } = this;
    for (const d of this.devices.values()) {
      if (d.id === this.me) continue;
      if (d.ping !== undefined) this.send(d, { t: 'pong', at: d.ping });
      d.ping = undefined;
      if (!d.gone && now - d.heard > SILENT) this.drop(d);
      if (d.gone && state.phase === 'booth' && now - d.heard > SEAT_KEPT) this.free(d);
    }
    if (state.phase === 'count' && now - this.counted >= COUNTDOWN) {
      state.room = LEVELS[state.level]!.room;
      this.counted = Infinity;
      this.hooks.go();
    }
    if (state.pause >= 0 && now >= this.breakEnds) this.resume();
    if (state.phase === 'play' && !state.running) this.wait();
    for (const [id, at] of this.votes)
      if (now - at > VOTE) {
        this.votes.delete(id);
        this.count();
        this.tell();
      }
  }
  private cut(d: Device): void {
    if (d.far) this.game?.far.delete(d.far);
    d.far = null;
  }
  private free(d: Device): void {
    this.cut(d);
    this.devices.delete(d.id);
    for (const i of d.seats) Object.assign(this.state.seats[i]!, { who: '', away: false, ready: false });
    this.recount();
    this.tell();
  }
  /** Until all are there. Nobody waits forever for a slow phone: he comes in later. */
  private wait(): void {
    const { epoch } = this.state;
    const mine = this.devices.get(this.me)!.here === epoch;
    const all = [...this.devices.values()].every((d) => d.gone || d.here === epoch);
    if (!mine || (!all && this.now - this.loads < LOADS)) return;
    this.state.running = true;
    this.tell();
  }
}
