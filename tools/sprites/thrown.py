"""Everything that gets thrown at you, what it leaves behind, and the things that break."""
import math

from px import Px
from raccoon import egg
from things import bare

DARK = "1a1026"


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


def sneaker(p):
    """High top, left foot, many years. You can see the smell."""
    p.poly([(7, 6), (15, 6), (17, 14), (26, 17), (27, 22), (7, 22)], ["a8502c", "f08a30", "ffc870"], (-0.2, -0.4, 0.85), edge="4a1c0c")
    p.poly([(6, 22), (28, 22), (27, 26), (7, 26)], ["c9ad84", "fff7e2"], edge="4a1c0c")
    p.ellipse(11, 14, 3, 3, ["fff7e2"], edge="a8502c")
    p.poly([(21, 17), (27, 18), (27, 22), (20, 22)], ["c9ad84", "fff7e2", "ffffff"])
    for k in range(3):
        p.limb((14 + k * 2, 10 + k * 3), (18 + k * 2, 9 + k * 3), 0.7, 0.7, ["ffffff"])
    # laces, and nobody ever tied them
    p.limb((16, 9), (21, 5), 0.7, 0.7, ["ffffff"])
    p.limb((21, 5), (25, 7), 0.7, 0.6, ["ffffff"])


def shoe(t):
    """Turns as it falls. The smell always goes up."""
    import numpy as np

    turned = spin(sneaker, t)
    out = [np.zeros((44, 40) + i.shape[2:], i.dtype) for i in turned]
    for o, i in zip(out, turned):
        o[11:43, 4:36] = i
    for k, x in enumerate((12, 20, 28)):
        for j in range(10):
            px_, py_ = round(x + math.sin(j * 0.8 + t * 1.6 + k) * 2), 12 - j
            if out[0][py_, px_, 3] == 0:
                out[0][py_, px_] = (0xB7, 0xE0, 0x4A, 255)
                out[1][py_, px_] = (128, 128, 255, 255)[: out[1].shape[2]]
    return tuple(out)


BAG = ["241a3c", "3f3360", "6a5a90", "a89ad0"]


def bag(t):
    """Garbage day. Bulging, tied in a hurry, and something in there moved."""
    p = Px(40, 44)
    x, y = 20, 28
    fat = (0, 1)[t % 2]
    p.ellipse(x, y, 12 + fat, 11 - fat * 0.5, BAG, edge="120a20")
    p.ellipse(x - 7, y + 5, 6 + fat, 5, BAG, edge="120a20")
    p.ellipse(x + 8, y + 4, 5, 6 + fat, BAG)
    p.poly([(x - 3, y - 10), (x - 7, y - 18), (x, y - 14), (x + 6, y - 18), (x + 3, y - 10)], BAG[1:], edge="120a20")
    p.limb((x - 4, y - 10), (x + 4, y - 10), 1.4, 1.4, ["ffd34d"], edge="120a20")
    p.limb((x + 4, y - 2), (x + 9, y - 6), 1, 1, ["fff7e2"])
    p.dots([(x + 9, y - 8), (x + 11, y - 6), (x + 3, y - 1), (x + 4, y)], "fff7e2")
    p.dots([(x - 6, y - 5), (x - 7, y - 4), (x - 7, y - 3)], "ffffff")
    if t % 2:
        for k in (-9, 0, 9):
            p.dots([(x + k, 4), (x + k + 1, 3), (x + k, 2), (x + k - 1, 5)], "b7e04a")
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


def fork(p):
    """From the good drawer."""
    p.limb((5, 27), (17, 15), 1.7, 1.4, ["3b4260", "a9b4d0", "ffffff"], edge="22263a")
    p.ellipse(19, 13, 4, 4, ["66708c", "a9b4d0", "ffffff"], edge="22263a")
    for k in (-1, 0, 1):
        p.limb((20 + k * 2.4, 12 + k * 2.4), (25 + k * 2.4, 7 + k * 2.4), 0.9, 0.7, ["a9b4d0", "ffffff"])


def fork_at(t):
    """Eight ways round, so it can point where it flies."""
    if t % 2 == 0:
        return spin(fork, t // 2)
    p = Px(32, 32)
    p.limb((16, 29), (16, 13), 1.7, 1.4, ["3b4260", "a9b4d0", "ffffff"], edge="22263a")
    p.ellipse(16, 11, 4, 4, ["66708c", "a9b4d0", "ffffff"], edge="22263a")
    for k in (-1, 0, 1):
        p.limb((16 + k * 3, 10), (16 + k * 3, 3), 0.9, 0.7, ["a9b4d0", "ffffff"])
    import numpy as np

    return tuple(np.rot90(a, -(t // 2) % 4).copy() for a in p.finish(DARK))


def dot(t):
    p = Px(16, 16)
    p.ellipse(8, 8, 4.2, 4.2, ["5a0a1c"])
    p.ellipse(8, 8, 3, 3, ["ff2a3c" if t else "ff7a5a"])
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
    "dropped": ({"sneaker": [(shoe(t), 2) for t in range(4)], "bag": [(bag(t), 2) for t in range(2)]}, (20, 27)),
    "missiles": ({"pellet": [(pellet(t), 1) for t in range(2)], "egg": [(spin(lambda p: egg(p, 16, 16), t), 1) for t in range(4)], "bottle": [(spin(bottle, t), 1) for t in range(4)],
                  "plate": [(plate(t), 1) for t in range(4)], "fork": [(fork_at(t), 2) for t in range(8)], "lidhalf": [(spin(lambda p: halves(0), t) , 1) for t in range(4)]}, (16, 16)),
    "splat": ({"egg": [(splat(k, ["8fa032", "f0d24a", "fff0a0"]), 1) for k in range(4)], "glass": [(splat(k, ["7a2ab0", "d08aff", "ffffff"]), 1) for k in range(4)],
               "china": [(splat(k, ["9fb0cc", "ffffff"]), 1) for k in range(4)], "shoe": [(splat(k, ["f08a30", "fff7e2", "b7e04a"]), 1) for k in range(4)], "trash": [(splat(k, ["3f3360", "a89ad0", "b7e04a"]), 1) for k in range(4)]}, (24, 26)),
    "aim": ({"dash": [(aim(0), 1), (aim(1), 1)], "dot": [(dot(0), 1), (dot(1), 1)]}, (8, 8)),
    "boom": ({"bang": [(boom(k), 1) for k in range(5)]}, (76, 76)),
    "crate": ({"whole": [(crate(), 1)], "crack1": [(crate(1), 1)], "crack2": [(crate(2), 1)], "gold": [(crate(0, True), 1)]}, (24, 42)),
    "bin": ({"shut": [(bin_(), 1)], "peek": [(bin_(1), 3), (bin_(2), 3)], "open": [(bin_(4), 1)]}, (24, 50)),
}
