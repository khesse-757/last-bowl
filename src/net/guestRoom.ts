import { defaultTuning } from '../sim/tuning';
import type { World } from '../sim/world';
import { Guest } from './guest';
import type { Line } from './line';
import { heirs, moves, readDown, seenAs, type Note, type Refusal, type RoomState, type Up } from './talk';

/** Milliseconds without a word before the picture says so, and before the host counts as gone. */
export const HOST_QUIET = 1500;
export const HOST_GONE = 4000;
/** A host who looks at something else gets this long in a game, and longer in the booth: there he may be sending the code to a friend. */
export const AWAY = { play: 6000, booth: 30000 } as const;
/** If the first in line does not become the host either, the next one tries after this long. */
export const NEXT_HEIR = 9000;
const PING = 500;
const MOST_TRIP = 700;

export interface GuestHooks {
  changed: (was: RoomState | null) => void;
  note: (what: Note, hero: number) => void;
  emote: (seat: number) => void;
  skipped: () => void;
  best: (wave: number, crew: number[]) => void;
  refused: (why: Refusal) => void;
  /** The line is dead, or the host said goodbye. */
  lost: (goodbye: boolean) => void;
}

/** The evening as a guest sees it: whatever the host says. */
export class GuestRoom {
  state: RoomState | null = null;
  seats: number[] = [];
  guest: Guest | null = null;
  /** How things were before the line broke, and the game as it was then: enough for somebody else to go on. */
  before: RoomState | null = null;
  saved: World | null | undefined;
  /** There and back, in milliseconds, for the overlay. */
  trip = 0;
  private line: Line | null = null;
  private awayAt = 0;
  private now = 0;
  private heard = 0;
  private pinged = 0;

  constructor(
    readonly me: string,
    private readonly people: number,
    private readonly version: string,
    private readonly hooks: GuestHooks,
  ) {}

  connect(line: Line): void {
    this.line?.close();
    this.line = line;
    this.heard = this.now;
    this.guest = null;
    this.state = null;
    line.onSure = (raw) => line === this.line && this.on(raw);
    line.onFast = (bytes) => {
      if (line !== this.line) return;
      this.heard = this.now;
      if (!this.guest || !this.state || bytes[0] !== (this.state.epoch & 255)) return;
      try {
        this.guest.hear(bytes.subarray(1));
      } catch {
        // made up, or broken on the way
      }
    };
    line.onGone = () => {
      if (line !== this.line) return;
      this.line = null;
      this.keep();
      this.hooks.lost(false);
    };
    this.say({ t: 'hi', v: this.version, id: this.me, people: this.people });
  }
  get connected(): boolean {
    return !!this.line?.open;
  }

  say(m: Up): void {
    this.line?.sure(JSON.stringify(m));
  }

  private on(raw: string): void {
    const m = readDown(raw);
    if (!m) return;
    this.heard = this.now;
    switch (m.t) {
      case 'no':
        this.close();
        return this.hooks.refused(m.why);
      case 'you':
        this.seats = m.seats;
        return;
      case 'state': {
        const was = this.state;
        if (m.state.hostAway && !was?.hostAway) this.awayAt = this.now;
        this.state = m.state;
        if (m.state.phase !== 'play') this.guest = null;
        else if (!this.guest || was?.epoch !== m.state.epoch) this.enter(m.state);
        return this.hooks.changed(was);
      }
      case 'emote':
        return this.hooks.emote(m.seat);
      case 'note':
        return this.hooks.note(m.what, m.hero);
      case 'skipped':
        return this.hooks.skipped();
      case 'best':
        return this.hooks.best(m.wave, m.crew);
      case 'pong':
        // one slow answer says nothing about the next level, and a made up one says nothing at all
        this.trip = Math.max(0, Math.min(MOST_TRIP, this.now - m.at));
        return;
      case 'bye':
        this.keep();
        this.close();
        return this.hooks.lost(true);
    }
  }

  /** Everything somebody needs to go on without the host. */
  keep(): void {
    const { state, before, guest } = this;
    if (!state) return;
    // a host who opens the door and sends nothing must not wipe out the game we still have
    const same = state.phase === 'play' && before?.phase === 'play' && before.room === state.room;
    this.saved = guest?.world() ?? (same ? this.saved : null) ?? null;
    this.before = state;
  }

  private enter(state: RoomState): void {
    const line = this.line!;
    const epoch = state.epoch & 255;
    const fast = (bytes: Uint8Array) => {
      const out = new Uint8Array(bytes.length + 1);
      out[0] = epoch;
      out.set(bytes, 1);
      line.fast(out);
    };
    this.guest = new Guest({ fast }, this.seats, defaultTuning(), state.room);
    // somebody who just came in does not know yet how far away the host is
    if (this.trip) this.guest.pace.lead = Math.round(this.trip / 16.7) + 8;
  }

  /** The world may move. */
  get runs(): boolean {
    const s = this.state;
    return !!s && moves(s) && this.quiet < HOST_QUIET;
  }
  /** The host is gone: he says nothing, or he has been looking at something else for too long. */
  get deserted(): boolean {
    const { state } = this;
    // somebody opened his door, and then said nothing
    if (!state) return !!this.before && this.quiet > HOST_GONE;
    return state.hostAway ? this.now - this.awayAt > (state.phase === 'play' ? AWAY.play : AWAY.booth) : this.quiet > HOST_GONE;
  }
  /** How many others become the host before this device does. */
  get rank(): number {
    const s = this.state ?? this.before;
    const line = s ? heirs(s) : [];
    const at = line.indexOf(seenAs(this.me));
    return at < 0 ? line.length : at;
  }
  /** How long the host has said nothing. */
  get quiet(): number {
    return this.now - this.heard;
  }

  tick(now: number): void {
    // this page slept, so it is not the host who was quiet
    if (now - this.now > 1000) {
      this.awayAt += now - this.now;
      this.heard = now;
    }
    this.now = now;
    if (now - this.pinged < PING) return;
    this.pinged = now;
    this.say({ t: 'ping', at: now });
  }
  close(): void {
    const { line } = this;
    this.line = null;
    line?.close();
  }
}
