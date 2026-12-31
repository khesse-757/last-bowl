"""Things to hit, press, bounce on and hide behind."""
import math

from px import Px
from things import bare

DARK = "1a1026"
WOOD = ["5a3018", "9a5a2c", "d0904a", "f4c47a"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
GOLD = ["a8641a", "eda62c", "ffe27a", "fff8c8"]
RED = ["8f1c34", "e5384f", "ff8a8a"]


def rect(p, x0, y0, x1, y1, cols, edge=DARK, light=(0, -0.3, 0.9), **k):
    p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cols, light, edge=edge, **k)


def lantern(t, off=False):
    p = Px(48, 96)
    x, y = 24, 88
    sway = (-1, 0, 1, 0)[t]
    for k in range(9):
        p.dots([(x, y - 34 - k * 6), (x, y - 33 - k * 6), (x, y - 32 - k * 6)], TIN[1])
    p.ellipse(x + sway, y - 14, 12, 13, ["8f1c34", "e5384f", "ff8a5c", "ffd08a"] if not off else ["2c1a34", "4a2c4e", "6d4a70"], edge=DARK)
    for k in (-8, -3, 3, 8):
        p.dots([(x + sway + k * (1 - abs(i) / 26), y - 14 + i) for i in range(-10, 11, 2)], "8f1c34" if not off else DARK)
    for dy in (-27, -1):
        rect(p, x + sway - 6, y + dy - 2, x + sway + 6, y + dy + 1, GOLD[:3])
    return p.finish(DARK)


def pot():
    p = Px(64, 120)
    x, y = 32, 112
    for k in range(13):
        p.dots([(x, y - 20 - k * 6), (x, y - 21 - k * 6), (x, y - 22 - k * 6)], TIN[2])
    rect(p, x - 13, y - 18, x + 13, y - 2, TIN, round_x=0.85)
    rect(p, x - 15, y - 20, x + 15, y - 17, TIN[2:], light=(0, -0.7, 0.7))
    for s in (-1, 1):
        rect(p, x + s * 17 - 3, y - 15, x + s * 17 + 3, y - 12, ["3a2438", "6d4a60"])
    p.dots([(x - 8, y - 13), (x - 8, y - 12), (x - 8, y - 11), (x - 7, y - 14)], "ffffff")
    return p.finish(DARK)


def flyingpot(t):
    from bigstage import quarter

    p = Px(64, 64)
    x, y = 32, 40
    rect(p, x - 13, y - 16, x + 13, y, TIN, round_x=0.85)
    rect(p, x - 15, y - 18, x + 15, y - 15, TIN[2:], light=(0, -0.7, 0.7))
    return quarter(p.finish(DARK), t, 32, 32)


def topping(kind, t):
    p = Px(48, 48)
    x, y = 24, 40
    step = (-1, 1)[t % 2]
    for s in (-1, 1):
        p.limb((x + s * 3, y - 6), (x + s * 3 + s * step * 3, y - 1 - (s == step) * 2), 1.4, 1.2, ["3a2438"])
        p.limb((x + s * 8, y - 13), (x + s * 13, y - 19 + t % 2 * 2), 1.3, 1.1, ["3a2438"])
    if kind == 0:
        p.ellipse(x, y - 12, 9, 8, ["c9ad84", "fff7e2", "ffffff"], edge=DARK)
        p.ellipse(x + 1, y - 8, 5, 3.6, ["eda62c", "ffc145"])
    elif kind == 1:
        p.poly([(x - 9, y - 19), (x + 9, y - 19), (x + 8, y - 4), (x - 8, y - 4)], ["8a4a3a", "c97a5c", "f0b090"], round_x=0.7, edge=DARK)
        for k in (0, 5):
            p.limb((x - 7, y - 8 - k), (x + 7, y - 7 - k), 1, 1, ["fff0e0"])
    else:
        p.ellipse(x, y - 12, 9.5, 8, ["b9b4c8", "ffffff"], edge=DARK)
        for i in range(12):
            a = i * 0.5
            p.dots([(x + math.cos(a) * (6 - i * 0.4), y - 8 + math.sin(a) * (3.4 - i * 0.2))], "ff6fa5")
    for s in (-3, 3):
        p.ellipse(x + s, y - 14, 2.4, 2.8, ["ffffff"], edge=DARK)
        p.dots([(x + s, y - 14)], DARK)
    p.ellipse(x, y - 9, 2, 2.4, ["5a0c1c"])
    return p.finish(DARK)


def flipped(worn):
    """The dinner table on its side. Best wall in the house."""
    p = Px(64, 56)
    x, y = 32, 48
    rect(p, x - 6, y - 36, x + 6, y, WOOD, light=(-0.6, -0.1, 0.8))
    rect(p, x - 9, y - 37, x - 5, y, ["8f1c34", "e5384f"], light=(-0.6, -0.1, 0.8))
    for ly in (-30, -8):
        p.limb((x + 6, y + ly), (x + 20, y + ly + 2), 2.4, 1.8, WOOD[:3], edge=DARK)
    p.ellipse(x - 11, y - 20, 2.5, 4, ["fff7e2"], edge=DARK)
    if worn:
        p.dots([(x - 6 + i % 4, y - 34 + i * 3) for i in range(4 + worn * 3)], DARK)
        p.dots([(x + 2 - i % 3, y - 30 + i * 3) for i in range(worn * 3)], DARK)
    return p.finish(DARK)


def stove(shake=0, lid=0):
    p = Px(80, 72)
    x, y = 40, 64
    rect(p, x - 28, y - 20, x + 28, y, ["2c2438", "4a4060", "6d6088"])
    for k in (-18, -6, 6, 18):
        p.ellipse(x + k, y - 12, 2.6, 2.6, ["c9283f", "ff8a8a"], edge=DARK)
    if lid == 9:
        p.ellipse(x, y - 22, 3, 2.2, ["a82a2a", "ff7a2f"])
        p.dots([(x - 1, y - 23), (x, y - 23)], "ffe27a")
    if lid < 9:
        for k in (-10, 0, 10):
            p.poly([(x + k - 4, y - 20), (x + k + 4, y - 20), (x + k, y - 26)], ["2c62e0", "8fd8ff"])
    s = shake
    rect(p, x - 18 + s, y - 42, x + 18 + s, y - 22, TIN, round_x=0.85)
    for k in (-1, 1):
        rect(p, x + s + k * 20 - 3, y - 36, x + s + k * 20 + 3, y - 32, ["3a2438", "6d4a60"])
    if lid < 9:
        p.ellipse(x + s, y - 43 - lid, 19, 4, TIN[1:], edge=DARK)
        p.ellipse(x + s, y - 48 - lid, 3, 2.4, GOLD[:3], edge=DARK)
    else:
        p.ellipse(x, y - 42, 17, 4, ["5f3a14", "b8701c"], edge=DARK)
    return p.finish(DARK)


def ember(level, t):
    """What is left of a fire that was a hundred years old. `level` 1 is nearly out, 8 is still warm."""
    p = Px(32, 28)
    k = level / 8
    x, y = 16, 22
    for dx in (-6, 0, 6):
        p.ellipse(x + dx, y - 1, 4.6, 3, ["1a1026", "3a2438", "5a3a48"])
    hot = ["5a1f2a", "a82a2a", "e5384f", "ff7a2f", "ffb52c", "ffe27a", "fff3b8"]
    p.ellipse(x, y - 4, 3.4 + 3 * k, 2.6 + 2 * k, [hot[min(5, 1 + round(k * 4))]])
    p.ellipse(x, y - 4, 1.8 + 2.2 * k, 1.4 + 1.4 * k, [hot[min(6, 2 + round(k * 4) - (t and level < 4))]])
    tall = 14 * k * (1 if t else 0.8)
    if level > 2:
        p.poly([(x - 4 * k - 1, y - 5), (x - 2 * k, y - 5 - tall * 0.6), (x + (t * 2 - 1), y - 6 - tall), (x + 2.4 * k, y - 5 - tall * 0.5), (x + 4 * k + 1, y - 5)], ["ff7a2f"])
        p.poly([(x - 2 * k - 0.5, y - 5), (x, y - 5 - tall * 0.55), (x + 2 * k + 0.5, y - 5)], ["ffe27a"])
    return p.finish(DARK)


def noodles(k):
    """Dinner was in a hurry. A long wet strand on the floor, nothing you could pick up."""
    p = Px(96, 16)
    for i, (x0, n) in enumerate(((6, 26), (30, 18 + k * 3))):
        pts = [(x0 + j * 2.8, 11 - i * 3 + math.sin(j * 0.55 + i * 2 + k * 1.7) * 2) for j in range(n)]
        p.dots([(x + d, y + 1) for x, y in pts for d in (0, 1, 2)], "4a2a3a")
        p.dots([(x + d, y) for x, y in pts for d in (0, 1, 2)], ("b98a5a", "d9a868")[i])
    return bare(p)


def cook(stand, t):
    """She has a lid on her head now, and a ladle, and an opinion."""
    p = Px(72, 72)
    x, y = 34, 64
    if stand:
        p.poly([(x - 11, y), (x - 9, y - 22), (x + 9, y - 22), (x + 11, y)], ["24505e", "2f6a7a", "4a94a0"], round_x=0.8, edge=DARK)
        p.poly([(x - 7, y), (x - 6, y - 17), (x + 6, y - 17), (x + 7, y)], ["d8bca8", "fff0d8"], edge="24505e")
    h = y - (31 if stand else 9) + t % 2
    if not stand:
        p.poly([(x - 10, y), (x - 9, h + 7), (x + 9, h + 7), (x + 10, y)], ["24505e", "2f6a7a", "4a94a0"], round_x=0.8, edge=DARK)
    p.ellipse(x - 1, h - 1, 10.5, 10, ["8a84a4", "b8b2cc"], edge=DARK)
    p.ellipse(x + 1, h + 1, 8.6, 8.4, ["e0a07a", "ffcfa4"], edge="a8684a")
    if stand:
        p.poly([(x - 10, h - 2), (x - 7, h - 9), (x, h - 11), (x + 8, h - 8), (x + 10, h - 2), (x + 5, h - 5), (x - 5, h - 5)], ["8f1c34", "c9283f", "ff5f6b"], (-0.3, -0.5, 0.8), edge=DARK)
        p.ellipse(x - 1, h - 13, 4.6, 3.8, ["8a84a4", "b8b2cc"], edge=DARK)
    else:
        p.ellipse(x, h - 7, 13, 4.6, ["66708c", "a9b4d0", "eef3ff"], edge=DARK)
        p.ellipse(x, h - 12, 3, 2.4, ["a8641a", "ffe27a"], edge=DARK)
    wide = 0 if stand else 1
    for s in (-2, 5):
        p.dots([(x + s, h), (x + s, h + 1), (x + s + 1, h), (x + s + 1, h + 1)][: 4 if wide else 2], "3a1c2a")
    p.dots([(x - 4, h + 4), (x - 5, h + 4), (x + 8, h + 4), (x + 9, h + 4)], "ff9a86")
    if stand or t % 2 == 0:
        p.dots([(x + k, h + 5) for k in (1, 2, 3)], "8a3a3a")
    else:
        p.dots([(x + k, h + 5 + q) for k in (1, 2, 3) for q in (0, 1)], "5a1230")
    up = (h - 12 if not stand else y - 12) - (t % 2) * 2
    p.limb((x + 9, y - (18 if stand else 2)), (x + 16, up + 10), 2.4, 2, ["2f6a7a", "4a94a0"], edge=DARK)
    p.limb((x + 17, up + 12), (x + 18, up - 6), 1, 1, ["b98a5a", "e0b884"], edge=DARK)
    p.ellipse(x + 18, up - 8, 4.6, 3.4, ["66708c", "a9b4d0", "eef3ff"], edge=DARK)
    p.ellipse(x + 17, up + 9, 2.4, 2.4, ["ffcfa4"], edge="a8684a")
    return p.finish(DARK)


def bench(flip=False):
    p = Px(56, 72)
    x, y = 28, 64
    rect(p, x - 16, y - 46, x - 4, y - 2, RED, light=(-0.5, -0.2, 0.8))
    rect(p, x - 16, y - 20, x + 16, y - 10, RED, light=(0, -0.7, 0.7))
    rect(p, x - 12, y - 10, x + 13, y, WOOD[:3])
    for k in range(3):
        p.dots([(x - 10, y - 40 + k * 8)], "ffd0b8")
    return p.finish(DARK)


def way(t):
    """The way out: a door that glows, and a sign nobody can miss."""
    p = Px(88, 136)
    x, y = 44, 128
    rect(p, x - 25, y - 78, x + 25, y, WOOD[:3])
    rect(p, x - 19, y - 72, x + 19, y, ["a8641a", "ffd34d", "fff3b8"] if t < 2 else ["1a0c1c", "2c1a34"], light=(0, 0, 1))
    rect(p, x - 24, y - 100, x + 24, y - 84, ["1c5a34", "2f9a5c", "8affb0"] if t % 2 == 0 else ["2f9a5c", "8affb0", "eafff0"])
    p.limb((x - 13, y - 92), (x + 8, y - 92), 1.6, 1.6, ["fff7e2"])
    p.poly([(x + 6, y - 98), (x + 15, y - 92), (x + 6, y - 86)], ["fff7e2"], (0, 0, 1))
    return p.finish(DARK)


def awning(t):
    """Bouncy cloth. Pressed down for a moment after somebody lands."""
    p = Px(88, 48)
    x, y = 44, 16
    dip = (0, 6, -3)[t]
    for i in range(6):
        a = x - 30 + i * 10
        d0, d1 = dip * (1 - abs(i - 3) / 3), dip * (1 - abs(i - 2) / 3)
        p.poly([(a, y + d0), (a + 10, y + d1), (a + 11, y + 15 + d1), (a + 5, y + 19), (a - 1, y + 15 + d0)], RED if i % 2 == 0 else ["c9ad84", "fff7e2"], (0, -0.5, 0.8), edge=DARK)
    p.limb((x - 31, y), (x - 34, y + 22), 1.4, 1.4, TIN[:3], edge=DARK)
    p.limb((x + 31, y), (x + 34, y + 22), 1.4, 1.4, TIN[:3], edge=DARK)
    return p.finish(DARK)


def aircon(t):
    p = Px(64, 48)
    x, y = 32, 20
    rect(p, x - 21, y - 6, x + 21, y + 16, TIN[1:])
    p.ellipse(x, y + 5, 9, 9, ["2c2844", "4a4468"], edge=DARK)
    for k in range(3):
        a = k / 3 * math.tau + t * 0.7
        p.limb((x, y + 5), (x + math.cos(a) * 7, y + 5 + math.sin(a) * 7), 1.4, 1.8, TIN[2:])
    p.dots([(x - 16, y + 12), (x - 15, y + 12)], "8affb0")
    for k in (-16, 16):
        p.limb((x + k, y + 16), (x + k * 0.6, y + 22), 1.2, 1.2, TIN[:2])
    return p.finish(DARK)


def gust(t):
    p = Px(16, 32)
    p.limb((8 + math.sin(t) * 2, 28 - t * 3), (8 + math.sin(t + 1) * 2, 14 - t * 3), 1, 0.8, ["8fd8ff", "ffffff"])
    return p.finish("66b8f0")


SHEETS = {
    "lantern": ({"on": [(lantern(t), 8) for t in range(4)], "off": [(lantern(1, True), 1)]}, (24, 88)),
    "pot": ({"hang": [(pot(), 1)]}, (32, 112)),
    "potfly": ({"spin": [(flyingpot(t), 1) for t in range(4)]}, (32, 40)),
    "topping": ({f"run{k}": [(topping(k, t), 1) for t in range(2)] for k in range(3)}, (24, 40)),
    "flipped": ({f"worn{k}": [(flipped(k), 1)] for k in range(4)}, (32, 48)),
    "stove": ({"calm": [(stove(), 1)], "rattle": [(stove(-2, 2), 1), (stove(2, 4), 1)], "empty": [(stove(0, 9), 1)]}, (40, 64)),
    "ember": ({f"at{n}": [(ember(n, t), 3) for t in range(2)] for n in range(1, 9)}, (16, 24)),
    "noodles": ({"loop": [(noodles(k), 1) for k in range(3)]}, (48, 12)),
    "cook": ({"stand": [(cook(True, t), 5) for t in range(2)], "hide": [(cook(False, t), 2) for t in range(2)]}, (34, 64)),
    "bench": ({"loop": [(bench(), 1)]}, (28, 64)),
    "way": ({"loop": [(way(0), 5), (way(1), 5)], "dark": [(way(2), 1)]}, (44, 128)),
    "awning": ({"idle": [(awning(0), 1)], "press": [(awning(1), 2), (awning(2), 1)]}, (44, 16)),
    "aircon": ({"loop": [(aircon(t), 1) for t in range(3)]}, (32, 14)),
    "gust": ({"loop": [(gust(t), 1) for t in range(4)]}, (8, 28)),
}
