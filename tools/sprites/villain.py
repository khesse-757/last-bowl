"""The Stink, whole: one body, two eyes, a lot of teeth, and the last bowl glowing in its belly wherever it goes."""
import math

from px import Px
from stinky import DARK, STINK

CLAY = ["8f1c34", "c9283f", "ff5f6b"]
GLOW = ["ffb52c", "ffe27a", "fff8c8"]


def dinner(p, x, y, k=1.0, t=0):
    """The last bowl. It is always warm, and always the brightest thing in the picture."""
    for i in range(10):  # rays, long and short by turns
        a = i / 10 * math.tau + (t % 2) * 0.31
        r = (15 if (i + t) % 2 else 18) * k
        p.poly([(x + math.cos(a - 0.16) * 8 * k, y + math.sin(a - 0.16) * 8 * k), (x + math.cos(a) * r, y + math.sin(a) * r), (x + math.cos(a + 0.16) * 8 * k, y + math.sin(a + 0.16) * 8 * k)], [GLOW[0]])
    p.ellipse(x, y, 13 * k, 12 * k, GLOW)
    p.poly([(x - 10 * k, y), (x + 10 * k, y), (x + 6 * k, y + 8 * k), (x - 6 * k, y + 8 * k)], CLAY, (0, -0.3, 0.9), edge=DARK, round_x=0.6)
    p.ellipse(x, y, 10 * k, 3.2 * k, ["ffb84a", "ffe9a0"], edge=DARK)
    p.ellipse(x - 3 * k, y - 1.4 * k, 3.4 * k, 2.3 * k, ["ffffff"])
    p.ellipse(x - 3 * k, y - 1.4 * k, 1.5 * k, 1.2 * k, ["ff9a1c"])
    for s in (3, 6):
        p.limb((x + s * k, y), (x + (s + 1) * k, y - 6 * k), 1.2 * k, 0.9 * k, ["5fbf3c"])


def eyes(p, x, y, mood, t, k=1.0):
    for s in (-1, 1):
        ex = x + s * 13 * k
        if mood == "hurt":
            # squeezed shut, like > and <
            for dy in (-5, 5):
                p.limb((ex + s * 6 * k, y + dy * k), (ex - s * 5 * k, y), 1.6, 1.6, [DARK])
            continue
        p.ellipse(ex, y, 8.5 * k, 7.5 * k, ["fff8c8"], edge=DARK)
        p.ellipse(ex + 3 * k, y + 1.5 * k, 3 * k, 3.6 * k, ["c2203a", DARK])
        p.dots([(ex + 1 * k, y - 1)], "ffffff")
        drop = 4 * k if mood == "tired" else 0
        inner, outer = (y - 3 * k, y - 11 * k) if mood != "tired" else (y - 8 * k + drop, y - 3 * k + drop)
        p.poly([(ex - s * 9 * k, inner), (ex + s * 10 * k, outer), (ex + s * 10 * k, outer - 4 * k), (ex - s * 9 * k, inner - 6 * k)], STINK[:2], edge=DARK)


def teeth(p, x, y, wide, open_, t):
    p.poly([(x - wide, y), (x + wide, y), (x + wide * 0.72, y + open_), (x - wide * 0.72, y + open_)], ["1a0c1c", "3a1230"], round_x=0.6, edge=DARK)
    n = 5
    for k in range(n):
        tx = x - wide + wide * 2 * (k + 0.5) / n
        p.poly([(tx - wide / n + 0.5, y), (tx + wide / n - 0.5, y), (tx, y + min(open_ * 0.8, 6))], ["fff7e2"], edge=DARK)


def body(t, mood="fly"):
    """It rushes to the right. The tail is what you smell afterwards."""
    p = Px(176, 128)
    x, y = 112, 58
    w = math.sin(t / 4 * math.tau)
    for i in range(9):  # the tail, thinner and thinner
        q = i / 8
        p.ellipse(x - 30 - q * 62, y + 12 + math.sin(t / 4 * math.tau + i * 0.9) * 7 * q + q * 10, 20 - q * 15, 17 - q * 13, STINK[1:4])
    for i in range(13):
        a = i / 13 * math.tau
        r = 1 + 0.06 * math.sin(t * 1.57 + i * 2.3)
        p.ellipse(x + math.cos(a) * 31 * r, y + 4 + math.sin(a) * 30 * r, 13, 12, STINK[1:4])
    p.ellipse(x, y + 4, 35, 33, STINK[1:4])
    if mood == "hurt":  # both hands over where the ears would be
        for s in (-1, 1):
            p.limb((x + s * 38, y + 22), (x + s * 34, y - 12), 6, 6, STINK[2:], edge=STINK[0])
            p.ellipse(x + s * 32, y - 14, 9, 9, STINK[2:], edge=DARK)
    else:  # one arm reaching ahead
        p.limb((x + 28, y + 14), (x + 46 + w * 3, y + 6 - w * 4), 7, 5, STINK[2:], edge=STINK[0])
        for k in (-7, 0, 7):
            p.limb((x + 46 + w * 3, y + 6 - w * 4), (x + 55 + w * 3, y + 4 + k - w * 4), 3, 2.2, STINK[2:], edge=STINK[0])
    eyes(p, x + 2, y - 13, mood, t)
    if mood == "hurt":
        teeth(p, x + 2, y - 3, 15, 9, t)
    else:
        teeth(p, x + 4, y - 4, 17, 7 + t % 2 * 2, t)
    p.ellipse(x + 1, y + 23, 17, 14, STINK[3:], edge=STINK[1])
    dinner(p, x + 1, y + 22, 0.95, t)
    return p.finish(DARK)


def tired(t):
    """What is left of it when its machines are gone. Small, saggy, out of breath. The bowl is nearly bigger than it is."""
    p = Px(112, 80)
    x, y = 58, 46
    sag = t % 2
    for i in range(6):
        p.ellipse(x - 24 - i * 5, y + 20 + i * 0.6, 8 - i, 6 - i * 0.7, STINK[1:4])
    for i in range(9):
        a = i / 9 * math.tau
        p.ellipse(x + math.cos(a) * 19, y + 8 + sag + math.sin(a) * (16 - sag), 8, 8, STINK[1:4])
    p.ellipse(x, y + 8 + sag, 21, 19 - sag, STINK[1:4])
    eyes(p, x + 1, y - 4 + sag, "tired", t, 0.72)
    p.limb((x - 6, y + 5 + sag), (x + 9, y + 6 + sag), 1.4, 1.4, [DARK])
    p.ellipse(x + 3, y + 8 + sag, 3, 3 + sag, ["d9e85c"], edge=DARK)
    dinner(p, x + 1, y + 18 + sag, 0.8, t)
    # a drop of sweat
    p.ellipse(x + 25, y - 14 + t * 4, 2, 3, ["9be8ff"], edge=DARK)
    return p.finish(DARK)


def held(t):
    """The bowl alone, inside whatever carries it."""
    p = Px(64, 64)
    p.ellipse(32, 32, 20, 18, STINK[3:], edge=STINK[1])
    dinner(p, 32, 32, 1.15, t)
    return p.finish(DARK)


def belly(t):
    """The same bowl, seen through a cheese that is a good deal smaller."""
    p = Px(40, 40)
    p.ellipse(20, 20, 10.5, 9.5, ["ffb52c", "ffe27a", "fff8c8"], edge="8a4a12")
    dinner(p, 20, 20, 0.62, t)
    return p.finish("8a4a12")


SHEETS = {
    "belly": ({"loop": [(belly(t), 3) for t in range(2)]}, (20, 20)),
    "villain": ({"fly": [(body(t), 1) for t in range(4)], "hurt": [(body(t, "hurt"), 1) for t in range(4)]}, (112, 96)),
    "tired": ({"loop": [(tired(t), 5) for t in range(2)]}, (58, 74)),
    "held": ({"loop": [(held(t), 3) for t in range(2)]}, (32, 32)),
}
