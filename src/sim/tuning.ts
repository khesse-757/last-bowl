import { defaultMoves } from './moves';

/**
 * Every feel number in the game. `?debug` edits these live and can copy them.
 * Times are milliseconds, distances are world pixels, speeds are pixels per second. Damage is in health points.
 */
export const defaultTuning = () => ({
  control: {
    ledgeGraceMs: 100,
    bufferMs: 120,
    /** Upward speed kept when jump is let go early. */
    jumpCut: 0.42,
    /** How much harder gravity pulls on the way down. */
    fallPull: 1.45,
    /** Gravity near the top of a jump, for a little hang time. */
    apexPull: 0.6,
    /** Feet never go higher than this, so heads stay in the picture. */
    ceiling: 66,
    maxFall: 430,
    airControl: 0.8,
  },
  // JARL keeps gathering speed while he runs. `smallHit` is the most damage a swing of his shrugs off.
  jarl: {
    health: 155,
    run: 118,
    runMax: 152,
    buildMs: 1300,
    startMs: 80,
    /** Long enough to skid. */
    stopMs: 125,
    /** How much faster a turn is than a normal start. */
    turnSnap: 2.5,
    jumpHeight: 66,
    jumpMs: 330,
    boostHeight: 78,
    boostPush: 175,
    smallHit: 16,
  },
  spider: {
    health: 78,
    run: 176,
    runMax: 192,
    buildMs: 700,
    startMs: 55,
    stopMs: 85,
    turnSnap: 3.2,
    jumpHeight: 70,
    jumpMs: 300,
    boostHeight: 82,
    boostPush: 225,
    smallHit: 0,
  },
  ink: {
    health: 98,
    run: 138,
    runMax: 138,
    buildMs: 0,
    startMs: 60,
    stopMs: 70,
    turnSnap: 2.6,
    jumpHeight: 70,
    jumpMs: 320,
    boostHeight: 80,
    boostPush: 190,
    smallHit: 0,
  },
  coach: {
    health: 76,
    run: 158,
    runMax: 158,
    buildMs: 0,
    startMs: 50,
    stopMs: 45,
    turnSnap: 2.8,
    jumpHeight: 72,
    jumpMs: 310,
    boostHeight: 82,
    boostPush: 205,
    smallHit: 0,
  },
  ...defaultMoves(),
  // the second press in the air. Heights are above where he is.
  air: {
    vaultHeight: 58,
    vaultDamage: 15,
    vaultReach: 26,
    vaultDepth: 52,
    kickHeight: 60,
    kickPush: 235,
    /** Wall kicks between two landings. */
    kicks: 3,
    flickHeight: 60,
    dashSpeed: 455,
    dashMs: 170,
    /** Share of the dash speed that is left afterwards. */
    dashKeep: 0.42,
    cardMs: 2000,
    cardWidth: 34,
    hangMs: 130,
    pullMs: 300,
  },
  melee: { chainMs: 420, moveWhileSwinging: 0.45 },
  // a short, wide shove that makes room. The hammer does the hurting.
  bricks: {
    damage: 1.7,
    count: 5,
    spreadDeg: 34,
    speed: 340,
    drop: 420,
    lifeMs: 270,
    everyMs: 520,
    freezeMs: 0,
    push: 190,
    stunMs: 340,
    kick: 55,
  },
  cards: {
    damage: 7.5,
    speed: 500,
    homing: 0.17,
    lifeMs: 900,
    everyMs: 215,
    freezeMs: 25,
    critTimes: 4,
    critFreezeMs: 100,
    critShake: 7,
    push: 25,
  },
  // a curling ball that goes looking for the next one
  ball: { damage: 9, speed: 370, everyMs: 370, lifeMs: 1700, bounces: 3, range: 190, curl: 1.5, push: 60, stunMs: 200, freezeMs: 30 },
  // INK's three sizes: a tap, half a charge and a full one
  blast: {
    small: 6.5,
    medium: 14,
    full: 32,
    mediumMs: 380,
    fullMs: 850,
    everyMs: 230,
    speed: 430,
    lifeMs: 1100,
    /** How many foes a full one goes through. */
    pierce: 4,
    push: 70,
    fullPush: 210,
  },
  ink2: { beats: 5, perBeat: 0.08, rush: 1.35 },
  car: { speed: 350, damage: 34, push: 280, lift: 260, width: 104, height: 34, seat: 20, rideMs: 1500 },
  living: {
    lastMs: 6000,
    crane: 9,
    craneMs: 900,
    tiger: 11,
    tigerMs: 700,
    tigerSpeed: 215,
    petals: 3,
    petalsMs: 330,
    petalsReach: 50,
    range: 240,
  },
  chai: { everyMs: 13000, heals: 18, below: 0.65 },
  gas: {
    start: 60,
    trickle: 2,
    /** Share of the trickle that is left inside thick fog. */
    foggy: 0.35,
    perHit: 3,
    /** A full shotgun blast lands five of these. */
    perBrick: 0.25,
    perCard: 0.9,
    perKill: 4,
    boostCost: 20,
    supportCost: 50,
    boostPuffs: 11,
    boostFogHole: 92,
    boostShake: 3,
    tickDamage: 4,
    tickMs: 260,
    mixTimes: 2,
    push: 34,
  },
  laugh: { damage: 9, radius: 150, push: 260, lift: 170, lastMs: 950, shieldMs: 5000, shake: 4 },
  camp: { radius: 74, lastMs: 7000, slow: 0.4, healPerSecond: 5 },
  // what fills the Special meter: per point of damage or health, or per kindness
  special: { perDamage: 0.13, perHurt: 0.45, perHeal: 0.8, perWall: 0.4, revive: 40, shield: 9, ride: 14, card: 9, chai: 12, practice: 4 },
  // damage is JARL, SPIDER, INK, COACH. Every friend in the link adds a quarter
  sign: {
    damage: [95, 85, 90, 80] as readonly [number, number, number, number],
    perLink: 0.25,
    linkMs: 2000,
    reach: 380,
    push: 230,
    lift: 260,
    freezeMs: 90,
    shake: 7,
  },
  bigOne: { afterMs: 2500, damage: 40, perHero: 40, shake: 10, freezeMs: 120 },
  crouch: { jarlHigh: 34, coachHigh: 30, dropMs: 200 },
  emote: { jarlMs: 3700, coachMs: 4300, feastMs: 6000, feastRange: 80, seatWidth: 36 },
  wall: { holdMs: 500, printMs: 700, lastMs: 9000, restMs: 12000, health: 40, bump: 4, cheeseHit: 26, width: 30, height: 20 },
  whistle: { everyMs: 5000, lastMs: 3500, times: 1.35, range: 260 },
  hurt: { stunMs: 260, safeMs: 950, freezeMs: 80, push: 150, lift: 120, shake: 4 },
  down: { reviveMs: 2000, reach: 30, getUpMs: 1700, healthBack: 0.5, lives: 3 },
  toppings: { burnDamage: 3, burnMs: 1600, eggRestMs: 9000, garlicSize: 0.22, garlicBite: 0.4, pickMs: 14000 },
  sock: {
    health: 24,
    warnMs: 350,
    restMs: 420,
    hopSpeed: 132,
    hopHeight: 34,
    bite: 8,
    clingBite: 5,
    clingMs: 2600,
    clingSlow: 0.72,
    weight: 0.85,
  },
  cologne: { health: 62, warnMs: 650, restMs: 2100, walk: 48, near: 84, sprayDamage: 7, clearance: 36, sprayMs: 2100, weight: 1.3 },
  cheese: {
    health: 930,
    warnMs: 750,
    restMs: 600,
    /** It only attacks from this close, so its warning is on screen. */
    sight: 165,
    roll: 205,
    rollDamage: 31,
    dazedMs: 1150,
    slamHeight: 96,
    slamDamage: 42,
    slamReach: 62,
    weight: 6,
  },
  halfCheese: {
    health: 180,
    warnMs: 560,
    restMs: 620,
    sight: 165,
    roll: 225,
    rollDamage: 20,
    dazedMs: 800,
    slamHeight: 74,
    slamDamage: 29,
    slamReach: 42,
    weight: 2.6,
  },
  waves: {
    healthPerLoop: 0.35,
    speedPerLoop: 0.08,
    healthPerFriend: 0.45,
    bossPerFriend: 2.2,
    hurtPerFriend: 0.42,
    spawnMs: 450,
    foodChance: 0.16,
    foodHeals: 22,
  },
});

export type Tuning = ReturnType<typeof defaultTuning>;
export type HeroStats = Tuning['jarl'];
export type Move = Tuning['hammer1'];

/** Milliseconds to whole steps. */
export const steps = (ms: number): number => Math.round(ms * 0.06);
/** Pixels per second to pixels per step. */
export const pps = (v: number): number => v / 60;
