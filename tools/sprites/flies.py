"""Fruit Fly Cloud: about forty flies that agreed on one face."""
import math

from px import Px

W, H, FX, FY = 80, 72, 40, 60
DARK = "1a1026"
FLY = ["5a2440", "a8405a", "ff8a5c"]


def fly(p, x, y, t, size=1):
    p.ellipse(x, y, 1.6 + size * 0.5, 1.3 + size * 0.5, FLY, edge=DARK)
    p.dots([(x + 1, y - 1)], "ff3b4e")
    up = 2 if t % 2 else 1
    p.dots([(x - 1, y - 1 - up), (x, y - 1 - up), (x - 2, y - up)], "d6f4ff")


def cloud(t, spread=1.0, mood="mad", hole=0.0, long=1.0):
    p = Px(W, H)
    cx, cy = FX, FY - 14
    for i in range(34):
        a = i * 2.399 + t * 0.55 * (1 if i % 2 else -1)
        r = (3 + (i / 34) ** 0.6 * 13) * spread
        x, y = cx + math.cos(a) * r * long, cy + math.sin(a) * r * 0.86
        if hole:  # they step aside, up and down
            y += (hole if y > cy else -hole)
        elif abs(x - cx - 2) < 8 and abs(y - cy) < 6 and mood:
            continue
        fly(p, x, y, t + i, i % 3 == 0)
    if mood and not hole:
        # the face: eyes and a mouth made of flies that had the most practice
        for s in (-5, 6):
            p.ellipse(cx + 1 + s, cy - 2, 3.4, 3.6, ["fff8c8"], edge=DARK)
            p.dots([(cx + 2 + s, cy - 2), (cx + 3 + s, cy - 2), (cx + 2 + s, cy - 1), (cx + 3 + s, cy - 1)], "c2203a" if mood == "mad" else DARK)
        wide = 5 if mood == "bite" else 3
        p.poly([(cx - 4, cy + 4), (cx + 8, cy + 4), (cx + 6, cy + 4 + wide), (cx - 2, cy + 4 + wide)], ["3a0c14"], edge=DARK)
        p.dots([(cx - 2 + i * 3, cy + 4) for i in range(4)], "ffffff")
    return p.finish(DARK)


CLIPS = {
    "idle": [(cloud(t), 1) for t in range(4)],
    "warn": [(cloud(t, 0.8 - t * 0.04, "bite"), 1) for t in range(4)],
    "act": [(cloud(t, 0.9, "bite", long=1.35), 1) for t in range(3)],
    "gap": [(cloud(t, 1, None, 8 + t % 2), 1) for t in range(3)],
    "hurt": [(cloud(t, 1.25 + t * 0.15, None), 1) for t in range(3)],
}
FOOT = (FX, FY)
