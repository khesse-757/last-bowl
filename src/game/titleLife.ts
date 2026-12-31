import { DINNER } from '../render/menuSet';
import { emoteSteps } from '../sim/emotes';
import { ACT, ZONE } from '../sim/state';
import { FLOOR } from '../sim/rooms';
import type { World } from '../sim/world';

/** A breath between two of them, in steps. */
const REST = 50;
/** What happens in front of the shop, over and over: two show off, then dinner, then the other two, then dinner. */
export const SHOW = [0, 3, 'dinner', 1, 2, 'dinner'] as const;
const SEAT = 38;

/** The crew behind the title does not just stand there. Somebody always shows off, or they all eat. */
export class TitleLife {
  private wait: number;
  private turn = 0;
  private homes: number[] | null = null;

  constructor(first = 40) {
    this.wait = first;
  }

  step(w: World): void {
    w.run.tick++;
    w.gas.step(FLOOR);
    for (const h of w.heroes) if (h.act !== ACT.free) h.t++;
    for (const z of w.zones) z.t++;
    const table = w.zones.find((z) => z.kind === ZONE.table);
    // one after the other, and COACH has the last word
    if (table) w.heroes.forEach((h, i) => table.t >= DINNER.farts + i * 7 && table.t < DINNER.farts + i * 7 + 12 && table.t % 3 === 0 && w.gas.emit(h.x - h.face * 10, h.y - 14, -h.face * 0.7, -0.9, i, 0.8, i)); // prettier-ignore
    if (w.heroes.some((h) => h.act !== ACT.free)) return this.settle(w);
    if (--this.wait > 0) return;
    this.wait = REST;
    const next = SHOW[this.turn++ % SHOW.length];
    if (typeof next === 'number') Object.assign(w.heroes[next] ?? {}, { act: ACT.emote, t: 0 });
    else this.dinner(w);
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
      const last = h.act === ACT.feast ? DINNER.ends : emoteSteps(w, h);
      if (h.act === ACT.free || h.t < last) return;
      Object.assign(h, { act: ACT.free, t: 0, face: 1, x: this.homes?.[i] ?? h.x });
    });
    if (w.heroes.some((h) => h.act === ACT.feast)) return;
    w.zones = w.zones.filter((z) => z.kind !== ZONE.table);
    this.homes = null;
  }
}
