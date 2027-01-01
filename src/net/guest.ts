import type { SimEvent } from '../sim/events';
import type { Inputs } from '../sim/input';
import { ACT, MODE, type Hero, type Shot } from '../sim/state';
import type { Tuning } from '../sim/tuning';
import { World } from '../sim/world';
import { Reader, Writer } from './bytes';
import { readFrame } from './delta';
import { Drift } from './drift';
import { readEvent, type TickEvent } from './events';
import { load, type Frame } from './frame';
import { Friends } from './friends';
import type { Line } from './line';
import { Pace } from './pace';
import { LIST_TABLES, type Row } from './shape';
import { atOnce, EVERY, FAST, REPEATS } from './wire';

/** Steps a device may go over again. More than a second behind is not a guess any more. */
const MOST_AGAIN = 75;
const KEEPS = 40;
const FOES = LIST_TABLES.findIndex((l) => l.name === 'foes');
const PICKUPS = LIST_TABLES.findIndex((l) => l.name === 'pickups');
const MODE_AT = LIST_TABLES[FOES]!.table.findIndex((f) => f.key === 'mode');
/** How far apart a thing done here and the host's word about it can be, in steps. */
const SAME = 20;
/** More health than this at once is a bowl, not an egg. */
const BOWL = 60;

/**
 * A device that is not the host. It runs the same game a little ahead, so its buttons arrive in time and its own hero never waits.
 * Whenever the host speaks, it goes back to that step and does the rest again. Everything that can hit you is shown in that time as well, so a warning is as long as on the host.
 * Friends are shown a moment late, because nobody can guess what they press.
 */
export class Guest {
  /** What is drawn and heard. */
  readonly show: World;
  /** For the overlay: the last correction of my hero in pixels, and how many were big. */
  fix = 0;
  bigFixes = 0;
  /** Big ones because the host put him somewhere else: he fell, he got up, or the scene went on. */
  told = 0;
  size = 0;
  /** How much of what the host sent got lost lately, 0 to 1. */
  loss = 0;
  biggest = 0;
  /** Steps since the host said anything. */
  quiet = 0;
  ready = false;
  /** For tools: somebody was far from where he thought. */
  onBig?: (what: { seat: number; x: number; y: number; was: Hero; now: Hero; steps: number; from: Frame; tick: number }) => void;
  readonly pace = new Pace();
  private readonly guess: World;
  private readonly frames = new Map<number, Frame>();
  private newest: Frame | null = null;
  private fresh = false;
  private readonly pressed = new Map<number, readonly number[]>();
  private readonly friends = new Friends();
  private readonly heroes = new Drift();
  private readonly foes = new Drift();
  private events: TickEvent[] = [];
  private heard = 0;
  /** What was already seen and heard here. */
  private done: { type: string; tick: number; who: number }[] = [];
  private tick = 0;

  constructor(
    private readonly line: Pick<Line, 'fast'>,
    readonly seats: readonly number[],
    tune: Tuning,
    room = 0,
  ) {
    this.guess = new World(1, room, [-1, -1, -1, -1], tune);
    this.guess.guess = 1;
    this.show = Object.create(this.guess) as World;
    this.show.mine = seats.reduce((n, i) => n | (1 << i), 0);
    Object.assign(this.show, { heroes: this.guess.heroes, foes: [], shots: [], events: [] });
  }

  /** The newest word of the host. */
  get last(): Frame | null {
    return this.newest;
  }

  /** A game of its own from the last word of the host, for when there is no host any more. */
  world(): World | null {
    if (!this.newest) return null;
    const w = new World(1, this.guess.run.room, [-1, -1, -1, -1], this.guess.tune);
    load(w, this.newest);
    return w;
  }

  /** A message from the host. Anything odd in it throws, and whoever called throws it away. */
  hear(bytes: Uint8Array): void {
    const from = new Reader(bytes);
    const kind = from.u8();
    if (kind === FAST.events) return this.hearEvents(from);
    if (kind !== FAST.frame) return;
    const early = from.int();
    const f = readFrame(from, (t) => this.frames.get(t));
    this.quiet = 0;
    this.size = bytes.length;
    this.biggest = Math.max(this.biggest, this.size);
    if (!f) return;
    this.pace.hear(early);
    this.frames.set(f.tick, f);
    for (const t of this.frames.keys()) if (this.frames.size > KEEPS) this.frames.delete(t);
    this.friends.add(f);
    if (this.newest && f.tick <= this.newest.tick) return;
    // one that comes late counts as lost: it is no use any more
    const gaps = this.newest ? Math.min(60, (f.tick - this.newest.tick) / EVERY) : 1;
    for (let n = 1; n <= gaps; n++) this.loss += ((n < gaps ? 1 : 0) - this.loss) * 0.02;
    this.newest = f;
    this.fresh = true;
  }

  private hearEvents(from: Reader): void {
    let seq = from.num();
    let after = from.num();
    // the host starts with the oldest one that counts. What came before is gone for good
    if (seq > this.heard + 1) this.heard = seq - 1;
    while (from.left > 0) {
      const e = readEvent(from, after);
      after = e.tick;
      // in order, and every one once
      if (seq === this.heard + 1) {
        this.heard = seq;
        this.events.push(e);
      }
      seq++;
    }
  }

  /** One step. `hands` holds the buttons of the people at this screen. Afterwards `show.events` is what just happened for them. */
  step(hands: readonly number[]): void {
    this.quiet++;
    this.show.events = [];
    if (!this.newest) return;
    const first = !this.ready;
    if (first) this.start(this.newest);
    const many = this.pace.steps();
    if (this.fresh && !first) this.again();
    this.fresh = false;
    for (let n = 0; n < many; n++) this.forward(hands);
    this.say(hands.length);
    this.heroes.step();
    this.foes.step();
    this.friends.step();
    this.look();
  }

  /** The others are not there yet: stand in the new place and look at it. */
  wait(): void {
    if (this.ready || !this.newest) return;
    load(this.guess, this.newest);
    this.friends.step();
    this.look();
    this.show.events = [];
  }

  private start(f: Frame): void {
    load(this.guess, f);
    this.tick = f.tick;
    this.ready = true;
    this.guess.guess = 2;
    // never so far ahead that the next snapshot is out of reach
    const lead = Math.max(1, Math.min(MOST_AGAIN - 15, this.pace.lead || 1));
    for (let n = 0; n < lead; n++) this.forward(this.seats.map(() => 0));
    this.guess.guess = 1;
    this.show.events = [];
  }

  /** My buttons of step `tick`, and whatever everybody else held when the host last spoke. */
  private inputs(tick: number): Inputs {
    const all = [0, 1, 2, 3].map((i) => (this.newest?.heroes[i] ? this.guess.heroes[i]!.held : 0));
    const mine = this.pressed.get(tick);
    this.seats.forEach((seat, n) => (all[seat] = mine?.[n] ?? 0));
    return all as unknown as Inputs;
  }

  private forward(hands: readonly number[]): void {
    this.tick++;
    this.pressed.set(this.tick, [...hands]);
    this.pressed.delete(this.tick - MOST_AGAIN * 2);
    this.guess.step(this.inputs(this.tick));
    for (const e of this.guess.events) {
      if (!this.seats.includes(e.who) || !atOnce(e)) continue;
      this.show.events.push(e);
      this.done.push({ type: e.type, tick: this.tick, who: e.who });
    }
  }

  /** Back to what the host said, and from there to now once more. */
  private again(): void {
    const w = this.guess;
    const f = this.newest!;
    const was = this.seats.map((i) => ({ ...w.heroes[i]! }));
    const foes = new Map(w.foes.map((o) => [o.id, { x: o.x, y: o.y }]));
    const { part } = w.run;
    const steps = this.tick - f.tick;
    if (steps < 0 || steps > MOST_AGAIN) {
      // lost in time: start over from here
      this.ready = false;
      this.start(f);
    } else {
      load(w, f);
      w.guess = 2;
      w.gas.still = true;
      for (let t = f.tick + 1; t <= this.tick; t++) w.step(this.inputs(t));
      w.gas.still = false;
      w.guess = 1;
    }
    this.seats.forEach((seat, n) => {
      const h = w.heroes[seat]!;
      const [x, y] = [was[n]!.x - h.x, was[n]!.y - h.y];
      const far = Math.hypot(x, y);
      if (n === 0) this.fix = far;
      if (far > 48) {
        // a fresh start at a checkpoint, or a whole bowl after a fall: the game put him there, and alone it looks the same
        const bowl = this.events.some(
          (e) => e.type === 'bowl' && e.n < 0 && e.who === seat && e.tick <= f.tick && e.tick > f.tick - 2 * EVERY,
        );
        const fresh = bowl || (!h.hitBy && !!was[n]!.hitBy) || h.hp > was[n]!.hp + BOWL;
        const now = fresh || w.run.part !== part || (h.act === ACT.down) !== (was[n]!.act === ACT.down) || h.act === ACT.getUp;
        if (now) this.told++;
        else this.bigFixes++;
        this.onBig?.({ seat, x, y, was: was[n]!, now: h, steps, from: f, tick: this.tick });
      }
      this.heroes.move(seat, x, y);
    });
    for (const o of w.foes) {
      const old = foes.get(o.id);
      if (old) this.foes.move(o.id, old.x - o.x, old.y - o.y);
    }
  }

  private say(people: number): void {
    const out = new Writer();
    out.u8(FAST.input);
    out.num(this.newest ? this.newest.tick + 1 : 0);
    out.num(this.heard);
    out.num(this.tick);
    for (let s = 0; s < people; s++) for (let back = 0; back < REPEATS; back++) out.u16(this.pressed.get(this.tick - back)?.[s] ?? 0);
    this.line.fast(out.done());
  }

  /** What the picture shows now, and what the host said about the step it shows. */
  private look(): void {
    const { show, guess } = this;
    const heroes = guess.heroes.map((h, i) => (this.seats.includes(i) ? this.heroes.at(i, h) : this.friends.hero(i, h)));
    Object.assign(show, {
      heroes,
      foes: guess.foes.map((f) => this.foes.at(f.id, f.mode === MODE.dying && !this.fell(f.id) ? { ...f, mode: MODE.stunned } : f)),
      pickups: guess.pickups.filter((p) => this.known(PICKUPS, p.id)),
      shots: [...guess.shots.filter((s) => this.seats.includes(s.owner)), ...this.friends.shots<Shot>(this.seats)],
    });
    const due = this.events.filter((e) => e.tick <= this.friends.at);
    this.events = this.events.filter((e) => e.tick > this.friends.at);
    for (const e of due) if (!this.already(e)) show.events.push(e);
    this.done = this.done.filter((d) => d.tick > this.friends.at - SAME * 2);
  }

  /** Whether the host has said that it is there. */
  private known(list: number, id: number): Row | undefined {
    return this.newest?.lists[list]?.find((r) => r[0] === id);
  }
  /** Whether the host has said that it is over for him. */
  private fell(id: number): boolean {
    const row = this.known(FOES, id);
    return !row || row[MODE_AT] === MODE.dying;
  }

  private already(e: TickEvent & SimEvent): boolean {
    if (!this.seats.includes(e.who) || !atOnce(e)) return false;
    const i = this.done.findIndex((d) => d.type === e.type && d.who === e.who && Math.abs(d.tick - e.tick) <= SAME);
    if (i < 0) return false;
    this.done.splice(i, 1);
    return true;
  }
}
