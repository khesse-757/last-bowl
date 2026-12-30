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
export const FOE = { dummy: 0, sock: 1, cologne: 2, cheese: 3, halfCheese: 4 } as const;
export const MODE = { calm: 0, warn: 1, act: 2, thrown: 3, stunned: 4, cling: 5, dazed: 6, dying: 7, warnSlam: 8, slam: 9 } as const;
export const SHOT = { brick: 0, card: 1, ball: 2, blast: 3 } as const;
/** The free air moves, by number. */
export const FREE = { vault: 0, wallKick: 1, flick: 2, dash: 3, card: 4 } as const;
/** What is spent until the next landing. Wall kicks count up in steps of `kick`. */
export const AIR = { free: 1, boost: 2, kick: 4 } as const;
export const ZONE = { scent: 0, camp: 1, wall: 2, table: 3, step: 4, car: 5, crane: 6, tiger: 7, petals: 8 } as const;
export const PICKUP = { food: 0, topping: 1 } as const;
export const TOPPING = { chili: 0, egg: 1, garlic: 2 } as const;
export const PHASE = { practice: 0, ready: 1, fight: 2, pick: 3, over: 4 } as const;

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
  /** Steps INK has been holding Shoot, stops at 255. */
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
  usedUp: number;
  chili: number;
  egg: number;
  eggReady: number;
  eggT: number;
  garlic: number;
  hurtT: number;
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
  /** Which drawing. For a blast it is the size, 0 to 2. */
  look: number;
  /** 1 when fired from a crouch, so it stays under the perfume. */
  low: number;
  /** The foe it hit last, so nothing is hit twice in a row. */
  last: number;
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
  lives: number;
  /** Players who already took a topping this round, one bit each. */
  picked: number;
  kills: number;
  made: number;
  bestWave: number;
  /** Players whose signatures are linked, one bit each, how long a friend can still join, and when The Big One goes off. */
  linkMask: number;
  linkT: number;
  bigT: number;
}

/** Everything the renderer, the sound and the phone's buzz need to know about this step. */
export type EventType =
  | 'jump'
  | 'land'
  | 'boost'
  | 'free'
  | 'grab'
  | 'pull'
  | 'turn'
  | 'stop'
  | 'toot'
  | 'swing'
  | 'hit'
  | 'kill'
  | 'shoot'
  | 'roll'
  | 'laugh'
  | 'car'
  | 'carhit'
  | 'ride'
  | 'ink'
  | 'inkhit'
  | 'charged'
  | 'beat'
  | 'bounce'
  | 'chai'
  | 'camp'
  | 'bigone'
  | 'ready'
  | 'sign'
  | 'hush'
  | 'finish'
  | 'link'
  | 'hurt'
  | 'shield'
  | 'down'
  | 'revived'
  | 'getup'
  | 'food'
  | 'topping'
  | 'cough'
  | 'warn'
  | 'hop'
  | 'spray'
  | 'rollhit'
  | 'slam'
  | 'split'
  | 'print'
  | 'wallbreak'
  | 'whistle'
  | 'blocked'
  | 'wave'
  | 'cleared'
  | 'pick'
  | 'restart'
  | 'over'
  | 'mixed'
  | 'gasbite'
  | 'shake'
  | 'cling'
  | 'poof'
  | 'dodge'
  | 'nat20'
  | 'cardhit'
  | 'wallhit'
  | 'fullrun'
  | 'crouch'
  | 'emote'
  | 'feast';

export interface SimEvent {
  type: EventType;
  x: number;
  y: number;
  /** Player slot, or -1. */
  who: number;
  /** Meaning depends on the type: power, roll, wave number, topping. */
  n: number;
  dir: number;
}
