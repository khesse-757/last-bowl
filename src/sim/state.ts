/** Plain numbers only, so every record packs into a snapshot. See snapshot.ts. */
export const HERO = { jarl: 0, spider: 1, ink: 2, coach: 3 } as const;
export const ACT = {
  free: 0,
  melee: 1,
  support: 2,
  hurt: 3,
  down: 4,
  signature: 5,
  getUp: 6,
  emote: 7,
  feast: 8,
  ledge: 9,
  ride: 10,
} as const;
export const SWING = { air: 4, low: 5 } as const;
export const FOE = {
  dummy: 0,
  sock: 1,
  cologne: 2,
  cheese: 3,
  halfCheese: 4,
  bug: 5,
  raccoon: 6,
  rat: 7,
  duster: 8,
  can: 9,
  flies: 10,
  washer: 11,
  crop: 12,
  hog: 13,
  champ: 14,
  porta: 15,
  dog: 16,
  /** Big Coo, and the moon that used to be a cheese. */
  coo: 17,
  moon: 18,
  /** From here on they are things: they can be hit, but they never fight. */
  lever: 19,
  vent: 20,
  pot: 21,
  topping: 22,
  pigeon: 23,
  scooter: 24,
  string: 25,
  crate: 26,
  lantern: 27,
  /** Blue Moon: a crater that shoots, what holds a string, and the wok that turns a beam. */
  gun: 28,
  clamp: 29,
  wok: 30,
  /** Its eyes, and the soft side you see when it sits on the street. */
  eye: 31,
  belly: 32,
  /** A golden blister on its face in the last stand. */
  blister: 33,
} as const;
/** What hurt somebody last: a foe's kind, or one of these. */
export const CAUSE = { stink: 50, fall: 51, plate: 52, foam: 53, sign: 54, crumb: 55, blast: 56, cloud: 57, shutter: 58, sneaker: 59, egg: 60, pellet: 61, bag: 62, fork: 63, road: 64, fondue: 65, junk: 66, roll: 67, gas: 68, wheel: 69, grater: 70, beam: 71, curd: 72, mold: 73, sky: 74 } as const; // prettier-ignore
/** How hot the player ordered it. */
export const SPICE = { mild: 0, spicy: 1, fire: 2 } as const;
export const MODE = { calm: 0, warn: 1, act: 2, thrown: 3, stunned: 4, cling: 5, dazed: 6, dying: 7, warnSlam: 8, slam: 9 } as const;
/** What foes throw. The rules for each are in `missiles.ts`. */
/** What an opening wall is made of. */
export const GATE = { puff: 0, boxes: 1, slats: 2 } as const;
export const MISSILE = {
  pellet: 0,
  egg: 1,
  bottle: 2,
  plate: 3,
  sneaker: 4,
  bag: 5,
  fork: 6,
  junk: 7,
  roll: 8,
  wheel: 9,
  grater: 10,
  /** Blue cheese, as big as a head, and a pod with somebody in it. */
  curd: 11,
  pod: 12,
} as const;
export const SHOT = { brick: 0, card: 1, ball: 2, blast: 3 } as const;
/** The free air moves, by number. */
export const FREE = { vault: 0, wallKick: 1, flick: 2, dash: 3, fly: 4, hop: 5 } as const;
/** What is spent until the next landing. Wall kicks count up in steps of `kick`. */
export const AIR = { free: 1, boost: 2, kick: 4 } as const;
export const ZONE = {
  scent: 0,
  camp: 1,
  wall: 2,
  table: 3,
  plat: 4,
  car: 5,
  crane: 6,
  tiger: 7,
  petals: 8,
  solid: 9,
  spring: 10,
  fan: 11,
  hazard: 12,
  /** JARL's shockwave, running both ways. */
  quake: 13,
  /** Hot, and all over the floor. */
  foam: 14,
  /** The fire escape: windows, floors that are nailed shut, and a ride back up. */
  door: 15,
  grate: 16,
  bubble: 17,
  /** Blue Moon: its beam, its mold, the shadow of the whole sky, holes in the ground, and friends who drop in. */
  beam: 18,
  mold: 19,
  sky: 20,
  pit: 21,
  guest: 22,
  /** Two beams push against each other. */
  clash: 23,
  /** The last stand: two hands that clap, the ring that says NOW, and the moment the others come in. */
  clap: 24,
  now: 25,
  boyz: 26,
} as const;
export const PICKUP = { food: 0, topping: 1, cake: 2 } as const;
export const TOPPING = { chili: 0, egg: 1, garlic: 2 } as const;
export const PHASE = { practice: 0, ready: 1, fight: 2, pick: 3, over: 4, done: 5 } as const;

export interface Hero {
  on: number;
  kind: number;
  act: number;
  /** Steps since the current act began. */
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: number;
  grounded: number;
  /** Steps left of dropping through platforms. */
  drop: number;
  hp: number;
  gas: number;
  held: number;
  ledge: number;
  jumpBuf: number;
  smashBuf: number;
  shootBuf: number;
  /** Steps since Shoot was last pressed fresh, stops at 255. */
  freshT: number;
  /** Steps of running one way without a break, stops at 255. JARL gets faster with it. */
  runT: number;
  supportBuf: number;
  /** 0 to 100. Full means the Special button works. */
  special: number;
  specialBuf: number;
  /** 1 while letting go of jump can still shorten it. */
  canCut: number;
  freeze: number;
  safe: number;
  /** Which swing: 1 to 3 on the ground, then SWING.air and SWING.low. */
  combo: number;
  comboT: number;
  shootT: number;
  /** Steps INK or SPIDER has been holding Shoot, stops at 255. */
  charge: number;
  /** How many kicks in a row INK has pressed in rhythm. */
  beat: number;
  /** The id of the last car he rode in. */
  ride: number;
  aimX: number;
  aimY: number;
  /** Steps since the last gas boost, stops at 255. */
  boostT: number;
  landT: number;
  coughT: number;
  /** Steps spent crouching, 0 when standing. Stops at 255. */
  crouch: number;
  /** Steps since the last crouch ended, stops at 255. */
  riseT: number;
  /** What has been used since the last landing, see AIR. */
  airUsed: number;
  /** Steps since the last free air move, stops at 255, and which one it was. */
  airT: number;
  airMove: number;
  /** Which way INK's dash goes. */
  dashX: number;
  dashY: number;
  /** Steps before he may grab a ledge again, and the height of the one he holds. */
  grabT: number;
  ledgeY: number;
  /** Steps since he turned around or stopped at speed, stop at 255. */
  turnT: number;
  stopT: number;
  passiveT: number;
  shieldT: number;
  revive: number;
  /** 1 once a friend has helped him up in this life. The next time costs a bowl. */
  helped: number;
  /** The last good place he stood, for coming back after a fall, and what hurt him last. */
  homeX: number;
  homeY: number;
  hitBy: number;
  chili: number;
  egg: number;
  eggReady: number;
  eggT: number;
  garlic: number;
  hurtT: number;
  /** JARL's bricks in the barrel, COACH's cards since the last bright one, or 1 while SPIDER has his ball. */
  ammo: number;
  /** Steps until JARL has reloaded, or left to strike SPIDER's ball again. */
  reloadT: number;
  /** How many times in a row SPIDER struck the ball. */
  heat: number;
  /** 1 while COACH stands on his cards, and the steps of flight he has left. */
  fly: number;
  fuel: number;
  /** COACH's dives that hit something since he last stood somewhere. */
  dives: number;
  /** Steps Jump has been held down, stops at 255. A long press is what calls COACH's cards. */
  jumpT: number;
  /** COACH: steps left in which a second tap of Down is a dive. */
  tapT: number;
  /** Steps left as a thunder god. */
  godT: number;
}

export interface Foe {
  id: number;
  kind: number;
  mode: number;
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: number;
  grounded: number;
  hp: number;
  max: number;
  freeze: number;
  flash: number;
  stun: number;
  /** One bit per player whose current swing already hit. */
  hits: number;
  /** The same for signatures, one bit per player. */
  signs: number;
  burn: number;
  burnBy: number;
  mark: number;
  /** Player slot plus one while clinging. */
  cling: number;
  gasT: number;
  rest: number;
  speed: number;
  bounces: number;
  /** Which one of its kind it is, for the scene that made it. */
  tag: number;
  /** Bosses with a crew around them: how fed up he is, how long nothing stops him, and how far he is in getting out. */
  press: number;
  poise: number;
  shove: number;
}

export interface Shot {
  id: number;
  kind: number;
  owner: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  /** A card's die. For a ball or a blast, how many more foes it can hit. */
  roll: number;
  /** Which drawing: a blast's size, 0 to 2, or BRIGHT for a card that bursts. For a ball, where it is on its trip. */
  look: number;
  /** 1 when fired from a crouch, so it stays under the perfume. */
  low: number;
  /** The foe it hit last, so nothing is hit twice in a row. */
  last: number;
  /** How many more foes a card flies through. */
  left: number;
}

/** Something a foe threw, or something a hero sent back. */
export interface Missile {
  id: number;
  kind: number;
  /** The foe that threw it. */
  from: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  /** Player slot plus one once somebody hit it back. */
  back: number;
}

export interface Zone {
  id: number;
  kind: number;
  owner: number;
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  life: number;
  /** Health of a wall, seats at a table, and which way a car, a crane or a tiger is going. */
  hp: number;
}

export interface Pickup {
  id: number;
  kind: number;
  sub: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
}

export interface Run {
  tick: number;
  room: number;
  phase: number;
  t: number;
  wave: number;
  spawned: number;
  spawnT: number;
  /** Players who already took a topping this round, one bit each. */
  picked: number;
  kills: number;
  made: number;
  bestWave: number;
  /** Players whose signatures are linked, one bit each, how long a friend can still join, and when The Big One goes off. */
  linkMask: number;
  /** Players who share one screen, one bit each. 0 when everybody has their own. */
  people: number;
  linkT: number;
  bigT: number;
  /** Seats played by a robot while people are around, one bit each. They help and never hog. */
  robots: number;
  /** Seats with Aim Help on, one bit each. */
  aim: number;
  /** Last Call: ramen bowls the crew shares as lives, and cakes on the way to the next one. */
  bowls: number;
  cakes: number;
  /** See SPICE. */
  spice: number;
  /** The last checkpoint of this scene. Try again starts here. */
  mark: number;
  /** What took the last bowl or knocked the last one down, for the game over screen. */
  last: number;
  /** Which things somebody has touched for the first time, one bit each. */
  firsts: number;
  /** Where a scene is: its part, the steps since that part began, and four numbers that mean what the scene says. */
  part: number;
  partT: number;
  a: number;
  b: number;
  c: number;
  d: number;
  /** The arcade: one bit for each of up to 128 things to get, see `scenes/minute.ts`. */
  g0: number;
  g1: number;
  g2: number;
  g3: number;
}

export type { EventType, SimEvent } from './events';
