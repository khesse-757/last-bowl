"""Blue Moon, everything it throws, and the pieces of a street on their way up."""
import math

import cheese
import numpy as np
from PIL import Image
from convoy import BRICK, CREAM, GOLD, IRON, RED, STEEL, WOOD, box, flat, stripes, wheel
from px import Px, rgb
from villain import dinner

DARK = "120b2b"
BLUE = ["2c3c94", "5a86dc", "a8d4ff", "f0faff"]
VEIN = ["1f4a7a", "3f8a94", "7fd0b8"]
SLIME = ["5f7426", "8fa032", "b7c94a", "e8f27a"]
PIT = ["18205c", "2a3a88"]
R = 62
W, H, FX, FY = 200, 192, 100, 176
PITS = [(-0.62, -0.46, 0.17), (0.6, -0.5, 0.14), (0.76, 0.2, 0.12), (-0.8, 0.14, 0.13), (-0.5, 0.66, 0.13), (0.52, 0.66, 0.16), (0.05, -0.82, 0.11)]


def eyes(p, x, y, mood, k=1.0, look=0):
    for s in (-1, 1):
        ex = x + s * 19 * k
        if mood == "sleep":
            for q in range(-8, 9):
                p.dots([(ex + q * k, y + 3 - abs(q) * 0.3), (ex + q * k, y + 4 - abs(q) * 0.3)], DARK)
            continue
        if mood == "x":
            for d in (-1, 1):
                p.limb((ex - 7 * k, y - 6 * d * k), (ex + 7 * k, y + 6 * d * k), 1.8, 1.8, [DARK])
            continue
        p.ellipse(ex, y, 12 * k, 10.5 * k, ["fff8a8", "fffde0"], edge=DARK)
        p.ellipse(ex + look * 4 * k, y + (5 * k if mood == "down" else 1.5), 4.6 * k, 5.2 * k, ["e5384f", "8f1c34"], edge=DARK)
        p.dots([(ex + look * 4 * k - 1, y - 1), (ex + look * 4 * k - 2, y - 1)], "ffffff")
        p.poly([(ex - s * 13 * k, y - 3 * k), (ex + s * 14 * k, y - 14 * k), (ex + s * 14 * k, y - 19 * k), (ex - s * 13 * k, y - 10 * k)], SLIME[:3], edge=DARK)


def mouth(p, x, y, wide, open_, n=7):
    p.poly([(x - wide, y - 3), (x + wide, y - 3), (x + wide * 0.78, y + open_), (x - wide * 0.78, y + open_)], ["1a0c2c", "3a1246"], round_x=0.6, edge=DARK)
    for k in range(n):
        tx = x - wide + wide * 2 * (k + 0.5) / n
        p.poly([(tx - wide / n + 0.6, y - 3), (tx + wide / n - 0.6, y - 3), (tx, y + min(open_ * 0.7, 10))], ["fff7e2"], edge=DARK)
    if open_ > 14:
        for k in range(n - 2):
            tx = x - wide * 0.7 + wide * 1.4 * (k + 0.5) / (n - 2)
            p.poly([(tx - 3, y + open_), (tx + 3, y + open_), (tx, y + open_ - 6)], ["fff7e2"], edge=DARK)


def ball(p, x, y, rx, ry, t=0):
    p.ellipse(x, y, rx, ry, BLUE, edge=DARK)
    for u, v, s in PITS:
        p.ellipse(x + u * rx, y + v * ry, s * rx, s * ry * 0.86, PIT, edge=BLUE[1])
    for a, b, c in (((-0.9, -0.2), (-0.62, -0.1), (-0.4, -0.3)), ((0.3, -0.72), (0.42, -0.56), (0.36, -0.42)), ((0.84, 0.44), (0.66, 0.42), (0.6, 0.3)), ((-0.3, 0.84), (-0.22, 0.7), (-0.36, 0.56))):
        for q, r in ((a, b), (b, c)):
            p.limb((x + q[0] * rx, y + q[1] * ry), (x + r[0] * rx, y + r[1] * ry), 2, 1.4, VEIN[:2])
    n = 11
    for i in range(n):  # the Stink on top of it, running down
        a = -math.pi * (0.1 + 0.8 * i / (n - 1))
        px_, py_ = x + math.cos(a) * (rx - 1), y + math.sin(a) * (ry - 1)
        p.ellipse(px_, py_ + 1, 10, 7.5, SLIME[1:], edge=SLIME[0])
        if i % 2:
            p.limb((px_, py_ + 4), (px_ - math.cos(a) * 3, py_ + 13 + (i * 7) % 9 + math.sin(t * 1.57 + i) * 2), 4, 2.6, SLIME[1:3])


def moon(t=0, mood="mad", sx=1.0, sy=1.0, open_=8, look=0, guests=0, dx=0):
    p = Px(W, H)
    rx, ry = R * sx, R * sy
    x, y = FX + dx, FY - ry
    ball(p, x, y, rx, ry, t)
    if guests:  # somebody lives in there
        for i, (u, v, s) in enumerate(PITS[:guests]):
            for q in (-3, 3):
                p.ellipse(x + u * rx + q, y + v * ry, 2, 2.4, ["ffe27a"])
    eyes(p, x, y - 17 * sy, mood, look=look)
    if mood == "x":
        mouth(p, x, y + 6, 20, 14)
        p.ellipse(x + 7, y + 19 + t % 2 * 2, 7, 10, ["c9283f", "ff7a8a"], edge=DARK)
    elif mood == "sleep":
        p.limb((x - 13, y + 8), (x + 13, y + 8), 1.4, 1.4, [DARK])
    else:
        mouth(p, x, y + 4, 28, open_)
    p.ellipse(x, y + 37 * sy, 20, 16, ["ffb52c", "ffe27a", "fff8c8"], edge=BLUE[0])
    dinner(p, x, y + 36 * sy, 1.0, t)
    return p.finish(DARK)


def giant(t, crack=0):
    """So close that only the lower half of it fits. It eats the sky, and its rind has seen better days."""
    p = Px(452, 252)
    x, y = 226, 66
    ball(p, x, y, 200, 160, t)
    eyes(p, x, y - 28, "mad", 1.9)
    p.ellipse(x, y + 52, 92, 46 + t % 2 * 2, ["1a0c2c", "2c1040"], edge=DARK)
    for k in range(9):
        a = math.pi * (0.06 + 0.88 * k / 8)
        for s in (-1, 1):
            ex, ey = x + math.cos(a) * 88, y + 52 + s * math.sin(a) * 42
            p.poly([(ex - 9, ey), (ex + 9, ey), (ex * 0.86 + x * 0.14, ey - s * 18)], ["fff7e2"], edge=DARK)
    dinner(p, x, y + 56, 2.0, t)
    if crack:
        lit = ["ffc145", "fff3b0"] if t % 2 else ["ff9a3c", "ffe27a"]
        for pts in (((-150, 60), (-120, 84), (-128, 104), (-92, 124), (-84, 142)), ((150, 50), (124, 78), (132, 100), (98, 122), (90, 138)), ((-60, 106), (-34, 124), (-40, 138), (-8, 152)), ((58, 108), (36, 126), (44, 140), (14, 154))):
            for a, b in zip(pts, pts[1:]):
                p.limb((x + a[0], y + a[1]), (x + b[0], y + b[1]), 4.6, 4, [DARK])
            for a, b in zip(pts, pts[1:]):
                p.limb((x + a[0], y + a[1]), (x + b[0], y + b[1]), 2.8, 2.2, lit)
    return p.finish(DARK)


def ball_(t):
    """A whole little cheese with a stripe, so you can see it spin."""
    p = Px(40, 40)
    a = t * math.pi / 4
    p.ellipse(20, 20, 12, 12, ["a8641a", "eda62c", "ffd45a"], edge=DARK)
    p.ellipse(20, 20, 8, 8, ["f7cf5c", "ffe88f", "fff6c0"])
    for k in range(3):
        b = a + k * math.tau / 3
        p.ellipse(20 + math.cos(b) * 5, 20 + math.sin(b) * 5, 2.2, 2, ["c98a24"])
    return p.finish(DARK)


def grater(t):
    p = Px(48, 48)
    a = t * math.pi / 4
    c, s = math.cos(a), math.sin(a)
    q = lambda u, v: (24 + u * c - v * s, 24 + u * s + v * c)
    p.poly([q(-6, -10), q(6, -10), q(10, 12), q(-10, 12)], STEEL[1:], edge=DARK)
    p.limb(q(-4, -13), q(4, -13), 2.4, 2.4, RED, edge=DARK)
    for v in (-5, 0, 5):
        for u in (-4, 0, 4):
            x, y = q(u, v)
            p.dots([(x, y), (x + 1, y)], DARK)
    return p.finish(DARK)


def ring(t):
    p = Px(48, 40)
    h = (18, 22, 20)[t]
    p.poly([(8, 34), (13, 34 - h * 0.7), (24, 34 - h), (35, 34 - h * 0.6), (40, 34)], ["eda62c", "ffd45a", "fff6c0"], edge=DARK)
    p.ellipse(20, 34 - h * 0.45, 3.4, 3, ["c98a24"], edge="a8641a")
    p.ellipse(29, 34 - h * 0.3, 2.2, 2, ["c98a24"], edge="a8641a")
    return p.finish(DARK)


def pot(t, glow=False):
    """Big enough for a street. Somebody was going to make fondue for everybody."""
    p = Px(196, 128)
    x, y = 98, 118
    for s in (-1, 1):
        p.limb((x + s * 44, y - 14), (x + s * 50, y - 2), 5, 4, IRON, edge=DARK)
    for k in range(7):  # a fire under it
        h = 8 + (k * 5 + t * 4) % 9
        p.poly([(x - 34 + k * 10, y), (x - 24 + k * 10, y), (x - 29 + k * 10, y - h)], ["ff7a2f", "ffd34d"])
    p.poly([(x - 66, y - 74), (x + 66, y - 74), (x + 54, y - 22), (x + 36, y - 10), (x - 36, y - 10), (x - 54, y - 22)], IRON, round_x=0.8, edge=DARK)
    for s in (-1, 1):
        p.limb((x + s * 66, y - 62), (x + s * 78, y - 50), 4, 4, IRON, edge=DARK)
        p.limb((x + s * 78, y - 50), (x + s * 64, y - 42), 4, 4, IRON, edge=DARK)
    p.ellipse(x, y - 74, 70, 13, IRON, edge=DARK)
    inside = ["ffb52c", "ffe27a", "fff8c8"] if glow else ["c97a1c", "f0a72c", "ffd45a"]
    p.ellipse(x, y - 74, 60, 8.5, inside, edge=DARK)
    for k in range(3):
        q = (t + k) % 4
        p.ellipse(x - 34 + k * 33, y - 75 - q, 3 + q, 2.4 + q * 0.6, inside[1:], edge=inside[0])
    if glow:
        for k in range(7):
            a = -math.pi * (0.14 + 0.72 * k / 6)
            r = 38 if (k + t) % 2 else 30
            p.poly([(x + math.cos(a - 0.07) * 14, y - 76 + math.sin(a - 0.07) * 8), (x + math.cos(a) * r * 1.3, y - 76 + math.sin(a) * r), (x + math.cos(a + 0.07) * 14, y - 76 + math.sin(a + 0.07) * 8)], ["ffe27a"])
    return p.finish(DARK)


def pour(t):
    """Head first into a cheese. It does not look comfortable."""
    p = Px(140, 152)
    x, y = 70, 140
    q = t / 5
    cy = y - 104 + q * 62
    for i in range(7):
        u = i / 6
        p.ellipse(x + math.sin(u * 5 + t) * 7 * (1 - u), cy + (y - 48 - cy) * u, 15 * (1 - q * 0.5) - u * 5, 11 - u * 2, SLIME[1:], edge=SLIME[0])
    if t < 5:
        r = 31 * (1 - q * 0.6)
        p.ellipse(x, cy - 6, r, r * 0.84, SLIME[1:], edge=DARK)
        for s in (-1, 1):
            p.ellipse(x + s * r * 0.4, cy - 8, r * 0.24, r * 0.24, ["fff8c8"], edge=DARK)
            p.dots([(x + s * r * 0.4, cy - 6), (x + s * r * 0.4 + 1, cy - 6)], "c2203a")
    return p.finish(DARK)


# ---- pieces of the street. The middle of the top edge is where you stand
def piece(n, crumbs=True):
    p = Px(196, 152)
    x, y = 98, 64
    if n == 0:  # a van, upside nothing at all
        box(p, x - 60, y, 120, 34, ["2f4a8a", "4a7ad0", "9cc4ff"])
        box(p, x + 20, y + 6, 32, 14, ["1c2a6a", "2a3a88", "7fd0ff"])
        flat(p, x - 52, y + 12, 58, 10, "fff7e2")
        for s in (-36, 36):
            wheel(p, x + s, y + 36, 10, 0)
    elif n == 1:  # an awning
        for k in range(8):
            c = "e5384f" if k % 2 else "fff7e2"
            p.poly([(x - 46 + k * 11.5, y), (x - 34.5 + k * 11.5, y), (x - 34.5 + k * 11.5, y + 16), (x - 40 + k * 11.5, y + 22), (x - 46 + k * 11.5, y + 16)], [c], edge=DARK)
        box(p, x - 47, y - 1, 94, 6, WOOD)
    elif n == 2:  # a table with the food still on it
        box(p, x - 36, y, 72, 8, WOOD)
        for s in (-26, 26):
            box(p, x + s - 3, y + 8, 6, 26, WOOD)
        p.ellipse(x + 42, y + 30, 7, 4, RED, edge=DARK)
    elif n == 3:  # the food cart
        box(p, x - 46, y, 92, 26, RED)
        stripes(p, x - 42, y + 8, 84, 6)
        for s in (-28, 28):
            wheel(p, x + s, y + 30, 8, 0)
    elif n == 4:  # a street lamp, lying down, still on
        box(p, x - 36, y, 72, 7, STEEL[:3])
        p.ellipse(x + 38, y + 5, 8, 7, ["ffe27a", "fffbe0"], edge=DARK)
        p.ellipse(x - 38, y + 4, 6, 7, STEEL[:3], edge=DARK)
    elif n == 5:  # a bus
        box(p, x - 62, y, 124, 40, ["8a5a12", "e8a82c", "ffe07a"])
        for k in range(5):
            box(p, x - 56 + k * 23, y + 8, 18, 13, ["1c2a6a", "2a3a88", "7fd0ff"])
        for s in (-38, 38):
            wheel(p, x + s, y + 42, 10, 0)
    elif n == 6:  # a dinner bell on a beam
        box(p, x - 36, y, 72, 8, WOOD)
        p.poly([(x - 6, y + 12), (x + 6, y + 12), (x + 12, y + 28), (x + 17, y + 38), (x - 17, y + 38), (x - 12, y + 28)], GOLD, round_x=0.85, edge=DARK)
        p.ellipse(x, y + 41, 4, 4, STEEL[1:], edge=DARK)
    elif n == 7:  # crates
        for k in range(3):
            box(p, x - 46 + k * 31, y, 30, 26, WOOD)
            p.limb((x - 42 + k * 31, y + 22), (x - 20 + k * 31, y + 5), 1.4, 1.4, [WOOD[0]])
    elif n == 8:  # somebody's shop sign
        box(p, x - 46, y, 92, 24, ["3a1c5a", "6a34a0", "a86ae0"])
        for k, c in enumerate(("ff4f9a", "ffc857", "5be3d8", "ffc857")):
            p.ellipse(x - 33 + k * 22, y + 13, 7, 6, [c], edge=DARK)
    else:  # a whole roof
        box(p, x - 2, y, 4, 4, WOOD)
    for k in range(4 if crumbs else 0):  # crumbs of street come along
        p.poly([(x - 30 + k * 21, y + 56 + (k * 7) % 12), (x - 25 + k * 21, y + 54 + (k * 7) % 12), (x - 26 + k * 21, y + 60 + (k * 7) % 12)], BRICK[1:], edge=DARK)
    return p.finish(DARK)


WIDTHS = [120, 92, 72, 92, 72, 124, 72, 92, 92]


def turned(n, angle):
    """It swings round and hangs on its end, so nobody thinks it is still a floor."""
    out = []
    for a in piece(n, crumbs=False):
        rows, cols = np.where(a[..., 3].any(1))[0], np.where(a[..., 3].any(0))[0]
        cut = Image.fromarray(a[rows[0] : rows[-1] + 1, cols[0] : cols[-1] + 1])
        cut = cut.transpose(Image.Transpose.ROTATE_270) if angle == 90 else cut.rotate(-angle, Image.Resampling.NEAREST, expand=True)
        sheet = Image.new("RGBA", (a.shape[1], a.shape[0]))
        sheet.paste(cut, (98 - cut.width // 2, 74 - cut.height // 2))
        out.append(np.array(sheet))
    return tuple(out)


def halved(n, keep):
    """What the beam left of it. The cuts still burn blue."""
    rgba, normal = (a.copy() for a in piece(n, crumbs=False))
    half = WIDTHS[n] * keep / 2
    for y in range(rgba.shape[0]):
        jag = (y * 7 % 5) - 2 if y > 67 else 0
        left, right = round(98 - half + jag), round(98 + half - jag)
        solid = rgba[y, :, 3] > 0
        for a in (rgba, normal):
            a[y, :left] = 0
            a[y, right:] = 0
        for x, c in ((left, "f0faff"), (left + 1, "79b0f2"), (left + 2, "4a78d2"), (right - 1, "f0faff"), (right - 2, "79b0f2"), (right - 3, "4a78d2")):
            if solid[x]:
                rgba[y, x, :3] = rgb(c)
    return rgba, normal


def little(mood, t=0):
    """All that is left of the biggest thing in the sky. It has the same eyes, and it knows what it did."""
    p = Px(56, 48)
    x, y = 28, 42
    if mood in ("crumb", "stirs"):
        dx = (0, 2, 0, -2)[t % 4] if mood == "stirs" else 0
        for u, v, r in ((-8, -7, 8), (8, -7, 8), (0, -13, 10)):
            p.ellipse(x + u + dx, y + v, r, r * 0.86, BLUE[:3], edge=DARK)
        p.ellipse(x - 3 + dx, y - 14, 3, 2.4, PIT, edge=BLUE[0])
        p.ellipse(x + 7 + dx, y - 7, 2.4, 2, PIT, edge=BLUE[0])
        return p.finish(DARK)
    low = 5 if mood == "braces" else t % 2
    for u, v, r in ((-10, -7, 8), (10, -7, 8), (0, -12 + low, 13), (2, -25 + low * 1.6, 6)):
        p.ellipse(x + u, y + v, r, r * 0.88, SLIME[1:], edge=SLIME[0])
    ey = y - 14 + low
    for d in (-6, 6):
        ex = x - 1 + d
        if mood == "braces":  # eyes shut as hard as it can
            s = 1 if d > 0 else -1
            p.limb((ex - 4 * s, ey), (ex + 3 * s, ey - 3), 0.9, 0.9, [DARK])
            p.limb((ex - 4 * s, ey), (ex + 3 * s, ey + 2), 0.9, 0.9, [DARK])
            continue
        p.ellipse(ex, ey, 5.4, 5.4, ["fff8a8", "fffde0"], edge=DARK)
        gx, gy = (0, 0) if mood == "wakes" else (-2, -1.5)
        p.ellipse(ex + gx, ey + gy, 2.4, 2.8, ["e5384f", "8f1c34"], edge=DARK)
        # the brows go up in the middle now
        s = 1 if d > 0 else -1
        p.limb((ex - 4 * s, ey - 8), (ex + 5 * s, ey - 5), 1, 1, [SLIME[0]])
    if mood == "braces":
        for s in (-1, 1):  # and its hands over its head
            p.limb((x + 13 * s, y - 9), (x + 11 * s, y - 24), 3, 2.6, SLIME[1:], edge=DARK)
            p.limb((x + 11 * s, y - 24), (x + 3 * s, y - 27), 2.6, 2.6, SLIME[1:], edge=DARK)
        p.limb((x - 4, y - 5), (x + 3, y - 5), 0.8, 0.8, [DARK])
    else:
        p.ellipse(x - 1, y - 5, 2, 1.4, [DARK])
    return p.finish(DARK)


def summit():
    p = Px(380, 120)
    x, y = 190, 14
    box(p, x - 166, y, 332, 12, ["5a1f34", "c2405a", "ff8a8a"])
    for k in range(20):
        p.ellipse(x - 157 + k * 16.6, y + 14, 8, 6, ["8f2a44", "c2405a", "f0708a"], edge=DARK)
    p.poly([(x - 150, y + 20), (x + 150, y + 20), (x + 110, y + 62), (x + 40, y + 50), (x - 30, y + 74), (x - 100, y + 52)], ["4a2a5e", "6a4488", "8a62ac"], edge=DARK)
    for k in range(5):
        box(p, x - 108 + k * 46, y + 26, 18, 18, ["8a5a12", "ffcf6a", "fff3b0"])
    return p.finish(DARK)


def soup(t):
    """The last bowl, alone in a clear sky."""
    p = Px(96, 96)
    dinner(p, 48, 52, 1.7, t)
    for k in range(3):
        p.ellipse(48 - 9 + k * 9 + math.sin(t * 1.57 + k) * 2, 30 - k % 2 * 5, 2.6, 5, ["fff7e2"])
    return p.finish(DARK)


def drop(t):
    p = Px(20, 28)
    p.ellipse(10, 17 - t, 3.4, 4.6, ["eda62c", "ffd45a", "fff6c0"], edge="a8641a")
    p.limb((10, 13 - t), (10, 8), 1.6, 0.8, ["ffd45a"])
    return p.finish("a8641a")


PALE = ["6a5a8a", "b8a8c8", "efe2d0", "fffbea"]
GREEN = ["5f7426", "8fa032", "b7c94a", "e8f27a"]


def flees(size, t):
    """The Stink on its way out of the pot, with the bowl in its belly. The further away, the smaller."""
    k = (1.0, 0.68, 0.42)[size]
    p = Px(72, 104)
    x, y = 36, 32
    for n in range(4, 0, -1):  # what it leaves behind
        p.ellipse(x + math.sin(t * 1.57 + n * 1.7) * 4 * k, y + n * 16 * k, (17 - n * 2.8) * k, (13 - n * 2) * k, GREEN[: 4 if n < 3 else 3], edge=GREEN[0])
    for u, v, r in ((-13, 4, 12), (13, 4, 12), (0, -3, 18), (-6, -15, 9), (8, -14, 8)):
        p.ellipse(x + u * k, y + v * k, r * k, r * 0.9 * k, GREEN[1:], edge=GREEN[0])
    eyes(p, x, y - 7 * k, "mad", 0.42 * k + 0.06)
    p.ellipse(x, y + 9 * k, 9 * k, 6 * k, ["ffcf6a", "fff3b0"], edge="a8641a")
    p.poly([(x - 6 * k, y + 8 * k), (x + 6 * k, y + 8 * k), (x + 3 * k, y + 13 * k), (x - 3 * k, y + 13 * k)], ["c22a3c", "ff5a5a"], edge=DARK)
    return p.finish(DARK)


def night(n, t=0):
    """A small, friendly moon over the shops. Then something moves in: 0 as always, 1 hit, 2 to 4 green, 5 awake, 6 blue."""
    p = Px(72, 64)
    x, y = 36, 32
    rx, ry = (25, 19) if n == 1 else (22, 22)
    skin = PALE if n < 4 else GREEN if n < 6 else BLUE
    p.ellipse(x, y, rx, ry, skin, edge=DARK)
    for u, v, r in ((-0.55, -0.45, 4), (0.5, 0.55, 4.6), (-0.4, 0.6, 3), (0.66, -0.4, 2.6)):
        p.ellipse(x + u * rx, y + v * ry, r, r * 0.86, [skin[0], skin[1]], edge=skin[1])
    if n in (2, 3):  # it soaks in from where it was hit
        for u, v, r in ((0, 14, 9), (-8, 10, 6), (9, 9, 7)) if n == 2 else ((0, 8, 14), (-12, 4, 8), (12, 3, 9), (0, -4, 9)):
            p.ellipse(x + u, y + v, r, r * 0.82, GREEN[1:], edge=GREEN[0])
    if n >= 4:
        p.ellipse(x, y + 12, 6, 3.6, ["ffcf6a", "fff3b0"], edge="a8641a")
    if n >= 5:
        eyes(p, x, y - 1, "mad", 0.5, look=(-1, 1)[t % 2])
    return p.finish(DARK)


def moods(n):
    return {f"warn{n}": [(moon(t, "mad", 1.02, 0.98, (6, 22, 5, 5, 20, 5)[n], look=(0, 0, 0, 0, 0, 0)[n], guests=(0, 0, 7, 0, 0, 0)[n]) if n not in (1, 3) else moon(t, "down", 1.08 + t % 2 * 0.03, 0.9 - t % 2 * 0.03, 6), 5) for t in range(2)],
            f"act{n}": [(moon(t, "mad", 1.0, 1.0, (24, 8, 14, 8, 24, 10)[n] + t % 2 * 3, guests=(0, 0, 7, 0, 0, 0)[n]), 5) for t in range(2)]}


SHEETS = {
    "moon": ({"idle": [(moon(t, sx=1 + 0.012 * (t % 2), sy=1 - 0.012 * (t % 2), open_=8 + t % 2 * 2), 9) for t in range(4)], "sleep": [(moon(t, "sleep"), 20) for t in range(2)],
              **{k: v for n in range(6) for k, v in moods(n).items()}, "slam": [(moon(t, "down", 0.95, 1.05, 18), 4) for t in range(2)], "dazed": [(moon(t, "x", 1.05, 0.95, dx=(-1, 1)[t % 2]), 9) for t in range(4)], "hurt": [(moon(0, "x"), 1)]}, (FX, FY)),
    "giantmoon": ({"loop": [(giant(t), 8) for t in range(2)], "cracked": [(giant(t, 1), 6) for t in range(2)]}, (226, 236)),
    "cheeseball": ({"spin": [(ball_(t), 3) for t in range(8)]}, (20, 20)),
    "grater": ({"spin": [(grater(t), 3) for t in range(8)]}, (24, 24)),
    "cheesering": ({"loop": [(ring(t), 4) for t in range(3)]}, (24, 34)),
    "bigpot": ({"loop": [(pot(t), 8) for t in range(4)], "glow": [(pot(t, True), 6) for t in range(4)]}, (98, 118)),
    "pour": ({"go": [(pour(t), 1) for t in range(6)]}, (70, 140)),
    "floaters": ({**{f"p{n}": [(piece(n), 1)] for n in range(9)}, **{f"tilt{n}": [(turned(n, 14), 1)] for n in range(9)}, **{f"edge{n}": [(turned(n, 50), 1)] for n in range(9)}, **{f"over{n}": [(turned(n, 90), 1)] for n in range(9)},
                  **{f"half{n}": [(halved(n, 0.56), 1)] for n in range(9)}, **{f"rest{n}": [(halved(n, 0.32), 1)] for n in range(9)}}, (98, 64)),
    "little": ({"crumb": [(little("crumb"), 1)], "stirs": [(little("stirs", t), 1) for t in range(4)], "wakes": [(little("wakes"), 4)], "looks": [(little("looks", t), 5) for t in range(2)], "braces": [(little("braces"), 9)]}, (28, 42)),
    "flees": ({f"s{k}": [(flees(k, t), 4) for t in range(4)] for k in range(3)}, (36, 32)),
    "nightmoon": ({**{f"n{n}": [(night(n), 1)] for n in range(5)}, "awake": [(night(5, t), 14) for t in range(2)], "blue": [(night(6, t), 14) for t in range(2)]}, (36, 32)),
    "summit": ({"loop": [(summit(), 1)]}, (190, 14)),
    "soup": ({"loop": [(soup(t), 6) for t in range(4)]}, (48, 60)),
    "cheesedrop": ({"loop": [(drop(t), 4) for t in range(2)]}, (10, 14)),
    "bigcheese": ({**cheese.clips(25, stink=True), "asleep": [(cheese.wheel(25, 0.24, mood="asleep"), 1)], "wake": [(cheese.wheel(25, 0.24, mood="asleep", stink=True), 1), (cheese.wheel(25, 0.12, mood="puff", stink=True), 1), (cheese.wheel(26, 0, mood="roar", stink=True), 1)],
                   **{f"crack{c}": [(cheese.wheel(25, 0, mood="down" if c == 3 else "mad", stink=True, crack=c), 1)] for c in (1, 2, 3)}}, (48, 96)),
    "bighalf": (cheese.clips(17, -0.3, stink=True), (48, 96)),
}
