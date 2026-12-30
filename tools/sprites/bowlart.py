"""The bowls that are lives, the swirls that fill them, and the marks of the danger language."""
import math

from px import Px
from things import bare, star

DARK = "1a1026"
CLAY = ["8f1c34", "c9283f", "ff5f6b"]


def bowl(fill, t=0, crack=0):
    """A big red ramen bowl. `fill` counts noodles, broth, egg, greens and steam. `crack` breaks it."""
    p = Px(40, 44)
    split = crack * 1.5
    cy = 22
    empty = fill == 0
    clay = ["3a2f55", "574a78", "7d6fa6"] if empty else CLAY
    for side in (-1, 1):
        dx, dy = side * split, crack * crack * 0.7
        half = [(20, cy), (20 + side * 15, cy), (20 + side * 13, cy + 7), (20 + side * 8, cy + 13), (20, cy + 14)]
        if crack:  # a crooked break
            half = [(20 + side, cy), *half[1:4], (20, cy + 14), (20 + side * 2, cy + 10), (20 - side, cy + 6)]
        p.poly([(x + dx, y + dy) for x, y in half], clay, (side * 0.4, -0.2, 0.9), edge=DARK if crack else None)
        p.poly([(20 + dx + side * 2, cy + 13 + dy), (20 + dx + side * 6, cy + 13 + dy), (20 + dx + side * 5, cy + 16 + dy), (20 + dx + side, cy + 16 + dy)], [clay[0]])
        if not empty:
            for i in range(3):  # the key pattern every ramen bowl has
                x = 20 + side * (3 + i * 4) + dx
                p.dots([(x, cy + 6 + dy), (x + 1, cy + 6 + dy), (x + 1, cy + 7 + dy), (x, cy + 8 + dy)], "ffe27a")
    if crack:
        return p.finish(DARK)
    p.ellipse(20, cy, 15.6, 4.6, ["574a78" if empty else "f7eedd"])
    p.ellipse(20, cy, 13.4, 3.5, ["241a3c"])
    if fill >= 1:
        for i in range(6):
            x = 9.5 + i * 3.9
            p.limb((x, cy + 1 - (i % 2)), (x + 3.4, cy - 1 + (i % 2)), 1.3, 1.3, ["d9a066", "ffe08a"])
    if fill >= 2:
        p.ellipse(20, cy, 13.4, 3.5, ["d98a2f", "ffb84a"])
        p.dots([(11 + i * 3, cy + (i % 3) - 1) for i in range(7)] + [(12 + i * 3, cy + (i % 3) - 1) for i in range(7)], "fff0b0")
    if fill >= 3:
        p.ellipse(14.5, cy - 2, 4.6, 3.2, ["d8cbb8", "ffffff"], edge="a8641a")
        p.ellipse(14.8, cy - 1.8, 2.2, 1.6, ["f08a1c", "ffb52c"])
    if fill >= 4:
        for x, h in ((22, 7), (25, 9), (28, 6)):
            p.limb((x, cy), (x + 1, cy - h), 1.6, 1.1, ["2f7a34", "5fbf3c", "a8f06a"], edge="1c4a24")
    if fill >= 5:
        for k, x in enumerate((13, 20, 27)):
            for s in range(5):
                y = cy - 9 - s * 2 - (t + k) % 3
                p.dots([(x + round(math.sin((s + t + k * 2) * 1.1) * 1.6), y), (x + round(math.sin((s + t + k * 2) * 1.1) * 1.6), y - 1)], "ffffff" if s < 3 else "d8cdec")
    return p.finish(DARK)


def swirl(t):
    """A slice of fish cake as big as a fist, white with a hot pink spiral, turning."""
    p = Px(32, 32)
    turn = t / 8 * math.tau
    rim = [(16 + math.cos(a / 24 * math.tau) * (10.6 + 1.2 * (a % 3 == 0)), 16 + math.sin(a / 24 * math.tau) * (10.6 + 1.2 * (a % 3 == 0))) for a in range(24)]
    p.poly(rim, ["ffffff"])
    for y in range(32):
        for x in range(32):
            dx, dy = x + 0.5 - 16, y + 0.5 - 16
            r = math.hypot(dx, dy)
            if r > 9.2:
                continue
            a = math.atan2(dy, dx) + turn
            band = (a / math.tau + r / 5.2) % 1
            if band < 0.46 and r > 1.2:
                p.dots([(x, y)], "ff3f8e" if band < 0.32 else "ff8fc0")
    p.dots([(11, 8), (12, 7), (13, 7), (10, 9)], "ffffff")
    return p.finish("8f1c5a")


def flame(t):
    p = Px(24, 24)
    k = (0, 2, 1, 3)[t % 4]
    for w, h, col in ((6.4, 15, "c2203a"), (5, 12, "ff5a2a"), (3.4, 8, "ffb52c"), (1.8, 4.5, "fff3b8")):
        lean = (k - 1.5) * 0.9
        p.poly([(12 - w, 19), (12 - w * 0.9 + lean * 0.3, 19 - h * 0.45), (12 + lean, 19 - h - k), (12 + w * 0.8 + lean * 0.4, 19 - h * 0.55), (12 + w, 19), (12, 22)], [col])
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
    "bigbowl": ({**{f"fill{n}": [(bowl(n, t), 2) for t in range(3 if n == 5 else 1)] for n in range(6)}, "crack": [(bowl(5, 0, c), 1) for c in (1, 2, 3, 4)]}, (20, 38)),
    "swirl": ({"spin": [(swirl(t), 1) for t in range(8)]}, (16, 26)),
    "marks": ({"flame": [(flame(t), 1) for t in range(4)], "egg": [(egg_half(), 1)], "clove": [(clove(t), 3) for t in range(2)], "tongue": [(tongue(t), 1) for t in range(4)],
               "gold": [(gold(t), 1) for t in range(4)]}, (12, 14)),
    "target": ({"close": [(shadow(k), 1) for k in range(5)]}, (24, 8)),
}
