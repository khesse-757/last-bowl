import { ROOMS } from '../sim/rooms';
import { BadMessage, Reader, Writer } from './bytes';
import { ahead, type Frame } from './frame';
import { HEROES, LIST_TABLES, RUN, type Row, type Table } from './shape';

/** One packet on any network, with room for the few bytes around it. */
export const MOST_BYTES = 1080;
/** Nobody has more of anything than this. Somebody who says so made it up. */
const MOST_ROWS = 250;
/** What matters most when a packet is full: first the ground under your feet, last what lies around. */
const FIRST = ['zones', 'foes', 'missiles', 'shots', 'pickups'].map((name) => LIST_TABLES.findIndex((l) => l.name === name));
const zeros = (t: Table): Row => t.map(() => 0);
const isRoom = (n: number): boolean => Number.isInteger(n) && n >= 0 && n < ROOMS.length;

/** Which numbers changed, in groups of eight, and by how much. */
function writeRow(out: Writer, t: Table, was: Row, now: Row): void {
  const masks: number[] = [];
  t.forEach((_, i) => {
    if (now[i] !== was[i]) masks[i >> 3] = (masks[i >> 3] ?? 0) | (1 << (i & 7));
  });
  let groups = 0;
  for (let g = 0; g < masks.length; g++) if (masks[g]) groups |= 1 << g;
  out.num(groups);
  for (const m of masks) if (m) out.u8(m);
  t.forEach((f, i) => {
    if (now[i] === was[i]) return;
    if (f.raw) out.f32(now[i] as number);
    else out.int((now[i] as number) - (was[i] as number));
  });
}

function readRow(from: Reader, t: Table, was: Row): Row {
  const groups = from.num();
  if (groups >>> Math.ceil(t.length / 8)) throw new BadMessage('no such group');
  const masks = Array.from({ length: Math.ceil(t.length / 8) }, (_, g) => ((groups >> g) & 1 ? from.u8() : 0));
  return t.map((f, i) => {
    if (!(((masks[i >> 3] as number) >> (i & 7)) & 1)) return was[i] as number;
    return f.raw ? from.f32() : ((was[i] as number) + from.int()) | 0;
  });
}

const same = (a: Row, b: Row): boolean => a.every((v, i) => v === b[i]);
const rowBytes = (t: Table, was: Row, now: Row): Uint8Array => {
  const out = new Writer();
  writeRow(out, t, was, now);
  return out.done();
};

export interface Packed {
  bytes: Uint8Array;
  /** What the other side will see after this one. Not always everything: what did not fit comes with the next. */
  sees: Frame;
  /** How many changes had to wait. */
  waits: number;
}

/** Everything that is not what the other side expects, and never more than one packet. `base` is a frame it has for sure. */
export function packFrame(now: Frame, base: Frame | null, most = MOST_BYTES): Packed {
  const guess = base && ahead(base, now.tick);
  const head = new Writer();
  head.num(now.tick);
  head.num(base ? now.tick - base.tick : 0);
  head.u32(now.rng);
  writeRow(head, RUN, guess?.run ?? zeros(RUN), now.run);
  head.u8(now.heroes.reduce((n, h, i) => (h ? n | (1 << i) : n), 0));
  now.heroes.forEach((h, i) => h && writeRow(head, HEROES, guess?.heroes[i] ?? zeros(HEROES), h));

  // new things first, then whatever changed. What does not fit stays as the other side expects it
  let left = most - head.at;
  let waits = 0;
  const plans = now.lists.map((rows, k) => {
    const { table } = LIST_TABLES[k]!;
    const old = guess?.lists[k] ?? [];
    left -= 2 + Math.ceil(old.length / 4);
    const here = new Map(rows.map((r) => [r[0], r]));
    const had = new Set(old.map((r) => r[0]));
    return {
      old: old.map((was) => ({ was, now: here.get(was[0] as number), bytes: null as Uint8Array | null })),
      fresh: rows.filter((r) => !had.has(r[0])).map((row) => ({ row, bytes: rowBytes(table, zeros(table), row) })),
      table,
    };
  });
  const fits = (bytes: Uint8Array): boolean => {
    if (bytes.length > left) return !++waits;
    left -= bytes.length;
    return true;
  };
  const fresh: { row: Row; bytes: Uint8Array }[][] = plans.map(() => []);
  for (const k of FIRST) fresh[k] = plans[k]!.fresh.filter((f) => fits(f.bytes));
  for (const k of FIRST) {
    const p = plans[k]!;
    for (const o of p.old) {
      if (!o.now || same(o.was, o.now)) continue;
      const bytes = rowBytes(p.table, o.was, o.now);
      if (fits(bytes)) o.bytes = bytes;
    }
  }

  const sees: Frame = { tick: now.tick, rng: now.rng, run: now.run, heroes: now.heroes, lists: [] };
  plans.forEach((p, k) => {
    // two bits for everything the other side has: gone, as expected, or changed
    for (let i = 0; i < p.old.length; i += 4) {
      let four = 0;
      for (let j = 0; j < 4; j++) {
        const o = p.old[i + j];
        if (o) four |= (!o.now ? 0 : o.bytes ? 2 : 1) << (j * 2);
      }
      head.u8(four);
    }
    for (const o of p.old) if (o.bytes) head.add(o.bytes);
    const more = fresh[k]!;
    head.num(more.length);
    for (const f of more) head.add(f.bytes);
    sees.lists.push([...p.old.flatMap((o) => (!o.now ? [] : [o.bytes ? o.now : o.was])), ...more.map((f) => f.row)]);
  });
  return { bytes: head.done(), sees, waits };
}

/** `find` looks up a frame this side has confirmed. Null when it is gone: then wait for a full one. */
export function readFrame(from: Reader, find: (tick: number) => Frame | undefined): Frame | null {
  const tick = from.num();
  const back = from.num();
  const base = back ? find(tick - back) : undefined;
  if (back && !base) return null;
  const guess = base && ahead(base, tick);
  const rng = from.u32();
  const run = readRow(from, RUN, guess?.run ?? zeros(RUN));
  if (!isRoom(run[RUN.findIndex((f) => f.key === 'room')] as number)) throw new BadMessage('no such room');
  const on = from.u8();
  const heroes = [0, 1, 2, 3].map((i) => ((on >> i) & 1 ? readRow(from, HEROES, guess?.heroes[i] ?? zeros(HEROES)) : null));
  const lists = LIST_TABLES.map(({ table }, k) => {
    const old = guess?.lists[k] ?? [];
    const marks: number[] = [];
    for (let i = 0; i < old.length; i += 4) {
      const four = from.u8();
      for (let j = 0; j < 4; j++) marks.push((four >> (j * 2)) & 3);
    }
    const rows = old.flatMap((was, i) => (!marks[i] ? [] : [marks[i] === 2 ? readRow(from, table, was) : was]));
    const more = from.num();
    if (more > MOST_ROWS) throw new BadMessage('too many');
    for (let i = 0; i < more; i++) rows.push(readRow(from, table, zeros(table)));
    return rows;
  });
  return { tick, rng, run, heroes, lists };
}
