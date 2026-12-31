"""What you stand on, and what they come out of. Boards are drawn once and cut into a left end, a middle and a right end."""
import numpy as np

from px import Px
from things import bare

DARK = "1a1026"
WOOD = ["5a3018", "9a5a2c", "d0904a", "f4c47a"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
RUST = ["5a2a28", "9a4a3a", "cf7a4c", "f0b878"]
TILE = ["4a1c4a", "7a2e66", "b04a80", "f08aa8"]
WALL = ["4a3a5e", "6d5684", "9478a8"]
CREAM = ["c9ad84", "f0dfbd", "fff7e2"]
GOLD = ["a8641a", "eda62c", "ffe27a"]


def rows(p, x0, x1, y, h, cols, edge=None):
    p.poly([(x0, y), (x1, y), (x1, y + h), (x0, y + h)], cols, (0, -0.6, 0.8), edge=edge)


def board(style):
    """64 wide, period 16, top edge on row 8."""
    p = Px(72, 40)
    a, b, y = 4, 68, 8
    if style == "wood":
        rows(p, a, b, y, 4, WOOD[2:], DARK)
        rows(p, a + 1, b - 1, y + 4, 5, WOOD[:2], DARK)
        p.dots([(x, y + 6) for x in range(a + 7, b, 16)], WOOD[3])
    elif style == "metal":
        rows(p, a, b, y, 3, TIN[2:], DARK)
        rows(p, a, b, y + 3, 5, RUST[1:3], DARK)
        for x in range(a, b, 4):
            p.dots([(x + 1, y + 4), (x + 2, y + 5), (x + 1, y + 6)], RUST[0])
        for x in range(a + 2, b, 16):
            p.limb((x + 4, y + 9), (x + 10, y + 14), 0.9, 0.6, RUST[:2])
    elif style == "plate":
        # nailed shut: thick, dark, riveted, with one cold edge
        rows(p, a, b, y, 3, ["8f82ac", "c9c0e8"], DARK)
        rows(p, a, b, y + 3, 10, ["2c2844", "3f3a62", "57507f"], DARK)
        for x in range(a, b, 16):
            p.dots([(x + 4, y + 6), (x + 12, y + 6), (x + 4, y + 10), (x + 12, y + 10)], "a89fd0")
            p.dots([(x, k) for k in range(y + 4, y + 12)], "1f1b34")
    elif style == "crumble":
        rows(p, a, b, y, 4, CREAM, DARK)
        rows(p, a + 1, b - 1, y + 4, 6, ["6a3a2c", "a8604a"], DARK)
        for x in range(a, b, 16):
            p.dots([(x + 5, y), (x + 6, y + 1), (x + 5, y + 2), (x + 6, y + 3), (x + 7, y + 5), (x + 6, y + 7), (x + 12, y + 1), (x + 11, y + 3), (x + 12, y + 5)], DARK)
            p.dots([(x + 9, y + 11), (x + 3, y + 12)], "c9ad84")
    elif style == "brick":
        rows(p, a - 1, b + 1, y, 4, CREAM, DARK)
        rows(p, a, b, y + 4, 9, ["5a2a3c", "8a3e4c", "b0604c"], DARK)
        for x in range(a, b, 8):
            p.dots([(x, y + 6), (x, y + 7), (x + 4, y + 10), (x + 4, y + 11)], "3a1a2c")
        p.dots([(x, y + 8) for x in range(a, b)], "3a1a2c")
    elif style == "awning":
        for i, x in enumerate(range(a, b, 8)):
            p.poly([(x, y), (x + 8, y), (x + 8, y + 10), (x + 4, y + 13), (x, y + 10)], (["8f1c34", "e5384f", "ff8a8a"], CREAM)[i % 2], (0, -0.5, 0.8), edge=DARK)
        rows(p, a, b, y, 3, ["ff8a8a", "ffd0b8"])
    elif style == "line":
        p.limb((a, y), (b, y), 0.9, 0.9, ["fff6d8"])
        for i, x in enumerate(range(a + 1, b - 6, 16)):
            c = [["2c5a9a", "66a0f0", "b8dcff"], ["8f1c34", "ff5f6b", "ffb8b0"], ["3a7a3a", "7bd06a", "d0ffb0"], ["7a2ab0", "c080ff", "f0d0ff"]][i % 4]
            p.poly([(x, y + 1), (x + 13, y + 1), (x + 12, y + 14), (x + 1, y + 14)], c, round_x=0.6, edge=DARK)
            p.dots([(x + 2, y - 1), (x + 11, y - 1), (x + 2, y), (x + 11, y)], "ffe27a")
    done = p.finish(DARK)

    def cut(c0, c1, at):
        out = []
        for img in done:
            new = np.zeros((40, 24, 4), dtype=img.dtype)
            new[:, at:at + c1 - c0] = img[:, c0:c1]
            out.append(new)
        return tuple(out)

    return [(cut(0, 20, 0), 1), (cut(20, 36, 4), 1), (cut(52, 72, 4), 1)]


def torn():
    """Where a floor broke off: the hole is to the right of the foot, the last boards reach into it."""
    p = Px(48, 48)
    x, y = 20, 16
    p.poly([(x - 12, y), (x + 1, y), (x - 1, y + 13), (x - 12, y + 13)], ["2c2844", "3f3a62", "57507f"], (0, -0.6, 0.8), edge=DARK)
    # long pale splinters, no two alike, one of them hanging
    for pts in ([(-8, -1), (9, -3), (3, 1), (-8, 3)], [(-8, 3), (6, 4), (12, 7), (-8, 7)], [(-8, 7), (4, 8), (1, 11), (7, 17), (-3, 12), (-8, 12)]):
        p.poly([(x + a, y + b) for a, b in pts], WOOD[1:], (0, -0.6, 0.8), edge=DARK)
    # the last of the railing, bent the way it went
    p.limb((x - 9, y - 1), (x - 8, y - 9), 0.8, 0.8, ["a89fd0"])
    p.limb((x - 8, y - 9), (x - 2, y - 6), 0.8, 0.6, ["a89fd0"])
    return p.finish(DARK)


def moon():
    """What falls in where the boards were. Three hard steps of light, and a frayed end."""
    p = Px(96, 80)
    x, y = 48, 10
    for half, out, col in ((20, 15, "5a86d8"), (15, 10, "8fc0ff"), (9, 5, "dff0ff")):
        for k in range(-6, 58):
            u = max(0, k) / 58
            w = half + out * u
            for i in range(-round(w), round(w)):
                # it thins out on its way down
                if u > 0.55 and (i + k) % 2 and u > 0.8 - (i * 7 % 5) * 0.05:
                    continue
                p.dots([(x + i, y + k)], col)
    return bare(p)


def house():
    """A porch with a door, a roof you can stand on, and a room above it with another one."""
    W, H = 168, 140
    p = Px(W, H)
    x, f = 84, 132
    # upstairs: wall, window with a light on, roof
    p.poly([(x - 40, f - 100), (x + 40, f - 100), (x + 40, f - 54), (x - 40, f - 54)], WALL, (0, 0, 1), edge=DARK)
    for y in range(f - 96, f - 54, 6):
        p.dots([(k, y) for k in range(x - 39, x + 40)], WALL[0])
    p.poly([(x - 13, f - 92), (x + 13, f - 92), (x + 13, f - 64), (x - 13, f - 64)], ["eda62c", "ffd34d", "fff3b8"], (0, 0.2, 1), edge=DARK)
    p.limb((x, f - 92), (x, f - 64), 1, 1, [WALL[0]])
    p.limb((x - 13, f - 78), (x + 13, f - 78), 1, 1, [WALL[0]])
    # downstairs: front wall, door, a mat that lies
    p.poly([(x - 58, f - 46), (x + 58, f - 46), (x + 58, f), (x - 58, f)], WALL, (0, 0, 1), edge=DARK)
    for y in range(f - 42, f, 6):
        p.dots([(k, y) for k in range(x - 57, x + 58)], WALL[0])
    p.poly([(x - 14, f - 42), (x + 14, f - 42), (x + 14, f), (x - 14, f)], ["2c4a6a", "3f7a8a", "7ac0b0"], round_x=0.4, edge=DARK)
    p.ellipse(x, f - 31, 7, 6, ["ffd34d", "fff3b8"], edge=DARK)
    p.dots([(x + 10, f - 19), (x + 11, f - 19), (x + 10, f - 18)], GOLD[2])
    for s in (-1, 1):
        p.poly([(x + s * 38 - 10, f - 38), (x + s * 38 + 10, f - 38), (x + s * 38 + 10, f - 16), (x + s * 38 - 10, f - 16)], ["8a4a1c", "eda62c", "ffd98a"], (0, 0.2, 1), edge=DARK)
        p.limb((x + s * 38, f - 38), (x + s * 38, f - 16), 0.8, 0.8, [WALL[0]])
    # roofs: shingles, with a bright flat edge that says stand here
    for top, half in ((f - 106, 46), (f - 54, 68)):
        p.poly([(x - half, top), (x + half, top), (x + half + 5, top + 13), (x - half - 5, top + 13)], TILE, (0, -0.5, 0.8), edge=DARK)
        for r in range(2):
            for k in range(x - half - 2, x + half + 2, 8):
                p.dots([(k + r * 4, top + 5 + r * 4), (k + r * 4, top + 6 + r * 4)], TILE[0])
        rows(p, x - half, x + half, top, 3, ["ffb8a8", "ffe0c0"], DARK)
    for s in (-1, 1):
        p.limb((x + s * 63, f - 40), (x + s * 63, f), 2.2, 2.2, CREAM, edge=DARK)
    return p.finish(DARK)


def lamp():
    """The old lamp, a crossbar for the brave, and a top just wide enough for two feet."""
    p = Px(64, 132)
    x, f = 32, 124
    p.poly([(x - 9, f - 7), (x + 9, f - 7), (x + 11, f), (x - 11, f)], ["2c2844", "4a4468", "7a74a0"], round_x=0.8, edge=DARK)
    p.limb((x, f - 6), (x, f - 90), 2.6, 2.1, ["2c2844", "4a4468", "8a84b0"], edge=DARK)
    rows(p, x - 22, x + 22, f - 58, 4, ["6a64a0", "b8b0e0"], DARK)
    for s in (-1, 1):
        p.ellipse(x + s * 22, f - 56, 3, 3, GOLD, edge=DARK)
        p.limb((x + s * 16, f - 54), (x + s * 3, f - 46), 1.1, 1.1, ["4a4468", "8a84b0"])
    p.poly([(x - 9, f - 108), (x + 9, f - 108), (x + 6, f - 90), (x - 6, f - 90)], ["eda62c", "ffe27a", "fffbe0"], (0, 0, 1), edge=DARK)
    p.limb((x, f - 108), (x, f - 90), 0.8, 0.8, ["a8641a"])
    rows(p, x - 14, x + 14, f - 112, 4, ["6a64a0", "b8b0e0"], DARK)
    return p.finish(DARK)


def van(doors=0):
    """A noodle van that has not moved since spring."""
    p = Px(128, 64)
    f = 58
    p.poly([(16, f - 46), (92, f - 46), (108, f - 26), (113, f - 22), (113, f - 8), (14, f - 8)], ["1c5a5a", "2f9a8a", "6fe0b8", "c8ffe0"], (0, -0.4, 0.8), edge=DARK)
    rows(p, 16, 112, f - 46, 4, ["6fe0b8", "eafff0"], DARK)
    p.poly([(15, f - 22), (113, f - 22), (113, f - 17), (15, f - 17)], CREAM)
    p.poly([(88, f - 40), (94, f - 40), (105, f - 25), (88, f - 25)], ["2c62a0", "66b8f0", "d6f4ff"], edge=DARK)
    # a bowl on the side
    p.poly([(44, f - 34), (68, f - 34), (63, f - 24), (49, f - 24)], ["8f1c34", "e5384f"], edge=DARK)
    p.dots([(48, f - 36), (52, f - 38), (56, f - 36), (60, f - 38), (64, f - 36)], "fff7e2")
    if doors:
        p.poly([(15, f - 40), (30, f - 40), (30, f - 10), (15, f - 10)], ["1a0c1c", "3a1230"], edge=DARK)
        p.poly([(6, f - 42 + doors), (15, f - 40), (15, f - 10), (6, f - 8)], ["2f9a8a", "6fe0b8"], edge=DARK)
    else:
        p.limb((22, f - 40), (22, f - 10), 0.8, 0.8, ["1c5a5a"])
        p.dots([(20, f - 25), (24, f - 25), (20, f - 24), (24, f - 24)], GOLD[2])
    for x in (34, 94):
        p.ellipse(x, f - 7, 8, 8, ["2c2844", "4a4468"], edge=DARK)
        p.ellipse(x, f - 7, 3.6, 3.6, TIN[1:])
    p.ellipse(111, f - 14, 3, 3, ["ffd34d", "fff3b8"], edge=DARK)
    return p.finish(DARK)


def hole(up=0):
    p = Px(80, 40)
    x, y = 40, 32
    if up:
        p.ellipse(x, y, 17, 4.6, ["0c0614"], edge="5a5478")
        if up == 1:
            p.dots([(x - 5, y - 2), (x - 4, y - 2), (x + 3, y - 2), (x + 4, y - 2)], "fff8c8")
    dy = (0, 5, 15)[up]
    dx = (0, 0, -13)[up]
    p.ellipse(x + dx, y - dy, 17, 4.6, TIN[:3], edge=DARK)
    p.ellipse(x + dx, y - dy - 0.6, 11, 2.6, TIN[1:3], edge=TIN[0])
    p.dots([(x + dx - 8, y - dy), (x + dx + 8, y - dy)], DARK)
    return p.finish(DARK)


SHEETS = {
    "boards": ({s: board(s) for s in ("wood", "metal", "plate", "crumble", "brick", "awning", "line")}, (4, 8)),
    "torn": ({"end": [(torn(), 1)]}, (20, 16)),
    "moonfall": ({"loop": [(moon(), 1)]}, (48, 10)),
    "house": ({"loop": [(house(), 1)]}, (84, 132)),
    "lamp": ({"loop": [(lamp(), 1)]}, (32, 124)),
    "van": ({"shut": [(van(), 1)], "peek": [(van(3), 2), (van(5), 2)], "open": [(van(4), 1)]}, (64, 58)),
    "manhole": ({"shut": [(hole(), 1)], "peek": [(hole(1), 2), (hole(0), 2)], "open": [(hole(2), 1)]}, (40, 32)),
}
