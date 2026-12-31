"""The Road Hog: a boar on a chopper, with a plunger, who believes that roads are a kind of property."""
import math

from convoy import DARK, GOLD, RUBBER, STEEL, WOOD, flat, wheel
from px import Px

W, H, FX, FY = 224, 172, 104, 160
HIDE = ["6a2f3c", "a8564a", "dc8a68", "ffc09a"]
SNOUT = ["b8566a", "f08fa0", "ffc8cc"]
LEATHER = ["1c1230", "3a2858", "5f4688"]
PAINT = ["8f1c14", "e8502a", "ffa24a"]
PINK = ["a82440", "ff5f6b", "ffb0b0"]


def plunger(p, a, b):
    """From the hand to the rubber end."""
    p.limb(a, b, 2.2, 2.2, WOOD, edge=DARK)
    d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
    ux, uy = (b[0] - a[0]) / d, (b[1] - a[1]) / d
    x, y = b
    pts = [(x - uy * 4, y + ux * 4), (x + ux * 9 - uy * 10, y + uy * 9 + ux * 10), (x + ux * 12 - uy * 10, y + uy * 12 + ux * 10), (x + ux * 12 + uy * 10, y + uy * 12 - ux * 10), (x + ux * 9 + uy * 10, y + uy * 9 - ux * 10), (x + uy * 4, y - ux * 4)]
    p.poly(pts, PINK[1:], edge=DARK)


def chopper(p, t, lean, lift):
    y = FY - 14 - lift
    # a back wheel like a barrel, a front one far too far away
    p.ellipse(FX - 40, y - 1, 16, 14, [DARK])
    wheel(p, FX - 40, y, 14, t)
    wheel(p, FX + 58, y - lean, 12, t)
    p.limb((FX + 58, y - lean), (FX + 24, y - 44), 2.6, 2.6, STEEL, edge=DARK)
    p.limb((FX + 24, y - 44), (FX + 10, y - 58), 2, 2, STEEL, edge=DARK)
    p.limb((FX - 40, y), (FX + 14, y - 8), 4, 4, STEEL[:3], edge=DARK)
    p.limb((FX + 14, y - 8), (FX + 26, y - 40), 3.4, 3, STEEL[:3], edge=DARK)
    # engine, pipes, a tank with flames
    p.ellipse(FX - 2, y - 10, 13, 11, STEEL, edge=DARK)
    for k in range(4):
        p.limb((FX - 10, y - 16 + k * 4), (FX + 6, y - 16 + k * 4), 0.8, 0.8, [DARK])
    for k in (0, 6):
        p.limb((FX - 6, y - 3 + k), (FX - 62, y - 8 + k), 2.8, 3.4, STEEL[1:], edge=DARK)
    p.ellipse(FX + 10, y - 27, 17, 8, PAINT, edge=DARK)
    p.poly([(FX - 2, y - 27), (FX + 12, y - 31), (FX + 6, y - 27), (FX + 14, y - 24)], ["ffe27a"])
    p.limb((FX - 38, y - 22), (FX - 8, y - 20), 5, 5, LEATHER, edge=DARK)
    for k in range(3):  # what comes out of the pipes
        q = (t + k * 1.3) % 4
        p.ellipse(FX - 70 - q * 6, y - 6 - q * 3, 3 + q, 3 + q * 0.8, ["7a6a9a", "c9b8e0"])


def boar(p, x, y, mood, arm, reach):
    # belly, vest, one boot on a peg
    p.limb((x - 4, y + 24), (x + 20, y + 34), 8, 7, LEATHER, edge=DARK)
    p.limb((x + 20, y + 34), (x + 18, y + 45), 7, 5.5, LEATHER, edge=DARK)
    p.ellipse(x + 21, y + 47, 9, 5, RUBBER, edge=DARK)
    p.ellipse(x - 2, y + 10, 25, 24, HIDE, edge=DARK)
    p.ellipse(x + 8, y + 15, 15, 16, HIDE[1:])
    p.poly([(x - 26, y - 4), (x - 8, y - 14), (x + 2, y + 2), (x - 2, y + 32), (x - 20, y + 30)], LEATHER, (-0.3, -0.2, 0.9), edge=DARK, round_x=0.6)
    p.poly([(x + 14, y - 10), (x + 24, y + 4), (x + 21, y + 24), (x + 15, y + 6)], LEATHER, edge=DARK)
    # a patch on the vest: a road, obviously his
    p.ellipse(x - 13, y + 10, 7, 7, ["f0dfbd"], edge=DARK)
    p.poly([(x - 16, y + 15), (x - 14, y + 5), (x - 12, y + 5), (x - 10, y + 15)], ["3a2858"])
    # head: mostly snout
    hx, hy = x + 14, y - 21
    p.poly([(hx - 17, hy - 6), (hx - 25, hy - 16), (hx - 9, hy - 13)], HIDE, edge=DARK)
    p.ellipse(hx, hy, 18, 16, HIDE, edge=DARK)
    p.ellipse(hx + 17, hy + 5, 10, 9, SNOUT, edge=DARK)
    p.dots([(hx + 21, hy + 3), (hx + 21, hy + 4), (hx + 25, hy + 3), (hx + 25, hy + 4), (hx + 21, hy + 5), (hx + 25, hy + 5)], "5a1c2c")
    p.poly([(hx + 5, hy + 11), (hx + 9, hy - 3), (hx + 12, hy + 11)], ["fff7e2"], edge=DARK)
    if mood == "x":
        for s in (-3, 9):
            p.limb((hx + s - 3, hy - 7), (hx + s + 3, hy - 1), 1, 1, [DARK])
            p.limb((hx + s + 3, hy - 7), (hx + s - 3, hy - 1), 1, 1, [DARK])
        p.ellipse(hx + 11, hy + 14, 5, 3.5, ["5a0c1c"], edge=DARK)
    else:  # shades, always, at night
        p.poly([(hx - 8, hy - 8), (hx + 15, hy - 7), (hx + 14, hy), (hx + 6, hy + 1), (hx + 3, hy - 3), (hx, hy + 1), (hx - 7, hy)], ["ff9a3c" if mood == "go" else "2c1a4a"], edge=DARK)
        p.dots([(hx - 4, hy - 6), (hx - 3, hy - 6), (hx + 8, hy - 5), (hx + 9, hy - 5)], "ffffff")
        p.limb((hx + 2, hy + 12), (hx + 13, hy + 14 - (3 if mood == "go" else 0)), 1.3, 1.3, [DARK])
    # helmet with a mohawk made from a broom
    p.poly([(hx - 17, hy - 5), (hx - 14, hy - 17), (hx - 2, hy - 23), (hx + 11, hy - 17), (hx + 15, hy - 8)], STEEL, (-0.3, -0.5, 0.8), edge=DARK, round_x=0.7)
    for k in range(6):
        a = hx - 13 + k * 4.4
        p.limb((a, hy - 17 - (3 if 0 < k < 5 else 0)), (a - 4, hy - 28 - (3 if 0 < k < 4 else 0)), 1.8, 1.2, GOLD, edge=DARK)
    # arms: the far one steers, the near one has opinions
    p.limb((x + 16, y), (x + 29, y + 9), 6, 5, HIDE[1:], edge=DARK)
    p.ellipse(x + 31, y + 10, 5.5, 5, HIDE[1:], edge=DARK)
    ax, ay = x - 6, y - 1
    if reach:
        plunger(p, (ax + arm[0] - 16, ay + arm[1] - (reach[1] - arm[1]) * 0.2), (ax + reach[0], ay + reach[1]))
    p.limb((ax, ay), (ax + arm[0], ay + arm[1]), 7.5, 5.5, HIDE[1:], edge=DARK)
    p.ellipse(ax + arm[0], ay + arm[1], 6.5, 6, HIDE[1:], edge=DARK)


def hog(t=0, mood="calm", lean=0, lift=0, arm=(16, 16), reach=None, dx=0, dy=0, stars=0, junk=False):
    p = Px(W, H)
    chopper(p, t, lean, lift)
    x, y = FX - 14 + dx, FY - 64 + dy - lift + (t % 2)
    boar(p, x, y, mood, arm, reach)
    if junk:  # a road cone, freshly picked
        hx, hy = x - 6 + arm[0], y - 1 + arm[1] - 12
        p.poly([(hx - 9, hy + 8), (hx + 9, hy + 8), (hx + 2, hy - 10), (hx - 2, hy - 10)], PAINT, edge=DARK)
        flat(p, hx - 5, hy, 10, 3, "fff7e2")
    for k in range(stars):
        a = t * 1.57 + k * math.tau / 3
        sx, sy = x + 14 + math.cos(a) * 26, y - 50 + math.sin(a) * 6
        p.poly([(sx, sy - 5), (sx + 2, sy - 1), (sx + 5, sy), (sx + 2, sy + 1), (sx, sy + 5), (sx - 2, sy + 1), (sx - 5, sy), (sx - 2, sy - 1)], ["ffd34d"], edge=DARK)
    return p.finish(DARK)


# where the rubber end is: 123 above the road for the high lance, 86 for the low one, 66 in front of him
HIGH = dict(arm=(18, -52), reach=(74, -59))
LOW = dict(arm=(18, -20), reach=(74, -22))
CLIPS = {
    "idle": [(hog(t), 3) for t in range(4)],
    "warn0": [(hog(t, "go", lean=(0, 8, 14, 10)[t], arm=(4, -44), reach=(30 + t * 14, -74 + t * 5)), 4) for t in range(4)],
    "act0": [(hog(t, "go", **HIGH, dx=6), 2) for t in range(4)],
    "warn1": [(hog(t, "go", lean=(0, 8, 14, 10)[t], arm=(6, -4), reach=(34 + t * 13, 8 - t * 10)), 4) for t in range(4)],
    "act1": [(hog(t, "go", **LOW, dx=6), 2) for t in range(4)],
    "warn2": [(hog(t, "go", dx=(-4, -8, -11, -12)[t], arm=(8, -16)), 4) for t in range(4)],
    "act2": [(hog(t, "go", dx=(12, 18, 12, 4)[t], dy=(-6, -2, 0, 0)[t], arm=(24, -6)), 4) for t in range(4)],
    "warn3": [(hog(t, "go", dx=-4, arm=(-10, -18 - t * 2), junk=True), 4) for t in range(4)],
    "act3": [(hog(t, "go", dx=(4, 8)[t % 2], arm=((-12, -20), (22, -18))[t % 2], junk=t % 2 == 0), 6) for t in range(4)],
    "dazed": [(hog(t, "x", dx=4, dy=3, arm=(26, -18), reach=(74, -22 - t % 2 * 2), stars=3), 5) for t in range(4)],
    "salute": [(hog(t, arm=(24, -34 - t % 2)), 5) for t in range(4)],
    "hurt": [(hog(t, "x", lean=(10, 22, 30, 16)[t], lift=(4, 9, 7, 2)[t], dx=-6, dy=-6 - t * 2, arm=(-20, -22), stars=3), 4) for t in range(4)],
}
FOOT = (FX, FY)


def thrown(k):
    """What he ran over tonight: a cone, a mailbox, somebody's bathroom scale."""
    p = Px(40, 40)
    if k % 2 == 0:
        s = 1 if k == 0 else -1
        p.poly([(9, 20 + s * 9), (31, 20 + s * 9), (23, 20 - s * 12), (17, 20 - s * 12)], PAINT, edge=DARK)
        flat(p, 14, 19, 12, 4, "fff7e2")
    else:
        s = 0 if k == 1 else 4
        p.poly([(9, 12 + s), (31, 12 - s + 4), (31, 26), (9, 26 + s)], PAINT, edge=DARK)
        flat(p, 13, 17 + s // 2, 14, 2, DARK)
    return p.finish(DARK)


SHEETS = {"junk": ({"spin": [(thrown(k), 4) for k in range(4)]}, (20, 20))}
