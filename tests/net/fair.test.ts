import { expect, it } from 'vitest';
import { ROUGH } from '../../src/net/line';
import { isBoss } from '../../src/sim/combat';
import { LONGER } from '../../src/sim/fair';
import { MODE, ZONE } from '../../src/sim/state';
import type { World } from '../../src/sim/world';
import { Party } from './party';

/** Everything that says "watch out" right now: enemies that lift an arm, and the marks of beams, slams and claps. */
const warnings = (w: World): string[] => [
  ...w.foes.filter((f) => isBoss(f) && (f.mode === MODE.warn || f.mode === MODE.warnSlam)).map((f) => `foe ${f.id}`),
  ...w.zones.filter((z) => z.kind === ZONE.beam || z.kind === ZONE.clap || z.kind === ZONE.sky).map((z) => `zone ${z.id}`),
];

const PLACES: [string, number, number][] = [['washer', 4, 1], ['coo', 6, 4], ['hog', 7, 2], ['champ', 8, 2], ['siege', 10, 8], ['ascent', 10, 10], ['inside', 10, 14], ['stand', 10, 16]]; // prettier-ignore

/** Counted in steps of his own time, because that is when his buttons count. */
it.each(PLACES)('%s: a warning is as long for somebody 150 ms away as it is for the host', (place, room, part) => {
  const real: Set<string>[] = [];
  const shown: Set<string>[] = [];
  const short: string[] = [];
  let count = 0;
  // he takes his time before he shows up
  const steps = (place === 'hog' ? 65 : 30) * 60;
  for (const seed of [12, 13]) {
    const p = new Party(seed, room, part, ROUGH);
    const { guest } = p.guests[0]!;
    real.length = shown.length = 0;
    for (let n = 0; n < steps; n++) {
      p.step();
      real[p.host.world.run.tick] = new Set(warnings(p.host.world));
      if (guest.ready) shown[guest.show.run.tick] = new Set(warnings(guest.show));
    }
    // every warning from its first step to its last one
    const open = new Map<string, { long: number; seen: number }>();
    for (let t = 300; t < steps - 60; t++) {
      for (const key of real[t] ?? []) {
        const o = open.get(key) ?? { long: 0, seen: 0 };
        open.set(key, o);
        o.long++;
        if (shown[t]?.has(key)) o.seen++;
      }
      for (const [key, o] of open)
        if (!real[t]?.has(key)) {
          open.delete(key);
          // one that somebody broke off early is no warning
          if (o.long < LONGER * 2) continue;
          count++;
          if (o.seen < o.long - LONGER) short.push(`${key}: ${o.seen} of ${o.long}`);
        }
    }
  }
  if (process.env.WHY) console.warn(place, count, 'warnings of bosses, too short:', short.join(', ') || 'none');
  expect(count).toBeGreaterThan(0);
  expect(short).toEqual([]);
});
