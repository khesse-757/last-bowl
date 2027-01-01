import { HERO_SCHEMA, LISTS, RUN_SCHEMA, type Kind } from '../sim/snapshot';

/** How one number travels: as a whole number of `per` parts, or as it is. */
export interface Field {
  key: string;
  per: number;
  /** Exactly as it is, four bytes. For numbers that mean something else in every scene. */
  raw: boolean;
  /** What it does by itself until the next snapshot: counts up to `most`, counts down to 0, or follows its speed. */
  goes: 'up' | 'down' | 'stays' | 'moves';
  most: number;
  /** For `moves`: where its speed is in the row. */
  by: number;
}
export type Table = readonly Field[];

/** Eighths of a pixel. Speeds are four times finer, because they add up over a third of a second. */
const PLACE = 8;
const FINER = 4;
/** Heroes and what they stand on: a step that is done again must not miss a platform by a hair. */
const EXACT = 128;
const UP = 't boostT landT riseT airT turnT stopT freshT partT tick'.split(' ');
const DOWN = 'safe comboT shootT coughT shieldT grabT hurtT drop reloadT godT jumpBuf smashBuf shootBuf supportBuf specialBuf stun freeze flash burn mark poise'.split(' '); // prettier-ignore
const MOST: Partial<Record<Kind, number>> = { u8: 255, u16: 65535, u32: 2 ** 31 };
const SHORT = ['boostT', 'landT', 'riseT', 'airT', 'turnT', 'stopT', 'freshT'];

function table(schema: object, place = PLACE, raw: readonly string[] = []): Table {
  const kinds = Object.entries(schema as Record<string, Kind>);
  const keys = kinds.map(([k]) => k);
  return kinds.map(([key, kind]) => {
    const by = key === 'x' ? keys.indexOf('vx') : key === 'y' ? keys.indexOf('vy') : -1;
    const fine = key === 'vx' || key === 'vy' || key === 'speed';
    return {
      key,
      per: kind !== 'f32' ? 1 : fine ? place * FINER : place,
      raw: raw.includes(key),
      goes: by >= 0 ? 'moves' : UP.includes(key) ? 'up' : DOWN.includes(key) ? 'down' : 'stays',
      most: SHORT.includes(key) ? 255 : key === 't' ? 250 : (MOST[kind] ?? 2 ** 31),
      by,
    };
  });
}

export const RUN = table(RUN_SCHEMA, PLACE, ['a', 'b', 'c', 'd', 'spawnT']);
export const HEROES = table(HERO_SCHEMA, EXACT);
export const LIST_TABLES = LISTS.map(([name, schema]) => ({ name, table: table(schema, name === 'zones' ? EXACT : PLACE) }));

/** One thing as whole numbers, in the order of its table. */
export type Row = number[];

const near = (v: number): number => (Number.isFinite(v) ? Math.max(-(2 ** 30), Math.min(2 ** 30, Math.round(v))) | 0 : 0);

export const toRow = (t: Table, o: object): Row =>
  t.map((f) => {
    const v = (o as Record<string, number>)[f.key] as number;
    if (f.raw) return Math.fround(v) + 0;
    const n = near(v * f.per);
    // a little bit of health is still health
    return f.key === 'hp' && v > 0 ? Math.max(1, n) : n;
  });

export function fromRow<T extends object>(t: Table, row: Row, into: T): T {
  t.forEach((f, i) => ((into as Record<string, number>)[f.key] = f.raw ? (row[i] as number) : (row[i] as number) / f.per));
  return into;
}

/** What a row looks like `steps` later if nothing happens to it. Both sides do the same sum, so only surprises are sent. */
export const later = (t: Table, row: Row, steps: number): Row =>
  t.map((f, i) => {
    const v = row[i] as number;
    if (f.goes === 'up') return v >= f.most ? v : Math.min(f.most, v + steps);
    if (f.goes === 'down') return Math.max(0, v - steps);
    if (f.goes === 'moves') return v + Math.round(((row[f.by] as number) * steps) / FINER);
    return v;
  });
