import { FOE_SIZE, toward } from './body';
import { alive, hitFoe } from './combat';
import { batBack } from './missiles';
import { duckFirst } from './crouch';
import { walk } from './hero';
import { BTN, dirX } from './input';
import { tryJump } from './jump';
import { chargeShot } from './ink';
import { stepDive } from './flight';
import { stepSkyHammer } from './skyhammer';
import { kick } from './punt';
import { shoot } from './shots';
import { snapOne } from './shotgun';
import { crackle } from './thunder';
import { statsOf } from './stats';
import { trySupport } from './supports';
import { ACT, HERO, SWING, type Hero } from './state';
import { pps, steps, type Move } from './tuning';
import type { World } from './world';

/** Tuning names of every swing, by hero, then by `combo`. */
const SWINGS = [
  ['hammer1', 'hammer2', 'hammer3', 'hammerAir', 'hammerLow'],
  ['tackle', 'flick', 'volley', 'heelAir', 'tackleLow'],
  ['spin1', 'spin2', 'spin3', 'spinAir', 'spinLow'],
  ['jab1', 'jab2', 'jab3', 'dive', 'jabLow'],
] as const;

export function moveOf(w: World, h: Hero): Move {
  const list = SWINGS[h.kind] ?? SWINGS[3];
  return w.tune[list[Math.max(0, h.combo - 1)] ?? list[0]];
}

/** Smash always swings and Shoot always shoots. The game never picks. Returns true if a swing began. */
export function tryAttack(w: World, i: number, bits: number): boolean {
  const h = w.heroes[i] as Hero;
  const wants = h.smashBuf || h.shootBuf || bits & (BTN.smash | BTN.shoot);
  if (wants) duckFirst(w, i, bits);
  if (h.smashBuf || bits & BTN.smash) {
    const dir = dirX(bits);
    if (dir) h.face = dir;
    startMelee(w, i);
    return true;
  }
  if (h.kind === HERO.ink) chargeShot(w, i, bits);
  else if (h.kind === HERO.spider) kick(w, i, bits);
  else if (h.shootBuf || bits & BTN.shoot) shoot(w, i, bits);
  return false;
}

function startMelee(w: World, i: number): void {
  const h = w.heroes[i] as Hero;
  const chain = h.comboT > 0 && h.combo > 0 && h.combo <= 3;
  // everybody's combo ends with the third hit, INK just keeps dancing
  const next = chain && h.combo < 3 ? h.combo + 1 : 1;
  // a fresh press in time keeps the beat, holding the button does not
  h.beat = h.kind === HERO.ink && chain && h.smashBuf ? Math.min(w.tune.ink2.beats, h.beat + 1) : 0;
  if (h.beat) w.emit('beat', h.x, h.y - 50, i, h.beat);
  h.combo = !h.grounded ? SWING.air : h.crouch ? SWING.low : next;
  h.act = ACT.melee;
  h.t = h.smashBuf = h.shootT = h.charge = 0;
  if (h.kind === HERO.jarl && !h.grounded) w.emit('skyhang', h.x, h.y - 40, i);
  const bit = 1 << i;
  for (const f of w.foes) f.hits &= ~bit;
  const m = moveOf(w, h);
  h.fly = 0;
  if (h.grounded) h.vx = h.face * Math.max(pps(m.lunge), h.vx * h.face);
  w.emit('swing', h.x, h.y - 24, i, h.combo, h.face);
}

/** Somebody is right in front, so plant your feet instead of sliding through. */
function blocked(w: World, h: Hero): boolean {
  return w.foes.some((f) => {
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const ahead = (f.x - h.x) * h.face;
    return alive(f) && ahead > -size.half && ahead < size.half + 5 && Math.abs(f.y - size.high / 2 - (h.y - 22)) < 40;
  });
}

export function stepAttack(w: World, i: number, bits: number): void {
  const h = w.heroes[i] as Hero;
  const low = h.combo === SWING.low;
  const m = moveOf(w, h);
  if (h.kind === HERO.coach && h.combo === SWING.air) return stepDive(w, i, m);
  if (h.kind === HERO.jarl && h.combo === SWING.air) return stepSkyHammer(w, i, m);
  const [start, hit, end] = [steps(m.startMs), steps(m.hitMs), steps(m.endMs)];
  if (low) h.vx = toward(h.vx, 0, 0.3);
  else if (!h.grounded || h.t > start * 0.7) walk(w, i, h, statsOf(w.tune, h.kind), bits, h.grounded ? w.tune.melee.moveWhileSwinging : 1);
  if (h.grounded && h.vx * h.face > 0 && blocked(w, h)) h.vx = 0;
  if (h.t >= start && h.t < start + hit) sweep(w, i, m);
  if (h.t === start && h.combo === 3 && h.kind === HERO.jarl && h.grounded) w.emit('slam', h.x + h.face * 43, h.y, i, 1);
  if (h.t < start + hit) return;
  // the hit is out, so Support, a jump or the next swing may cut the rest short
  if (trySupport(w, i)) return;
  if (tryJump(w, i, bits)) {
    h.act = ACT.free;
    h.comboT = steps(w.tune.melee.chainMs);
    return;
  }
  const again = h.smashBuf > 0 || bits & BTN.smash;
  if (again) duckFirst(w, i, bits);
  if (again && h.combo < (h.kind === HERO.ink ? 4 : 3) && h.grounded && h.t >= start + hit + end * 0.4) {
    const dir = dirX(bits);
    if (dir) h.face = dir;
    h.comboT = 1;
    startMelee(w, i);
    return;
  }
  if (h.t >= start + hit + end) {
    h.act = ACT.free;
    h.comboT = h.combo > 3 ? 0 : steps(w.tune.melee.chainMs);
  }
}

function sweep(w: World, i: number, m: Move): void {
  const h = w.heroes[i] as Hero;
  const bit = 1 << i;
  // a swing in the air also catches whoever is just below
  const below = h.combo === SWING.air ? 30 : 8;
  const big = h.godT ? w.tune.god.size : 1;
  if (h.kind === HERO.jarl && h.t === steps(m.startMs)) snapOne(w, i, h);
  batBack(w, i, h, m.reach * big, m.high * big, below);
  for (const f of [...w.foes]) {
    if (f.hits & bit || !alive(f)) continue;
    const size = FOE_SIZE[f.kind] ?? FOE_SIZE[1];
    const ahead = (f.x - h.x) * h.face;
    // INK spins, so his third kick also reaches behind him
    const behind = h.kind === HERO.ink && h.combo >= 3 ? m.reach : 14;
    if (ahead < -behind - size.half || ahead > m.reach * big + size.half) continue;
    if (f.y - size.high > h.y + below || f.y < h.y - m.high * big) continue;
    f.hits |= bit;
    const { push, lift, stunMs, freezeMs, shake } = m;
    const damage = m.damage * (1 + h.beat * w.tune.ink2.perBeat) * (h.godT ? w.tune.god.harder : 1);
    // feet first onto his head is not the same as a swing at his front
    const above = h.combo === SWING.air && h.y < f.y - size.high * 0.4;
    hitFoe(w, f, {
      damage,
      above,
      dir: h.combo >= 3 && ahead < 0 ? -h.face : h.face,
      push,
      lift,
      stunMs,
      freezeMs,
      shake,
      who: i,
      from: 'melee',
    });
    crackle(w, i, h, f);
  }
}
