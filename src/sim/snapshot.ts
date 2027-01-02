import type { Puff } from './gas';
import type { Foe, Hero, Missile, Pickup, Run, Shot, Zone } from './state';
import type { World } from './world';

export type Kind = 'f32' | 'u8' | 'i8' | 'u16' | 'u32';
type Schema<T> = { readonly [K in keyof T]-?: Kind };
type Row = Record<string, number>;

export const HERO_SCHEMA: Schema<Hero> = {
  on: 'u8', kind: 'u8', act: 'u8', t: 'u16', x: 'f32', y: 'f32', vx: 'f32', vy: 'f32', face: 'i8', grounded: 'u8', drop: 'u8',
  hp: 'f32', gas: 'f32', held: 'u16', ledge: 'u8', jumpBuf: 'u8', smashBuf: 'u8', shootBuf: 'u8', freshT: 'u8', runT: 'u8', supportBuf: 'u8', special: 'f32', specialBuf: 'u8', canCut: 'u8', freeze: 'u8',
  safe: 'u8', combo: 'u8', comboT: 'u8', shootT: 'u8', charge: 'u8', beat: 'u8', ride: 'u16', aimX: 'i8', aimY: 'i8', boostT: 'u8', landT: 'u8', coughT: 'u8', crouch: 'u8', riseT: 'u8',
  airUsed: 'u8', airT: 'u8', airMove: 'u8', dashX: 'i8', dashY: 'i8', grabT: 'u8', ledgeY: 'f32', turnT: 'u8', stopT: 'u8',
  passiveT: 'u16', shieldT: 'u16', revive: 'u16', helped: 'u8', homeX: 'f32', homeY: 'f32', hitBy: 'u8', chili: 'u8', egg: 'u8', eggReady: 'u8', eggT: 'f32', garlic: 'u8', hurtT: 'u8',
  ammo: 'u8', reloadT: 'u8', heat: 'u8', fly: 'u8', fuel: 'u8', dives: 'u8', jumpT: 'u8', tapT: 'u8', godT: 'u16',
}; // prettier-ignore
const FOE_SCHEMA: Schema<Foe> = {
  id: 'u16', kind: 'u8', mode: 'u8', t: 'u16', x: 'f32', y: 'f32', vx: 'f32', vy: 'f32', face: 'i8', grounded: 'u8', hp: 'f32', max: 'f32',
  freeze: 'u8', flash: 'u8', stun: 'u16', hits: 'u8', signs: 'u8', burn: 'u16', burnBy: 'u8', mark: 'u16', cling: 'u8', gasT: 'u8', rest: 'f32', speed: 'f32',
  bounces: 'i8', tag: 'u8', press: 'f32', poise: 'u8', shove: 'u8',
}; // prettier-ignore
const SHOT_SCHEMA: Schema<Shot> = {
  id: 'u16', kind: 'u8', owner: 'u8', x: 'f32', y: 'f32', vx: 'f32', vy: 'f32', t: 'u8', roll: 'u8', look: 'u8', low: 'u8', last: 'u16', left: 'u8',
}; // prettier-ignore
const MISSILE_SCHEMA: Schema<Missile> = {
  id: 'u16',
  kind: 'u8',
  from: 'u16',
  x: 'f32',
  y: 'f32',
  vx: 'f32',
  vy: 'f32',
  t: 'u8',
  back: 'u8',
};
const ZONE_SCHEMA: Schema<Zone> = {
  id: 'u16', kind: 'u8', owner: 'u8', x: 'f32', y: 'f32', w: 'f32', h: 'f32', t: 'u16', life: 'f32', hp: 'f32',
}; // prettier-ignore
const PICKUP_SCHEMA: Schema<Pickup> = { id: 'u16', kind: 'u8', sub: 'u8', x: 'f32', y: 'f32', vx: 'f32', vy: 'f32', t: 'f32', life: 'f32' };
const PUFF_SCHEMA: Schema<Puff> = {
  id: 'u16', x: 'f32', y: 'f32', vx: 'f32', vy: 'f32', radius: 'f32', age: 'u16', life: 'u16', color: 'u8', owner: 'u8', bite: 'f32',
}; // prettier-ignore
export const RUN_SCHEMA: Schema<Run> = {
  tick: 'u32', room: 'u8', phase: 'u8', t: 'u32', wave: 'u16', spawned: 'u8', spawnT: 'f32', picked: 'u8', kills: 'u16',
  made: 'u16', bestWave: 'u16', linkMask: 'u8', people: 'u8', linkT: 'u8', bigT: 'u8', robots: 'u8', aim: 'u8', bowls: 'u8', cakes: 'u16', spice: 'u8', mark: 'u8', last: 'u8', firsts: 'u32',
  part: 'u8', partT: 'u32', a: 'f32', b: 'f32', c: 'f32', d: 'f32',
  g0: 'u32', g1: 'u32', g2: 'u32', g3: 'u32',
}; // prettier-ignore

export const LISTS = [
  ['foes', FOE_SCHEMA],
  ['shots', SHOT_SCHEMA],
  ['missiles', MISSILE_SCHEMA],
  ['zones', ZONE_SCHEMA],
  ['pickups', PICKUP_SCHEMA],
] as const;

const SIZE = { f32: 4, u32: 4, u16: 2, u8: 1, i8: 1 } as const;
const WRITE = {
  f32: (d: DataView, at: number, v: number) => d.setFloat32(at, v),
  u32: (d: DataView, at: number, v: number) => d.setUint32(at, v),
  u16: (d: DataView, at: number, v: number) => d.setUint16(at, v),
  u8: (d: DataView, at: number, v: number) => d.setUint8(at, v),
  i8: (d: DataView, at: number, v: number) => d.setInt8(at, v),
} as const;
const READ = {
  f32: (d: DataView, at: number) => d.getFloat32(at),
  u32: (d: DataView, at: number) => d.getUint32(at),
  u16: (d: DataView, at: number) => d.getUint16(at),
  u8: (d: DataView, at: number) => d.getUint8(at),
  i8: (d: DataView, at: number) => d.getInt8(at),
} as const;

const sizeOf = (schema: object): number => Object.values(schema as Record<string, Kind>).reduce((n, k) => n + SIZE[k], 0);

/** Rounds every fraction to what a snapshot can hold, so a restored run carries on exactly like the original. */
export function settle(w: World): void {
  // the run's own fractions as well
  for (const k of FLOATS.run) (w.run as unknown as Row)[k] = Math.fround((w.run as unknown as Row)[k] as number);
  const round = (rows: readonly object[], fields: readonly string[]) => {
    for (const row of rows as Row[]) for (const k of fields) row[k] = Math.fround(row[k] as number);
  };
  round(w.heroes, FLOATS.hero);
  LISTS.forEach(([name], i) => round(w[name], FLOATS.lists[i] ?? []));
  round(w.gas.puffs, FLOATS.puff);
}
const floats = (schema: object) => Object.entries(schema).flatMap(([k, kind]) => (kind === 'f32' ? [k] : []));
const FLOATS = { run: floats(RUN_SCHEMA), hero: floats(HERO_SCHEMA), lists: LISTS.map(([, s]) => floats(s)), puff: floats(PUFF_SCHEMA) };

/** Packs the run into bytes. The small form for the network leaves out clouds and fog, which devices can regrow from events. */
export function pack(w: World, full = true): Uint8Array {
  let size = 16 + sizeOf(RUN_SCHEMA) + 4 * sizeOf(HERO_SCHEMA) + w.fog.clear.length * 4 + w.gas.puffs.length * sizeOf(PUFF_SCHEMA);
  for (const [name, schema] of LISTS) size += 1 + w[name].length * sizeOf(schema);
  const out = new DataView(new ArrayBuffer(size));
  let at = 0;
  const put = (kind: Kind, v: number) => {
    WRITE[kind](out, at, v);
    at += SIZE[kind];
  };
  const row = (r: object, schema: object) => {
    for (const [k, kind] of Object.entries(schema as Record<string, Kind>)) put(kind, (r as Row)[k] as number);
  };
  put('u32', w.rng.state);
  put('u16', w.gas.made & 0xffff);
  row(w.run, RUN_SCHEMA);
  for (const h of w.heroes) {
    put('u8', h.on);
    if (h.on) row(h, HERO_SCHEMA);
  }
  for (const [name, schema] of LISTS) {
    put('u8', w[name].length);
    for (const r of w[name]) row(r, schema);
  }
  put('u8', full ? w.gas.puffs.length : 0);
  if (full) {
    for (const p of w.gas.puffs) row(p, PUFF_SCHEMA);
    for (const v of w.fog.clear) put('f32', v);
  }
  return new Uint8Array(out.buffer, 0, at);
}

/** Loads a full snapshot into a world made with the same tuning. */
export function unpack(w: World, bytes: Uint8Array): void {
  const from = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 0;
  const get = (kind: Kind): number => {
    const v = READ[kind](from, at);
    at += SIZE[kind];
    return v;
  };
  const row = (schema: object): Row => {
    const r: Row = {};
    for (const [k, kind] of Object.entries(schema as Record<string, Kind>)) r[k] = get(kind);
    return r;
  };
  w.rng.state = get('u32');
  w.gas.made = get('u16');
  Object.assign(w.run, row(RUN_SCHEMA));
  for (const h of w.heroes) {
    if (get('u8')) Object.assign(h, row(HERO_SCHEMA));
    else h.on = 0;
  }
  for (const [name, schema] of LISTS) {
    const list = Array.from({ length: get('u8') }, () => row(schema));
    (w as unknown as Record<string, Row[]>)[name] = list;
  }
  const puffs = Array.from({ length: get('u8') }, () => row(PUFF_SCHEMA) as unknown as Puff);
  w.gas.puffs.splice(0, w.gas.puffs.length, ...puffs);
  if (at >= bytes.length) return;
  for (let i = 0; i < w.fog.clear.length; i++) w.fog.clear[i] = get('f32');
}
