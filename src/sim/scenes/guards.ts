import { FLOOR } from '../rooms';
import { FOE, MODE, type Foe } from '../state';
import type { World } from '../world';
import { fighters, spawnIn, things, up } from './kit';

/** What each machine is: behind lids and a nest, breathing, or on legs. */
export const VENT = { guarded: 0, breathing: 1, legs: 2 } as const;
/** Doors and manholes: x, y, and the way out. The machine nearby decides how busy they are. */
export const HOLES = [
  { x: 112, y: 126, vx: 1.6, vent: VENT.guarded },
  { x: 485, y: FLOOR, vx: -1, vent: VENT.guarded },
  { x: 590, y: 126, vx: 1.6, vent: VENT.breathing },
  { x: 950, y: FLOOR, vx: 1, vent: VENT.legs },
  { x: 1385, y: 180, vx: -1.6, vent: VENT.legs },
] as const;
/** The third way in is always the sky. */
const SKY = 30;

const { sock, cologne, rat, bug, duster, raccoon, can } = FOE;
/** Who looks after which machine. Never one kind alone, and never from one side. */
const GROUPS: readonly (readonly (readonly number[])[])[] = [
  [[rat, sock, sock], [bug, sock, duster], [rat, cologne, sock], [bug, rat, sock]],
  [[sock, raccoon, sock], [duster, cologne, sock], [raccoon, sock, duster], [sock, can, sock]],
  [[duster, sock, sock], [cologne, sock, duster], [sock, rat, sock], [bug, sock, sock]],
]; // prettier-ignore
/** Steps between two groups. Every broken machine makes the others angrier. */
const EVERY = [300, 240, 185] as const;

/** Sends the next group to every machine that has company. */
export function guards(w: World): void {
  const { run } = w;
  const vents = things(w, FOE.vent);
  const dead = Math.min(2, 3 - vents.length);
  const every = EVERY[dead] ?? 185;
  for (const v of vents) {
    if (!up(w).some((h) => Math.abs(h.x - v.x) < 370)) continue;
    const t = run.t + v.tag * 90;
    const n = Math.floor(t / every);
    const doors = HOLES.filter((o) => o.vent === v.tag);
    const list = GROUPS[v.tag] ?? [];
    const group = [...(list[(n + dead) % list.length] ?? [sock])];
    // a bigger crew is met from every side at once
    if (w.crew > 2) group.push(sock, duster, ...(w.crew > 3 ? [cologne, bug] : []));
    const near = fighters(w).filter((f) => Math.abs(f.x - v.x) < 320).length;
    group.forEach((kind, k) => {
      if (t % every !== k * 14 || near > 3 + dead + (w.crew > 2 ? 5 : 0)) return;
      const door = doors[(k + n) % (doors.length + 1)];
      if (kind === duster || !door) return void spawnIn(w, kind, v.x + (k % 2 ? 150 : -150), SKY, k % 2 ? -0.6 : 0.6, 1);
      spawnIn(w, kind, door.x, door.y - 8, door.vx, -4);
    });
  }
}

/** Steps of one breath: in with the mouth open, out with it shut. */
export const BREATH = { in: 150, out: 95 } as const;
const PULL = 0.62;

/** The Lung. Breathes in: you are pulled close, and it is wide open. Breathes out: shut, and it coughs up Bean Cans. */
export function lung(w: World, f: Foe): void {
  const dead = 3 - things(w, FOE.vent).length;
  const t = (w.run.t + 40) % (BREATH.in + BREATH.out);
  f.mode = t < BREATH.in ? MODE.calm : MODE.warnSlam;
  const out = t - BREATH.in;
  if (out === 0) w.emit('pump', f.x, f.y - 30, -1, 1);
  for (const h of up(w)) {
    const gap = h.x - f.x;
    if (Math.abs(gap) > 190 || h.y < FLOOR - 70) continue;
    if (out < 0 && t > 40 && Math.abs(gap) > 26) h.x -= Math.sign(gap) * PULL;
    if (out > 6 && out < 30) h.x += Math.sign(gap || 1) * 3.4;
  }
  const count = 1 + (dead > 0 ? 1 : 0) + (w.crew > 2 ? 1 : 0);
  for (let n = 0; n < count; n++) {
    if (out !== 8 + n * 12) continue;
    const near = up(w).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
    if (!near || Math.abs(near.x - f.x) > 330) return;
    const dir = (Math.sign(near.x - f.x) || 1) * (n % 2 ? -1 : 1);
    const c = spawnIn(w, can, f.x + dir * 20, f.y - 22, dir * 3.1, -3.4);
    if (c) Object.assign(c, { mode: MODE.stunned, stun: 0, rest: 20 });
  }
}

/** The Pump stamps. Whoever stands right in front of it when it comes down gets a face full. */
export function pump(w: World, f: Foe): void {
  f.vx = 0;
  if (w.run.t % 90 === 0 && up(w).some((h) => Math.abs(h.x - f.x) < 260)) w.emit('pump', f.x, f.y - 30);
}

/** What the Runner leaves behind when it runs. */
export function litter(w: World, f: Foe): void {
  const mine = w.foes.filter((o) => o.kind === FOE.flies && o.mode !== MODE.dying).length;
  const dead = 3 - things(w, FOE.vent).length;
  if (Math.abs(f.vx) < 1 || mine > dead || w.run.t % 70) return;
  spawnIn(w, FOE.flies, f.x - Math.sign(f.vx) * 20, f.y - 26, 0, -0.6);
}
