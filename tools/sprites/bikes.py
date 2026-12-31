"""Two motorbikes with opinions, the mopeds they meet, a purple trail, and one very big golden horn."""
import math

from convoy import DARK, GOLD, RUBBER, STEEL, wheel
from px import Px

W, H, FX, FY = 140, 92, 80, 68
RED = ["8f1c34", "ff3b4e"]
BLACK = ["1c1230", "3a2858", "6a5690"]
VIOLET = ["4a1f9c", "8a4cff", "d0a8ff"]
CREAM = ["c9a0dc", "fff0d8"]


def moto(t, tilt, red, air=False):
    """`tilt` is how far the front wheel is off the road, turned around the back one."""
    p = Px(W, H)
    c, s = math.cos(tilt), math.sin(tilt)
    # forward and up from where the back wheel touches the road
    at = lambda u, v: (FX - 23 + u * c - v * s, FY - 2 - u * s - v * c)
    main, dark = (RED, BLACK) if red else (VIOLET, BLACK)
    r = 11
    back, front = at(0, r), at(48, r - (3 if air else 0))
    # what comes out of the pipe
    for k in range(3 if not air else 1):
        q = (t + k * 1.4) % 4
        x, y = at(-16 - q * 6, 9 + q * 2)
        p.ellipse(x, y, 2.6 + q, 2.4 + q * 0.7, ["ffb52c", "fff3b8"] if q < 1.4 else (["c23a5e", "ff8a6a"] if red else ["6a3ac8", "b48cff"]))
    wheel(p, *back, r, t)
    wheel(p, *front, r, t)
    # fork, frame, engine
    p.limb(front, at(40, 32), 2.4, 2, STEEL, edge=DARK)
    p.limb(back, at(20, 14), 3, 4, STEEL[:3], edge=DARK)
    p.ellipse(*at(23, 15), 9, 8, STEEL, edge=DARK)
    p.limb(at(16, 8), at(-12, 11), 2.8, 3.6, STEEL[1:], edge=DARK)
    if red:  # pointy, low and in a hurry
        p.poly([at(-12, 30), at(2, 23), at(20, 22), at(24, 30), at(6, 29)], dark, (0, -0.4, 0.9), edge=DARK)
        p.poly([at(12, 27), at(30, 36), at(42, 33), at(54, 21), at(44, 18), at(34, 10), at(24, 14)], main, (0, -0.4, 0.9), edge=DARK)
        p.poly([at(28, 30), at(42, 29), at(50, 21), at(38, 23)], ["fff6d8"])
        p.poly([at(36, 36), at(44, 42), at(50, 29), at(42, 32)], ["7ad8ff", "d0f4ff"], edge=DARK)
    else:  # round, long and very calm
        p.ellipse(*at(0, 20), 13, 7, main, edge=DARK)
        p.limb(at(-4, 26), at(14, 25), 3.6, 4, dark, edge=DARK)
        p.ellipse(*at(27, 27), 12, 7, main, edge=DARK)
        p.ellipse(*at(48, 17), 12, 6, main, edge=DARK)
        p.poly([at(20, 29), at(34, 29), at(30, 25), at(18, 25)], CREAM)
        p.limb(at(38, 33), at(32, 43), 1.6, 1.4, STEEL, edge=DARK)
    x, y = at(50, 27) if red else at(44, 31)
    p.ellipse(x, y, 4, 4, GOLD, edge=DARK)
    p.dots([(x, y), (x + 1, y), (x, y - 1), (x + 1, y - 1)], "ffffff")
    p.limb(at(38, 33), at(33, 38), 1.8, 1.8, STEEL, edge=DARK)
    return p.finish(DARK)


def moped(t, a=0.0):
    """A sock on its way to work. `a` turns the whole thing in the air."""
    p = Px(72, 72)
    c, s = math.cos(a), math.sin(a)
    at = lambda u, v: (36 + u * c + v * s, (36 if a else 40) + u * s - v * c)
    for u in (-14, 14):
        p.ellipse(*at(u, -10), 6, 6, RUBBER, edge=DARK)
        p.ellipse(*at(u, -10), 2.6, 2.6, STEEL[:3])
    p.limb(at(-14, -4), at(10, -7), 4.5, 3.4, ["1f6a5a", "3fb08a", "a0f0d0"], edge=DARK)
    p.limb(at(12, -8), at(9, 10), 3, 2, ["1f6a5a", "3fb08a", "a0f0d0"], edge=DARK)
    p.limb(at(9, 10), at(4, 12), 1.4, 1.4, STEEL, edge=DARK)
    # the sock
    p.limb(at(-6, 0), at(-7, 14), 6.5, 7, ["a89ab8", "e8e0f0", "ffffff"], edge=DARK)
    p.limb(at(-4, 6), at(5, 10), 2.6, 2.2, ["e8e0f0"], edge=DARK)
    p.limb(at(-13, 6), at(-1, 6), 1.2, 1.2, ["ff4f6a"])
    p.ellipse(*at(-6, 21), 9, 7, ["c98a1c", "ffc83a", "fff0a0"], edge=DARK)
    if a:
        for d in (-3, 2):
            p.dots([at(-6 + d, 14), at(-5 + d, 14)], DARK)
        p.ellipse(*at(-4, 10), 2, 2.4, ["5a0c1c"])
    else:
        p.dots([at(-6, 15), at(-6, 14), at(-2, 15), at(-2, 14)], DARK)
        p.dots([at(17, 2), at(18, 2), at(17, 1), at(18, 1)], "fff0a8")
    return p.finish(DARK)


def trail(t):
    """A ribbon that burns. 24 wide, so pieces of it join up."""
    p = Px(48, 48)
    for x in range(-6, 60, 6):
        a = (x / 24 + t / 4) * math.tau
        y = 30 + math.sin(a) * 3
        p.ellipse(x, y - 4, 6, 11 + math.sin(a * 2) * 3, ["6a2fd8"])
        p.ellipse(x, y - 1, 5, 7 + math.sin(a * 2 + 1) * 2, ["a066ff"])
        p.ellipse(x, y + 2, 5, 3.4, ["f4e4ff"])
    for k in range(2):
        q = (t * 3 + k * 6) % 14
        p.dots([(14 + k * 13, 18 - q), (15 + k * 13, 18 - q)], "f4e4ff")
    a = (p.a[:, 12:36, None] * 255).astype("uint8")
    import numpy as np
    c = np.dstack([p.c[:, 12:36], a])
    n = np.zeros_like(c)
    n[..., :3] = (128, 128, 255)
    n[..., 3] = c[..., 3]
    return c, n


def horn(t, blow=False):
    """Gold, dented, and louder than it looks."""
    p = Px(96, 84)
    s = 3 if blow else 0
    p.limb((50, 4), (50, 20), 1.4, 1.4, STEEL, edge=DARK)
    p.limb((30, 4), (34, 22), 1.4, 1.4, STEEL, edge=DARK)
    p.ellipse(20, 34, 9 - s, 12 + s, ["8f1c34", "e5384f", "ff9a9a"], edge=DARK)
    p.limb((28, 34), (56, 30), 5, 8, GOLD, edge=DARK)
    p.poly([(52, 22), (74, 6 - s), (80, 10), (80, 50), (74, 54 + s), (52, 40)], GOLD, (0, -0.4, 0.9), edge=DARK, round_x=0.5)
    p.ellipse(78, 30, 6, 24 + s, ["7a3e0c", "c98a1c"], edge=DARK)
    p.ellipse(79, 30, 3.4, 18, ["3a1c10"])
    p.limb((36, 28), (52, 24), 1.6, 2, ["fff8c8"])
    for k in range(3):  # shines, so nobody has to ask
        a = t * 0.8 + k * 2.1
        x, y = 48 + math.cos(a) * 22, 30 + math.sin(a) * 14
        p.dots([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], "ffffff")
    return p.finish(DARK)


def bikes(red):
    return ({"go": [(moto(t, 0, red), 3) for t in range(2)], "up": [(moto(t, 0.38, red), 3) for t in range(2)], "air": [(moto(t, 0.2, red, True), 3) for t in range(2)],
             "down": [(moto(t, -0.16, red, True), 3) for t in range(2)]}, (FX, FY))


SHEETS = {
    "bikered": bikes(True),
    "bikeink": bikes(False),
    "moped": ({"go": [(moped(t), 4) for t in range(1)], "fly": [(moped(0, 0.01 + k * math.tau / 8), 3) for k in range(8)]}, (36, 56)),
    "inktrail": ({"loop": [(trail(t), 3) for t in range(4)]}, (12, 36)),
    "goldhorn": ({"loop": [(horn(t), 5) for t in range(4)], "blow": [(horn(t, True), 3) for t in range(2)]}, (50, 60)),
}
