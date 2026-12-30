import { pieces } from '../sim/body';
import { HOLE } from '../sim/scenes/kit';
import { DOOR, DOORS } from '../sim/street';
import { FLOOR, type Platform } from '../sim/rooms';
import { PHASE } from '../sim/state';
import { waveList } from '../sim/waves';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt } from './clips';

/** A board of any length: two ends and as many middles as fit. */
export function board(put: Put, clip: ClipOf, look: string, x: number, y: number, w: number, more: Parameters<Put>[4] = {}): void {
  const [left = 0, middle = 0, right = 0] = clip('boards', look).frames;
  for (let at = 16; at < w - 16; at += 16) put('boards', middle, x + Math.min(at, w - 32), y, more);
  put('boards', left, x, y, more);
  put('boards', right, x + w - 16, y, more);
}

/** Everything flat in the room, in the look it asks for. */
export function boards(w: World, put: Put, clip: ClipOf): void {
  for (const p of w.room.platforms) if (p.look && clip('boards', p.look).frames.length === 3) floor(w, put, clip, p, p.look);
}

/** A floor in one piece, or what is left of it: ends all splinters, and the moon falls in where the boards were. */
function floor(w: World, put: Put, clip: ClipOf, p: Platform, look: string): void {
  const left = pieces(w, p);
  if (left.length === 1) return board(put, clip, look, p.x, p.y, p.w);
  left.forEach((o, n) => {
    const x = o.x + o.w;
    if (o.w >= 32) board(put, clip, look, o.x, o.y, o.w);
    if (n === left.length - 1) return;
    const mid = x + HOLE;
    const t = w.run.tick + n * 23;
    put('moonfall', clip('moonfall', 'loop').frames[0] ?? 0, mid, p.y, { alpha: 0.62 + Math.sin(t * 0.05) * 0.06 });
    for (const s of [-1, 1]) put('torn', clip('torn', 'end').frames[0] ?? 0, mid + s * HOLE, p.y, { face: -s });
    for (let i = 0; i < 4; i++) {
      const u = (t + i * 31) % 124;
      put('fx', frameAt(clip('fx', 'dust'), 8 + Math.floor(u / 8)), mid - 12 + ((i * 17) % 25), p.y + 4 + u * 0.36, {
        tint: 0xdff0ff,
        alpha: 0.8 - u / 160,
      });
    }
    // the arrow climbs through it, again and again
    put('goarrow', frameAt(clip('goarrow', 'up'), t), mid, p.y + 34 - ((t * 0.7) % 26));
  });
}

const SHEET_OF: Readonly<Record<number, string>> = { [DOOR.manhole]: 'manhole', [DOOR.bin]: 'bin', [DOOR.van]: 'van' };
const RATTLES = 34;

/** The street at night: two houses, a lamp, a van, and lids that rattle before somebody comes out. */
export function street(w: World, put: Put, clip: ClipOf): void {
  const { run } = w;
  for (const [x, face] of [[172, 1], [800, -1]] as const) put('house', 0, x, FLOOR, { face }); // prettier-ignore
  put('lamp', 0, 362, FLOOR);
  const busy = run.phase === PHASE.fight && run.spawned < waveList(run.wave, w.crew).length;
  DOORS.forEach((d, i) => {
    const sheet = SHEET_OF[d.kind];
    if (!sheet) return;
    const rattles = busy && i === run.b && run.spawnT <= RATTLES;
    const open = w.foes.some((f) => f.t < 16 && Math.abs(f.x - d.x) < 26 && Math.abs(f.y - d.y) < 50 && !f.grounded);
    const at = clip(sheet, open ? 'open' : rattles ? 'peek' : 'shut');
    const x = d.kind === DOOR.van ? 632 : d.x;
    put(sheet, frameAt(at, run.tick), x, d.kind === DOOR.van ? FLOOR : d.y);
  });
}
