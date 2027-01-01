import { counts } from '../sim/combat';
import { type SimEvent } from '../sim/state';
import type { World } from '../sim/world';

/** What one hero did in a chapter. */
export interface Line {
  damage: number;
  beaten: number;
  combo: number;
  lives: number;
  helped: number;
  farts: number;
}
export const NOTHING: Line = { damage: 0, beaten: 0, combo: 0, lives: 0, helped: 0, farts: 0 };
/** Steps between two hits that still belong together. */
export const COMBO_GAP = 120;

/** Listens to what really happens and counts it, for the results. It never changes anything. */
export class Tally {
  readonly lines: Line[] = [0, 1, 2, 3].map(() => ({ ...NOTHING }));
  private readonly chain = [0, 0, 0, 0];
  private readonly since = [0, 0, 0, 0];

  step(w: World): void {
    for (const i of [0, 1, 2, 3]) if (++this.since[i]! > COMBO_GAP) this.chain[i] = 0;
    for (const e of w.events) {
      if (e.who < 0) continue;
      // there a sock on the leg costs the combo as well
      if (w.room.out && e.type === 'cling') this.chain[e.who] = 0;
      this.on(e);
    }
  }

  private on(e: SimEvent): void {
    const line = this.lines[e.who];
    if (!line) return;
    if (e.type === 'dealt') line.damage += e.n;
    else if (e.type === 'kill' && counts({ kind: e.n })) line.beaten++;
    else if ((e.type === 'bowl' && e.n < 0) || e.type === 'tumble') line.lives++;
    else if (e.type === 'helped') line.helped++;
    else if (e.type === 'boost' || e.type === 'toot' || e.type === 'smell') line.farts++;
    else if (e.type === 'hurt') this.chain[e.who] = 0;
    else if (e.type === 'hit') {
      this.since[e.who] = 0;
      line.combo = Math.max(line.combo, ++this.chain[e.who]!);
    }
  }
}

export interface Award {
  name: string;
  why: string;
}
interface Prize extends Award {
  /** 1 is remarkable. The best match between a hero and a prize goes first. */
  worth: (l: Line, all: readonly Line[]) => number;
}
const sum = (all: readonly Line[], key: keyof Line): number => all.reduce((n, l) => n + l[key], 0) || 1;
/** Silly, and never an insult. */
export const PRIZES: readonly Prize[] = [
  {
    name: 'Heavy Hands',
    why: 'The furniture remembers.',
    worth: (l, all) => (all.length < 2 ? l.damage / 2600 : (l.damage / sum(all, 'damage')) * all.length * 0.9),
  },
  {
    name: 'Laundry Day',
    why: 'Folded all of them.',
    worth: (l, all) => (all.length < 2 ? l.beaten / 55 : (l.beaten / sum(all, 'beaten')) * all.length * 0.88),
  },
  { name: 'Cannot Stop', why: 'Somebody take the snacks away.', worth: (l) => l.combo / 50 },
  { name: 'Wind Section', why: 'Every solo a masterpiece.', worth: (l) => l.farts / 30 },
  { name: 'Good Friend', why: 'Gets the first bite.', worth: (l) => l.helped / 2.5 },
  { name: 'Clean Plate', why: 'Not one life lost.', worth: (l) => (l.lives ? 0 : 0.95) },
  { name: 'Tried Everything', why: 'Very brave. Very hungry.', worth: (l) => (l.lives > 2 ? 0.8 : 0.1) },
  { name: 'Here For Dinner', why: 'Right on time.', worth: () => 0.2 },
];

/** One for everybody, and no two the same. */
export function awards(lines: readonly Line[]): Award[] {
  const out: (Award | undefined)[] = lines.map(() => undefined);
  const all = lines.flatMap((l, i) => PRIZES.map((p) => ({ i, p, worth: p.worth(l, lines) }))).sort((a, b) => b.worth - a.worth);
  const given = new Set<Prize>();
  for (const { i, p } of all) {
    if (out[i] || given.has(p)) continue;
    out[i] = { name: p.name, why: p.why };
    given.add(p);
  }
  return out as Award[];
}
