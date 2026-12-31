import { foeTuning } from './foeTuning';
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
    /** Not a balance knob. If he is too strong or too weak, tune the wall or the enemies. */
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
    health: 126,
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
    health: 131,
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
    health: 105,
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
    hangMs: 130,
    pullMs: 300,
  },
  melee: { chainMs: 420, moveWhileSwinging: 0.45 },
  // a real shotgun: two shots, then he snaps in new bricks. A body length is about 40 pixels
  bricks: {
    damage: 40,
    /** Full power up to here, `weak` of it at `weakAt`, nothing at `reach`. */
    touch: 14,
    weakAt: 80,
    weak: 0.2,
    reach: 120,
    spreadDeg: 30,
    shells: 2,
    everyMs: 460,
    reloadMs: 1200,
    /** One brick left and nothing happening: he tops up after this long. */
    idleMs: 2200,
    freezeMs: 60,
    push: 330,
    lift: 230,
    stunMs: 640,
    kick: 165,
  },
  // JARL after a Thunderclap. `softer` is the share of damage he still takes
  god: { lastMs: 6000, size: 1.33, harder: 1.25, softer: 0.4, zap: 14, jump: 150 },
  cards: {
    damage: 6.4,
    speed: 500,
    homing: 0.17,
    lifeMs: 1100,
    everyMs: 215,
    freezeMs: 20,
    critTimes: 4,
    critFreezeMs: 100,
    critShake: 7,
    push: 25,
    /** How many foes a card flies through. */
    through: 2,
    brightEvery: 5,
    burst: 8,
    burstReach: 46,
  },
  // COACH on his cards. `holdMs` is how long a press has to be before it is a long one, `hopHeight` his second jump, `backMs` the flight a dive
  // punch gives back, `towerMs` how long one lasts on the fire escape
  fly: {
    lastMs: 2500,
    holdMs: 150,
    hopHeight: 60,
    speed: 190,
    grip: 0.16,
    diveX: 400,
    diveY: 330,
    bounce: 62,
    backMs: 1100,
    towerMs: 300,
    again: 0.5,
    away: 330,
  },
  // one ball. `windowMs` is how long he can strike it again after it comes back
  ball: {
    damage: 9.8,
    perStrike: 0.4,
    speed: 400,
    everyMs: 200,
    bounces: 2,
    range: 190,
    curl: 1.5,
    push: 60,
    stunMs: 200,
    freezeMs: 30,
    outMs: 620,
    backSpeed: 430,
    windowMs: 380,
    missMs: 900,
    rollSpeed: 150,
  },
  // SPIDER's Punt: `holdMs` is where a tap ends, `fullMs` when it glows, `back` how slowly it comes home, `seeks` how far a meteor looks around
  punt: {
    holdMs: 170,
    fullMs: 780,
    restMs: 420,
    damage: 34,
    splash: 17,
    speed: 760,
    rise: 11.5,
    outMs: 440,
    through: 5,
    push: 330,
    lift: 250,
    stunMs: 800,
    crater: 48,
    seeks: 240,
    back: 0.5,
    walk: 0.72,
  },
  // Aim Help: how wide it looks around the way he aims, how far, how far for bricks, and how hard a blast leans on the way
  aim: { coneDeg: 40, reach: 300, brickReach: 135, leanReach: 130, lean: 0.09 },
  // INK's three sizes: a tap, half a charge and a full one
  blast: {
    small: 4.6,
    medium: 12,
    full: 32,
    mediumMs: 380,
    fullMs: 850,
    everyMs: 230,
    speed: 430,
    lifeMs: 1000,
    /** How many foes a full one goes through. */
    pierce: 2,
    /** How well he turns with more than half a charge. Everybody else has at least 2. */
    turn: 0.5,
    push: 70,
    fullPush: 210,
    /** How far half a charge and a full one throw him back. */
    kick: [0, 60, 190] as readonly [number, number, number],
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
  chai: { everyMs: 9000, heals: 18, below: 0.5 },
  gas: {
    start: 60,
    trickle: 2,
    /** Share of the trickle that is left inside thick fog. */
    foggy: 0.35,
    perHit: 3,
    perBrick: 1.6,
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
  // `own` is the share that is left for whoever pitched it: a camp is for friends
  camp: { own: 0.2, radius: 74, lastMs: 5000, slow: 0.4, healNow: 9, healPerSecond: 5, harder: 1.2 },
  // what fills the Special meter: per point of damage or health, or per kindness
  special: { perDamage: 0.09, perHurt: 0.25, perHeal: 0.8, perWall: 0.4, revive: 40, shield: 9, ride: 14, chai: 12, practice: 4 },
  // damage is JARL, SPIDER, INK, COACH. Every friend in the link adds a quarter
  sign: {
    damage: [160, 110, 80, 65] as readonly [number, number, number, number],
    perLink: 0.25,
    linkMs: 2000,
    reach: 380,
    /** How far JARL's bolt goes, one way. */
    line: 480,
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
  // `most` is the cap on any single hit, in health points. It is just under half of what COACH has
  hurt: { stunMs: 260, safeMs: 750, freezeMs: 80, push: 150, lift: 120, shake: 5, most: 50 },
  // JARL's Sky Hammer: `fullDrop` pixels of falling give the whole wave
  sky: { fall: 640, fullDrop: 150, reach: 62, reachMore: 78, speed: 420, damage: 11, damageMore: 9, push: 120, lift: 190, stunMs: 620 },
  // the three sizes of a hit: about a tenth, a fifth and a third of SPIDER
  hits: { small: 13, strong: 25, boss: 42 },
  // Mild, Spicy, Ring of Fire. Never their health, only how hard and how fast. `climb` is how fast the Stink rises on the fire escape
  spice: [
    { hits: 0.65, pace: 0.85, food: 2, climb: 0.7 },
    { hits: 1, pace: 1, food: 1, climb: 1 },
    { hits: 1.3, pace: 1.2, food: 0.3, climb: 1 },
  ] as readonly { hits: number; pace: number; food: number; climb: number }[],
  // the journey is a little hotter than the old street, on Spicy only
  journeySpicy: { hits: 1.18, pace: 1.1, food: 0.8, climb: 1 },
  down: { reviveMs: 2000, reach: 30, getUpMs: 1700, healthBack: 0.5 },
  toppings: { burnDamage: 5, burnMs: 1600, eggRestMs: 12000, garlicSize: 0.65, garlicBite: 0.8, pickMs: 14000 },
  bowls: { start: 3, cakes: 40, waitMs: 10000, crowdMs: 5000, climbMs: 3000, aloneMs: 1700, safeMs: 1900 },
  // enemies in Last Call fall fast: a sock in one or two hits. `robot` is what a robot friend's hits are worth next to people
  scenes: { sock: 15, cologne: 46, hazard: 20, shutter: 18, robot: 0.6 },
  ...foeTuning(),
  waves: {
    healthPerLoop: 0.35,
    speedPerLoop: 0.08,
    healthPerFriend: 0.6,
    bossPerFriend: 1.9,
    hurtPerFriend: 0.24,
    spawnMs: 450,
    // how many go for somebody at the same time
    attackers: 3,
    attackersPerFriend: 1,
    foodChance: 0.045,
    foodHeals: 26,
  },
});

export type Tuning = ReturnType<typeof defaultTuning>;
export type HeroStats = Tuning['jarl'];
export type Move = Tuning['hammer1'];

/** Milliseconds to whole steps. */
export const steps = (ms: number): number => Math.round(ms * 0.06);
/** Pixels per second to pixels per step. */
export const pps = (v: number): number => v / 60;
