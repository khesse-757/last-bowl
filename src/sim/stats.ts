import { HERO } from './state';
import type { HeroStats, Tuning } from './tuning';

/** The numbers of one hero. */
export function statsOf(t: Tuning, kind: number): HeroStats {
  if (kind === HERO.jarl) return t.jarl;
  if (kind === HERO.spider) return t.spider;
  return kind === HERO.ink ? t.ink : t.coach;
}
