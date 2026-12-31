/** Blue Moon in numbers. No imports on purpose: the rules, the drawing and the sound all read this. */

/** The lower edge of the moon over the street. It runs off both sides, and it is lowest in the middle. `low` is how far it has come down. */
export const MIDDLE = 380;
export const rindAt = (x: number, low = 0): number => 104 - 46 * ((x - MIDDLE) / 460) ** 2 + low;
/** The four guns, from left to right. */
export const GUNS = [104, 286, 474, 656] as const;

/** Steps. The red line follows for a while, stops, blinks, and then it burns. */
export const BEAM = { follows: 66, fires: 108, out: 146, reach: 12, damage: 20, gap: 27 } as const;
/** How long a wok stays up after somebody hit it. */
export const WOK = { up: 170, high: 24, half: 24, hot: 240, hotInside: 70 } as const;
export const WOKS = [222, 548] as const;
/** The first slam takes its time, the later ones start `skip` steps in. After `down` it covers everything until `sits`, then it lifts a little. */
export const SLAM = { skip: 60, warn: 210, down: 222, sits: 300, up: 486, gone: 526, gap: 128, damage: 30, low: 92 } as const;
/** Gas makes it crumble, and that takes `dies` steps. */
export const MOLD = { warn: 48, life: 640, damage: 4, burns: 170, dies: 18 } as const;
/** The middle of its eye over the street, and how much further it leans down after each broken gun. */
export const EYE = { x: 380, y: 50, leans: 15 } as const;
/** `lids` is how much a shut eye takes before it pops open. `gold` is how long it stays dizzy. Then what a hit is worth: on the lids, in the pupil, and a curd. */
export const LOOK = { lids: 44, pops: 34, gold: 210, lid: 0.3, pupil: 0.62, curd: 2.4, heavy: 1.5 } as const;
/** When somebody can turn a beam himself: from here to here. `reach` is how close he has to stand. */
export const TURN = { from: 98, to: 120, reach: 46, fresh: 16 } as const;
/** Two beams push: where it starts, what a press is worth, what it loses, and when somebody has to have won. */
export const PUSH = { from: 44, press: 9, loses: 0.42, long: 190 } as const;
/** How a beam went back. */
export const BACK = { wok: 1, bat: 2, push: 3, punt: 4, card: 5, wild: 6 } as const;
/** What a gun can take, and how much of it each answer costs. Fists are only fists. */
export const TOLL = { hp: 150, beam: 0.34, curd: 0.14, fist: 0.1, stuck: 0.26, big: 0.16, cheer: 45 } as const;
/** What comes off with the first, the second and the third gun: middle, height and width. The last one is a hole. */
export const SLABS = [
  [104, 188, 104],
  [600, 176, 128],
  [380, 234, 60],
] as const;
export const SLAB_FALLS = 74;

/** Owners of the floating things of this fight. */
export const OWN = { slab: 60, hole: 63, chin: 64, ledge: 65, shelf: 66 } as const;

export const RISES = { lamps: 40, each: 26, curve: 190, there: 470, opens: 470, looks: 486, finds: 548, name: 560, long: 640 } as const;
/** Before that: it takes the bowl out of the pot and moves into the small moon over the shops. */
export const MOVES = { goes: 40, hits: 92, green: 100, awake: 126, blue: 158, sinks: 176, gone: 216, x: 284, y: 78, from: 380 } as const;
/** Half a minute across it, and then it opens its eye. */
export const RUN = { long: 1740, eye: 1760, falls: 1900, slow: 3, fast: 4.6 } as const;

/** A curd for whoever flies: how often, and how long it is on its way. */
export const SWAT = { every: 66, air: 52 } as const;

/** The room inside. The bowl hangs in the middle, the four clamps around it. */
export const BOWL = { x: 380, y: 116 } as const;
export const CLAMPS = [
  { x: 150, y: 92 },
  { x: 636, y: 160 },
  { x: 560, y: 234 },
  { x: 470, y: 46 },
] as const;
export const KIND = { beam: 0, smash: 1, mold: 2, slam: 3 } as const;
export const ROOM = { wide: [34, 726], tight: [96, 676] } as const;
/** The hot pool in the middle of the floor after the first string. */
export const POOL = { from: 318, to: 430 } as const;
/** Steps of a regular's entrance: here he comes, that is what he does, and gone. */
export const GUEST = { comes: 0, does: 70, gone: 240 } as const;
/** The end of it. Everybody breathes in, everybody lets go, nothing at all, and light. */
export const END = { in: 40, out: 64, quiet: 128, light: 200 } as const;
/** What each of them costs, in shares of what the wok does. A card hits three things. */
export const WORTH = {
  [BACK.wok]: 1,
  [BACK.bat]: 1.2,
  [BACK.push]: 1.7,
  [BACK.punt]: 1.25,
  [BACK.card]: 0.6,
  [BACK.wild]: 1.15,
} as Readonly<Record<number, number>>;
/** The soft side, right over your heads while it sits on the street: how high it hangs, and what a hit is worth. */
export const SOFT = { high: 42, worth: 0.42 } as const;
/** What this crew has met before. Bits in `firsts`. */
export const MET = { slam: 24, mold: 25 } as const;

/**
 * The last stand. `cap` is the most Special anybody brings along, the rest has to be earned. Three attacks, `pause` steps apart, then `rests`
 * steps to breathe and to fill up. What fills it: a blister, for whoever bursts it and for his friends, a sock, a beam that goes back, a curd
 * that goes back, and a little bit every step.
 */
export const STAND = {
  from: 150,
  to: 610,
  cap: 25,
  pause: 96,
  rests: 190,
  blister: 7,
  friend: 3,
  sock: 4,
  turned: 14,
  curd: 7,
  drip: 0.01,
} as const;
/** The ring: four drum beats, then it is gold for about two seconds. Whoever lands one keeps it open for his friends. A miss costs half. */
export const NOW = { beat: 26, gold: 104, early: 10, wide: 126, chain: 300, left: 50 } as const;
/** Two hands: when they are there, when they meet, how long they stay, how far apart they start, and how high you have to be. */
export const CLAP = { locks: 30, meets: 84, gone: 114, half: 72, high: 74, damage: 24 } as const;
/** A beam that sweeps: how far it goes, and for how long it burns. */
export const SWEEP = { tag: 40, wide: 190, burns: 58 } as const;
/** The others come in, one second each. `hits` is where in that second it lands. */
export const BOYZ = { still: 30, each: 60, hits: 34, ends: 40 } as const;
/** Where golden blisters swell up. */
export const BLISTERS = [
  { x: 236, y: 138 },
  { x: 524, y: 138 },
  { x: 268, y: 196 },
  { x: 492, y: 196 },
  { x: 204, y: 112 },
  { x: 556, y: 112 },
] as const;

/** How far the ground of the moon is above the street. Everything up there stands on it. */
export const UP = -1700;
/** The piece of the street under each of them: when it breaks loose, how fast it goes up, and where it hangs in the climb. */
export const SLAB = { owner: 12, breaks: 58, wide: 64, high: 188, pace: 0.62, spots: [214, 392, 128, 500] } as const;
/** The jump from the last roof to the moon. `over` is how high above the ground they are when it hands over. */
export const LEAP = { x: 380, from: -992, jumps: 34, turns: 48, turned: 112, long: 124, over: 34 } as const;
/** The tunnel down from the eye into the room, and how they fall in it. `until` is where the room takes over. */
export const SHAFT = { x: 380, half: 124 } as const;
export const FALL = { slow: 4, fast: 7.4, steer: 2.7, until: -300 } as const;
/** The last string: it swings, it drops, and somebody is faster than you. */
export const GRAB = { dark: 10, drops: 40, caught: 78, back: 128, starts: 150 } as const;
