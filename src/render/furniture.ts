import { DOOR, DOORS } from '../sim/street';
import { FLOOR } from '../sim/rooms';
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
  for (const p of w.room.platforms) if (p.look && clip('boards', p.look).frames.length === 3) board(put, clip, p.look, p.x, p.y, p.w);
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
