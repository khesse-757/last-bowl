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
export const SLAM = { warn: 112, down: 124, sits: 142, up: 340, gone: 380, gap: 128, damage: 30, low: 92 } as const;
export const MOLD = { warn: 48, life: 640, damage: 4, burns: 170 } as const;
/** What a gun can take, and how much of it each answer costs. Fists are only fists. */
export const TOLL = { hp: 150, beam: 0.34, curd: 0.14, fist: 0.05, stuck: 0.26, big: 0.16, cheer: 45 } as const;
/** What comes off with the first, the second and the third gun: middle, height and width. The last one is a hole. */
export const SLABS = [
  [104, 188, 104],
  [600, 176, 128],
  [380, 234, 60],
] as const;
/** The bit in `firsts` that says two guns are gone for good. Losing after that starts with the other two. */
export const HALF_WAY = 29;
export const SLAB_FALLS = 74;

/** Owners of the floating things of this fight. */
export const OWN = { slab: 60, hole: 63, chin: 64, ledge: 65, shelf: 66 } as const;

export const RISES = { lamps: 40, each: 26, curve: 190, there: 470, opens: 470, looks: 486, finds: 548, name: 560, long: 640 } as const;
/** Before that: it takes the bowl out of the pot and moves into the small moon over the shops. */
export const MOVES = { goes: 40, hits: 92, green: 100, awake: 126, blue: 158, sinks: 176, gone: 216, x: 284, y: 78, from: 380 } as const;
/** Half a minute across it, and then it opens its eye. */
export const RUN = { long: 1740, eye: 1760, falls: 1900, slow: 3, fast: 4.6 } as const;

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
