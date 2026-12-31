"""Everything with wheels, and everything that comes at it. Vehicles stand on their deck: the foot of each sheet is the middle of the roof."""
import math

from hired import FONT as LETTERS
from px import Px

DARK = "160c24"
STEEL = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
RUBBER = ["1a1228", "2c2140", "463a60"]
RED = ["7a1c38", "c2283f", "f0505a"]
CREAM = ["c9a98a", "f0dfbd", "fff7e2"]
WOOD = ["6a3a2c", "a8663a", "d99a55"]
GOLD = ["b8742a", "ffc145", "fff0a8"]
CONCRETE = ["6a6488", "938cb0", "c4bdd8"]
BRICK = ["6a2434", "a8433c", "d9705a"]
IRON = ["5a1f34", "a63446", "e8604f"]


def box(p, x, y, w, h, ramp, light=1, edge=DARK):
    """A flat box with a lit top and a dark foot. `light` picks the tone in the middle."""
    p.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], [edge])
    p.poly([(x + 1, y + 1), (x + w - 1, y + 1), (x + w - 1, y + h - 1), (x + 1, y + h - 1)], [ramp[light]])
    p.poly([(x + 1, y + 1), (x + w - 1, y + 1), (x + w - 1, y + 3), (x + 1, y + 3)], [ramp[-1]])
    p.poly([(x + 1, y + h - 3), (x + w - 1, y + h - 3), (x + w - 1, y + h - 1), (x + 1, y + h - 1)], [ramp[0]])


def flat(p, x, y, w, h, col):
    p.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], [col])


def wheel(p, x, y, r, t):
    p.ellipse(x, y, r, r, RUBBER, edge=DARK)
    p.ellipse(x, y, r * 0.58, r * 0.58, STEEL[:3], edge=DARK)
    for k in range(3):
        a = k * math.tau / 3 + t * math.pi / 6
        p.dots([(x + math.cos(a) * r * 0.38, y + math.sin(a) * r * 0.38)], DARK)
    p.dots([(x, y), (x - 1, y - 1)], STEEL[3])


def stripes(p, x, y, w, h, n=12):
    flat(p, x, y, w, h, "ffc145")
    for k in range(-1, int(w / n) + 1):
        a = x + k * n
        pts = [(max(x, min(x + w, q)), r) for q, r in ((a, y + h), (a + n / 2, y + h), (a + n / 2 + h * 0.7, y), (a + h * 0.7, y))]
        p.poly(pts, ["2a1828"])


def lamp(p, x, y, col="fff0a8"):
    p.ellipse(x, y, 4, 4, GOLD, edge=DARK)
    p.dots([(x, y - 1), (x + 1, y - 1), (x, y)], col)


def bus(t, hurt=0):
    p = Px(388, 104)
    cx, top, half = 194, 26, 180
    b = t % 2
    box(p, cx - half, top + b, 360, 46, ["a8482a", "ff9a3c", "ffd98a"])
    flat(p, cx - half + 2, top + 31 + b, 356, 5, "fff7e2")
    flat(p, cx - half + 2, top + 37 + b, 356, 2, "c2283f")
    for k in range(9):  # windows, some with somebody who did not order this
        x = cx - half + 12 + k * 36
        flat(p, x, top + 8 + b, 30, 19, DARK)
        flat(p, x + 1, top + 9 + b, 28, 17, "ffe08a" if k % 4 != 2 else "8a5a7a")
        flat(p, x + 1, top + 9 + b, 28, 4, "fff6cc" if k % 4 != 2 else "a87a90")
        if k in (1, 4, 7):
            hop = 2 if (k + t) % 2 else 0
            p.ellipse(x + 15, top + 21 + b - hop, 6, 6, ["5a3a7a", "7a54a0"])
            p.ellipse(x + 15, top + 28 + b - hop, 9, 5, ["5a3a7a"])
            flat(p, x, top + 26 + b, 30, 3, "ff9a3c")
            p.dots([(x + 13, top + 20 + b - hop), (x + 18, top + 20 + b - hop)], "ffffff")
    # doors and the big lamp in front, a rail along the roof
    flat(p, cx + half - 22, top + 8 + b, 18, 35, DARK)
    flat(p, cx + half - 20, top + 10 + b, 6, 31, "8fd8ff")
    flat(p, cx + half - 12, top + 10 + b, 6, 31, "8fd8ff")
    lamp(p, cx + half - 1, top + 38 + b)
    flat(p, cx - half - 2, top + 36 + b, 5, 7, "ff3b4e")
    for x in (cx - 128, cx + 118):
        p.ellipse(x, top + 48, 18, 14, [DARK])
        wheel(p, x, top + 50, 14, t)
    if hurt:
        for k in range(3):
            x = cx - 130 + k * 118
            p.poly([(x, top + 2), (x + 16, top + 6), (x + 8, top + 18), (x + 20, top + 30), (x + 2, top + 20), (x - 8, top + 10)], [DARK])
            for j in range(2):
                p.poly([(x - 12 + j * 14, top + 3), (x - 6 + j * 14, top - 14 - (t + k + j) % 3 * 4), (x + j * 14, top + 3)], ["ff7a2f"])
                p.poly([(x - 9 + j * 14, top + 3), (x - 6 + j * 14, top - 5 - (t + k + j) % 2 * 3), (x - 3 + j * 14, top + 3)], ["ffe27a"])
    return p.finish(DARK)


def flatbed(t, hurt=0):
    p = Px(388, 92)
    cx, top, half = 194, 26, 175
    b = t % 2
    for k in range(7):  # crates below the boards
        x = cx - half + 6 + k * 43
        box(p, x, top + 5 + b, 40, 25, WOOD, 1)
        p.limb((x + 5, top + 9 + b), (x + 35, top + 26 + b), 1.2, 1.2, [WOOD[0]])
        p.limb((x + 35, top + 9 + b), (x + 5, top + 26 + b), 1.2, 1.2, [WOOD[0]])
        if k % 3 == 1:  # one of them is full of cabbage
            flat(p, x + 9, top + 11 + b, 22, 13, "2c4a2c")
            for j in range(3):
                p.ellipse(x + 13 + j * 7, top + 18 + b, 5, 5, ["2f7a44", "5fbf5c", "b8f08a"])
    box(p, cx - half, top + b, 350, 7, ["7c4a3a", "c98a54", "ffce8a"])
    for x in range(int(cx - half) + 26, int(cx + half), 26):
        flat(p, x, top + 1 + b, 1, 5, "7c4a3a")
    box(p, cx - half, top + 29 + b, 350, 7, STEEL, 1)
    # the cab of this one is low: it is a ramp truck
    box(p, cx + half - 44, top + 8 + b, 45, 27, ["1c3a6a", "2f6fc0", "7ab8ff"])
    flat(p, cx + half - 24, top + 12 + b, 20, 11, "c8f0ff")
    lamp(p, cx + half, top + 28 + b)
    flat(p, cx - half - 2, top + 29 + b, 5, 6, "ff3b4e")
    for x in (cx - 138, cx - 108, cx + 92, cx + 146):
        wheel(p, x, top + 38, 11, t)
    if hurt:
        for k in range(4):
            x = cx - 140 + k * 76
            p.ellipse(x, top + 2 - (t + k) % 3 * 2, 10, 8, ["3a3048", "66608a"])
            p.ellipse(x + 9, top - 8 - (t + k) % 2 * 3, 7, 6, ["4a4060", "8a80a8"])
    return p.finish(DARK)


def lantern(p, x, y, sway):
    p.limb((x, y), (x + sway, y + 5), 0.7, 0.7, [DARK])
    x += sway
    p.ellipse(x, y + 11, 6, 6.5, ["c2283f", "ff6a4a", "ffc08a"], edge=DARK)
    flat(p, x - 3, y + 4, 6, 2, "ffc145")
    flat(p, x - 3, y + 16, 6, 2, "ffc145")
    p.dots([(x - 2, y + 9), (x - 2, y + 10), (x - 1, y + 9)], "fff6d0")


def truck(t, stop=0):
    """The Dandelion on wheels. It has a face, a sign, a kitchen and very old springs."""
    p = Px(440, 150)
    cx, top, half = 220, 62, 205
    b = 0 if stop else (0, 1, 2, 1)[t]
    right = cx + half
    cab = right - 72
    left = cx - half
    # springs, then the box
    for x in (left + 66, left + 236, cab + 40):
        for k in range(4 - b // 2):
            p.limb((x - 7, top + 41 + k * 3), (x + 7, top + 42 + k * 3), 1.4, 1.4, STEEL[1:], edge=DARK)
    box(p, left, top + b, cab - left + 2, 41, RED)
    flat(p, left + 2, top + 4 + b, cab - left - 2, 4, "ffc145")
    # the kitchen window, warm, with pots and steam
    flat(p, left + 24, top + 11 + b, 98, 23, DARK)
    flat(p, left + 26, top + 13 + b, 94, 19, "ffd36a")
    flat(p, left + 26, top + 13 + b, 94, 6, "fff3b8")
    for k in range(3):
        x = left + 42 + k * 30
        p.ellipse(x, top + 29 + b, 9, 6, STEEL[:3], edge=DARK)
        p.ellipse(x - 2 + (t + k) % 2 * 3, top + 20 + b - (t + k) % 3, 3, 4, ["fff7e2"])
    for k in range(9):
        flat(p, left + 21 + k * 12, top + 8 + b, 12, 6, ("fff7e2", "e5384f")[k % 2])
    flat(p, left + 21, top + 14 + b, 108, 1, DARK)
    box(p, left + 20, top + 33 + b, 106, 4, WOOD)
    # the sign: a bowl of noodles in light, always on
    sx, sy = left + 185, top + 21 + b
    p.ellipse(sx, sy, 42, 18, ["1c1038"], edge="ffc145")
    glow = ("ff4f9a", "ff7ab8", "ff4f9a", "ffb3d4")[t]
    for k in range(9):
        flat(p, sx - 20 + k, sy + k, 40 - k * 2, 1, glow)
    flat(p, sx - 24, sy - 2, 48, 2, "fff0a8")
    for k in range(4):
        x = sx - 15 + k * 9
        for j in range(6):
            p.dots([(x + round(math.sin(j * 1.2 + k + t * 1.57) * 1.6), sy - 4 - j), (x + 1 + round(math.sin(j * 1.2 + k + t * 1.57) * 1.6), sy - 4 - j)], "5be3d8")
    p.limb((sx + 14, sy - 3), (sx + 33, sy - 13), 1.3, 1.3, ["ffc145"])
    p.limb((sx + 18, sy - 3), (sx + 37, sy - 11), 1.3, 1.3, ["ffc145"])
    # its name, in our own letters
    for d, col in ((1, "7a1c38"), (0, "ffe27a")):
        x = left + 231
        for c in "DANDELION":
            for i, bits in enumerate(LETTERS[c]):
                for row in range(8):
                    if bits >> row & 1:
                        flat(p, x + i * 2 + d, top + 13 + b + row * 2 + d, 2, 2, col)
            x += (len(LETTERS[c]) + 1) * 2
    # a bed of planks to fight on
    box(p, left, top + b, cab - left + 2, 5, WOOD, 2)
    for x in range(int(left) + 30, int(cab), 30):
        flat(p, x, top + 1 + b, 1, 3, WOOD[0])
    # the cab: round, blue, with a windscreen for eyes and a grille that has seen things
    p.poly([(cab, top + 42 + b), (cab, top - 30 + b), (cab + 6, top - 35 + b), (cab + 46, top - 35 + b), (cab + 60, top - 6 + b), (cab + 72, top + 2 + b), (cab + 72, top + 42 + b)], ["2c62e0"], edge=DARK)
    p.poly([(cab + 1, top - 30 + b), (cab + 6, top - 34 + b), (cab + 46, top - 34 + b), (cab + 48, top - 30 + b)], ["7ab8ff"])
    flat(p, cab + 1, top + 26 + b, 70, 6, "fff7e2")
    flat(p, cab + 1, top + 38 + b, 71, 4, "1c3a8a")
    p.poly([(cab + 24, top - 26 + b), (cab + 43, top - 26 + b), (cab + 55, top - 3 + b), (cab + 24, top - 3 + b)], ["bff0ff"], edge=DARK)
    p.poly([(cab + 28, top - 24 + b), (cab + 34, top - 24 + b), (cab + 30, top - 6 + b), (cab + 26, top - 6 + b)], ["ffffff"])
    flat(p, cab + 5, top + 1 + b, 16, 20, DARK)
    flat(p, cab + 6, top + 2 + b, 14, 18, "fff3c8")
    flat(p, cab + 8, top + 4 + b, 10, 1, "a01c34")
    flat(p, cab + 8, top + 8 + b, 10, 2, "e5384f")
    flat(p, cab + 9, top + 10 + b, 8, 3, "e5384f")
    flat(p, cab + 8, top + 16 + b, 10, 1, "2a1a3c")
    # an eyelid over the windscreen: it has been a long night
    p.poly([(cab + 23, top - 28 + b), (cab + 44, top - 28 + b), (cab + 49, top - 18 + b), (cab + 23, top - 21 + b)], ["1c3a8a"], edge=DARK)
    flat(p, cab + 8, top - 22 + b, 11, 12, "bff0ff")
    for k in range(4):
        flat(p, cab + 64, top + 10 + b + k * 4, 8, 2, "eef3ff")
    p.ellipse(cab + 67, top + 8 + b, 5, 5, GOLD, edge=DARK)
    p.dots([(cab + 66, top + 7 + b), (cab + 67, top + 7 + b)], "ffffff")
    # a chimney that never stops
    p.limb((left + 144, top + 3 + b), (left + 144, top - 6 + b), 4, 4, STEEL[:3], edge=DARK)
    flat(p, left + 138, top - 9 + b, 13, 3, DARK)
    if not stop:
        for k in range(4):
            q = (t + k * 1.0) / 4
            p.ellipse(left + 140 - k * 11 - t * 2.5, top - 15 - k * 7 - t * 1.5, 4 + k * 1.4, 3.6 + k, ["b79ad0", "f4e6ff"])
    for k, x in enumerate((left + 8, left + 134)):
        lantern(p, x, top + 6 + b, 0 if stop else (-2, 0, 2, 0)[(t + k) % 4])
    for x in (left + 66, left + 236, cab + 40):
        p.ellipse(x, top + 46, 17, 11, [DARK])
        wheel(p, x, top + 49, 14, t)
    flat(p, left - 2, top + 28 + b, 5, 7, "ff3b4e")
    return p.finish(DARK)


def van(t):
    p = Px(104, 84)
    b = t % 2
    box(p, 14, 20 + b, 76, 36, ["1c5a5e", "2fa8a0", "8ff0dc"])
    flat(p, 60, 26 + b, 24, 14, DARK)
    flat(p, 61, 27 + b, 22, 12, "c8f0ff")
    # a fish on the side
    p.ellipse(35, 38 + b, 11, 6, CREAM, edge=DARK)
    p.poly([(24, 38 + b), (17, 32 + b), (17, 44 + b)], CREAM, edge=DARK)
    p.dots([(41, 36 + b), (42, 36 + b)], DARK)
    lamp(p, 90, 46 + b)
    for x in (31, 73):
        wheel(p, x, 57, 9, t)
    return p.finish(DARK)


def catapult(t, up_=0):
    """A little car with a very big spoon, and a sock that volunteered to drive."""
    p = Px(116, 104)
    b = t % 2
    y = 72
    if up_:
        p.limb((42, y - 8), (62, y - 52), 3, 2.4, WOOD, edge=DARK)
        p.ellipse(66, y - 58, 11, 7, STEEL, edge=DARK)
    else:
        p.limb((60, y - 8), (24, y - 28), 3, 2.4, WOOD, edge=DARK)
        p.ellipse(19, y - 31, 11, 6, STEEL, edge=DARK)
    p.limb((44, y - 2), (52, y - 20), 2.6, 2.2, WOOD, edge=DARK)
    p.limb((62, y - 2), (54, y - 20), 2.6, 2.2, WOOD, edge=DARK)
    box(p, 14, y - 6 + b, 86, 20, ["5a2a7a", "8f4fc0", "d6a0ff"])
    p.poly([(68, y - 5 + b), (74, y - 17 + b), (77, y - 17 + b), (80, y - 5 + b)], ["bff0ff"], edge=DARK)
    # the driver
    p.limb((66, y - 4 + b), (65, y - 17 + b), 6, 6, CREAM, edge=DARK)
    flat(p, 60, y - 13 + b, 11, 3, "e5384f")
    p.dots([(67, y - 18 + b), (70, y - 18 + b)], DARK)
    lamp(p, 99, y + 4 + b)
    for x in (32, 82):
        wheel(p, x, y + 15, 10, t)
    return p.finish(DARK)


def bike(t):
    p = Px(72, 60)
    for x in (18, 52):
        wheel(p, x, 42, 10, t)
    p.limb((18, 42), (32, 30), 2, 2, STEEL, edge=DARK)
    p.limb((52, 42), (46, 24), 2, 2, STEEL, edge=DARK)
    p.ellipse(35, 32, 13, 6, RED, edge=DARK)
    p.limb((18, 27), (33, 28), 3, 3, RUBBER, edge=DARK)
    p.limb((46, 22), (42, 17), 1.6, 1.6, STEEL, edge=DARK)
    lamp(p, 52, 27)
    return p.finish(DARK)


# ---- what comes at them. The foot is the lowest point of whatever hangs, and the deck for whatever stands
def rubble(p, x, y, w, n, ramp):
    for k in range(n):
        p.ellipse(x + (k + 0.5) * w / n, y + (k * 7) % 3, w / n * 0.6, 3.4, ramp, edge=DARK)


def concrete():
    p = Px(60, 100)
    p.poly([(9, 92), (13, 16), (47, 16), (51, 92)], CONCRETE, edge=DARK, round_x=0.7)
    stripes(p, 13, 17, 34, 11)
    flat(p, 12, 15, 36, 2, "f4f0ff")
    p.poly([(26, 30), (30, 40), (25, 48), (31, 58), (28, 48), (33, 40)], [DARK])
    for x, y in ((17, 36), (42, 52), (18, 66), (40, 74)):
        p.ellipse(x, y, 2.4, 2, [CONCRETE[0]])
    for x in (20, 40):  # iron sticking out of the top
        p.limb((x, 16), (x + 3, 7), 1.3, 1.3, IRON, edge=DARK)
    return p.finish(DARK)


def beam():
    p = Px(72, 100)
    p.poly([(29, 92), (31, 30), (41, 30), (43, 92)], IRON, edge=DARK, round_x=0.6)
    for y in range(38, 88, 14):
        p.limb((31, y), (41, y + 8), 1, 1, [IRON[0]])
    box(p, 14, 12, 44, 7, IRON, 1)
    box(p, 14, 28, 44, 7, IRON, 1)
    flat(p, 20, 19, 32, 9, IRON[0])
    stripes(p, 20, 19, 32, 9)
    for x in (17, 27, 37, 47, 54):
        p.dots([(x, 15), (x, 31)], "ffc08a")
    return p.finish(DARK)


def sign():
    p = Px(64, 176)
    for x in (22, 38):
        p.limb((x, 6), (x, 132), 2.4, 2.4, STEEL[:3], edge=DARK)
    for y in range(8, 126, 18):
        p.limb((22, y), (38, y + 14), 1.2, 1.2, STEEL[1:3], edge=DARK)
    box(p, 10, 124, 44, 40, ["1c5a3a", "2f9a5c", "a8ffc8"])
    flat(p, 13, 127, 38, 1, "fff7e2")
    flat(p, 13, 151, 38, 1, "fff7e2")
    p.poly([(32, 149), (22, 138), (28, 138), (28, 130), (36, 130), (36, 138), (42, 138)], ["fff7e2"])
    stripes(p, 11, 154, 42, 9)
    return p.finish(DARK)


def arch():
    p = Px(128, 176)
    p.poly([(12, 3), (116, 3), (116, 164), (12, 164)], [BRICK[1]], edge=DARK)
    for r, y in enumerate(range(4, 150, 8)):
        for x in range(13 + (r % 2) * 8 - 8, 115, 16):
            a, b = max(13, x), min(115, x + 15)
            if b - a > 1:
                flat(p, a, y, b - a, 7, (BRICK[1], "983a3a", "b8503f")[(x // 16 + r * 2) % 3])
                flat(p, a, y, b - a, 1, BRICK[2])
    for k in range(9):  # the arch stones
        x = 13 + k * 11.3
        p.poly([(x, 146), (x + 10.4, 146), (x + 10.4, 163), (x, 163)], CONCRETE[1:], edge=DARK)
    stripes(p, 13, 137, 102, 9)
    flat(p, 12, 3, 5, 134, BRICK[2])
    for x in (36, 88):
        p.ellipse(x, 118, 7, 7, GOLD, edge=DARK)
        p.dots([(x - 1, 116), (x, 116), (x - 1, 117)], "ffffff")
    return p.finish(DARK)


def girder():
    p = Px(64, 176)
    for x in (17, 47):
        p.limb((x, 7), (x, 144), 3, 3, IRON, edge=DARK)
    for y in range(8, 124, 22):
        p.limb((17, y), (47, y + 20), 2, 2, IRON[1:], edge=DARK)
        p.limb((47, y), (17, y + 20), 2, 2, IRON[:2], edge=DARK)
    box(p, 10, 138, 44, 26, IRON)
    stripes(p, 12, 147, 40, 13)
    for x in (14, 25, 38, 49):
        p.dots([(x, 143), (x + 1, 143)], "ffd0a0")
    return p.finish(DARK)


def footbridge():
    """Where the laundry jumps from."""
    p = Px(200, 56)
    box(p, 3, 26, 194, 16, CONCRETE, 1)
    stripes(p, 6, 31, 188, 6)
    for x in range(8, 194, 14):
        p.limb((x, 26), (x, 10), 1.2, 1.2, STEEL[:3], edge=DARK)
    p.limb((5, 10), (195, 10), 1.8, 1.8, STEEL, edge=DARK)
    return p.finish(DARK)


def mouth():
    """The edge between two places: a brick gate as high as the picture."""
    p = Px(88, 270)
    p.poly([(12, 0), (76, 0), (76, 268), (12, 268)], [BRICK[1]], edge=DARK)
    for r, y in enumerate(range(0, 262, 12)):
        for x in range(13 - (r % 2) * 12, 75, 24):
            a, b = max(14, x), min(75, x + 23)
            if b - a > 1:
                flat(p, a, y, b - a, 11, ("8a3a44", "a8433c", "743044")[(x // 24 + r) % 3])
                flat(p, a, y, b - a, 1, "d9705a")
    for y in range(-6, 260, 26):
        p.poly([(6, y), (28, y), (28, y + 24), (6, y + 24)], CONCRETE, edge=DARK)
    p.ellipse(52, 92, 9, 9, GOLD, edge=DARK)
    p.ellipse(50, 90, 4, 4, ["fff7e2"])
    return p.finish(DARK)


# ---- the warning
FONT = {
    "J": ("..###", "...#.", "...#.", "#..#.", ".##.."), "U": ("#..#", "#..#", "#..#", "#..#", ".##."), "M": ("#...#", "##.##", "#.#.#", "#...#", "#...#"),
    "P": ("###.", "#..#", "###.", "#...", "#..."), "D": ("###.", "#..#", "#..#", "#..#", "###."), "C": (".###", "#...", "#...", "#...", ".###"), "K": ("#..#", "#.#.", "##..", "#.#.", "#..#"),
}  # fmt: skip


def word(p, x, y, text, col, k=2):
    for ch in text:
        rows = FONT[ch]
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c == "#":
                    flat(p, x + i * k, y + j * k, k, k, col)
        x += (len(rows[0]) + 1) * k


def warn(text, t):
    p = Px(72, 72)
    col = ("ffd34d", "ff5f3b")[t]
    ink = ("2a1028", "fff7e2")[t]
    box(p, 7, 5, 58, 62, [("b8742a", "8f1c34")[t], col, "fff7e2"])
    jump = text == "JUMP"
    pts = [(36, 9), (55, 28), (44, 28), (44, 44), (28, 44), (28, 28), (17, 28)]
    p.poly(pts if jump else [(x, 53 - y) for x, y in pts], [ink])
    wide = sum(len(FONT[c][0]) + 1 for c in text) * 2 - 2
    word(p, 36 - wide / 2, 50, text, ink)
    return p.finish(DARK)


CHEST = (194, 26)
SHEETS = {
    "bus": ({"go": [(bus(t), 3) for t in range(2)], "end": [(bus(t, 1), 4) for t in range(3)]}, CHEST),
    "flatbed": ({"go": [(flatbed(t), 3) for t in range(2)], "end": [(flatbed(t, 1), 4) for t in range(3)]}, CHEST),
    "truck": ({"go": [(truck(t), 5) for t in range(4)], "end": [(truck(0, 1), 1)]}, (220, 62)),
    "fishvan": ({"go": [(van(t), 3) for t in range(2)]}, (52, 20)),
    "catapult": ({"go": [(catapult(t), 3) for t in range(2)], "end": [(catapult(0, 1), 1)]}, (56, 97)),
    "roadbike": ({"go": [(bike(t), 3) for t in range(2)]}, (35, 24)),
    "stands": ({"concrete": [(concrete(), 1)]}, (30, 38)),
    "beam": ({"beam": [(beam(), 1)]}, (36, 34)),
    "hangs": ({"sign": [(sign(), 1)], "girder": [(girder(), 1)]}, (32, 164)),
    "arch": ({"arch": [(arch(), 1)]}, (64, 164)),
    "footbridge": ({"go": [(footbridge(), 1)]}, (100, 42)),
    "mouth": ({"go": [(mouth(), 1)]}, (44, 236)),
    "warn": ({"jump": [(warn("JUMP", t), 5) for t in range(2)], "duck": [(warn("DUCK", t), 5) for t in range(2)]}, (36, 36)),
}
