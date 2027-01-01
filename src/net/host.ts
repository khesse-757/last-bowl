import type { Inputs } from '../sim/input';
import type { World } from '../sim/world';
import { Reader, Writer } from './bytes';
import { MOST_BYTES, packFrame } from './delta';
import { travels, writeEvent, type TickEvent } from './events';
import { frameOf, type Frame } from './frame';
import type { Line } from './line';
import { ALL_BUTTONS, EVERY, FAST, REPEATS } from './wire';

/** How many steps a button stays down when nothing more is heard. */
const HOLDS = 24;
/** Frames the host remembers for everybody: two seconds. */
const KEEPS = 40;
/** A full snapshot, no matter what, every ten seconds. */
const FULL = 600;
const FAR = 240;
/** Events that wait for somebody who does not answer. Older ones are old news. */
const MOST_EVENTS = 400;

/** One device that plays along, as the host sees it. */
export class Far {
  /** Steps since anything came from there. */
  quiet = 0;
  /** What the last snapshot weighed. */
  size = 0;
  biggest = 0;
  /** How often something had to wait for the next snapshot. */
  waited = 0;
  /** The newest frame it has for sure. -1 is none: 0 is a real one. */
  private acked = -1;
  private heard = 0;
  private early = 0;
  private full = 0;
  private readonly sent = new Map<number, Frame>();
  /** Buttons for steps that have not come yet, per seat. */
  private readonly given = new Map<number, Map<number, number>>();
  private readonly held = new Map<number, number>();
  private readonly late = new Map<number, number>();
  private newest = 0;
  private events: (TickEvent & { seq: number })[] = [];
  private seq = 0;
  /** The last frame that went out, as it went out. */
  private told = -1;
  private bytes: Uint8Array = new Uint8Array();

  constructor(
    readonly line: Pick<Line, 'fast'>,
    public seats: readonly number[],
  ) {}

  /** A message from there. Anything odd in it throws, and whoever called throws it away. */
  hear(bytes: Uint8Array, now: number): void {
    const from = new Reader(bytes);
    if (from.u8() !== FAST.input) return;
    const [acked, heard, newest] = [from.num() - 1, from.num(), from.num()];
    const rows = this.seats.map(() => Array.from({ length: REPEATS }, () => from.u16() & ALL_BUTTONS));
    this.quiet = 0;
    if (acked > this.acked && this.sent.has(acked)) {
      this.acked = acked;
      for (const t of this.sent.keys()) if (t < acked) this.sent.delete(t);
    }
    if (heard > this.heard && heard <= this.seq) {
      this.heard = heard;
      this.events = this.events.filter((e) => e.seq > heard);
    }
    if (newest > now + FAR || newest <= this.newest) return;
    this.early = Math.max(-100, Math.min(100, newest - now));
    this.seats.forEach((seat, s) => {
      const given = this.given.get(seat) ?? new Map<number, number>();
      this.given.set(seat, given);
      rows[s]!.forEach((bits, back) => {
        const tick = newest - back;
        if (tick <= this.newest) return;
        if (tick > now) given.set(tick, bits);
        // too late for its step: what was pressed still counts, one step later
        else this.late.set(seat, (this.late.get(seat) ?? 0) | (bits & ~(this.held.get(seat) ?? 0)));
      });
    });
    this.newest = newest;
  }

  /** What the seat holds during step `tick`. */
  buttons(seat: number, tick: number): number {
    const given = this.given.get(seat);
    const bits = given?.get(tick);
    given?.delete(tick);
    const held = bits ?? (this.quiet > HOLDS ? 0 : (this.held.get(seat) ?? 0));
    this.held.set(seat, held);
    const late = this.late.get(seat) ?? 0;
    this.late.delete(seat);
    return held | late;
  }

  tell(w: World | null, frame: Frame | null): void {
    this.quiet++;
    if (w) for (const e of w.events) if (travels(e)) this.events.push({ ...e, tick: w.run.tick, seq: ++this.seq });
    if (this.events.length > MOST_EVENTS) this.events = this.events.slice(-MOST_EVENTS);
    if (!frame) return;
    if (frame.tick === this.told) {
      // the game waits. Two different frames with one number would mix both sides up, so the same one goes again
      this.line.fast(this.bytes);
      return this.tellEvents();
    }
    const base = this.sent.get(this.acked) ?? null;
    let packed = packFrame(frame, base);
    if (base && frame.tick - this.full >= FULL) {
      // now and then everything once more, but only if everything fits: half a street is worse than none
      const all = packFrame(frame, null);
      this.full = frame.tick;
      if (!all.waits) packed = all;
    }
    this.sent.set(frame.tick, packed.sees);
    if (packed.waits) this.waited++;
    // the one it has for sure stays, however old
    if (this.sent.size > KEEPS) for (const t of this.sent.keys()) if (t !== this.acked && this.sent.size > KEEPS) this.sent.delete(t);
    const out = new Writer();
    out.u8(FAST.frame);
    out.int(this.early);
    out.add(packed.bytes);
    const bytes = out.done();
    this.told = frame.tick;
    this.bytes = bytes;
    this.size = bytes.length;
    this.biggest = Math.max(this.biggest, this.size);
    this.line.fast(bytes);
    this.tellEvents();
  }

  /** Everything it has not confirmed yet, again and again, oldest first. */
  private tellEvents(): void {
    if (!this.events.length) return;
    const out = new Writer();
    const first = this.events[0]!;
    out.u8(FAST.events);
    out.num(first.seq);
    out.num(first.tick);
    let after = first.tick;
    for (const e of this.events) {
      if (out.at > MOST_BYTES - 24) break;
      writeEvent(out, e, after);
      after = e.tick;
    }
    this.line.fast(out.done());
  }

  /** A new level, or a hero in other hands: nothing from before counts any more. */
  fresh(): void {
    this.sent.clear();
    this.given.clear();
    this.held.clear();
    this.late.clear();
    this.events = [];
    this.acked = this.told = -1;
    this.newest = this.full = this.early = 0;
    this.heard = this.seq;
  }
}

/** The one device whose game counts. It never draws and never waits. */
export class Host {
  readonly far = new Set<Far>();
  constructor(public world: World) {}

  add(line: Pick<Line, 'fast'>, seats: readonly number[]): Far {
    const f = new Far(line, seats);
    this.far.add(f);
    return f;
  }

  /** Buttons for the next step. `here` holds those of the people and robots on this device. */
  inputs(here: readonly number[]): Inputs {
    const next = this.world.run.tick + 1;
    const all = [0, 1, 2, 3].map((i) => here[i] ?? 0);
    for (const f of this.far) for (const seat of f.seats) all[seat] = f.buttons(seat, next);
    return all as unknown as Inputs;
  }

  /** Nothing moves yet, but everybody should see where he is. */
  still(): void {
    const frame = frameOf(this.world);
    for (const f of this.far) f.tell(null, frame);
  }

  /** After every step. */
  tell(): void {
    if (!this.far.size) return;
    const frame = this.world.run.tick % EVERY ? null : frameOf(this.world);
    for (const f of this.far) f.tell(this.world, frame);
  }
}
