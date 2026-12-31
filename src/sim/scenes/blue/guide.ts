import { FLOOR } from '../../rooms';
import { ACT, FOE, ZONE, type Foe, type Hero, type Zone } from '../../state';
import type { World } from '../../world';
import { fighters, things, zonesOf, type Goal } from '../kit';
import { STEP } from '../finale';
import { nearBeam, isHot, isUp, woksOf } from './beam';
import { eyesOf, isGold, isShut } from './eyes';
import { gunsOf, holeOf } from './guns';
import { clampsOf, isOpen } from './inside';
import { boyzOf } from './boyz';
import { redFloor } from './claps';
import { nowOf } from './now';
import { BEAM, BOWL, KIND, OWN, POOL, SLAM, STAND } from './plan';
import { pits } from './surface';
import { skyOf, stuck } from './weapons';

/** What a robot has to know about a moon. */
export function blueGuide(w: World, i: number, h: Hero): Goal | null {
  const { part } = w.run;
  if (part === STEP.last) return { x: BOWL.x, y: FLOOR, hit: true };
  if (part === STEP.surface) return runGuide(w, h);
  if (part === STEP.stand) return gap(w, h) ?? offRed(w, h) ?? beamGoal(w, i, h) ?? standGoal(w, i, h);
  return gap(w, h) ?? beamGoal(w, i, h) ?? mold(w, h) ?? (part === STEP.siege ? siegeGoal(w, i, h) : insideGoal(w, i, h));
}

/** Out of the shadow, into the light. */
function gap(w: World, h: Hero): Goal | null {
  const z = skyOf(w);
  if (!z || z.t > SLAM.sits || Math.abs(h.x - z.x) < z.w / 2 - 22) return null;
  return over(w, h, { x: z.x, y: FLOOR, hurry: true });
}

/** Lure it to a wok and turn it. Without a wok: out of the line. */
function beamGoal(w: World, i: number, h: Hero): Goal | null {
  const all = zonesOf(w, ZONE.beam);
  const z = all.reduce<Zone | undefined>((a, b) => (!a || Math.abs(b.w - h.x) < Math.abs(a.w - h.x) ? b : a), undefined);
  if (!z || z.t > BEAM.out - 4) return null;
  const wok = woksOf(w).filter((f) => !isHot(f)).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; // prettier-ignore
  // the one who is closest to it does it, everybody else keeps away
  const mine = wok && w.heroes.every((o, n) => n === i || !o.on || o.act === ACT.down || Math.abs(o.x - wok.x) >= Math.abs(h.x - wok.x));
  if (wok && mine && Math.abs(wok.x - h.x) < (w.run.part === STEP.siege ? 380 : 210)) {
    const side = Math.sign(z.x - wok.x) || 1;
    // behind it, seen from the gun
    const at = wok.x - side * 15;
    const ready = z.t > BEAM.follows - 26 && !isUp(wok);
    if (z.t < BEAM.follows + 30 || Math.abs(h.x - at) < 26)
      return over(w, h, { x: ready ? wok.x - side * 12 : at, y: FLOOR, hit: ready, hurry: true });
  }
  if (z.t < BEAM.follows - 8) return null;
  const { off, at } = nearBeam(z, h.x, h.y - 20);
  if (off > 44 || at < 0.3) return null;
  const away = h.x < 110 ? 1 : h.x > 650 ? -1 : Math.sign(h.x - z.w) || (z.x > h.x ? -1 : 1);
  return over(w, h, { x: h.x + away * 90, y: h.y, hurry: true });
}

/** The next cloud between him and where he wants to be: a fart is the answer. */
function mold(w: World, h: Hero): Goal | null {
  const z = zonesOf(w, ZONE.mold).find((o) => !o.owner && o.hp !== 9 && Math.abs(o.x - h.x) < o.w / 2 + 24);
  if (!z) return null;
  if (h.gas > 34) return { x: z.x, y: z.y - 40, fart: true, hurry: true };
  return over(w, h, { x: h.x + (h.x < z.x ? -90 : 90) * (h.x < 130 || h.x > 630 ? -1 : 1), y: FLOOR, hurry: true });
}

function siegeGoal(w: World, i: number, h: Hero): Goal | null {
  const guns = gunsOf(w).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x));
  const [soft] = things(w, FOE.belly);
  if (soft && Math.abs(soft.x - h.x) < 120) return over(w, h, { x: soft.x + (i % 2 ? 16 : -16), y: FLOOR, hit: true, hurry: true });
  if (stuck(w) && guns[0]) return over(w, h, { x: guns[0].x - 16, y: guns[0].y - 4, hit: true, hurry: true });
  if (fighters(w).some((f) => Math.hypot(f.x - h.x, f.y - h.y) < 130)) return null;
  const eye = eyesOf(w).find((f) => isGold(f) || (isShut(f) && w.run.b > 24 && i % 2 === 0));
  if (eye && Math.abs(eye.x - h.x) < (isGold(eye) ? 400 : 160)) return pupil(w, h, eye, i);
  const curd = w.missiles.find((m) => !m.back && Math.abs(m.x - h.x) < 90);
  if (curd) return over(w, h, { x: curd.x - h.face * 16, y: FLOOR, hit: true });
  // with no wok around there are still his own hands
  if (!woksOf(w).length && guns[0]) return pupil(w, h, guns[0], i);
  const cool = woksOf(w).filter((f) => !isHot(f));
  const wok = cool[i % Math.max(1, cool.length)] ?? woksOf(w)[0];
  return over(w, h, { x: (wok?.x ?? 380) + (i > 1 ? 70 : 28), y: FLOOR });
}

/** Off the red part of the floor, whichever end is closer. */
function offRed(w: World, h: Hero): Goal | null {
  const z = redFloor(w).find((o) => h.x > o.from - 14 && h.x < o.to + 14);
  if (!z || h.y < FLOOR - z.high) return null;
  const left = z.from - 24 > STAND.from + 10 && (h.x - z.from < z.to - h.x || z.to + 24 > STAND.to - 10);
  return { x: left ? z.from - 30 : z.to + 30, y: FLOOR, hurry: true };
}

/** Blisters first, everybody another one. */
function standGoal(w: World, i: number, h: Hero): Goal | null {
  if (nowOf(w) || boyzOf(w)) return { x: BOWL.x + (i % 2 ? 1 : -1) * (50 + i * 22), y: FLOOR };
  if (fighters(w).some((f) => Math.hypot(f.x - h.x, f.y - h.y) < 80)) return null;
  const all = things(w, FOE.blister).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x));
  const f = all[i % Math.max(1, all.length)];
  if (f) return { x: f.x + (f.x < BOWL.x ? 16 : -16), y: Math.min(FLOOR, f.y + 12), hit: true, hurry: true };
  const curd = w.missiles.find((m) => !m.back && Math.abs(m.x - h.x) < 90);
  if (curd) return { x: curd.x - h.face * 16, y: FLOOR, hit: true };
  const eye = eyesOf(w).find(isGold);
  return eye ? pupil(w, h, eye, i) : { x: BOWL.x + (i % 2 ? 1 : -1) * (60 + i * 26), y: FLOOR };
}

/** Up to an eye: from below, and with whatever he likes to hit with. */
function pupil(w: World, h: Hero, eye: Foe, i: number): Goal {
  return over(w, h, { x: eye.x + (i % 2 ? 22 : -22), y: Math.min(FLOOR, eye.y + 26), hit: true, hurry: true });
}

function insideGoal(w: World, i: number, h: Hero): Goal | null {
  const mine = clampsOf(w).filter((f) => isOpen(w, f));
  const f = mine[i % Math.max(1, mine.length)];
  if (!f) return null;
  if (fighters(w).some((o) => Math.hypot(o.x - h.x, o.y - h.y) < 90)) return null;
  const gold = eyesOf(w).find(isGold);
  if (gold && f.tag !== KIND.slam) return pupil(w, h, gold, i);
  if (f.tag === KIND.beam) {
    const wok = woksOf(w)[0];
    return over(w, h, { x: (wok?.x ?? 236) + 26, y: FLOOR });
  }
  if (f.tag === KIND.smash)
    return h.y > 170 && Math.abs(h.x - f.x) > 80
      ? over(w, h, { x: f.x - 50, y: FLOOR, hurry: true })
      : { x: f.x - 14, y: f.y, hit: true, hurry: true };
  if (f.tag === KIND.mold) {
    const z = zonesOf(w, ZONE.mold).find((o) => o.hp === 9);
    if (z && h.gas > 30)
      return over(w, h, { x: z.x + (w.run.tick % 200 < 100 ? -30 : 30), y: h.grounded ? FLOOR - 40 : h.y, fart: true, hurry: true });
    if (z) return over(w, h, { x: z.x - z.w / 2 - 50, y: FLOOR });
    return over(w, h, { x: f.x - 16, y: FLOOR, hit: true, hurry: true });
  }
  const chin = zonesOf(w, ZONE.plat, OWN.chin)[0];
  if (chin && chin.y < 130 && Math.abs(h.y - chin.y) < 60) return { x: f.x - 14, y: chin.y, hit: true, hurry: true };
  return over(w, h, { x: (chin?.x ?? 470) - 10, y: chin && chin.y > 190 ? chin.y : FLOOR, hurry: true });
}

/** Holes and hot cheese on the way: jump before the edge, not in it. */
function over(w: World, h: Hero, goal: Goal): Goal {
  const hole = holeOf(w) as { x: number; h?: number } | undefined;
  const inside = w.run.part === STEP.inside || w.run.part === STEP.deeper;
  const [from, to] = hole
    ? [hole.x - (hole.h ?? 70) / 2, hole.x + (hole.h ?? 70) / 2]
    : inside && clampsOf(w).length < 4
      ? [POOL.from, POOL.to]
      : [0, 0];
  if (!to || h.y < FLOOR - 60) return goal;
  const dir = Math.sign(goal.x - h.x) || 1;
  const edge = dir > 0 ? from - h.x : h.x - to;
  if (h.x > from - 8 && h.x < to + 8)
    return { x: goal.x > to ? to + 40 : goal.x < from ? from - 40 : h.x < (from + to) / 2 ? from - 40 : to + 40, y: h.y - 50, hurry: true };
  if (edge > 0 && edge < 34 && (dir > 0 ? goal.x > from : goal.x < to)) return { x: h.x + dir * 90, y: h.y - 64, hurry: true };
  return goal;
}

/** Jump what comes, and keep to the left half of the picture. */
function runGuide(w: World, h: Hero): Goal | null {
  const next = pits(w)
    .filter((z) => z.x + z.w / 2 > h.x - 6 && z.w < 400)
    .sort((a, b) => a.x - b.x)[0];
  if (next) {
    const [from, to] = [next.x - next.w / 2, next.x + next.w / 2];
    if (h.x > from - 40 && h.x < to + 14) return { x: h.x + 60, y: h.y - 60, hurry: true };
  }
  const low = zonesOf(w, ZONE.beam).some((z) => z.t > BEAM.fires - 16 && z.x > h.x);
  if (low && h.grounded) return { x: h.x, y: h.y - 60, hurry: true };
  const gun = w.foes.find((f) => f.kind === FOE.gun && f.x > h.x - 10 && f.x < h.x + 90);
  if (gun) return { x: gun.x - 20, y: gun.y, hit: true };
  const rot = zonesOf(w, ZONE.mold).find((z) => z.x - z.w / 2 - h.x > -z.w && z.x - z.w / 2 - h.x < 26);
  if (rot) return { x: h.x + 60, y: h.y - 60, hurry: true };
  return { x: 260 + (w.run.tick % 300 < 150 ? 0 : 40), y: h.y, hurry: true };
}
