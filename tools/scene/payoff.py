"""The drawn pictures after the last fight: a spoon, an ember, a window, one bowl for four, and a light across the water. `payoff.py <out dir>`"""
import math
import sys
from pathlib import Path

import numpy as np
from bow import PH, PW, WALK, home, photo, polaroid, recipe, wall
from fifth import bigger, fifth
from paint import Paint
from PIL import Image
from story import H, W, far_fort, glow, pot, street, table


def spoon(t):
    """0 it hangs over a cold pot, 1 it tips, 2 a drop, 3 the ember has heard, 4 and 5 it is alight."""
    p = pot(t, (0, 0, 0, 1, 2, 3, 3)[t])
    if t < 5:
        lean = (0, 5, 9, 9, 9)[t]
        p.line(480, -6, 346, 40 + lean, "1a1026", 13)
        p.line(480, -6, 346, 40 + lean, "b98a5a", 9)
        p.line(480, -9, 348, 37 + lean, "e8c08a", 3)
        p.blob(330, 42 + lean, 30, 14, "1a1026")
        p.blob(330, 41 + lean, 28, 12, "a8743a")
        if t < 3:
            p.blob(329 - lean, 38 + lean, 22 - t * 3, 7 - t, "ffb84a")
            p.blob(324 - lean, 36 + lean, 11 - t * 2, 3, "fff3b8")
            glow(p, 328, 42, 78, 52, "ffc145", 0.4)
        # the sleeve of somebody who has done this before
        p.line(560, -30, 470, 2, "1a1026", 38)
        p.line(560, -30, 470, 2, "2f6a7a", 34)
        p.blob(462, 4, 17, 15, "1a1026")
        p.blob(462, 4, 15, 13, "ffcfa4")
    if t == 2:
        p.blob(310, 68, 5, 8, "ffb84a")
        p.blob(309, 66, 2, 4, "fff3b8")
    return p


def big(p, art, x, y, k):
    """Another drawing, twice as large, on the same grid as everything here."""
    a = np.repeat(np.repeat(art.a, k, 0), k, 1)
    x0, y0 = max(0, x), max(0, y)
    a = a[y0 - y : y0 - y + H - y0, x0 - x : x0 - x + W - x0]
    m = a[..., 3] > 0
    p.a[y0 : y0 + a.shape[0], x0 : x0 + a.shape[1]][m] = a[m]


def lights(t):
    return street(t, t > 0)


def shared(t):
    return table(t, True)


def fort(t):
    """What is still missing, who has it, and somebody who has seen us coming."""
    p = Paint(W, H, 12)
    p.bands([(0, "0b0d2c"), (80, "1a1650"), (150, "3a2470"), (206, "6a3a84"), (224, "6a3a84")])
    for _ in range(110):
        p.dot(p.r.randrange(W), p.r.randrange(170), p.r.choice(["5a63b0", "8fa0e8", "e8ecff"]))
    lamp = (90 + 149 * 2, -2 + 33 * 2)
    # dark, on, at us, and then it goes round and shows who lives there
    side = (None, None, 0, -1, 1, 0)[t]
    if side:
        p.poly([lamp, (lamp[0] + side * 420, 6), (lamp[0] + side * 420, 92)], "5a4a94")
        p.poly([lamp, (lamp[0] + side * 420, 26), (lamp[0] + side * 420, 74)], "8a78bc")
    big(p, far_fort(), 90, -2, 2)
    if t == 0:
        p.rect(lamp[0] - 9, lamp[1] - 8, 18, 18, "2a2040")
    bigger(p, lamp, t)
    if side == 0:
        p.blob(*lamp, 26, 22, "ffe27a")
        p.blob(*lamp, 17, 14, "fffbe0")
    p.rect(0, 222, W, H - 222, "2a2466")
    for i in range(130):
        y = p.r.randrange(224, H)
        p.rect(p.r.randrange(W), y, p.r.randrange(6, 26), 1, p.r.choice(["4a3f94", "6a54aa", "ff8f9a", "3a3280"]))
    # broth, cutlet, egg and chili, each in a bubble of its own
    for n, (x, y) in enumerate(((52, 124), (118, 60), (508, 58), (584, 122))):
        y += round(math.sin(t * 1.57 + n) * 2)
        p.blob(x, y, 30, 30, "1a1030")
        p.blob(x, y, 28, 28, "5f7426")
        p.blob(x, y, 24, 24, "8fa032")
        p.blob(x - 9, y - 10, 7, 5, "e8f27a")
        if n == 0:
            p.poly([(x - 14, y - 4), (x + 14, y - 4), (x + 9, y + 11), (x - 9, y + 11)], "1a1030")
            p.poly([(x - 12, y - 3), (x + 12, y - 3), (x + 8, y + 9), (x - 8, y + 9)], "e8ecff")
            p.blob(x, y - 4, 13, 4, "f0a03c")
        elif n == 1:
            p.blob(x, y + 1, 16, 11, "1a1030")
            p.blob(x, y + 1, 14, 9, "c2742c")
            for k in range(4):
                p.line(x - 8 + k * 6, y - 6, x - 10 + k * 6, y + 8, "ffdca0", 2)
        elif n == 2:
            p.blob(x, y + 1, 13, 15, "1a1030")
            p.blob(x, y + 1, 11, 13, "ffffff")
            p.blob(x, y + 3, 6, 6, "ff9a2c")
        else:
            p.poly([(x - 10, y - 5), (x + 10, y - 5), (x + 8, y + 12), (x - 8, y + 12)], "1a1030")
            p.poly([(x - 8, y - 4), (x + 8, y - 4), (x + 6, y + 10), (x - 6, y + 10)], "e5384f")
            p.rect(x - 10, y - 11, 20, 6, "ffc145")
    return p


PICTURES = {"payoff-spoon": (spoon, 7), "payoff-lights": (lights, 3), "payoff-shared": (shared, 5), "payoff-recipe": (recipe, 5), "payoff-fifth": (fifth, 12), "payoff-photo": (photo, 7), "payoff-wall": (wall, 4), "payoff-home": (home, WALK), "payoff-fort": (fort, 6)}

if __name__ == "__main__":
    out = Path(sys.argv[1])
    # the same picture on its own, for the main screen
    own = Paint(PW + 18, PH + 34)
    polaroid(own, 1, 1, 4)
    own.save(out / "polaroid.png")
    for name, (make, count) in PICTURES.items():
        whole = np.concatenate([make(t).a[..., :3] for t in range(count)])
        Image.fromarray(whole).quantize(128, dither=Image.Dither.NONE).save(out / f"story-{name}.png", optimize=True)
