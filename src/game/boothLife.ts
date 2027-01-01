import { newHero } from '../sim/hero';
import { FLOOR } from '../sim/rooms';
import { FIRST_SCENE } from '../sim/scenes/rooms';
import { ACT, ZONE } from '../sim/state';
import { defaultTuning } from '../sim/tuning';
import { World } from '../sim/world';
import type { SeatState } from '../net/talk';

const TABLE = 250;
const WIDE = 38;
/** How long somebody shows off, in steps, and the longest anybody here holds it in. */
const SHOWS = 70;
const HOLDS = 540;

/** The booth at the shop, before anything went wrong: whoever has joined sits at the table, and dinner can wait. */
export class BoothLife {
  readonly world = new World(5, FIRST_SCENE, [0, 1, 2, 3], defaultTuning());
  private readonly shows = [0, 0, 0, 0];
  private next = HOLDS / 2;

  constructor(
    /** Somebody has landed on his cushion, or something else has happened there. */
    private readonly heard: (what: 'sits' | 'farts', hero: number) => void,
  ) {
    this.world.mine = 15;
    this.world.events = [];
    for (const h of this.world.heroes) h.on = 0;
    for (const z of this.world.zones) if (z.kind === ZONE.table) z.hp = 4;
  }

  /** Who sits where now. Somebody new comes down from above. */
  seat(seats: readonly SeatState[], robots: boolean): void {
    seats.forEach((s, i) => {
      const h = this.world.heroes[i]!;
      const here = !!s.who || robots;
      if (!here) h.on = 0;
      else if (!h.on || h.kind !== s.hero) {
        const falls = !h.on && !!s.who;
        Object.assign(h, newHero(s.hero, this.world.tune), { x: TABLE + (i - 1.5) * WIDE, y: falls ? 20 : FLOOR, grounded: falls ? 0 : 1, face: i < 2 ? 1 : -1, combo: i + 1, act: falls ? ACT.free : ACT.feast, t: 0 }); // prettier-ignore
      }
    });
  }
  /** Showing off, which in this booth means one thing. */
  emote(seat: number): void {
    const h = this.world.heroes[seat];
    if (!h?.on || !h.grounded) return;
    Object.assign(h, { act: ACT.emote, t: 0 });
    this.shows[seat] = SHOWS;
    this.lets(seat);
  }
  private lets(seat: number): void {
    const h = this.world.heroes[seat]!;
    for (let k = 0; k < 7; k++)
      this.world.gas.emit(h.x - h.face * 10, h.y - 12, -h.face * (0.4 + k * 0.1), -0.6 - (k % 3) * 0.2, h.kind, 0.8, seat, 0);
    this.heard('farts', h.kind);
  }

  step(): void {
    const w = this.world;
    w.run.tick++;
    w.events = [];
    w.gas.step(FLOOR);
    for (const z of w.zones) z.t++;
    w.heroes.forEach((h, i) => {
      if (!h.on) return;
      h.t++;
      if (!h.grounded) {
        h.vy += 0.42;
        h.y += h.vy;
        if (h.y < FLOOR) return;
        Object.assign(h, { y: FLOOR, vy: 0, grounded: 1, act: ACT.feast, t: 0 });
        this.heard('sits', h.kind);
      } else if (this.shows[i]! > 0 && !--this.shows[i]!) Object.assign(h, { act: ACT.feast, t: 0 });
    });
    // somebody always does, sooner or later
    if (--this.next > 0) return;
    const here = w.heroes.flatMap((h, i) => (h.on && h.grounded ? [i] : []));
    if (here.length) this.lets(here[Math.floor(w.rng.next() * here.length)]!);
    this.next = HOLDS * (0.6 + w.rng.next());
  }
}
