import { expect, it } from 'vitest';
import { Bot } from '../../src/bot/bot';
import { Reader } from '../../src/net/bytes';
import { MOST_BYTES, packFrame, readFrame } from '../../src/net/delta';
import { frameOf, load, type Frame } from '../../src/net/frame';
import type { Inputs } from '../../src/sim/input';
import { startScene } from '../../src/sim/scenes';
import { world } from '../helpers';
import { FIRST_SCENE, FRESH, RUSH, STORM } from '../../src/sim/scenes/rooms';

/** The places that used to need the most bytes, and all of Blue Moon. */

const PLACES: [string, number, number][] = [
  ['street', 2, 0], ['shop', 4, 0], ['climb', 5, 0], ['roofs', 6, 0], ['truck', 7, 0], ['machines', 8, 0],
  ['sock storm', FIRST_SCENE + STORM - 1, 0], ['clear the air', FIRST_SCENE + FRESH - 1, 0], ['rooftop rush', FIRST_SCENE + RUSH - 1, 0],
  ['siege', 10, 8], ['ascent', 10, 10], ['inside', 10, 14], ['stand', 10, 16],
]; // prettier-ignore

/** Nobody cares about the order of things in a list. */
const key = (f: Frame): Frame => ({ ...f, lists: f.lists.map((l) => [...l].sort((a, b) => a[0]! - b[0]!)) });

it.each(PLACES)('%s: every snapshot fits into one packet, and the other side ends up with the same', (_, room, part) => {
  const w = world(room, [0, 1, 2, 3], 5);
  w.run.robots = 15;
  if (part) startScene(w, part);
  const bots = [0, 1, 2, 3].map((i) => new Bot(i, 9 + i));
  const sent = new Map<number, Frame>();
  const got = new Map<number, Frame>();
  const sizes: number[] = [];
  let waits = 0;
  for (let n = 0; n < 5400; n++) {
    w.step(bots.map((b) => b.think(w)) as unknown as Inputs);
    if (n % 3) continue;
    // a third of a second until the other side has confirmed one, and a full one every five seconds
    const base = n % 300 ? (sent.get(w.run.tick - 21) ?? null) : null;
    const p = packFrame(frameOf(w), base);
    sent.set(w.run.tick, p.sees);
    sizes.push(p.bytes.length);
    waits += p.waits ? 1 : 0;
    const f = readFrame(new Reader(p.bytes), (t) => got.get(t))!;
    got.set(f.tick, f);
    if (n % 60 === 0) expect(key(f)).toEqual(key(p.sees));
    if (!p.waits && n % 60 === 0) expect(key(f)).toEqual(key(frameOf(w)));
  }
  const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
  if (process.env.SIZES) process.stderr.write(`${_}: mean ${mean.toFixed(0)}, most ${Math.max(...sizes)}, over the edge ${waits}\n`);
  expect(Math.max(...sizes)).toBeLessThanOrEqual(MOST_BYTES);
  const other = world(room, [0, 1, 2, 3], 1);
  const last = [...got.values()].pop()!;
  load(other, last);
  expect(frameOf(other)).toEqual(last);
});
