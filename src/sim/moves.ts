/** Every swing. Times in milliseconds, distances in world pixels. Freeze and shake grow with the hit. */
export const defaultMoves = () => ({
  hammer1: {
    startMs: 100,
    hitMs: 50,
    endMs: 180,
    damage: 16,
    freezeMs: 65,
    shake: 2,
    push: 95,
    lift: 60,
    stunMs: 330,
    reach: 50,
    high: 44,
    lunge: 95,
  },
  hammer2: {
    startMs: 100,
    hitMs: 50,
    endMs: 190,
    damage: 17,
    freezeMs: 75,
    shake: 3,
    push: 70,
    lift: 130,
    stunMs: 380,
    reach: 50,
    high: 56,
    lunge: 95,
  },
  hammer3: {
    startMs: 220,
    hitMs: 66,
    endMs: 330,
    damage: 38,
    freezeMs: 100,
    shake: 6,
    push: 215,
    lift: 330,
    stunMs: 700,
    reach: 62,
    high: 60,
    lunge: 130,
  },
  jab1: {
    startMs: 50,
    hitMs: 34,
    endMs: 100,
    damage: 3.6,
    freezeMs: 60,
    shake: 1,
    push: 45,
    lift: 0,
    stunMs: 420,
    reach: 36,
    high: 36,
    lunge: 70,
  },
  jab2: {
    startMs: 50,
    hitMs: 34,
    endMs: 100,
    damage: 3.6,
    freezeMs: 60,
    shake: 1,
    push: 45,
    lift: 0,
    stunMs: 420,
    reach: 36,
    high: 36,
    lunge: 70,
  },
  jab3: {
    startMs: 84,
    hitMs: 50,
    endMs: 170,
    damage: 8,
    freezeMs: 80,
    shake: 2,
    push: 165,
    lift: 130,
    stunMs: 700,
    reach: 40,
    high: 40,
    lunge: 110,
  },
  hammerLow: {
    startMs: 110,
    hitMs: 50,
    endMs: 210,
    damage: 17,
    freezeMs: 70,
    shake: 2,
    push: 60,
    lift: 170,
    stunMs: 420,
    reach: 54,
    high: 30,
    lunge: 0,
  },
  tackle: {
    startMs: 66, hitMs: 130, endMs: 120, damage: 9, freezeMs: 60, shake: 1, push: 50, lift: 0, stunMs: 460, reach: 38, high: 30, lunge: 245,
  }, // prettier-ignore
  flick: {
    startMs: 60, hitMs: 50, endMs: 130, damage: 8, freezeMs: 60, shake: 1, push: 30, lift: 210, stunMs: 520, reach: 38, high: 52, lunge: 70,
  }, // prettier-ignore
  volley: {
    startMs: 130, hitMs: 60, endMs: 220, damage: 20, freezeMs: 95, shake: 4, push: 290, lift: 190, stunMs: 700, reach: 46, high: 58, lunge: 120,
  }, // prettier-ignore
  heelAir: {
    startMs: 66, hitMs: 84, endMs: 120, damage: 10, freezeMs: 60, shake: 2, push: 80, lift: 40, stunMs: 420, reach: 38, high: 48, lunge: 0,
  }, // prettier-ignore
  tackleLow: {
    startMs: 60, hitMs: 50, endMs: 140, damage: 8, freezeMs: 60, shake: 1, push: 50, lift: 90, stunMs: 420, reach: 42, high: 28, lunge: 0,
  }, // prettier-ignore
  spin1: {
    startMs: 66, hitMs: 50, endMs: 120, damage: 10, freezeMs: 60, shake: 1, push: 40, lift: 0, stunMs: 420, reach: 40, high: 46, lunge: 95,
  }, // prettier-ignore
  spin2: {
    startMs: 66, hitMs: 50, endMs: 120, damage: 10, freezeMs: 65, shake: 2, push: 40, lift: 60, stunMs: 420, reach: 42, high: 54, lunge: 95,
  }, // prettier-ignore
  spin3: {
    startMs: 90, hitMs: 84, endMs: 160, damage: 15, freezeMs: 85, shake: 3, push: 130, lift: 150, stunMs: 560, reach: 46, high: 56, lunge: 110,
  }, // prettier-ignore
  spinAir: {
    startMs: 60, hitMs: 110, endMs: 110, damage: 12, freezeMs: 60, shake: 2, push: 90, lift: 60, stunMs: 420, reach: 38, high: 50, lunge: 0,
  }, // prettier-ignore
  spinLow: {
    startMs: 66, hitMs: 60, endMs: 130, damage: 10, freezeMs: 60, shake: 1, push: 50, lift: 110, stunMs: 420, reach: 44, high: 28, lunge: 0,
  }, // prettier-ignore
  jabLow: {
    startMs: 50, hitMs: 34, endMs: 120, damage: 4, freezeMs: 60, shake: 1, push: 40, lift: 0, stunMs: 420, reach: 38, high: 28, lunge: 0,
  }, // prettier-ignore
  hammerAir: {
    startMs: 100, hitMs: 84, endMs: 190, damage: 17, freezeMs: 75, shake: 3, push: 110, lift: 60, stunMs: 420, reach: 48, high: 52, lunge: 0,
  }, // prettier-ignore
  /** COACH's dive punch. `hitMs` is the longest it can last. */
  dive: {
    startMs: 90, hitMs: 620, endMs: 0, damage: 26, freezeMs: 85, shake: 4, push: 230, lift: 210, stunMs: 620, reach: 16, high: 50, lunge: 0,
  }, // prettier-ignore
});
