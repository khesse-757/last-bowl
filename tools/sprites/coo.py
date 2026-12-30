"""Big Coo, a pigeon the size of a car, her bell, the sign that becomes a bridge, and the street far below."""
import math

from convoy import GOLD, STEEL, WOOD, box, flat
from px import Px

DARK = "120b2b"
BODY = ["4a5480", "7c8ab8", "b0bede", "e4ecfa"]
WING = ["3a4270", "626ea2", "94a2cc"]
NECK = ["1f6a5a", "3fb08a", "a066c8"]
FEET = ["a83a4a", "f0707a"]
W, H, FX, FY = 172, 132, 86, 116


def wing(p, x, y, a, k=1.0):
    """One wing, `a` is how high it is held: 1 straight up, -1 straight down."""
    for n in range(6):
        b = -math.pi / 2 * a + (n - 2.5) * 0.17
        r = (58 - abs(n - 2) * 5) * k
        p.limb((x, y), (x - math.cos(b) * r, y + math.sin(b) * r), 9, 5, WING, edge=DARK)
    p.ellipse(x - 4, y, 15, 12, BODY[1:], edge=DARK)


def coo(t=0, mood="mad", up=0.0, dy=0, lean=0, beak=0, squash=0, sit=False):
    p = Px(W, H)
    x, y = FX, FY - (18 if sit else 30) + dy + squash
    if not sit:
        for s in (-10, 8):  # two feet, far too small
            p.limb((x + s, y + 18), (x + s + lean * 0.2, FY - 3), 3, 2.4, FEET, edge=DARK)
            p.limb((x + s - 4, FY - 3), (x + s + 8, FY - 3), 2.2, 2, FEET, edge=DARK)
    # tail, then the far wing
    p.poly([(x - 30, y - 8), (x - 66, y - 12 + math.sin(t) * 2), (x - 68, y + 6), (x - 28, y + 10)], WING, edge=DARK)
    if up:
        wing(p, x + 6, y - 14, up, 0.86)
    p.ellipse(x, y, 41 + squash, 26 - squash, BODY, edge=DARK)
    p.ellipse(x + 14, y + 8, 22, 14, BODY[2:])
    # neck and head
    hx, hy = x + 36 + lean, y - 34 + abs(lean) * 0.5 + (6 if sit else 0)
    p.limb((x + 24, y - 6), (hx - 2, hy + 6), 17, 13, NECK[:2], edge=DARK)
    p.limb((x + 28, y - 4), (hx + 2, hy + 12), 8, 6, [NECK[2]])
    p.ellipse(hx, hy, 17, 15, BODY, edge=DARK)
    # a night cap, because it is late
    p.poly([(hx - 15, hy - 9), (hx + 10, hy - 14), (hx - 12, hy - 34), (hx - 30, hy - 22 + math.sin(t) * 2)], ["7a3aa0", "a85ad0", "d09af0"], edge=DARK)
    p.limb((hx - 15, hy - 9), (hx + 11, hy - 13), 3.4, 3.4, ["fff7e2"], edge=DARK)
    p.ellipse(hx - 31, hy - 20 + math.sin(t) * 2, 5, 5, ["fff7e2"], edge=DARK)
    # beak
    by = hy + 4
    p.poly([(hx + 13, by - 5), (hx + 33, by + 2 + beak * 0.3), (hx + 13, by + 5)], GOLD, edge=DARK)
    if beak:
        p.poly([(hx + 12, by + 5), (hx + 28, by + 8 + beak), (hx + 11, by + 11)], GOLD[:2], edge=DARK)
    p.ellipse(hx + 14, by - 5, 4.6, 3.4, ["fff7e2"], edge=DARK)
    # the eye that did not get its eight hours
    ex, ey = hx + 4, hy - 3
    if mood == "x":
        for d in (-1, 1):
            p.limb((ex - 5, ey - 5 * d), (ex + 5, ey + 5 * d), 1.6, 1.6, [DARK])
    elif mood == "sleep":
        for q in range(-6, 7):
            p.dots([(ex + q, ey + 2 - (q * q) // 14), (ex + q, ey + 3 - (q * q) // 14)], DARK)
    else:
        p.ellipse(ex, ey, 7.6, 7.6, ["ff9a3c", "ffc857"], edge=DARK)
        p.ellipse(ex + 1.5, ey + 0.6, 3, 3, ["2a0f1c"])
        p.dots([(ex, ey - 1), (ex + 1, ey - 1)], "ffffff")
        p.limb((ex - 9, ey - 10), (ex + 9, ey - 3), 2.4, 2.4, WING[:2], edge=DARK)
        p.ellipse(ex - 1, ey + 9, 5, 1.6, ["8a5a9a"])
    if up:
        wing(p, x - 8, y - 10, up)
    else:
        p.ellipse(x - 12, y - 2, 27, 16, WING, edge=DARK)
        for k in range(3):
            p.limb((x - 28 + k * 6, y + 2 + k * 3), (x - 44 + k * 7, y + 6 + k * 3), 2, 1.4, ["2c3260"])
    return p.finish(DARK)


def flaps(mood, n=4, **k):
    return [(coo(t * 1.57, mood, up=(0.8, 0.25, -0.5, 0.2)[t % 4], dy=(2, 0, -3, -1)[t % 4], **k), 4) for t in range(n)]


def sign(k):
    """A neon sign as tall as a house. `k` 0 stands, 5 lies across the gap. The foot is where it stands."""
    p = Px(268, 268)
    a = (1.571, 1.42, 1.08, 0.62, 0.16, 0.0)[k]
    c, s = math.cos(a), math.sin(a)
    q = lambda u, v: (22 + u * c - v * s, 240 - u * s - v * c + (0 if a else 0))
    n = 224
    p.poly([q(0, 0), q(n, 0), q(n, -22), q(0, -22)], ["5a1c5e", "8a2c7a", "c2489a"], edge=DARK)
    p.poly([q(4, -3), q(n - 4, -3), q(n - 4, -19), q(4, -19)], ["2a1246"])
    cols = ("ff4f9a", "ffc857", "5be3d8")
    for i in range(7):
        x, y = q(18 + i * 31, -11)
        col = cols[i % 3] if k in (0, 5) or (i + k) % 2 else "6a4a7a"
        # a bowl, a wave, a bowl, a wave
        if i % 2:
            for j in range(-2, 3):
                p.ellipse(*q(18 + i * 31 + j * 3, -11 + (2 if j % 2 else -2)), 2, 2, [col])
        else:
            p.poly([q(18 + i * 31 - 8, -8), q(18 + i * 31 + 8, -8), q(18 + i * 31 + 5, -17), q(18 + i * 31 - 5, -17)], [col])
    for i in range(15):
        x, y = q(6 + i * 15, 0)
        p.ellipse(x, y, 2.4, 2.4, ["fff3b0" if (i + k) % 2 else "ff9a3c"], edge=DARK)
    return p.finish(DARK)


def canyon():
    """Between two houses, and it is a long way down."""
    p = Px(232, 150)
    p.poly([(0, 0), (232, 0), (232, 150), (0, 150)], ["140d30"])
    for k, (c, y) in enumerate((("1c1440", 26), ("241a50", 62), ("2e2060", 100))):
        flat(p, 0, y, 232, 150 - y, c)
    for i in range(46):  # lamps and windows, small as crumbs
        x, y = (i * 53) % 190 + 20, 70 + (i * 37) % 76
        p.dots([(x, y), (x + 1, y)], ("ffcf6a", "ff9a3c", "7fd0ff")[i % 3])
    for s, x in ((0, 0), (1, 218)):
        flat(p, x, 0, 14, 150, "4a2a58")
        flat(p, x + (12 if s == 0 else 0), 0, 2, 150, "8a6090")
        for y in range(6, 150, 12):
            flat(p, x + 2, y, 10, 1, "341c44")
    return p.finish(DARK)


def drop(t):
    p = Px(24, 26)
    if t < 2:
        p.ellipse(12, 14, 5, 6 + t, ["c8d0e8", "ffffff"], edge=DARK)
        p.limb((12, 10), (12, 5), 2, 0.8, ["ffffff"])
    else:
        p.ellipse(12, 20, 9, 3, ["c8d0e8", "ffffff"], edge=DARK)
    return p.finish(DARK)


def hut():
    """A stairwell on the roof with a door somebody left open."""
    p = Px(72, 84)
    box(p, 12, 16, 48, 60, ["4a2a4a", "7a4a6a", "b0809a"])
    p.poly([(6, 17), (66, 9), (66, 18), (6, 24)], ["8a2c4a", "d0486a"], edge=DARK)
    box(p, 21, 32, 30, 44, ["120b2b", "1c1236", "2c1c4a"])
    p.ellipse(36, 27, 3.4, 2.6, ["ffe27a"], edge=DARK)
    return p.finish(DARK)


def chimney():
    p = Px(48, 48)
    box(p, 10, 12, 28, 30, ["7a2c3a", "a8483f", "d9705a"])
    for r in range(3):
        for c in range(3):
            flat(p, 12 + c * 9 + r % 2 * 3, 18 + r * 8, 5, 1, "7a2c3a")
    box(p, 7, 7, 34, 8, STEEL[:3])
    return p.finish(DARK)


def hatch():
    p = Px(72, 28)
    box(p, 8, 14, 56, 8, STEEL)
    for k in range(3):
        box(p, 12 + k * 17, 7, 14, 9, ["2a6a9a", "7fd0ff", "d8f4ff"])
    return p.finish(DARK)


def plate(down):
    p = Px(64, 20)
    box(p, 8, 9 + down * 4, 48, 6 - down * 2, ["1f7a4a", "35c06b", "9af0b8"] if down else ["8a1c34", "e5384f", "ff9aa8"])
    return p.finish(DARK)


def bigbell(t, done=False):
    """Pure gold, and loud."""
    p = Px(72, 88)
    a = 0 if done else (0, 5, 0, -5)[t]
    x = 36
    for s in (-1, 1):
        box(p, x + s * 27 - 3, 14, 6, 66, WOOD)
    box(p, x - 31, 8, 62, 8, WOOD)
    ramp = ["6a5a7a", "9a8aaa", "c8bcd4"] if done else GOLD
    p.poly([(x - 8 + a * 0.2, 16), (x + 8 + a * 0.2, 16), (x + 15 + a * 0.6, 34), (x + 17 + a, 54), (x + 24 + a * 1.4, 64), (x - 24 + a * 1.4, 64), (x - 17 + a, 54), (x - 15 + a * 0.6, 34)], ramp, round_x=0.8, edge=DARK)
    p.limb((x - 21 + a * 1.4, 60), (x + 21 + a * 1.4, 60), 1.4, 1.4, [ramp[0]])
    p.ellipse(x - a * 0.8, 69, 5, 5, STEEL[1:], edge=DARK)
    if not done:
        p.limb((x - 8 + a * 0.6, 26), (x - 12 + a, 48), 2, 1.6, ["fffbe0"])
    return p.finish(DARK)


COO = {
    "idle": flaps("mad"),
    **{f"warn{n}": flaps("mad", beak=6, lean=-6) for n in (0, 1, 2, 4)},
    "warn3": [(coo(t, "mad", up=0.9 - t % 2 * 0.3, beak=8, lean=4), 5) for t in range(2)],
    "act0": [(coo(t, "mad", up=(0.15, 0.3)[t % 2], lean=16, beak=8, dy=4, squash=2), 3) for t in range(2)],
    "act1": [(coo(t, "mad", up=(0.7, 0.95)[t % 2], lean=16, beak=8), 3) for t in range(2)],
    "act2": flaps("mad", beak=3),
    "act3": [(coo(0, "mad", up=0.9, lean=10, beak=0), 3)],
    "act4": [(coo(t, "mad", up=(0.9, 0.1)[t % 2], beak=9, lean=8), 4) for t in range(2)],
    "slam": [(coo(t, "mad", up=1.0, lean=14, beak=0, squash=-2), 3) for t in range(2)],
    "dazed": [(coo(t * 1.57, "x", lean=(2, 6, 2, -2)[t], dy=4, squash=2), 8) for t in range(4)],
    "hurt": [(coo(0, "x", lean=-6), 1)],
    "walk": [(coo(t * 1.57, "sleep", lean=(0, 6)[t % 2], dy=(0, -2)[t % 2]), 9) for t in range(4)],
    "sleep": [(coo(t * 1.57, "sleep", sit=True, lean=-4, squash=(0, 1, 2, 1)[t]), 16) for t in range(4)],
}
SHEETS = {
    "coo": (COO, (FX, FY)),
    "neonsign": ({f"s{k}": [(sign(k), 1)] for k in range(6)}, (22, 240)),
    "canyon": ({"loop": [(canyon(), 1)]}, (0, 0)),
    "plop": ({"fall": [(drop(t), 4) for t in range(2)], "flat": [(drop(2), 1)]}, (12, 22)),
    "hut": ({"loop": [(hut(), 1)]}, (36, 76)),
    "chimney": ({"loop": [(chimney(), 1)]}, (24, 42)),
    "hatch": ({"loop": [(hatch(), 1)]}, (36, 22)),
    "footplate": ({"up": [(plate(0), 1)], "down": [(plate(1), 1)]}, (32, 17)),
    "bigbell": ({"loop": [(bigbell(t), 3) for t in range(4)], "done": [(bigbell(0, True), 1)]}, (36, 80)),
}
