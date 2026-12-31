import { ablaze, LEAVES } from './ball';
import { blazing, HUSH, SIGN, signOf } from '../sim/signatures';
import { FLOOR } from '../sim/rooms';
import { onRoad } from '../sim/openRoad';
import { road } from './road';
import { ACT, HERO, type Hero } from '../sim/state';
import type { World } from '../sim/world';
import type { ClipOf, Put } from './cast';
import { frameAt, frameOver } from './clips';

/** Friends' shows are fainter than your own, so you never lose yourself. */
const FRIEND = 0.4;
/** Pixels between the pieces that cross the lane. */
const GAP = 44;

function each(w: World, draw: (h: Hero, alpha: number) => void): void {
  w.heroes.forEach((h, i) => h.on && h.act === ACT.signature && h.t > 1 && draw(h, ((w.run.people || 1) >> i) % 2 ? 1 : FRIEND));
}

/** Things under and behind the fighters: the seal, the light in the lane, the bolt. All read from the hero's clock. */
export function behindSigns(w: World, put: Put, clip: ClipOf): void {
  each(w, (h, alpha) => behindOne(w, h, put, clip, alpha));
}

/** One of them, with everything that belongs to him, whether he is in the crew or not. */
export function oneSign(w: World, h: Hero, put: Put, clip: ClipOf, alpha: number, body: () => void): void {
  behindOne(w, h, put, clip, alpha);
  body();
  frontOne(w, h, put, clip, alpha);
}

function behindOne(w: World, h: Hero, put: Put, clip: ClipOf, alpha: number): void {
  const { reach } = w.tune.sign;
  if (onRoad(h)) return road(h, put, clip, alpha);
  const { t, x, face } = h;
  const { hit } = signOf(h.kind);
  if (h.kind === HERO.coach) {
    if (t > 58)
      put('seal', t < 66 ? frameOver(clip('seal', 'open'), t - 58, 8) : frameAt(clip('seal', 'loop'), t < hit ? 0 : t * 2), x, FLOOR + 3, {
        alpha,
      });
    cards(h, put, clip, alpha, false);
    for (let k = Math.ceil(-reach / GAP); k <= reach / GAP; k++) {
      const age = t - hit - Math.abs(k) * 1.4;
      if (k && age >= 0 && age < 30)
        put(
          'pillar',
          frameOver(clip('pillar', k % 3 ? 'slim' : 'rise'), age, 30),
          x + k * GAP + ((k * 29) % 13),
          FLOOR + 4 - (k % 2 ? 5 : 0),
          { alpha, face: k % 2 ? 1 : -1 },
        );
    }
  }
  if (h.kind === HERO.jarl) {
    for (let k = 0; 56 + k * GAP < w.tune.sign.line; k++) {
      const age = t - hit - k * 1.4;
      if (age >= 0 && age < 34)
        put('split', frameOver(clip('split', 'split'), age, 34), x + face * (56 + k * GAP), FLOOR + 3, { alpha, face: k % 2 ? -1 : 1 });
    }
  }
  if (h.kind === HERO.spider && t > 10) bike(h, put, clip, alpha);
}

/** Things that pass in front of everybody. */
export function inFrontSigns(w: World, put: Put, clip: ClipOf): void {
  each(w, (h, alpha) => frontOne(w, h, put, clip, alpha));
}

function frontOne(w: World, h: Hero, put: Put, clip: ClipOf, alpha: number): void {
  const { t, x, face } = h;
  if (h.kind === HERO.coach) cards(h, put, clip, alpha, true);
  const flown = t - SIGN[1].hit;
  if (h.kind === HERO.spider && ablaze(w, h)) {
    const ball = blazing(w, h);
    // leaves his boot high up, and is at chest height by the time it reaches anybody
    const drop = Math.min(1, (flown - LEAVES) / 6);
    put('fireball', frameAt(clip('fireball', 'loop'), t * 2), x + face * ball.ahead * drop, h.y - 137 + drop * 111, {
      face: ball.back ? -face : face,
      alpha,
    });
  }
  if (h.kind === HERO.ink && !onRoad(h) && t >= SIGN[2].hit) {
    const age = t - SIGN[2].hit;
    const r = 30 + age * 14;
    const frame = frameAt(clip('wave', 'loop'), t * 2);
    if (r < 520) put('wave', frame, x + face * r, FLOOR + 5, { face, alpha });
    if (r < 440) put('wave', frame, x - face * r * 0.5, FLOOR + 5, { face: -face, alpha: alpha * 0.7 });
  }
}

/** Rolls in from behind, slows for one hop, and leaves without him. */
function bike(h: Hero, put: Put, clip: ClipOf, alpha: number): void {
  const { t, x, face } = h;
  const ahead = t < 44 ? -((44 - t) ** 2) * 0.34 : t < 62 ? 0 : (t - 62) ** 2 * 0.3;
  if (ahead < 420) put('bike', frameAt(clip('bike', 'loop'), t * 3), x + face * ahead, FLOOR + 1, { face, alpha });
}

/** Eight cards rise out of the deck, circle him, then drop flat into the seal. */
function cards(h: Hero, put: Put, clip: ClipOf, alpha: number, front: boolean): void {
  const { t } = h;
  if (t < 28 || t > HUSH) return;
  const out = Math.min(1, (t - 28) / 16);
  const drop = Math.max(0, (t - 56) / 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.13;
    if (Math.sin(a) > 0 !== front) continue;
    const x = h.x + Math.cos(a) * (12 + out * (44 + drop * 24));
    const y = h.y - 30 * (1 - drop) - 4 + Math.sin(a) * out * 13;
    put('bigcard', frameAt(clip('bigcard', 'loop'), t * 2 + i * 9), x, y, { alpha });
  }
}
