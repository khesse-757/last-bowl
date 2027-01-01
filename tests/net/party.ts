import { Bot } from '../../src/bot/bot';
import { startScene } from '../../src/sim/scenes';
import { APART, tryAgain } from '../../src/sim/bowls';
import { PHASE } from '../../src/sim/state';
import { defaultTuning } from '../../src/sim/tuning';
import { World } from '../../src/sim/world';
import { FakeNet } from '../../src/net/fakeNet';
import { frameOf, type Frame } from '../../src/net/frame';
import { Guest } from '../../src/net/guest';
import { Host, type Far } from '../../src/net/host';
import type { Weather } from '../../src/net/line';

/** Four people in four houses, without any house: for the tests and for `tools/party.mjs`. */
export class Party {
  readonly net: FakeNet;
  readonly host: Host;
  readonly guests: { guest: Guest; far: Far; bots: Bot[]; wrong: number; seen: number }[] = [];
  private readonly here: { seat: number; bot: Bot }[];
  private readonly frames = new Map<number, string>();
  bad = 0;

  constructor(seed: number, room: number, part: number, weather: Weather, groups: readonly (readonly number[])[] = [[0], [1], [2], [3]]) {
    this.net = new FakeNet(seed, weather);
    const w = new World(seed, room, [0, 1, 2, 3], defaultTuning());
    w.run.spice = 1;
    w.run.robots = APART;
    if (part) startScene(w, part);
    this.host = new Host(w);
    this.here = groups[0]!.map((seat) => ({ seat, bot: new Bot(seat, seed + seat) }));
    for (const seats of groups.slice(1)) {
      const [a, b] = this.net.line();
      const far = this.host.add(a, seats);
      const guest = new Guest(b, seats, defaultTuning(), room);
      const g = { guest, far, bots: seats.map((s) => new Bot(s, seed + s)), wrong: 0, seen: 0 };
      a.onFast = (bytes) => this.careful(() => far.hear(bytes, this.host.world.run.tick));
      b.onFast = (bytes) =>
        this.careful(() => {
          guest.hear(bytes);
          const f = guest.last;
          if (!f || f.tick === g.seen) return;
          g.seen = f.tick;
          if (this.frames.has(f.tick) && this.frames.get(f.tick) !== key(f)) g.wrong++;
        });
      this.guests.push(g);
    }
  }

  private careful(run: () => void): void {
    try {
      run();
    } catch {
      this.bad++;
    }
  }

  step(): void {
    const w = this.host.world;
    const here = [0, 0, 0, 0];
    for (const { seat, bot } of this.here) here[seat] = bot.think(w);
    w.step(this.host.inputs(here));
    if (w.run.phase === PHASE.over) tryAgain(w);
    if (w.run.tick % 3 === 0) this.frames.set(w.run.tick, key(frameOf(w)));
    if (this.frames.size > 200) this.frames.delete(this.frames.keys().next().value!);
    this.host.tell();
    for (const g of this.guests) g.guest.step(g.guest.ready ? g.bots.map((b) => b.think(g.guest.show)) : g.bots.map(() => 0));
    this.net.pass(1000 / 60);
  }
}
/** A frame as one text, whatever order its things are in. */
const key = (f: Frame): string =>
  JSON.stringify([f.tick, f.rng, f.run, f.heroes, f.lists.map((l) => [...l].sort((a, b) => a[0]! - b[0]!))]);
