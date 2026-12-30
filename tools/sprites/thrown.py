"""Everything that gets thrown at you, what it leaves behind, and the things that break."""
import math

from px import Px
from raccoon import egg
from things import bare

DARK = "1a1026"
PINE = ["1c5a34", "2f9a4a", "7be06a", "c8ffb0"]


def spin(draw, t, size=32):
    """Quarter turns stay on the pixel grid."""
    import numpy as np

    p = Px(size, size)
    draw(p)
    done = p.finish(DARK)
    return tuple(np.rot90(a, -t % 4).copy() for a in done)


def pellet(t):
    p = Px(32, 32)
    p.ellipse(16, 16, 4, 4, ["c2203a", "ff5a2a", "ffe27a"])
    p.dots([(8 - t, 16), (6 - t, 16), (10 - t, 15), (9 - t, 17)], "ffb52c")
    return p.finish("5a0c1c")


def bottle(p):
    p.poly([(11, 11), (21, 11), (21, 25), (11, 25)], ["7a2ab0", "c060ff", "f0c0ff"], round_x=0.8, edge="4a1a6a")
    p.poly([(13, 6), (19, 6), (19, 11), (13, 11)], ["a8641a", "eda62c", "ffe27a"], round_x=0.8, edge="6a4a0c")
    p.dots([(13, 14), (13, 15), (13, 16), (14, 14)], "ffffff")


def plate(t):
    p = Px(32, 32)
    w = (11, 9, 11, 10)[t]
    p.ellipse(16, 16, w, 4.4, ["9fb0cc", "dce6f2", "ffffff"], edge="3b4260")
    p.ellipse(16, 15.4, w * 0.6, 2.2, ["5d93ff", "cfe0ff"])
    p.dots([(5 - t % 2, 13), (3 - t % 2, 13), (4, 19)], "ffffff")
    return p.finish("8f1c34")


def pine(t):
    p = Px(32, 32)
    lean = (-2, 0, 2, 0)[t]
    p.limb((16 - lean, 4), (16, 8), 0.6, 0.6, ["d8cdec"])
    p.poly([(16, 7), (21 + lean * 0.5, 13), (18, 13), (23 + lean, 19), (19, 19), (24 + lean, 25), (8 + lean, 25), (13, 19), (9 + lean, 19), (14, 13), (11 + lean * 0.5, 13)], PINE, round_x=0.8, edge="0c2c18")
    p.poly([(14 + lean, 25), (18 + lean, 25), (18 + lean, 28), (14 + lean, 28)], ["6a3a1c", "a8642c"])
    return p.finish(DARK)


def bomb(t):
    """The same tree, for professionals."""
    p = Px(32, 32)
    p.ellipse(16, 18, 9, 9, PINE[:3], edge="0c2c18")
    p.poly([(13, 7), (19, 7), (20, 11), (12, 11)], ["6a3a1c", "a8642c"], edge="3a1c0c")
    for s in (-3, 4):
        p.dots([(16 + s, 17), (16 + s, 18), (17 + s, 17)], "fff8c8")
    p.dots([(13 + i, 22 - (i in (0, 6))) for i in range(7)], "fff8c8")
    if t % 2:
        p.dots([(16, 3), (17, 4), (15, 4), (16, 5), (18, 2), (14, 2)], "ffd34d")
    else:
        p.dots([(16, 4), (16, 5), (17, 5)], "ff5a2a")
    return p.finish("ff3b4e" if t % 2 else DARK)


def splat(k, col):
    p = Px(48, 32)
    for i in range(9):
        a = i / 9 * math.tau
        r = 4 + k * 4
        p.ellipse(24 + math.cos(a) * r, 22 + math.sin(a) * r * 0.5 - k, 3.4 - k * 0.8, 2.8 - k * 0.6, col)
    if k == 0:
        p.ellipse(24, 22, 7, 5, col)
    return p.finish(DARK) if k < 3 else bare(p)


def aim(t):
    """One dash of the line a Stink Bug aims along."""
    p = Px(16, 16)
    p.poly([(4, 7), (12, 7), (12, 9), (4, 9)], ["ff3b4e" if t else "ffd0d0"])
    return bare(p)


def halves(t):
    """Half a lid, on its way out."""
    p = Px(32, 32)
    p.poly([(9, 8), (23, 6 + t), (21, 18), (15, 24), (9, 20)], ["3b4260", "66708c", "a9b4d0", "eef3ff"], (0.3, -0.5, 0.8), edge="22263a")
    p.limb((12, 12), (19, 10), 1, 1, ["3b4260"])
    return p.finish(DARK)


def boom(k):
    """Orange, then white, then a green cloud nobody will admit to."""
    p = Px(152, 152)
    r = (20, 42, 58, 64, 68)[k]
    cols = ((["ffffff"], ["ffe27a"]), (["ff7a2f"], ["ffe27a"], ["ffffff"]), (["c2203a"], ["ff7a2f"], ["ffe27a"]), (["5f7426"], ["8fa032"], ["ff7a2f"]), (["5f7426"], ["8fa032"]))[k]
    for j, col in enumerate(cols):
        rr = r * (1 - j * 0.27)
        n = 11
        for i in range(n):
            a = i / n * math.tau + j * 0.4 + k * 0.3
            puff = rr * (0.36 if k < 3 else 0.3 - j * 0.05)
            p.ellipse(76 + math.cos(a) * rr * 0.72, 76 + math.sin(a) * rr * 0.62 - k * 3, puff, puff, col)
        if k < 3:
            p.ellipse(76, 76 - k * 3, rr * 0.7, rr * 0.62, col)
    return bare(p)


CRATE = ["5a3018", "9a5a2c", "d0904a", "f4c47a"]


def crate(crack=0, gold=False):
    """A ramen crate: boards, two nails a corner, and a bowl stencil so it says hit me."""
    p = Px(48, 48)
    p.poly([(10, 14), (38, 14), (38, 42), (10, 42)], CRATE[1:2], edge="3a1c0c")
    for i in range(4):
        y = 14 + i * 7
        p.poly([(10, y), (38, y), (38, y + 6), (10, y + 6)], CRATE[1:3], (0, -0.5, 0.8))
        p.dots([(x, y + 6) for x in range(10, 38)], CRATE[0])
    for x in (10, 34):
        p.poly([(x, 14), (x + 4, 14), (x + 4, 42), (x, 42)], CRATE[2:], edge=CRATE[0])
        p.dots([(x + 2, 16), (x + 2, 39)], "eef3ff")
    p.poly([(17, 25), (31, 25), (28, 33), (20, 33)], ["c9283f"] if not gold else ["ffd34d"])
    p.dots([(19, 23), (22, 22), (25, 23), (28, 22)], "fff7e2")
    if crack:
        p.dots([(24, 14), (23, 16), (25, 18), (24, 20), (22, 22), (24, 24), (26, 26), (25, 28)] + ([(18, 36), (20, 34), (22, 35), (24, 38), (31, 30), (33, 28), (35, 31)] if crack > 1 else []), DARK)
    return p.finish("ffd34d" if gold else DARK)


def bin_(pop=0):
    """A trash can that is not empty."""
    p = Px(48, 56)
    tin = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
    if pop:
        for s in (-4, 5):
            p.ellipse(24 + s, 21 - pop, 2.4, 2.6, ["fff8c8"], edge=DARK)
            p.dots([(25 + s, 21 - pop)], DARK)
    p.poly([(12, 24), (36, 24), (34, 50), (14, 50)], tin, round_x=0.9, edge="22263a")
    for x in (17, 22, 27, 32):
        p.limb((x, 28), (x - (x - 24) * 0.1, 47), 0.7, 0.7, [tin[0]])
    y = 22 - pop * 2
    p.poly([(10, y), (38, y - pop), (38, y + 3 - pop), (10, y + 3)], tin[1:], (0, -0.6, 0.8), edge="22263a")
    p.poly([(21, y - 3 - pop * 0.5), (28, y - 3 - pop * 0.6), (28, y - pop * 0.6), (21, y - pop * 0.5)], tin[:3], edge="22263a")
    return p.finish(DARK)


SHEETS = {
    "missiles": ({"pellet": [(pellet(t), 1) for t in range(2)], "egg": [(spin(lambda p: egg(p, 16, 16), t), 1) for t in range(4)], "bottle": [(spin(bottle, t), 1) for t in range(4)],
                  "plate": [(plate(t), 1) for t in range(4)], "pine": [(pine(t), 1) for t in range(4)], "bomb": [(bomb(t), 1) for t in range(2)], "lidhalf": [(spin(lambda p: halves(0), t) , 1) for t in range(4)]}, (16, 16)),
    "splat": ({"egg": [(splat(k, ["8fa032", "f0d24a", "fff0a0"]), 1) for k in range(4)], "glass": [(splat(k, ["7a2ab0", "d08aff", "ffffff"]), 1) for k in range(4)],
               "china": [(splat(k, ["9fb0cc", "ffffff"]), 1) for k in range(4)], "pine": [(splat(k, PINE[:3]), 1) for k in range(4)]}, (24, 26)),
    "aim": ({"dash": [(aim(0), 1), (aim(1), 1)]}, (8, 8)),
    "boom": ({"bang": [(boom(k), 1) for k in range(5)]}, (76, 76)),
    "crate": ({"whole": [(crate(), 1)], "crack1": [(crate(1), 1)], "crack2": [(crate(2), 1)], "gold": [(crate(0, True), 1)]}, (24, 42)),
    "bin": ({"shut": [(bin_(), 1)], "peek": [(bin_(1), 3), (bin_(2), 3)], "open": [(bin_(4), 1)]}, (24, 50)),
}
