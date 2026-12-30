"""Thunderclap: the hammer comes apart into bricks and goes back together as something much worse."""
import math

import jarl_b_poses as poses
from bigstage import FX, FY, big, check, shift
from jarl_b import hammer as plain_hammer
from jarl_b_poses import BRICKS, body, crescent

BOLT = ["5a7cff", "bcd4ff", "ffffff"]
WIDE = ((-13, 0, 0), (13, 0, 0))
SIZE = [0.0]
HOT = [False]


def axe(p, grip, deg, reach):
    """Same grip as the hammer. SIZE says how much of the axe is built, 0 to 1."""
    k = SIZE[0]
    if k <= 0:
        return plain_hammer(p, grip, deg, reach)
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    at = lambda u, v: (grip[0] + c * u - s * v, grip[1] + s * u + c * v)
    p.limb(at(-10, 0), at(reach + 18, 0), 2.6, 2.6, ["5a2c10", "a85c1e", "e79a3c"], edge="3d2310")
    for u in (-6, 2, 10):
        p.limb(at(u, -2), at(u + 2, 2), 1, 1, ["ffc145"])
    mid = reach + 8
    for side, big_ in ((1, 1.0), (-1, 0.62)):
        # blade: a fat crescent, built from the middle outward
        r = 31 * big_
        pts = [(mid - 9, 2 * side), (mid - 24 * big_, r * 0.86 * side), (mid - 12 * big_, r * 1.08 * side), (mid + 2, r * 1.16 * side), (mid + 16 * big_, r * 1.04 * side), (mid + 26 * big_, r * 0.8 * side), (mid + 9, 2 * side)]
        mask = p.mask_poly([at(*q) for q in pts])
        u = (p.xx + 0.5 - grip[0]) * c + (p.yy + 0.5 - grip[1]) * s
        v = ((p.xx + 0.5 - grip[0]) * -s + (p.yy + 0.5 - grip[1]) * c) * side
        # brick by brick: a grid that turns with the axe, uncovered from the handle out
        row = (v // 5).astype(int)
        col = ((u + (row % 2) * 4) // 8).astype(int)
        order = v / (r * 1.2) + ((row * 7 + col * 5) % 9) * 0.03
        mask &= order < k * 1.35
        if not mask.any():
            continue
        p.put(mask, p.n, ["b9c4da"], edge="1a2348")
        cells = (row * 3 + col * 2) % 4
        for i, pal in enumerate(BRICKS):
            p.c[mask & (cells == i)] = [int(pal["b"][j : j + 2], 16) for j in (0, 2, 4)]
            p.c[mask & (cells == i) & (v % 5 < 1.3)] = [int(pal["q"][j : j + 2], 16) for j in (0, 2, 4)]
            p.c[mask & (cells == i) & ((u + (row % 2) * 4) % 8 < 1)] = [int(pal["d"][j : j + 2], 16) for j in (0, 2, 4)]
        if k >= 1:  # the edge arrives last
            rim = mask & (((u - mid) / (27 * big_)) ** 2 + (v / (r * 1.16)) ** 2 > 0.8) & (v > r * 0.42)
            p.c[rim] = (255, 255, 255) if HOT[0] else (214, 226, 248)
    p.ellipse(*at(mid, 0), 6, 6, ["8f5a14", "eda62c", "fff3b0"], edge="5a3410")


def flying(k, seed):
    """Loose bricks on their way to the axe."""

    def draw(p):
        for i in range(12):
            a = i * 2.4 + seed
            d = (52 - k * 34) * (0.7 + (i * 37 % 10) / 16)
            x, y = FX - 11 + math.cos(a) * d, FY - 78 + math.sin(a) * d * 0.8
            p.stamp(x, y, poses.BRICK, BRICKS[i % 4])
        if seed % 2:
            crescent(p, FX - 11, FY - 78, 0, 300, 44 - k * 10, 3, ["ffc145", "fffbe6"])

    return draw


def crackle(seed):
    """Little bolts along the edge while the axe is charged."""

    def draw(p):
        for i in range(5):
            x, y = FX - 11 + (i * 41 + seed * 17) % 70 - 35, FY - 118 + (i * 29 + seed * 11) % 56
            for j in range(5):
                x2, y2 = x + ((i + j + seed) % 3 - 1) * 5, y + 5
                p.limb((x, y), (x2, y2), 1.3, 1, [BOLT[1]])
                p.dots([(x, y), (x2, y2)], BOLT[2])
                x, y = x2, y2

    return draw


def slam(k):
    """Where the edge went in: light, dust and bricks, on the ground."""

    def draw(p):
        x = FX + 52
        for col, r in (("5a7cff", 46), ("bcd4ff", 36), ("ffffff", 24)):
            r = r * (1 - k * 0.24)
            for i in range(9):
                a = math.pi + math.pi * i / 8
                ln = r * (1.25 if i % 2 else 0.8)
                p.poly([(x - 6, FY), (x + math.cos(a) * ln, FY + math.sin(a) * ln * 1.25), (x + 6, FY)], [col])
        for i in range(10):
            a = math.pi * (0.08 + 0.84 * i / 9)
            # the ones that fly furthest still land in the picture
            d = min(26 + k * 16 + i * 7 % 13, (p.w - 8 - x) / max(0.2, abs(math.cos(a))))
            p.stamp(x + math.cos(a) * d, FY - 4 - math.sin(a) * d * (1.1 - k * 0.12), poses.BRICK, BRICKS[i % 4])

    return draw


def draw(size=0.0, up=0, hot=False, front_hit=False, **k):
    SIZE[0], HOT[0] = size, hot
    done = body(**k)
    SIZE[0], HOT[0] = 0.0, False
    if front_hit:  # the blade is in the ground, so the ground hides it
        for img in done:
            img[FY + 3 :] = 0
    return shift(done, 0, -up)


def sign():
    out = []
    over = dict(front=False, two_hands=False, feet=WIDE)
    # u is two sim steps
    out += [(draw(dy=3, belly=3, face="effort", ham=(-14, -20, -120), far=(16, -14), hair=1, **over), 4), (draw(dy=-1, belly=-1, face="roar", ham=(-13, -52, -84), far=(18, -32), hair=-2, **over), 2)]
    for i, k in enumerate((0.12, 0.3, 0.48, 0.66, 0.84, 1.0)):
        out.append((draw(size=k, dy=(0, 1)[i % 2], belly=2, face="laugh" if i > 3 else "roar", ham=(-13, -51 + i % 2, -86 + i), far=(18, -30 - i % 2), hair=-1 - i % 2, fx=flying(k, i), **over), 3))
    for i in range(6):  # the lightning finds it
        out.append((draw(size=1, hot=i % 2 == 0, dy=2 - i % 2, belly=3, face="roar", ham=(-13, -51 + i % 2, -88), far=(13, -46), hair=-3 + i % 2 * 5, sag=-1, fx=crackle(i), **over), 2))
    out.append((draw(size=1, dy=9, lean=-3, belly=5, face="effort", ham=(-12, -22, -140), far=(8, -26), hair=3, sag=3, feet=((-13, 0, 0), (12, 0, 0)), nod=(-1, 3)), 3))
    air = dict(size=1, front=False)
    out.append((draw(up=22, dy=-3, lean=3, face="roar", ham=(-6, -40, -118), far=(20, -36), hair=-3, sag=2, feet=((-12, -2, -8), (8, -10, 2)), **air), 2))
    out.append((draw(up=39, dy=-3, lean=-2, belly=-1, face="roar", ham=(-8, -46, -128), far=(6, -48), hair=-1, feet=((-13, -10, -6), (8, -14, 2)), **air), 3))
    out.append((draw(up=46, dy=-2, lean=4, belly=2, face="roar", ham=(8, -46, -80), far=(12, -44), hair=2, sag=-2, feet=((-14, -12, -6), (10, -13, 2)), **air), 2))
    out.append((draw(up=26, dy=0, lean=9, belly=3, face="roar", hot=True, size=1, front=True, two_hands=True, far=None, ham=(20, -30, -10), hair=4, sag=-3, feet=((-14, -11, -6), (8, -8, 2)), nod=(3, 1),
                     fx=lambda p: crescent(p, FX + 14, FY - 26, -130, 0, 66, 26, ["2c62e0", "5a7cff", "bcd4ff", "ffffff"])), 2))
    hit = dict(size=1, front_hit=True, front=True, two_hands=True, far=None, feet=((-15, 0, -2), (14, 0, 1)))
    out += [(draw(hot=True, dy=9, dx=2, lean=9, belly=6, face="roar", ham=(24, -13, 24), hair=3, sag=3, nod=(3, 3), fx=slam(k), **hit), h) for k, h in ((0, 2), (1, 2), (2, 3))]
    out.append((draw(dy=8, dx=2, lean=8, belly=5, face="effort", ham=(24, -12, 24), hair=1, sag=1, nod=(3, 3), **hit), 5))
    out.append((draw(dy=4, dx=1, lean=2, belly=2, face="smile", ham=(17, -18, 40), size=1, front_hit=True, front=True, far=None, two_hands=True, feet=WIDE), 3))
    out += [(draw(size=k, dy=b, belly=2, lean=-1, face="laugh", ham=(-15, -23, -108), far=(14, -19 + b), hair=1 - b * 2, sag=b, feet=((-9, 0, 0), (9, 0, 0))), 2) for k, b in ((0.9, 0), (0.6, 1), (0.3, 0))]
    return check(out, 138)


def wait():
    """Holds it all in while the others finish."""
    return [(draw(size=1, hot=b == 1, dy=5 - b, belly=5 + b, face="effort", ham=(-15, -22 - b, -112), far=(17, -15), hair=2 - b * 2, sag=2, feet=WIDE, nod=(b, 1)), 1) for b in (0, 1)]


def clips():
    keep, poses.hammer = poses.hammer, axe
    try:
        with big(poses):
            return {"sign": sign(), "wait": wait()}
    finally:
        poses.hammer = keep
