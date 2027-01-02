import { describe, expect, it } from 'vitest';
import { ROUGH, CALM } from '../../src/net/line';
import { Rng } from '../../src/sim/rng';
import { Party } from './party';
import { FIRST_SCENE, FRESH, RUSH, STORM } from '../../src/sim/scenes/rooms';

/** `tools/party.mjs` plays five minutes in every place. These are short, and they run before every commit. */

const PLACES: [string, number, number][] = [
  ['street', 2, 0], ['climb', 5, 0], ['truck', 7, 0], ['machines', 8, 0],
  ['sock storm', FIRST_SCENE + STORM - 1, 0], ['clear the air', FIRST_SCENE + FRESH - 1, 0], ['rooftop rush', FIRST_SCENE + RUSH - 1, 0],
  ['siege', 10, 8], ['ascent', 10, 10], ['inside', 10, 14], ['stand', 10, 16],
]; // prettier-ignore

it.each(PLACES)('%s with four, 150 ms late, 5 percent lost: everybody sees what the host sees', (_, room, part) => {
  const p = new Party(31, room, part, ROUGH);
  const seconds = 25;
  for (let n = 0; n < seconds * 60; n++) p.step();
  expect(p.bad).toBe(0);
  for (const { guest, far, wrong } of p.guests) {
    expect(guest.ready).toBe(true);
    expect(guest.biggest).toBeLessThanOrEqual(1100);
    // the only ones that differ are those where something had to wait for the next one
    expect(wrong).toBeLessThanOrEqual(far.waited);
    expect(guest.bigFixes).toBeLessThanOrEqual(3);
    expect(guest.show.run.part).toBe(p.host.world.run.part);
    for (const h of guest.show.heroes) expect(Number.isFinite(h.x + h.y)).toBe(true);
  }
});

it('a good network is as good as no network', () => {
  const p = new Party(4, 2, 0, CALM);
  for (let n = 0; n < 1200; n++) p.step();
  for (const { guest } of p.guests) expect(guest.bigFixes).toBe(0);
});

it('a dead second: everybody goes on, and afterwards it is the same game again', () => {
  const p = new Party(8, 2, 0, ROUGH);
  for (let n = 0; n < 600; n++) p.step();
  p.net.deadUntil = p.net.now + 1000;
  for (let n = 0; n < 62; n++) p.step();
  const fixes = p.guests.map((g) => g.guest.bigFixes);
  for (let n = 0; n < 300; n++) p.step();
  p.guests.forEach(({ guest }, i) => {
    expect(guest.quiet).toBeLessThan(20);
    expect(p.host.world.run.tick - guest.last!.tick).toBeLessThan(25);
    expect(guest.bigFixes - fixes[i]!).toBeLessThanOrEqual(3);
  });
});

it('two people on one device play two heroes', () => {
  const p = new Party(3, 2, 0, ROUGH, [[0], [1, 2], [3]]);
  const from = p.host.world.heroes.map((h) => h.x);
  for (let n = 0; n < 900; n++) p.step();
  expect(p.guests[0]!.guest.show.screen).toBe(0b110);
  p.host.world.heroes.forEach((h, i) => expect(h.x).not.toBe(from[i]));
});

describe('events', () => {
  it('come once, in order, and nobody misses one', () => {
    const p = new Party(6, 2, 0, { ...ROUGH, loss: 0.25 });
    const said: string[] = [];
    const heard: string[] = [];
    const { guest } = p.guests[0]!;
    for (let n = 0; n < 1500; n++) {
      p.step();
      // what nobody guesses, so it can only come from the host
      const words = (list: typeof guest.show.events) =>
        list.filter((e) => e.type === 'kill').map((e) => `${e.who} ${e.n} ${Math.round(e.x)}`);
      if (n < 1300) said.push(...words(p.host.world.events));
      heard.push(...words(guest.show.events));
    }
    expect(said.length).toBeGreaterThan(5);
    expect(heard.slice(0, said.length)).toEqual(said);
  });
});

it('made up messages break nothing, on neither side', () => {
  const p = new Party(9, 2, 0, CALM);
  const rng = new Rng(77);
  for (let n = 0; n < 900; n++) {
    p.step();
    if (n < 100) continue;
    const g = p.guests[n % 3]!;
    const junk = Uint8Array.from({ length: rng.int(0, 90) }, (_, i) => (i ? rng.int(0, 255) : rng.int(0, 4)));
    const sides = [() => g.far.hear(junk, p.host.world.run.tick), () => g.guest.hear(junk)];
    try {
      sides[n % 2]!();
    } catch {
      // whoever listens throws it away
    }
    for (const h of p.host.world.heroes) expect(Number.isFinite(h.x + h.y + h.hp)).toBe(true);
  }
  expect(p.host.world.run.tick).toBe(900);
});
