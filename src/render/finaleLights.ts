import { TOP } from '../sim/scenes/ascent';
import { BOWL } from '../sim/scenes/blue/plan';
import { bowlAt, CATCH, OLD, OVER, potUp, SPLITS } from '../sim/scenes/changes';
import { LONG, POT, STEP, SUMMIT } from '../sim/scenes/finale';
import { things } from '../sim/scenes/kit';
import { FLOOR } from '../sim/rooms';
import { FOE } from '../sim/state';
import type { World } from '../sim/world';
import { blueLights } from './blue/light';
import { isBlue } from './blue/moon';
import type { Light } from './pipeline';

const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)));
/** What everybody should be looking at, or nothing while people are fighting. */
export function finaleFocus(w: World): number | null {
  const { part } = w.run;
  if (part === STEP.becomes) return OLD - 80;
  if (part === STEP.splits) return things(w, FOE.cheese)[0]?.x ?? OLD;
  return part === STEP.melts ||
    part === STEP.over ||
    part === STEP.rises ||
    part === STEP.breath ||
    part === STEP.climb ||
    part === STEP.leap ||
    part === STEP.fall ||
    (part === STEP.inside && w.run.partT < 60) ||
    part >= STEP.stand
    ? POT
    : null;
}

export function finaleDark(w: World): number {
  const { part, partT: t } = w.run;
  if (part === STEP.rises) return 0.12 + 0.26 * share(t, 40, 180) - 0.3 * share(t, 200, 330);
  if (part === STEP.becomes) return 0.2;
  return part === STEP.siege ? 0.06 : 0;
}

const GOLD = [1, 0.76, 0.3] as const;
const COLD = [0.55, 0.75, 1] as const;
export function finaleLights(w: World, left: number, top: number): Light[] {
  const { part, partT: t } = w.run;
  const at = (x: number, y: number, radius: number, power: number, color: readonly [number, number, number]): Light => ({
    x: x - left,
    y: y - top,
    radius,
    power,
    color,
  });
  if (part === STEP.leap) return [at(TOP.x, top + 130, 260, 0.6, COLD)];
  if (isBlue(w) && part !== STEP.climb && part !== STEP.breath) return blueLights(w, left, top);
  // the last light of the moon goes out slowly
  if (part === STEP.dinner && t < 76)
    return [at(BOWL.x, BOWL.y, 220, 0.95 * (1 - share(t, 12, 76)), GOLD), at(POT, bowlAt(t), 190, 0.95 * share(t, 30, 76), GOLD)];
  if (part === STEP.dinner) return [at(POT, bowlAt(t), 190, 0.95, GOLD), at(210, 190, 110, 0.4 * share(t, CATCH, CATCH + 60), GOLD)];
  if (part === STEP.climb) return [at(TOP.x, SUMMIT - 100, 230, 0.7, COLD)];
  if (part === STEP.splits) return [at(POT, FLOOR - 76, 100, 0.6 * share(t, SPLITS.lands, LONG.splits), GOLD)];
  if (part >= STEP.halves && part <= STEP.over)
    return [at(POT, FLOOR - 76 + potUp(part, t), part === STEP.over && t > OVER.glow ? 170 : 100, 0.6, GOLD)];
  return [];
}
