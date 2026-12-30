import { hitFoe } from './combat';
import { ACT, ZONE, type Hero } from './state';
import { steps } from './tuning';
import type { World } from './world';

const bits = (n: number): number => [1, 2, 4, 8].filter((b) => n & b).length;

export const inLink = (w: World, i: number): boolean => (w.run.linkMask & (1 << i)) > 0;
/** How many signatures are joined to this one, itself included. */
export const linkCount = (w: World, i: number): number => (inLink(w, i) ? Math.max(1, bits(w.run.linkMask)) : 1);
export const bigOneSoon = (w: World): boolean => w.run.bigT > 0;

/** A signature within two seconds of a friend's joins it. With everybody in, The Big One is on its way. */
export function joinLink(w: World, i: number): void {
  const { run } = w;
  run.linkMask = (run.linkT > 0 || run.bigT > 0 ? run.linkMask : 0) | (1 << i);
  run.linkT = steps(w.tune.sign.linkMs);
  const count = bits(run.linkMask);
  const h = w.heroes[i] as Hero;
  if (count < 2) return;
  w.emit('link', h.x, h.y - 40, i, count);
}

const standing = (w: World): number[] => [0, 1, 2, 3].filter((n) => w.heroes[n]?.on && w.heroes[n]?.act !== ACT.down);

export function stepLinks(w: World): void {
  const { run } = w;
  // asked every step, because the last one outside the link may also go down
  if (run.linkT > 0 && !run.bigT) {
    const up = standing(w);
    if (up.length >= 2 && up.every((n) => inLink(w, n))) run.bigT = steps(w.tune.bigOne.afterMs);
  }
  if (run.linkT > 0) run.linkT--;
  if (run.bigT > 0 && --run.bigT === 0) bigOne(w);
}

/** Everyone who joined and still stands lets go at the same moment. Nobody has ever explained the smell. */
function bigOne(w: World): void {
  const t = w.tune.bigOne;
  const crew = standing(w).filter((i) => inLink(w, i)).map((i) => w.heroes[i] as Hero); // prettier-ignore
  for (const h of crew) {
    const i = w.heroes.indexOf(h);
    Object.assign(h, { act: ACT.free, t: 0, safe: 60, freeze: steps(t.freezeMs), boostT: 0 });
    for (let n = 0; n < 22; n++) {
      const a = (n / 22) * Math.PI * 2;
      const v = 2 + w.rng.next() * 6;
      w.gas.emit(h.x, h.y - 20, Math.cos(a) * v * 1.7, Math.min(1, Math.sin(a) * v * 0.8), h.kind, 1.25, i, 1.5);
    }
    w.fog.punch(h.x, h.y - 40, 420, 1);
  }
  const x = crew.reduce((n, h) => n + h.x, 0) / Math.max(1, crew.length);
  const who = Math.max(0, w.heroes.indexOf(crew[0] as Hero));
  w.emit('bigone', x, (crew[0]?.y ?? 200) - 20, who, t.shake);
  const damage = t.damage + t.perHero * crew.length;
  for (const f of w.foes)
    hitFoe(w, f, {
      damage,
      dir: Math.sign(f.x - x) || 1,
      push: 260,
      lift: 300,
      stunMs: 1200,
      who,
      from: 'signature',
      freezeMs: t.freezeMs,
    });
  w.zones = w.zones.filter((z) => z.kind !== ZONE.scent);
  Object.assign(w.run, { linkMask: 0, linkT: 0 });
}
