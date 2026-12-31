"""The bowl that is your lives, the fish cakes that earn one, and the marks of the danger language."""
import math

from px import Px
from things import bare, star

DARK = "1a1026"
CLAY = ["8f1c34", "c9283f", "ff5f6b"]


def bowl(k=1.0, t=0, crack=0):
    """The one bowl that is your lives: big, red, full and steaming. `k` is its size, `crack` breaks it."""
    p = Px(round(44 * k), round(48 * k))
    mid, cy = 22 * k, 26 * k
    # it falls apart as far as the picture is wide, and no further
    split, drop = (0, 1.2, 2.2, 3, 3.6)[crack] * k, crack * crack * 0.28 * k

    def at(x, y):
        return x * k + mid, y * k + cy

    for side in (-1, 1):
        dx, dy = side * split, drop
        half = [(0, 0), (side * 17, 0), (side * 15, 7), (side * 9, 14), (0, 15)]
        if crack:  # a crooked break
            half = [(side, 0), *half[1:4], (0, 15), (side * 2.5, 11), (-side, 6)]
        p.poly([(x + dx, y + dy) for x, y in (at(*q) for q in half)], CLAY, (side * 0.4, -0.2, 0.9), edge=DARK if crack else None)
        p.poly([(x + dx, y + dy) for x, y in (at(side * 1, 14), at(side * 7, 14), at(side * 6, 17), at(side * 1, 17))], [CLAY[0]])
        for i in range(3):  # the key pattern every ramen bowl has
            x, y = at(side * (3.5 + i * 4.2), 6)
            p.poly([(x + dx - k, y + dy), (x + dx + k, y + dy), (x + dx + k, y + dy + 3 * k), (x + dx, y + dy + 3 * k), (x + dx, y + dy + 1.4 * k), (x + dx - k, y + dy + 1.4 * k)], ["ffe27a"])
    if crack:
        # what was in it, on its way down
        for i, (x, y) in enumerate(((-7, -4), (4, -7), (9, -2))):
            q = at(x * (1 + crack * 0.25), y + crack * crack * 1.1 - crack * 3)
            p.ellipse(*q, 2.6 * k, 2 * k, (["f08a1c", "ffb52c"], ["d8cbb8", "ffffff"], ["2f7a34", "a8f06a"])[i], edge=DARK)
        return p.finish(DARK)
    p.ellipse(mid, cy, 17.6 * k, 5.4 * k, ["f7eedd"], edge=DARK)
    p.ellipse(mid, cy, 15 * k, 4.2 * k, ["d98a2f", "ffb84a"])
    for i in range(6):
        x = -10 + i * 3.9
        p.limb(at(x, 1.4 - i % 2), at(x + 3, -0.4 + i % 2), 0.9 * k, 0.9 * k, ["e8a83c", "ffe9a0"])
    p.ellipse(*at(-6.5, -2.4), 5.4 * k, 3.8 * k, ["d8cbb8", "ffffff"], edge="a8641a")
    p.ellipse(*at(-6.2, -2.2), 2.7 * k, 2 * k, ["f08a1c", "ffb52c"])
    for x, h in ((3, 8), (6.5, 11), (10, 7)):
        p.limb(at(x, 0), at(x + 1, -h), 1.9 * k, 1.3 * k, ["2f7a34", "5fbf3c", "a8f06a"], edge="1c4a24")
    for n, x in enumerate((-9, -1, 8)):
        for s in range(5):
            q = at(x + math.sin((s + t + n * 2) * 1.1) * 1.8, -11 - s * 2.4 - (t + n) % 3)
            p.dots([q, (q[0], q[1] - 1)], "ffffff" if s < 3 else "d8cdec")
    return p.finish(DARK)


def cake(t):
    """A thick slice of fish cake: white and scalloped, with a pink swirl. It hops, squashes and glints."""
    p = Px(34, 44)
    up = (0, 3, 6, 7, 7, 6, 3, 0)[t]
    rx, ry = ((9.6, 7.6), (8, 9.6), (8.6, 9), (8.8, 8.8), (8.8, 8.8), (8.6, 9), (8, 9.4), (9.6, 7.6))[t]
    cx, cy = 15, 31 - up - ry + 8.8

    def rim(dx, grow=0.0):
        return [(cx + dx + math.cos(a / 24 * math.tau) * (rx + grow + (a % 3 == 0)), cy + math.sin(a / 24 * math.tau) * (ry + grow + (a % 3 == 0))) for a in range(24)]

    for dx in (5, 4, 3, 2, 1):  # the thickness, so it is a slice and not a coin
        p.poly(rim(dx), ["d9a5c4" if dx > 3 else "f0cfe0"])
    p.poly(rim(0), ["ffffff"], edge="c98ab0")
    for y in range(p.h):
        for x in range(p.w):
            dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            r = math.hypot(dx, dy)
            if r > 0.78:
                continue
            a = math.atan2(dy, dx)
            if (a / math.tau + r * 1.75) % 1 < 0.42 and r > 0.08:
                p.dots([(x, y)], "ff3f8e")
    if t in (3, 4):  # the glint
        gx, gy = cx - 5, cy - 6
        n = 3 if t == 3 else 2
        p.dots([(gx + i, gy) for i in range(-n, n + 1)] + [(gx, gy + i) for i in range(-n, n + 1)], "ffd34d")
        p.dots([(gx, gy), (gx + 1, gy), (gx - 1, gy), (gx, gy - 1), (gx, gy + 1)], "ffffff")
    return p.finish("7a1a4c")


def flame(t):
    p = Px(24, 24)
    k = (0, 2, 1, 3)[t % 4]
    for w, h, col in ((6.4, 15, "c2203a"), (5, 12, "ff5a2a"), (3.4, 8, "ffb52c"), (1.8, 4.5, "fff3b8")):
        lean = (k - 1.5) * 0.9
        p.poly([(12 - w, 19), (12 - w * 0.9 + lean * 0.3, 19 - h * 0.45), (12 + lean, 19 - h - k), (12 + w * 0.8 + lean * 0.4, 19 - h * 0.55), (12 + w, 19), (12, 22)], [col])
    return bare(p)


def glow(t):
    """Hot hands: a small warm light with a white heart. No flame, because a flame means that something burns."""
    p = Px(24, 24)
    r = (5.2, 6.2, 6.8, 6)[t % 4]
    for k, col in ((1, "ff7a2f"), (0.74, "ffb52c"), (0.44, "fff3b8")):
        p.ellipse(12, 12, r * k, r * k, [col])
    for i in range(4):
        a = i * math.pi / 2 + (t % 2) * math.pi / 4
        p.dots([(12 + math.cos(a) * (r + 1.6) - 0.5, 12 + math.sin(a) * (r + 1.6) - 0.5)], "ffd34d")
    return bare(p)


def egg_half():
    p = Px(24, 24)
    p.ellipse(12, 12, 5, 6.2, ["cdb7a4", "fffaf0", "ffffff"])
    p.ellipse(12, 13, 2.8, 3, ["f08a1c", "ffb52c"])
    p.dots([(11, 12)], "fff3b8")
    return p.finish("a8641a")


def clove(t):
    p = Px(24, 24)
    y = 12 - (t % 2)
    p.poly([(12, y - 6), (15, y - 1), (15, y + 4), (12, y + 6), (9, y + 4), (9, y - 1)], ["b9a8c8", "efe6f4", "ffffff"], round_x=0.9)
    p.dots([(12, y - 3), (12, y - 1), (12, y + 1), (12, y + 3)], "b9a8c8")
    return p.finish("6a4a8a")


def tongue(t):
    """Hanging out, out of breath. Next to gold stars it means: now."""
    p = Px(24, 24)
    n = (3, 5, 7, 5)[t % 4]
    p.poly([(9, 8), (15, 8), (15, 9 + n), (13.5, 11 + n), (10.5, 11 + n), (9, 9 + n)], ["c2305a", "ff6f91", "ff9ab5"], round_x=0.8)
    p.dots([(12, y) for y in range(9, 9 + n)], "c2305a")
    for i in (0, 1):  # little puffs of breath
        p.dots([(3 - i + t % 2, 8 + i * 4), (4 - i + t % 2, 8 + i * 4), (19 + i - t % 2, 8 + i * 4), (20 + i - t % 2, 8 + i * 4)], "ffffff")
    return p.finish("5a1230")


def gold(t):
    p = Px(24, 24)
    star(p, 12, 12, 5, (7.5 if t % 2 else 6.5,), 3, "ffd34d", -math.pi / 2 + t * 0.26)
    star(p, 12, 12, 5, (4,), 1.7, "fff6d8", -math.pi / 2 + t * 0.26)
    return p.finish("a8641a")


def over(t):
    """The way past a lid: a fat arrow from his front, over his head, to his back."""
    p = Px(72, 44)
    n = 13
    pts = [(36 + math.cos(-math.pi * 0.08 - math.pi * 0.8 * i / n) * 25, 36 + math.sin(-math.pi * 0.08 - math.pi * 0.8 * i / n) * 25) for i in range(n + 1)]
    lit = t * 4
    for i in range(n):
        p.limb(pts[i], pts[i + 1], 2.6, 2.6, ["ffffff" if lit <= i < lit + 4 else "ffd34d"])
    (x, y), (px, py) = pts[-1], pts[-3]
    a = math.atan2(y - py, x - px)
    p.poly([(x + math.cos(a + d) * r, y + math.sin(a + d) * r) for d, r in ((0, 9), (2.0, 8), (-2.0, 8))], ["ffd34d"])
    return p.finish(DARK)


def shadow(k):
    """Where something is about to land: a ring that closes, red because it hurts."""
    p = Px(48, 16)
    r = 20 - k * 3
    for i in range(72):
        a = i / 72 * math.tau
        p.dots([(24 + math.cos(a) * r, 8 + math.sin(a) * r * 0.3), (24 + math.cos(a) * (r - 1), 8 + math.sin(a) * (r - 1) * 0.3)], "ff3b4e" if i % 6 < 4 else "ffb0b8")
    p.ellipse(24, 8, r * 0.5, r * 0.16, ["8f1c34"])
    return bare(p)


SHEETS = {
    "bigbowl": ({"full": [(bowl(1, t), 9) for t in range(3)]}, (22, 44)),
    "hugebowl": ({"full": [(bowl(3, t), 9) for t in range(3)], "crack": [(bowl(3, 0, c), 1) for c in (1, 2, 3, 4)]}, (66, 132)),
    "cake": ({"hop": [(cake(t), h) for t, h in enumerate((5, 3, 4, 6, 6, 4, 3, 5))]}, (15, 36)),
    "marks": ({"flame": [(flame(t), 1) for t in range(4)], "glow": [(glow(t), 1) for t in range(4)], "egg": [(egg_half(), 1)], "clove": [(clove(t), 3) for t in range(2)], "tongue": [(tongue(t), 1) for t in range(4)],
               "gold": [(gold(t), 1) for t in range(4)]}, (12, 14)),
    "over": ({"loop": [(over(t), 1) for t in range(4)]}, (36, 36)),
    "target": ({"close": [(shadow(k), 1) for k in range(5)]}, (24, 8)),
}
