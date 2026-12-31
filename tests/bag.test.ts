import { describe, expect, it } from 'vitest';
import { FOE } from '../src/sim/state';
import { AT_ONCE, clearOut, PARTNERS, picked, setAtOnce, toggle } from '../src/sim/training';
import { World } from '../src/sim/world';
import { hold, KITCHEN, world } from './helpers';

const bags = (w: World): number => w.foes.filter((f) => f.kind === FOE.dummy).length;
const partners = (w: World) => w.foes.filter((f) => f.kind !== FOE.dummy);
/** Safe and sound, and whoever is in the room goes down again and again. Returns everybody who came, and from where. */
const stream = (w: World, rounds: number) => {
  const came: { kind: number; side: number }[] = [];
  w.safeMode = true;
  const known = new Set<number>();
  for (let t = 0; t < rounds * 90; t++) {
    hold(w, 0, 1);
    for (const f of partners(w))
      if (!known.has(f.id)) {
        known.add(f.id);
        came.push({ kind: f.kind, side: Math.sign(f.x - w.heroes[0]!.x) });
      }
    if (t % 90 === 80) w.foes = w.foes.filter((f) => f.kind === FOE.dummy);
  }
  return came;
};

describe('the Back Room', () => {
  it('keeps one punching bag, whoever comes and goes', () => {
    const w = world(KITCHEN);
    expect(bags(w)).toBe(1);
    for (const kind of PARTNERS) toggle(w, kind);
    hold(w, 0, 200);
    expect(bags(w)).toBe(1);
    clearOut(w);
    expect(w.foes.map((f) => f.kind)).toEqual([FOE.dummy]);
  });

  it.each(PARTNERS)('enemy %i keeps coming, from both sides, until he is switched off', (kind) => {
    const w = world(KITCHEN);
    w.heroes[0]!.x = 450;
    toggle(w, kind);
    const came = stream(w, 6);
    expect(came.length).toBeGreaterThanOrEqual(5);
    expect(new Set(came.map((c) => c.kind))).toEqual(new Set([kind]));
    expect(new Set(came.map((c) => c.side)).size).toBe(2);
    toggle(w, kind);
    expect(partners(w)).toHaveLength(0);
    expect(stream(w, 4)).toHaveLength(0);
  });

  it.each(AT_ONCE)('%i at a time, and never more', (count) => {
    const w = world(KITCHEN);
    w.safeMode = true;
    toggle(w, FOE.sock);
    setAtOnce(w, count);
    let most = 0;
    for (let t = 0; t < 400; t++) {
      hold(w, 0, 1);
      most = Math.max(most, partners(w).length);
    }
    expect(most).toBe(count);
    setAtOnce(w, 1);
    expect(partners(w)).toHaveLength(1);
  });

  it('mixes the ones you pick, and Clear ends all of it', () => {
    const w = world(KITCHEN);
    w.heroes[0]!.x = 450;
    for (const kind of [FOE.sock, FOE.rat, FOE.flies]) toggle(w, kind);
    setAtOnce(w, 2);
    expect(new Set(stream(w, 6).map((c) => c.kind))).toEqual(new Set([FOE.sock, FOE.rat, FOE.flies]));
    clearOut(w);
    expect(PARTNERS.some((k) => picked(w, k))).toBe(false);
    expect(stream(w, 4)).toHaveLength(0);
  });

  it('never lets two bosses in at once', () => {
    const w = world(KITCHEN);
    w.safeMode = true;
    for (const kind of [FOE.washer, FOE.crop, FOE.cheese]) toggle(w, kind);
    setAtOnce(w, 3);
    hold(w, 0, 500);
    expect(partners(w)).toHaveLength(1);
  });
});
