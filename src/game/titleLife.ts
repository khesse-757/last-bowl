import { emoteSteps } from '../sim/emotes';
import { ACT, ZONE } from '../sim/state';
import { Rng } from '../sim/rng';
import type { World } from '../sim/world';

/** Between two of them, in steps: thirty to forty seconds. */
const REST = [1800, 2400] as const;
/** One in this many is dinner for everyone. */
const FEAST = 4;
const EATS = 60 * 9;
const SEAT = 38;

/** The crew behind the title does not just stand there. Now and then one of them shows off, and sometimes they all eat. */
export class TitleLife {
  private readonly rng = new Rng(11);
  private wait: number;
  private turn = 0;
  private homes: number[] | null = null;

  /** The first one comes sooner, so somebody who looks at the title sees that it is alive. */
  constructor(first = 420) {
    this.wait = first;
  }

  step(w: World): void {
    w.run.tick++;
    for (const h of w.heroes) if (h.act !== ACT.free) h.t++;
    for (const z of w.zones) z.t++;
    const busy = w.heroes.some((h) => h.act !== ACT.free);
    if (busy) return this.settle(w);
    if (--this.wait > 0) return;
    this.wait = this.rng.int(...REST);
    this.turn++;
    if (this.turn % FEAST === 0) this.dinner(w);
    else Object.assign(w.heroes[this.rng.int(0, 3)] ?? {}, { act: ACT.emote, t: 0 });
  }

  private dinner(w: World): void {
    this.homes = w.heroes.map((h) => h.x);
    const x = this.homes.reduce((a, b) => a + b, 0) / this.homes.length;
    const y = w.heroes[0]?.y ?? 0;
    w.zones.push({ id: w.id(), kind: ZONE.table, owner: 255, x, y, w: 0, h: 0, t: 0, life: 1e7, hp: 4 });
    w.heroes.forEach((h, i) => Object.assign(h, { act: ACT.feast, t: 0, x: x + (i - 1.5) * SEAT, face: i < 2 ? 1 : -1 }));
  }

  private settle(w: World): void {
    w.heroes.forEach((h, i) => {
      const last = h.act === ACT.feast ? EATS : emoteSteps(w, h);
      if (h.act === ACT.free || h.t < last) return;
      Object.assign(h, { act: ACT.free, t: 0, face: 1, x: this.homes?.[i] ?? h.x });
    });
    if (w.heroes.some((h) => h.act === ACT.feast)) return;
    w.zones = w.zones.filter((z) => z.kind !== ZONE.table);
    this.homes = null;
  }
}
