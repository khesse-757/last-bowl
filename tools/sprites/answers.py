"""What a hit did: chunks that fly off, cracks in four stages, plasters on whoever is alive, and small pictures of what would help."""
import math

import numpy as np
from bluekit import whole
from px import Px, rgb

DARK = "120b2b"
GOLD = ["8a4a16", "d8862a", "ffc145", "fff0a8"]
PAPER = ["c9b8e8", "fff6d8"]


def chunk(t):
    """A piece of cheese with blue in it, tumbling."""
    p = Px(20, 20)
    a = t / 4 * math.tau
    pts = [(10 + math.cos(a + k) * r, 10 + math.sin(a + k) * r) for k, r in ((0, 6.5), (1.5, 5), (2.9, 6.5), (4.3, 4.5), (5.3, 6))]
    p.poly(pts, ["d8862a", "ffc145", "ffe98a"], normal=(-0.3, -0.5, 0.8))
    p.dots([(10 + math.cos(a + 1) * 2, 10 + math.sin(a + 1) * 2)], "3450ae")
    return p.finish(DARK)


def chip(t):
    p = Px(10, 10)
    p.poly([(3, 3 + t), (7, 3), (6 + t, 7)], ["8f86b0", "c9c2e0"])
    return p.finish(DARK)


def clang(t):
    """A gray star. Nothing happened, and you can hear it."""
    p = Px(40, 40)
    r = [6, 13, 16][t]
    for k in range(8):
        a = k * math.tau / 8 + 0.2
        p.limb((20 + math.cos(a) * r * 0.45, 20 + math.sin(a) * r * 0.45), (20 + math.cos(a) * r, 20 + math.sin(a) * r), 1.6 - t * 0.3, 0.7, ["8f86b0", "d9d4ea"])
    return p.finish(DARK)


def crack(n):
    """Stage `n` of four. Every stage keeps the lines of the one before."""
    p = Px(64, 48)
    r = np.random.default_rng(11)
    ways = [(0.5, 15), (2.5, 16), (-0.9, 15), (3.9, 17), (1.5, 15), (-2.0, 12), (5.6, 20), (3.1, 21)]
    dark, light = np.zeros_like(p.a), np.zeros_like(p.a)
    for k, (a, far) in enumerate(ways):
        bends = r.uniform(-0.7, 0.7, 8)
        if k >= (n + 1) * 2:
            continue
        x, y = 32.0, 24.0
        for i in range(int(far * (0.7 + 0.1 * n))):
            b = a + bends[i // 4]
            x, y = x + math.cos(b), y + math.sin(b) * 0.85
            xi, yi = int(x), int(y)
            if 1 <= xi < 62 and 1 <= yi < 46:
                dark[yi, xi] = True
                if n > 1 or i < 6:
                    dark[yi, xi + 1] = True
                light[yi + 1, xi] = True
    light &= ~dark
    p.c[light], p.c[dark] = rgb("fff0a8"), rgb("0c0820")
    p.a = light | dark
    return whole(p)[0]


def plaster(n):
    """Stage `n` of four for somebody with feelings: one more plaster each time, and a bump at the end."""
    p = Px(64, 64)
    if n > 2:
        p.ellipse(33, 15, 6, 6, ["c2283f", "ff8a7a", "ffd0b0"])
    for k, (x, y, up) in enumerate(((24, 30, 1), (42, 40, -1), (40, 24, 1), (26, 46, -1))):
        if k > n:
            continue
        p.limb((x - 6, y + 3 * up), (x + 6, y - 3 * up), 2.6, 2.6, ["d9a06a", "f0d0a0"])
        p.limb((x - 1, y), (x + 1, y), 1.6, 1.6, ["b87a4a"])
    return p.finish(DARK)


def board(p):
    p.ellipse(16, 14, 13, 12.5, ["4a3570", "6a4f98"])
    p.ellipse(16, 14, 11, 10.5, ["2a1c44"])


def need(kind, t):
    """A round sign with one thing on it."""
    p = Px(32, 32)
    board(p)
    b = t % 2
    if kind == "beam":
        p.limb((8, 8 + b), (22, 18 + b), 2.6, 2.6, ["ff5f6b"])
        p.limb((8, 8 + b), (22, 18 + b), 1, 1, ["ffffff"])
        p.limb((20, 21), (25, 15), 2, 2, GOLD[1:])
    elif kind == "gas":
        for x, y, r in ((12, 16, 4.5), (20, 15, 5), (16, 11 - b, 4.5)):
            p.ellipse(x, y, r, r, ["2f9a5c", "3bd671", "8affb0"])
    elif kind == "lock":
        for x in (12, 19):
            p.limb((x + 0.5, 8 - b), (x + 0.5, 13), 1.2, 1.2, ["8f86b0", "d9d4ea"])
        p.limb((12, 7.5 - b), (20, 7.5 - b), 1.2, 1.2, ["d9d4ea"])
        p.poly([(9, 12), (23, 12), (23, 21), (9, 21)], GOLD[1:3], edge=DARK)
        p.poly([(15, 15), (17, 15), (17, 19), (15, 19)], [DARK])
    elif kind == "stars":
        for k in range(3):
            a = (k + b * 0.4) * math.tau / 3
            x, y = 16 + math.cos(a) * 6, 14 + math.sin(a) * 5
            p.limb((x - 3, y), (x + 3, y), 1, 1, ["ffe27a"])
            p.limb((x, y - 3), (x, y + 3), 1, 1, ["fff0a8"])
    elif kind == "fists":
        x = 15 + b * 2
        p.ellipse(x, 14, 6, 5.5, ["b8764a", "f0b080", "ffd0a8"])
        for k in range(3):
            p.limb((x + 1, 11 + k * 3), (x + 6, 11 + k * 3), 0.7, 0.7, ["8a4a2a"])
    elif kind == "string":
        for k in range(6):
            p.ellipse(16 + math.sin(k + b) * 2, 5 + k * 3.6, 2, 2, ["d8862a", "ffe27a"])
    elif kind == "bell":
        p.poly([(12, 7), (20, 7), (23 + b, 19), (9 + b, 19)], GOLD, round_x=0.6)
        p.ellipse(16 - b, 20.5, 2, 2, [GOLD[1]])
    elif kind == "back":
        p.ellipse(11, 12, 4, 4, ["8f86b0", "d9d4ea"])
        p.limb((15, 17), (22, 17), 1.2, 1.2, ["8affb0"])
        p.poly([(21, 12.5), (26, 17), (21, 21.5)], ["8affb0"])
    return p.finish(DARK)


NEEDS = ("beam", "gas", "lock", "stars", "fists", "string", "bell", "back")
SHEETS = {
    "chunk": ({"loop": [(chunk(t), 1) for t in range(4)]}, (10, 10)),
    "chip": ({"loop": [(chip(t), 2) for t in range(2)]}, (5, 5)),
    "clang": ({"pop": [(clang(t), h) for t, h in ((0, 1), (1, 1), (2, 1))]}, (20, 20)),
    "cracks": ({f"c{n}": [(crack(n), 1)] for n in range(4)}, (32, 24)),
    "plasters": ({f"c{n}": [(plaster(n), 1)] for n in range(4)}, (32, 34)),
    "needs": ({k: [(need(k, t), 4) for t in range(2)] for k in NEEDS}, (16, 27)),
}
