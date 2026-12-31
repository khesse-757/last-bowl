/** When the regulars get their moments. Nothing but numbers, so everybody can read them. */
export interface Beats {
  /** What the regular had on their mind, the lie, and when it is over. */
  mind: number;
  lie: number;
  end: number;
}
/** Every regular gets the same three pictures: what I love, who took it (a lie), and later the truth. In steps of the part. */
export const COO_TALE: Beats = { mind: 170, lie: 255, end: 350 };
export const HOG_TALE: Beats = { mind: 1990, lie: 2080, end: 2175 };
export const CHAMP_TALE: Beats = { mind: 80, lie: 165, end: 260 };
/** And the moment they see it glow in the belly of somebody else. */
export const COO_SEES = { from: 196, to: 280 } as const;
export const HOG_SEES = { from: 24, to: 100, spin: 100, salute: 175, off: 270, done: 320 } as const;
export const CHAMP_SEES = { from: 196, to: 262 } as const;

/** The golden horn on the bridge. `horn` is when it drops, `self` when a girder rings it for whoever did not dare. `long` and `short`
 *  are how long the bikes stay, and `again` is how long into the fight with the Hog it drops once more. */
export const BIKES = { horn: 150, self: 520, long: 1200, short: 540, again: 420 } as const;
