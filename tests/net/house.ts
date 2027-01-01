import { defaultTuning } from '../../src/sim/tuning';
import { World } from '../../src/sim/world';
import { FakeNet } from '../../src/net/fakeNet';
import { GuestRoom } from '../../src/net/guestRoom';
import { HostRoom } from '../../src/net/hostRoom';
import type { Line, Weather } from '../../src/net/line';
import type { RoomState } from '../../src/net/talk';

/** A whole evening without a screen: one host, and whoever rings. Everybody loads in no time. */
export class House {
  readonly net: FakeNet;
  host: HostRoom;
  world: World | null = null;
  readonly log: string[] = [];
  readonly guests: { room: GuestRoom; log: string[]; line: Line; asleep: boolean; holds: number }[] = [];
  hostSleeps = false;

  constructor(weather: Weather, people = 1, seed = 3) {
    this.net = new FakeNet(seed, weather);
    this.host = new HostRoom('hosthost', people, 'v1', this.hooks());
    this.host.tick(0);
  }
  hooks() {
    return {
      changed: () => undefined,
      note: (what: string, hero: number) => this.log.push(`${what} ${hero}`),
      emote: (seat: number) => this.log.push(`emote ${seat}`),
      skipped: () => this.log.push('skipped'),
      go: () => this.start(),
      otherVersion: () => this.log.push('other version'),
      again: () => this.log.push('again'),
      arrives: (seat: number) => this.log.push(`arrives ${seat}`),
    };
  }
  start(room = this.host.state.room): void {
    this.world = new World(5, room, this.host.heroes, defaultTuning());
    this.host.go(room, 'new', this.world);
    this.host.here();
  }
  /** Somebody rings, or rings again. */
  join(id: string, people = 1, version = 'v1', again?: GuestRoom) {
    const [a, b] = this.net.line();
    this.host.accept(a);
    const log: string[] = [];
    const room: GuestRoom =
      again ??
      new GuestRoom(id, people, version, {
        changed: (was: RoomState | null) => {
          const s = room.state!;
          if (s.phase === 'play' && (was?.phase !== 'play' || was.epoch !== s.epoch)) room.say({ t: 'here', epoch: s.epoch });
        },
        note: (what, hero) => log.push(`${what} ${hero}`),
        emote: (seat) => log.push(`emote ${seat}`),
        skipped: () => log.push('skipped'),
        best: (wave) => log.push(`best ${wave}`),
        refused: (why) => log.push(`no ${why}`),
        lost: (bye) => log.push(bye ? 'bye' : 'lost'),
      });
    room.tick(this.net.now);
    room.connect(b);
    const g = { room, log, line: b, asleep: false, holds: 0 };
    this.guests.push(g);
    return g;
  }
  pass(ms: number): void {
    for (let t = 0; t < ms; t += 1000 / 60) {
      if (!this.hostSleeps) {
        this.host.tick(this.net.now);
        const { game } = this.host;
        if (game && this.host.runs) {
          this.world!.step(game.inputs([0, 0, 0, 0]));
          game.tell();
        } else if (game && Math.floor(t / 100) !== Math.floor((t - 17) / 100)) game.still();
      }
      for (const g of this.guests) {
        if (g.asleep) continue;
        g.room.tick(this.net.now);
        if (g.room.runs) g.room.guest?.step(g.room.seats.map(() => g.holds));
        else g.room.guest?.wait();
      }
      this.net.pass(1000 / 60);
    }
  }
  /** Everybody presses Ready, and the chopsticks come down. */
  play(): void {
    this.host.ready(this.host.me, true);
    for (const g of this.guests) g.room.say({ t: 'ready', on: true });
    this.pass(6000);
  }
}
