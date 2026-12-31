"""Help wanted: the flyer, what each regular did for it, what they were promised, and what it was worth. Pictures in a bubble."""
import json
import math
from pathlib import Path

from px import Px
from stinky import DARK, STINK

FONT = json.loads((Path(__file__).resolve().parents[2] / "src/ui/font.json").read_text())
RED = ["8f1c34", "e5384f", "ff8a8a"]
GOLD = ["b8741c", "ffc83a", "fff3a8"]


def words(p, text, cx, y, col):
    """The game's own letters, in the middle of a place."""
    wide = sum(3 if c == " " else len(FONT[c]) + 1 for c in text) - 1
    x = round(cx - wide / 2)
    for c in text:
        if c == " ":
            x += 3
            continue
        for i, bits in enumerate(FONT[c]):
            p.dots([(x + i, y + row) for row in range(8) if bits >> row & 1], col)
        x += len(FONT[c]) + 1


def box(p, x0, y0, x1, y1, cols, **k):
    p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cols, (0, -0.3, 0.9), **k)


def smiling(p, x, y, k=1.0):
    """A bowl that is far too happy to be true."""
    for i in (-1, 0, 1):
        p.limb((x + i * 9 * k, y - 13 * k), (x + i * 9 * k + 2, y - 19 * k), 1, 1, ["ff9a4a"])
    p.poly([(x - 21 * k, y - 9 * k), (x + 21 * k, y - 9 * k), (x + 12 * k, y + 11 * k), (x - 12 * k, y + 11 * k)], RED, (0, -0.3, 0.9), edge=DARK, round_x=0.5)
    p.ellipse(x, y - 9 * k, 20 * k, 3.6 * k, ["ffd36e"], edge=DARK)
    if k < 0.6:
        return
    for s in (-1, 1):
        p.ellipse(x + s * 6 * k, y - 2 * k, 2, 2.6, ["fff6d8"])
        p.dots([(x + s * 6 * k, y - 2 * k), (x + s * 6 * k, y - 1 * k)], DARK)
    p.dots([(x + i, y + 5 * k - (i * i) // 9) for i in range(-6, 7)] + [(x + i, y + 6 * k - (i * i) // 9) for i in range(-5, 6)], "fff6d8")


def flyer(t):
    """Large enough to read. It hangs on a wall somewhere, and somebody very hungry walks past."""
    p = Px(148, 98)
    box(p, 24, 5 + t, 124, 91 + t, ["f0e0a0", "fff3c8"], edge=DARK)
    box(p, 24, 5 + t, 124, 9 + t, ["8fa032"])
    words(p, "ENDLESS RAMEN", 74, 14 + t, "a01c34")
    smiling(p, 74, 50 + t)
    words(p, "ONE SMALL JOB", 74, 72 + t, "2a1a3c")
    for x in (29, 119):
        p.ellipse(x, 14 + t, 2, 2, ["5f7426", "b7c94a"], edge=DARK)
    # who put it up was not very clean
    for dx, dy, r in ((112, 82, 5), (118, 76, 3), (106, 86, 3)):
        p.ellipse(dx, dy + t, r, r * 0.8, ["8fa032", "b7c94a"])
    return p.finish(DARK)


def scrap(torn=False):
    """The same one, on every wall on the way."""
    p = Px(36, 44)
    pts = [(4, 5), (31, 4), (32, 38), (20, 39), (15, 35), (5, 39)] if torn else [(4, 4), (31, 5), (32, 39), (5, 38)]
    p.poly(pts, ["f0e0a0", "fff3c8"], (0, -0.2, 0.9), edge=DARK)
    p.dots([(x, y) for x in range(8, 28, 1) for y in (8, 9) if x % 7 != 3], "a01c34")
    smiling(p, 18, 23, 0.46)
    p.dots([(x, y) for x in range(9, 27, 1) for y in (31, 32) if x % 5 != 1 and (not torn or x > 20 or y < 32)], "2a1a3c")
    return p.finish(DARK)


def thief(p, x, y, k=1.0, bowl=True):
    """The Stink, small enough for a thought, with dinner in its arms."""
    for dx, dy, r in ((-11, 3, 7), (11, 3, 7), (-5, -8, 8), (6, -7, 7), (0, 0, 13)):
        p.ellipse(x + dx * k, y + dy * k, r * k, r * 0.88 * k, STINK[1:5], edge=DARK if r != 13 else None)
    for s in (-1, 1):
        p.ellipse(x + s * 5 * k, y - 5 * k, 3.4 * k, 3.6 * k, ["fff8c8"], edge=DARK)
        p.dots([(x + s * 5 * k + 1, y - 5 * k), (x + s * 5 * k + 1, y - 4 * k)], DARK)
    if bowl:
        p.ellipse(x, y + 6 * k, 9 * k, 7 * k, ["ffd36e"])
        p.poly([(x - 7 * k, y + 3 * k), (x + 7 * k, y + 3 * k), (x + 4 * k, y + 10 * k), (x - 4 * k, y + 10 * k)], RED, (0, -0.3, 0.9), edge=DARK)
        p.ellipse(x, y + 3 * k, 6 * k, 1.4 * k, ["fff0c2"])


def chimney(p, x, y, high=30, smoke=False, t=0):
    box(p, x - 11, y - high, x + 11, y, ["8a3a3a", "b85a4a"], edge=DARK)
    for yy in range(round(y - high + 8), round(y), 8):
        box(p, x - 10, yy, x + 10, yy + 1, ["6a2a34"])
    box(p, x - 14, y - high - 6, x + 14, y - high + 1, ["a85048", "d8786a"], edge=DARK)
    if smoke:
        for i in range(3):
            p.ellipse(x + math.sin(i * 2 + t) * 4, y - high - 12 - i * 8, 4 + i, 3 + i, ["c8b8e0"])


def truck(p, x, y, cols, sparkle=False, t=0):
    """`x`, `y` is under the middle of the box."""
    box(p, x - 26, y - 25, x + 12, y, cols[0], edge=DARK)
    p.poly([(x + 12, y - 27), (x + 21, y - 27), (x + 28, y - 14), (x + 28, y), (x + 12, y)], cols[1], edge=DARK)
    p.poly([(x + 15, y - 23), (x + 20, y - 23), (x + 25, y - 14), (x + 15, y - 14)], ["c8f0ff"], edge=DARK)
    for d in (-16, 18):
        p.ellipse(x + d, y + 2, 5.5, 5.5, ["2a2440", "4a4468"], edge=DARK)
        p.ellipse(x + d, y + 2, 2, 2, ["c8d0e8"])
    smiling(p, x - 7, y - 10, 0.4)
    if sparkle:
        for i, (dx, dy) in enumerate(((-30, -30), (6, -35), (32, -30), (34, -6))):
            r = 4 if (i + t) % 2 else 2
            p.limb((x + dx - r, y + dy), (x + dx + r, y + dy), 0.7, 0.7, ["ff8a2a"])
            p.limb((x + dx, y + dy - r), (x + dx, y + dy + r), 0.7, 0.7, ["ff8a2a"])


def machine(p, x, y, t):
    """A pot on a box. That was the kitchen."""
    box(p, x - 9, y - 14, x + 9, y, ["4a4a78", "7a7aa8"], edge=DARK)
    box(p, x - 6, y - 10, x + 6, y - 3, ["b7c94a", "e8ff7a"])
    p.poly([(x - 9, y - 27), (x + 9, y - 27), (x + 7, y - 14), (x - 7, y - 14)], ["3a3458", "6a6490"], edge=DARK)
    p.ellipse(x, y - 27, 8, 2, ["b7c94a", "e8ff7a"], edge=DARK)
    p.ellipse(x + 3, y - 33 - t, 3, 3, ["b7c94a"])


def arrow(p, x0, y, x1):
    s = 1 if x1 > x0 else -1
    p.limb((x0, y), (x1 - s * 5, y), 1.6, 1.6, ["2a1a3c"])
    p.poly([(x1, y), (x1 - s * 7, y - 5), (x1 - s * 7, y + 5)], ["2a1a3c"])


def tucked(p, lay, pic, x, y):
    """Somebody big, who does not hang out of the left side of her own thought."""
    left = [next((i for i in range(p.a.shape[1]) if row[i].any()), 999) for row in p.a]
    lay(p, pic, x, y)
    for yy, edge in enumerate(left):
        if yy > 16:
            p.a[yy, : min(edge, 60)] = False


def pictures(bubble, lay, coo, hog, champ, tired):
    """All of them. The bubble and the heads belong to `tales.py`."""

    def coo_job(t):  # she sits on a warm chimney, sees the last bowl, and tells somebody
        p = bubble(t)
        chimney(p, 52, 77, 12)
        tucked(p, lay, coo("idle"), 50, 62 - t)
        for i in range(2 + t):
            p.limb((88 + i * 4, 32 - i * 2), (88 + i * 4, 40 + i * 2), 0.9, 0.9, ["c9283f"])
        thief(p, 114, 46 + t)
        return p.finish(DARK)

    def coo_wants(t):
        p = bubble(t, ("ffd9b0", "fff0dc"))
        for dx, dy, r in ((0, 0, 42), (0, -2, 36)):
            p.ellipse(72 + dx, 62 + dy, r, 11, ["7a4a24", "b87838", "e0a860"], edge=DARK if r == 42 else None)
        for i in range(12):
            a = i * 1.9
            p.limb((72 + math.cos(a) * 36, 62 + math.sin(a) * 7), (72 + math.cos(a + 0.5) * 38, 60 + math.sin(a + 0.4) * 8), 0.8, 0.8, ["e0a860"])
        lay(p, coo("sleep"), 72, 62)
        for i in range(3):  # warm, and for ever
            p.limb((34 + i * 6, 40 - t), (32 + i * 6, 30 - t), 1.1, 1.1, ["ff7a4a"])
            p.limb((100 + i * 6, 40 - t), (102 + i * 6, 30 - t), 1.1, 1.1, ["ff7a4a"])
        return p.finish(DARK)

    def cold(t):  # the fire in the shop was her fire
        p = bubble(t, ("c8e4ff", "e8f6ff"))
        chimney(p, 94, 44, 20)
        p.ellipse(94, 60, 18, 13, ["3a3458", "5a5484", "8a84b0"], edge=DARK)
        p.ellipse(94, 50, 15, 3.4, ["2a2440"], edge=DARK)
        tucked(p, lay, coo("idle"), 52, 62 + t)
        for x, y, r in ((122, 28, 6), (68, 16, 5), (124, 54 + t, 4)):
            for i in range(3):
                a = i / 3 * math.pi
                p.limb((x - math.cos(a) * r, y - math.sin(a) * r), (x + math.cos(a) * r, y + math.sin(a) * r), 1.2, 1.2, ["4aa8f0"])
        return p.finish(DARK)

    def hog_job(t):  # he drives, somebody holds on to the roof
        p = bubble(t)
        lay(p, hog(), 34, 66)
        truck(p, 92, 64, (["8f1c34", "c9283f"], ["1e3fa8", "2c62e0"]))
        thief(p, 84, 30 + t, 0.85)
        for i in range(3):
            p.limb((56 - i * 2, 58 - i * 7), (64 - i * 2, 58 - i * 7), 0.8, 0.8, ["b0a0c8"])
        return p.finish(DARK)

    def hog_wants(t):
        p = bubble(t, ("ffe9a0", "fff8dc"))
        lay(p, hog(), 34, 66)
        truck(p, 92, 62, (["e8a020", "ffc83a"], ["e8a020", "ffc83a"]), True, t)
        return p.finish(DARK)

    def no_gold(t):  # there never was one
        p = bubble(t, ("d8d0e8", "f0ecf8"))
        truck(p, 74, 62, (["fff3a8"], ["fff3a8"]))
        for s in (-1, 1):
            p.limb((74 - s * 32, 22), (74 + s * 32, 68), 3.4, 3.4, ["c9283f"], edge=DARK)
        return p.finish(DARK)

    def champ_job(t):
        p = bubble(t)
        for i in range(3):
            machine(p, 76 + i * 20, 66, (i + t) % 2)
        lay(p, champ("idle"), 42, 66)
        return p.finish(DARK)

    def champ_wants(t):
        p = bubble(t, ("ffe9a0", "fff8dc"))
        lay(p, champ("clean"), 38, 66)
        for i in range(3):
            for k in range((5, 8, 6)[i]):
                y = 64 - k * 4
                p.poly([(68 + i * 15, y - 5), (81 + i * 15, y - 5), (78 + i * 15, y), (71 + i * 15, y)], RED, (0, -0.3, 0.9), edge=DARK)
        x, y = 122, 44 - t
        for s in (-1, 1):
            p.limb((x + s * 9, y - 6), (x + s * 13, y), 1.4, 1.4, GOLD)
        p.poly([(x - 10, y - 11), (x + 10, y - 11), (x + 5, y + 5), (x - 5, y + 5)], GOLD, edge=DARK, round_x=0.6)
        box(p, x - 7, y + 7, x + 7, y + 13, GOLD, edge=DARK)
        words(p, "10", x, y - 8, "7a3a0c")
        return p.finish(DARK)

    def taste(t):  # a ladle out of the machine, and what swims in it
        p = bubble(t, ("d9e85c", "eef7b0"))
        lay(p, champ("dazed"), 40, 66)
        p.limb((128, 24), (102, 46), 2.6, 2.6, ["6a6490", "a8a0c8"], edge=DARK)
        p.poly([(76, 46), (106, 46), (101, 60), (81, 60)], ["6a6490", "a8a0c8"], edge=DARK, round_x=0.5)
        p.ellipse(91, 46, 14, 3.4, ["8fa032", "d9e85c"], edge=DARK)
        # it is a sock
        p.limb((90, 31 + t), (90, 41 + t), 4, 4, ["d8d0e8", "ffffff"], edge=DARK)
        p.limb((90, 41 + t), (97, 43 + t), 3.6, 3.2, ["d8d0e8", "ffffff"], edge=DARK)
        box(p, 86, 31 + t, 94, 33 + t, ["e5384f"])
        for i in range(3):
            x = 78 + i * 13
            p.dots([(x + round(math.sin(k * 0.9 + t * 2) * 1.6), 27 - k) for k in range(9)], "5f7426")
        return p.finish(DARK)

    return {
        "flyer": flyer, "coojob": coo_job, "coowants": coo_wants, "cold": cold, "hogjob": hog_job, "hogwants": hog_wants, "nogold": no_gold,
        "champjob": champ_job, "champwants": champ_wants, "taste": taste, "truth": tired,
    }  # fmt: skip


def tin(t):
    """An old tin with a dent. In it is all that is left of the fire."""
    p = Px(48, 44)
    x, y = 24, 38
    p.ellipse(x, y - 14, 10, 4, ["6a6490", "a8a0c8"], edge=DARK)
    p.ellipse(x, y - 15, 7.5, 2.6, ["2a1626"])
    p.ellipse(x, y - 17, 5, 3.6, ["c2203a", "ff7a2f"])
    p.ellipse(x + t - 1, y - 18, 2.6, 2, ["ffe27a", "fff3b8"])
    box(p, x - 10, y - 14, x + 10, y, ["5a5484", "8a84b0", "c0b8e0"], edge=DARK)
    box(p, x - 9, y - 10, x + 9, y - 5, ["c9283f", "e5384f"])
    p.ellipse(x, y - 7, 2, 1.6, ["ffe9a0"])
    p.dots([(x + (-4, 5, 1)[t], y - (25, 27, 30)[t]), (x + (3, -2, 6)[t], y - (30, 32, 24)[t])], "ffb84a")
    return p.finish(DARK)


def badpot(t, spilled=False):
    """What the machines were for. A pot, a ladle, and the only smell it knows."""
    p = Px(84, 60)
    x, y = 42, 54
    if spilled:
        p.ellipse(x, y - 1, 36, 3.4, ["8fa032", "b7c94a"], edge=DARK)
        p.ellipse(x - 6, y - 12, 13, 12, ["3a3458", "5a5484", "8a84b0"], edge=DARK)
        p.ellipse(x + 6, y - 12, 5, 11, ["5f7426", "8fa032"], edge=DARK)
        for dx, c in ((22, "ffffff"), (30, "e8b0c8")):  # socks
            p.limb((x + dx, y - 9), (x + dx, y - 3), 2.6, 2.6, ["b8b0d0", c], edge=DARK)
            p.limb((x + dx, y - 3), (x + dx + 5, y - 2), 2.4, 2, ["b8b0d0", c], edge=DARK)
        return p.finish(DARK)
    for i in range(3):
        p.ellipse(x - 8 + i * 8, y - 31 - (t * 3 + i * 4) % 9, 3 - i % 2, 3 - i % 2, ["8fa032", "d9e85c"])
    p.limb((x + 8, y - 24), (x + 17, y - 46), 1.5, 1.5, ["8a84b0", "d8d0f0"], edge=DARK)
    p.ellipse(x, y - 12, 18, 13, ["3a3458", "5a5484", "8a84b0"], edge=DARK)
    p.ellipse(x, y - 24, 15, 4, ["6a6490", "a8a0c8"], edge=DARK)
    p.ellipse(x, y - 24, 12, 2.6, ["8fa032", "d9e85c"])
    return p.finish(DARK)


def cookbook():
    """It has never read one before. It is upside down."""
    p = Px(48, 48)
    x, y = 24, 42
    p.limb((x - 10, y), (x - 4, y - 12), 1.2, 1.2, ["7a3e1c"], edge=DARK)
    p.limb((x + 10, y), (x + 4, y - 12), 1.2, 1.2, ["7a3e1c"], edge=DARK)
    box(p, x - 17, y - 33, x + 17, y - 9, ["8f1c34", "c9283f"], edge=DARK)
    for s in (-1, 1):
        box(p, x + (1 if s > 0 else -15), y - 31, x + (15 if s > 0 else -1), y - 11, ["f0e0c0", "fffbea"])
    # the picture hangs on its head: a bowl with the steam below it
    p.poly([(x - 11, y - 27), (x - 5, y - 27), (x - 3, y - 22), (x - 13, y - 22)], ["e5384f"], edge="8f1c34")
    for k in range(3):
        p.dots([(x - 11 + k * 3, y - 20 + i) for i in range(4)], "ff9a4a")
    for k in range(5):
        p.dots([(x + 4 + i, y - 29 + k * 4) for i in range(9 - k % 2 * 3)], "8a7aa0")
    return p.finish(DARK)


SHEETS = {
    "tin": ({"loop": [(tin(t), 5) for t in range(3)]}, (24, 38)),
    "badpot": ({"loop": [(badpot(t), 7) for t in range(3)], "spill": [(badpot(0, True), 1)]}, (42, 54)),
    "cookbook": ({"on": [(cookbook(), 1)]}, (24, 42)),
    "flyer": ({"on": [(scrap(), 1)], "torn": [(scrap(True), 1)]}, (18, 22)),
}
