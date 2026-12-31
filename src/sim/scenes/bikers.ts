import { hitFoe } from '../combat';
import { spawnFoe } from '../enemies';
import { BTN, dirX } from '../input';
import { ACT, FOE, HERO, ZONE, type Foe, type Hero, type Zone } from '../state';
import type { World } from '../world';
import { BIKES, HOG_TALE } from './beats';
import { deckOf, left, NEAR, RIDE, right } from './convoy';
import { fighters, first, FIRST, thing, things, zone, zonesOf } from './kit';

/** The golden horn, told apart from every other lever by its tag. */
export const HORN = 40;
/** Whose bike it is: a seat plus one, nobody, or a guest from outside the crew. */
export const GUEST = 9;
const OWNERS = [RIDE.bike, RIDE.inkBike] as const;
const GRAVITY = 0.46;
const JUMP = 10.4;
/** How far the seat is above the road. */
export const SEAT = 17;
/** INK's trail: how long it is, and how high it burns. */
export const TRAIL = { long: 176, high: 34 } as const;

export const kindOf = (z: Zone): number => (z.owner === RIDE.inkBike ? HERO.ink : HERO.spider);
export const bikesOf = (w: World): Zone[] => w.zones.filter((z) => z.kind === ZONE.plat && (OWNERS as readonly number[]).includes(z.owner));
export const theHorn = (w: World): Foe | undefined => things(w, FOE.lever).find((f) => f.tag === HORN);
const hogHere = (w: World): boolean => w.foes.some((f) => f.kind === FOE.hog);
export const leaving = (w: World, z: Zone): boolean =>
  z.t > (w.run.partT > BIKES.long + BIKES.self + 60 ? BIKES.short : BIKES.long) || w.run.part !== 2;
/** Somebody is out there right now. */
export const riding = (w: World): boolean => bikesOf(w).some((z) => !leaving(w, z));

/** The horn, the bikes, whoever is in their way, and what is left of them. */
export function bikers(w: World): void {
  const { run } = w;
  const deck = deckOf(w);
  if (run.part === 2) {
    const again = run.partT === HOG_TALE.end + BIKES.again && hogHere(w);
    if (run.partT === BIKES.horn || again) {
      Object.assign(thing(w, FOE.lever, right(deck) - 22, -30, 1, HORN), { grounded: 0 });
      w.emit('hush', right(deck) - 22, 60);
    }
    // nobody dared: a girder does it for them
    if (run.partT === BIKES.self && theHorn(w)) blow(w);
  }
  const horn = theHorn(w);
  if (horn) {
    horn.vy += 0.35;
    horn.y = Math.min(deck.y - 26, horn.y + horn.vy);
    horn.x = right(deck) - 22;
    if (run.part !== 2) w.foes = w.foes.filter((f) => f !== horn);
  }
  for (const z of bikesOf(w)) bike(w, z);
  if (riding(w) && !hogHere(w)) mopeds(w);
  for (const z of zonesOf(w, ZONE.plat, RIDE.flung)) {
    z.x += z.hp;
    z.y += z.h;
    z.h += 0.3;
    if (z.h > 0 && z.y > 214) {
      w.emit('sea', z.x, 214);
      z.life = 0;
    }
  }
}

/** The first bike is for the first SPIDER, the second one of the same kind for the second. -1 if nobody here rides it. */
function riderOf(w: World, z: Zone): number {
  const nth = bikesOf(w).filter((o) => o.owner === z.owner && o.id < z.id).length;
  return w.heroes.flatMap((h, i) => (h.on && h.kind === kindOf(z) ? [i] : []))[nth] ?? -1;
}

/** Two bikes, from behind, with their own music. More when there are two of a kind. */
export function blow(w: World): void {
  const horn = theHorn(w);
  w.emit('goldhorn', horn?.x ?? 0, horn?.y ?? 0);
  w.emit('shake', horn?.x ?? 0, horn?.y ?? 0, -1, 5, 0);
  w.foes = w.foes.filter((f) => f !== horn);
  if (bikesOf(w).length) return;
  const many = (kind: number) => Math.max(1, w.heroes.filter((h) => h.on && h.kind === kind).length);
  const all = OWNERS.flatMap((owner) => Array<number>(many(kindOf({ owner } as Zone))).fill(owner));
  all.forEach((owner, n) => zone(w, ZONE.plat, -70 - n * 80, NEAR, -34, 0, { owner, hp: 0 }));
}

/** Brings the bikes back for the second verse, right into his face. */
function bike(w: World, z: Zone): void {
  const deck = deckOf(w);
  const seat = riderOf(w, z);
  const h = w.heroes[seat];
  if (leaving(w, z)) return off(w, z);
  if (z.hp > 0 && z.hp < GUEST && !(h?.act === ACT.ride && h.ride === z.id)) z.hp = 0;
  if (!h || h.act === ACT.down) {
    z.hp = GUEST;
    guest(w, z);
  } else if (z.hp === GUEST || z.hp === 0) {
    // it comes up onto the deck to fetch him
    z.hp = 0;
    const dx = Math.max(left(deck) + 30, Math.min(right(deck) - 40, h.x)) - z.x;
    z.x += Math.max(-7, Math.min(7, dx * 0.12 + Math.sign(dx)));
    if (z.y >= NEAR && Math.abs(dx) < 90 && z.t > 24) hop(w, z, -1);
    if (Math.abs(h.x - z.x) < 34 && Math.abs(h.y - z.y) < 44 && (h.act === ACT.free || h.act === ACT.melee) && z.t > 40) {
      z.hp = seat + 1;
      Object.assign(h, { act: ACT.ride, t: 0, ride: z.id, combo: 0, vx: 0, vy: 0, crouch: 0, fly: 0, grounded: 0, face: 1 });
      first(w, FIRST.bike, seat);
      w.emit('vroom', z.x, z.y, seat, z.owner);
    }
  }
  fly(w, z, !!h && z.hp === seat + 1 && !!(h.held & BTN.down));
  run(w, z);
}

const hop = (w: World, z: Zone, who: number): void => {
  z.h = -JUMP;
  z.y -= 1;
  w.emit('vroom', z.x, z.y, who, z.owner);
};
const onDeck = (w: World, z: Zone): boolean => z.y === deckOf(w).y;
export const rolling = (w: World, z: Zone): boolean => z.y >= NEAR || onDeck(w, z);

/** Up, down, and onto whatever is there. The road is always there. */
function fly(w: World, z: Zone, drop: boolean): void {
  const deck = deckOf(w);
  const over = z.x > left(deck) - 8 && z.x < right(deck) - 14;
  if (onDeck(w, z) && over && !drop && z.h >= 0) return void (z.h = 0);
  const was = z.y;
  z.h += GRAVITY;
  z.y += z.h;
  if (z.h > 0 && over && !drop && was <= deck.y + 1 && z.y >= deck.y) Object.assign(z, { y: deck.y, h: 0 });
  if (z.y < NEAR) return;
  if (z.h > 3) w.emit('land', z.x, NEAR, -1, 5);
  Object.assign(z, { y: NEAR, h: 0 });
}

/** Everything in front of SPIDER flies, and everything behind INK burns. */
function run(w: World, z: Zone): void {
  const who = z.hp > 0 && z.hp < GUEST ? z.hp - 1 : -1;
  const ink = z.owner === RIDE.inkBike;
  const kicks = !ink && ((w.heroes[who]?.combo ?? 0) > 0 || (who < 0 && z.t % 90 < 14));
  for (const f of [...fighters(w)]) {
    const dx = f.x - z.x;
    const hogs = f.kind === FOE.hog;
    // he is as tall as the truck, so from up there it is his helmet
    const near = Math.abs(f.y - z.y) < (hogs ? 100 : 40);
    if (hogs && (w.run.t + z.owner * 13) % 30) continue;
    if (!hogs && f.freeze) continue;
    if (near && Math.abs(dx) < (kicks ? 66 : 40)) slam(w, f, who, kicks ? 40 : 20, Math.sign(dx) || 1);
    else if (ink && dx < -30 && dx > -TRAIL.long && Math.abs(f.y - z.y) < (hogs ? 100 : TRAIL.high)) slam(w, f, who, hogs ? 12 : 26, -1);
  }
  if (w.run.t % 6 === 0 && z.y >= NEAR) w.emit('kickup', z.x - 24, NEAR, -1, 0);
}

function slam(w: World, f: Foe, who: number, damage: number, dir: number): void {
  const hog = f.kind === FOE.hog;
  hitFoe(w, f, {
    damage: hog ? damage * 0.5 : damage,
    dir,
    push: 300,
    lift: 240,
    stunMs: 500,
    freezeMs: 60,
    shake: 3,
    who,
    from: hog ? 'back' : 'support',
  });
}

/** Nobody plays him, so he comes anyway: weaves, jumps over the truck, and waves. */
function guest(w: World, z: Zone): void {
  const f = w.foes.find((o) => o.kind === FOE.hog);
  const prey = things(w, FOE.scooter).sort((a, b) => Math.abs(a.x - z.x) - Math.abs(b.x - z.x))[0];
  const goal = f ? f.x - (z.owner === RIDE.inkBike ? -90 : 40) : (prey?.x ?? 430 + Math.sin(z.t * 0.02 + z.owner) * 190);
  const dx = Math.max(150, Math.min(690, goal)) - z.x;
  z.x += Math.max(-5, Math.min(5, dx * 0.07));
  if (z.y >= NEAR && z.t % 260 === (z.owner === RIDE.inkBike ? 200 : 110)) hop(w, z, -1);
}

/** The steering of whoever sits on it. Called for a hero in the saddle. */
export function steer(w: World, i: number, bits: number, z: Zone): void {
  const h = w.heroes[i] as Hero;
  const dir = dirX(bits);
  h.vx += (dir * 4.8 - h.vx) * 0.16;
  z.x = Math.max(96, Math.min(right(deckOf(w)) + 130, z.x + h.vx));
  if (h.jumpBuf && rolling(w, z)) hop(w, z, i);
  if (h.combo) h.combo--;
  if (h.smashBuf && !h.combo) {
    h.combo = 18;
    w.emit('swing', z.x + 20, z.y - 20, i, 2, 1);
  }
  h.jumpBuf = h.smashBuf = 0;
  Object.assign(h, { x: z.x, y: z.y - SEAT, vy: 0, face: 1, grounded: 0, safe: Math.max(h.safe, 4) });
}

/** The last verse: he hops back on the truck, the bike goes on alone. A guest waves. */
function off(w: World, z: Zone): void {
  if (z.hp > 0 && z.hp < GUEST) {
    const deck = deckOf(w);
    const h = w.heroes[z.hp - 1] as Hero;
    if (h.act === ACT.ride && h.ride === z.id) {
      const x = Math.max(left(deck) + 40, Math.min(right(deck) - 50, z.x));
      Object.assign(h, {
        act: ACT.free,
        t: 0,
        ride: 0,
        combo: 0,
        x,
        y: Math.min(z.y - 30, deck.y - 40),
        vx: 0,
        vy: -6,
        grounded: 0,
        safe: 70,
      });
      w.emit('jump', h.x, h.y, z.hp - 1);
    }
    z.hp = 0;
  }
  if (z.life - z.t > 240) {
    w.emit('vroom', z.x, z.y, -1, z.owner);
    z.life = z.t + 240;
  }
  // a moment to wave, and gone
  if (z.life - z.t < 190) z.x += 6.5;
  fly(w, z, true);
}

/** Laundry on its way to work. They do nothing wrong, they are only in the way. */
function mopeds(w: World): void {
  const all = things(w, FOE.scooter);
  if (w.run.t % 38 === 0 && all.length < 5) {
    const back = w.run.t % 76 === 0;
    Object.assign(spawnFoe(w, FOE.scooter, back ? -30 : 860, NEAR), {
      hp: 12,
      max: 12,
      vx: back ? 3.4 : -2.6,
      face: 1,
      grounded: 1,
      tag: w.run.t % 3,
    });
  }
}
export function moped(w: World, f: Foe): void {
  f.y = NEAR;
  f.x += f.vx;
  // the ones from behind lose heart after a while
  if (f.vx > 0 && f.t > 130) f.vx -= 0.08;
  if (f.x < -60 || f.x > 900 || w.run.part !== 2) f.hp = 0;
  if (f.hp <= 0) w.foes = w.foes.filter((o) => o !== f);
}
/** Over the railing, turning, with a small scream. */
export function flung(w: World, f: Foe): void {
  zone(w, ZONE.plat, f.x, f.y - 16, -1, -8.5 - (f.id % 3), {
    owner: RIDE.flung,
    hp: (f.id % 2 ? 2.4 : -1.8) + (f.id % 5) * 0.3,
    life: 200,
  });
  w.emit('scream', f.x, f.y - 20, -1, f.id % 3);
  w.foes = w.foes.filter((o) => o !== f);
}
