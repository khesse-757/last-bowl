import { FOE_SIZE, toward } from './body';
import { alive, hitFoe } from './combat';
import { statsOf, walk } from './hero';
import { BTN, dirX, dirY } from './input';
import { tryJump } from './jump';
import { shoot } from './shots';
import { ACT, HERO, type Foe, type Hero } from './state';
import { pps, steps, type Move } from './tuning';
import type { World } from './world';

const CHAINS = { jarl: ['hammer1', 'hammer2', 'hammer3'], quick: ['jab1', 'jab2', 'jab3'] } as const;

export function moveOf(w: World, h: Hero): Move {
  if (h.crouch) return h.kind === HERO.jarl ? w.tune.hammerLow : w.tune.jabLow;
  const chain = h.kind === HERO.jarl ? CHAINS.jarl : CHAINS.quick;
  return w.tune[chain[Math.max(0, h.combo - 1)] ?? chain[0]];
}

/** Is someone close enough to punch on this side? Side 0 means either. */
function closeFoe(w: World, h: Hero, range: number, side: number): Foe | undefined {
  let best: Foe | undefined;
  let near = Infinity;
  for (const f of w.foes) {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const dx = f.x - h.x;
    const gap = Math.abs(dx) - size.half;
    if (!alive(f) || gap > range || (side && dx * side < -size.half)) continue;
    if (Math.abs(f.y - size.high / 2 - (h.y - 22)) > 40 || gap >= near) continue;
    [best, near] = [f, gap];
  }
  return best;
}

/** One button: brawl when somebody is close, shoot when nobody is. */
export function tryAttack(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  if (!h.attackBuf && !(bits & BTN.attack)) return false;
  const s = statsOf(w.tune, h.kind);
  const dir = dirX(bits);
  const upOnly = dirY(bits) < 0 && !dir;
  const chaining = h.comboT > 0 && h.combo > 0 && h.combo < 3;
  const foe = upOnly ? undefined : closeFoe(w, h, s.closeRange + (chaining ? 20 : 0), dir);
  if (foe) {
    if (!dir) h.face = Math.sign(foe.x - h.x) || h.face;
    else h.face = dir;
    startMelee(w, i, chaining && !h.crouch ? h.combo + 1 : 1);
    return true;
  }
  shoot(w, i, bits);
  return false;
}

function startMelee(w: World, i: number, combo: number): void {
  const h = w.heroes[i] as Hero;
  h.combo = combo;
  h.act = ACT.melee;
  h.t = h.attackBuf = h.shootT = 0;
  const bit = 1 << i;
  for (const f of w.foes) f.hits &= ~bit;
  const m = moveOf(w, h);
  if (h.grounded) h.vx = h.face * Math.max(pps(m.lunge), h.vx * h.face);
  w.emit('swing', h.x, h.y - 24, i, combo, h.face);
}

export function stepAttack(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  const low = h.crouch > 0;
  const m = moveOf(w, h);
  const [start, hit, end] = [steps(m.startMs), steps(m.hitMs), steps(m.endMs)];
  if (low) h.vx = toward(h.vx, 0, 0.3);
  else if (h.t > start * 0.7) walk(w, i, h, statsOf(w.tune, h.kind), bits, h.grounded ? w.tune.melee.moveWhileSwinging : 1);
  // plant your feet in front of them instead of sliding through
  const foe = closeFoe(w, h, 5, h.face);
  if (foe && h.vx * h.face > 0) h.vx = 0;
  if (h.t >= start && h.t < start + hit) sweep(w, i, m);
  if (h.t === start && h.combo === 3 && h.kind === HERO.jarl && h.grounded) w.emit('slam', h.x + h.face * 43, h.y, i, 1);
  if (h.t < start + hit) return;
  // the hit is out, so a jump or the next swing may cut the rest short
  if (tryJump(w, i, bits)) {
    h.act = ACT.free;
    h.comboT = steps(w.tune.melee.chainMs);
    return;
  }
  const again = h.attackBuf > 0 || bits & BTN.attack;
  if (again && !low && h.combo < 3 && h.t >= start + hit + end * 0.4) {
    const dir = dirX(bits);
    if (dir) h.face = dir;
    startMelee(w, i, h.combo + 1);
    return;
  }
  if (h.t >= start + hit + end) {
    h.act = ACT.free;
    h.comboT = low ? 0 : steps(w.tune.melee.chainMs);
  }
}

function sweep(w: World, i: number, m: Move): void {
  const h = w.heroes[i] as Hero;
  const bit = 1 << i;
  for (const f of w.foes) {
    if (f.hits & bit || !alive(f)) continue;
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const ahead = (f.x - h.x) * h.face;
    if (ahead < -14 - size.half || ahead > m.reach + size.half) continue;
    if (f.y - size.high > h.y + 8 || f.y < h.y - m.high) continue;
    f.hits |= bit;
    const { damage, push, lift, stunMs, freezeMs, shake } = m;
    hitFoe(w, f, { damage, dir: h.face, push, lift, stunMs, freezeMs, shake, who: i, from: 'melee' });
  }
}
