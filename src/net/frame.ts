import type { World } from '../sim/world';
import { fromRow, HEROES, later, LIST_TABLES, RUN, toRow, type Row } from './shape';

/** The whole game at one step as whole numbers: what a snapshot says. */
export interface Frame {
  tick: number;
  rng: number;
  run: Row;
  heroes: (Row | null)[];
  /** Foes, shots, missiles, zones and pickups. The first number of a row is its id. */
  lists: Row[][];
}

export const frameOf = (w: World): Frame => ({
  tick: w.run.tick,
  rng: w.rng.state >>> 0,
  run: toRow(RUN, w.run),
  heroes: w.heroes.map((h) => (h.on ? toRow(HEROES, h) : null)),
  lists: LIST_TABLES.map(({ name, table }) => w[name].map((o) => toRow(table, o))),
});

/** The frame as both sides expect it at `tick`. */
export function ahead(f: Frame, tick: number): Frame {
  const n = tick - f.tick;
  return {
    tick,
    rng: f.rng,
    run: later(RUN, f.run, n),
    heroes: f.heroes.map((h) => h && later(HEROES, h, n)),
    lists: f.lists.map((rows, k) => rows.map((r) => later(LIST_TABLES[k]!.table, r, n))),
  };
}

/** Puts it into a world made with the same tuning. Clouds and fog stay as they are. */
export function load(w: World, f: Frame): void {
  w.rng.state = f.rng;
  fromRow(RUN, f.run, w.run);
  w.run.tick = f.tick;
  f.heroes.forEach((row, i) => {
    const h = w.heroes[i]!;
    if (row) fromRow(HEROES, row, h);
    else h.on = 0;
  });
  LIST_TABLES.forEach(({ name, table }, k) => {
    (w as unknown as Record<string, object[]>)[name] = f.lists[k]!.map((row) => fromRow(table, row, {}));
  });
}
