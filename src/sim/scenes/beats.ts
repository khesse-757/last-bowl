/** When the regulars get their moments. Nothing but numbers, so everybody can read them. */
export interface Beats {
  /** The flyer they saw, the job they took, what they were promised, and when it is over. */
  flyer: number;
  job: number;
  promise: number;
  end: number;
}
/** Every regular gets the same three pictures before the fight. In steps of the part. */
export const COO_TALE: Beats = { flyer: 170, job: 258, promise: 346, end: 440 };
export const HOG_TALE: Beats = { flyer: 1990, job: 2078, promise: 2166, end: 2260 };
export const CHAMP_TALE: Beats = { flyer: 80, job: 168, promise: 256, end: 350 };
/** And after it: they see what it was worth, then the ember in our tin, and then they say one thing. */
export interface Sees {
  from: number;
  to: number;
  /** The lie falls apart: a cold pot, no gold truck. */
  fake: number;
  tin: number;
  line: number;
  gone: number;
}
export const COO_SEES: Sees = { from: 196, to: 276, fake: 284, tin: 372, line: 392, gone: 520 };
export const HOG_SEES = { from: 24, to: 100, fake: 106, spin: 186, salute: 262, tin: 270, line: 282, gone: 400, off: 410, done: 460 } as const; // prettier-ignore
/** Something falls off his last machine at `breaks`. He tries it, because he is the Champ. */
export const CHAMP_SEES: Sees & { breaks: number } = { breaks: 70, from: 104, to: 196, fake: 104, tin: 204, line: 222, gone: 330 };

/** The golden horn on the bridge. `horn` is when it drops, `self` when a girder rings it for whoever did not dare. `long` and `short`
 *  are how long the bikes stay, and `again` is how long into the fight with the Hog it drops once more. */
export const BIKES = { horn: 150, self: 520, long: 1200, short: 540, again: 420 } as const;
