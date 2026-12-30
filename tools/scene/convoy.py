"""Where the noodle truck drives: the city at night, a tunnel, and the bridge over the water. `convoy.py <out dir>`"""
import math
import sys
from pathlib import Path

from paint import Paint

W = 960
INK, NIGHT, DUSK = "120b2b", "1c1546", "3a2470"
NEON = ("ff4f9a", "5be3d8", "ffc857", "ff7a2f")


def sky():
    p = Paint(W, 270, 61)
    p.bands([(0, "120b2b"), (50, "1c1550"), (100, "38237c"), (150, "7a3590"), (196, "d8527e"), (214, "ff9a6a"), (270, "ff9a6a")])
    for _ in range(150):
        x, y = p.r.randrange(W), p.r.randrange(120)
        p.dot(x, y, p.r.choice(("8f7fd0", "d6cbff", "fff6d8")))
    # a big moon, low
    p.blob(700, 62, 27, 27, "6a4a9c")
    p.blob(700, 62, 22, 22, "ffe9b8")
    p.blob(694, 57, 14, 14, "fff8dc")
    for x, y, r in ((708, 68, 4), (698, 74, 3), (712, 54, 3)):
        p.blob(x, y, r, r, "ecc99a")
    for x, y, w in ((60, 118, 120), (330, 96, 90), (520, 140, 170), (820, 126, 110)):
        for k in range(3):
            p.rect(x + k * 14, y + k * 4, w - k * 30, 3, ("54307e", "6e3c8c", "93498e")[k])
    return p


def tower(p, x, top, w, foot, wall, lit, dark, step=8):
    p.rect(x, top, w, foot - top, wall)
    p.rect(x, top, w, 2, lit)
    p.rect(x + w - 3, top, 3, foot - top, dark)
    for y in range(top + 7, foot - 4, step):
        for k in range(x + 4, x + w - 6, 6):
            n = p.r.random()
            if n < 0.42:
                p.rect(k, y, 3, 4, "ffcf6a" if n < 0.3 else "7fe0e8" if n < 0.35 else "ff8fc0")
            else:
                p.rect(k, y, 3, 4, dark)


def city_far():
    p = Paint(W, 236, 62)
    x = 0
    while x < W:
        w = p.r.randrange(26, 58)
        w = min(w, W - x) if W - x > 20 else W - x
        top = p.r.randrange(84, 170)
        tower(p, x, top, w, 236, "3a2a78", "6a4aae", "2a1c5c")
        if w > 40 and top < 130:
            p.rect(x + w // 2, top - 18, 2, 18, "2a1c5c")
            p.rect(x + w // 2 - 1, top - 20, 4, 3, "ff5f6b")
        x += w
    return p


def sign(p, x, y, kind, col):
    """Neon pictures, never words: a bowl, a fish, a star, a boot."""
    p.rect(x - 15, y - 13, 31, 27, INK)
    p.rect(x - 14, y - 12, 29, 25, "2a1850")
    for a, b, w, h in ((-14, -12, 29, 1), (-14, 12, 29, 1), (-14, -12, 1, 25), (14, -12, 1, 25)):
        p.rect(x + a, y + b, w, h, col)
    if kind == 0:
        for i in range(7):
            p.rect(x - 9 + i * 0.9, y + i, 19 - i * 1.8, 1, col)
        for k in (-5, 0, 5):
            p.line(x + k, y - 3, x + k + 1, y - 8, "fff6d8")
    elif kind == 1:
        p.blob(x - 1, y, 8, 5, col)
        p.poly([(x + 5, y), (x + 11, y - 5), (x + 11, y + 5)], col)
        p.rect(x - 6, y - 2, 2, 2, INK)
    elif kind == 2:
        pts = [(x + math.sin(i * math.tau / 10) * (9 if i % 2 == 0 else 4), y - math.cos(i * math.tau / 10) * (9 if i % 2 == 0 else 4)) for i in range(10)]
        p.poly(pts, col)
    else:
        p.rect(x - 6, y - 8, 7, 13, col)
        p.rect(x - 6, y + 2, 14, 6, col)


def city_near():
    p = Paint(W, 236, 63)
    x, n = 0, 0
    walls = (("5a2a6e", "9a4a98", "3a1a50"), ("34307e", "5f5cc0", "221c58"), ("74305e", "b8547e", "4a1c44"), ("2a4a80", "4a86b8", "1c2c58"))
    while x < W:
        w = p.r.choice((92, 110, 128))
        if W - x < 180:
            w = W - x
        wall, lit, dark = walls[n % 4]
        top = (92, 62, 112, 78)[n % 4]
        p.rect(x, top, w, 236 - top, wall)
        p.rect(x - 2, top - 5, w + 4, 6, dark)
        p.rect(x - 2, top - 5, w + 4, 1, lit)
        p.rect(x + w - 5, top, 5, 236 - top, dark)
        for row, y in enumerate(range(top + 12, 176, 26)):
            for k in range(x + 10, x + w - 22, 24):
                on = p.r.random() < 0.55
                p.rect(k - 1, y - 1, 15, 17, dark)
                p.rect(k, y, 13, 15, ("ffb84a" if p.r.random() < 0.7 else "ff7a9c") if on else "2c2458")
                if on:
                    p.rect(k, y, 13, 4, "ffe9a0")
                    if p.r.random() < 0.3:  # somebody is home
                        p.rect(k + 4, y + 6, 5, 9, dark)
                        p.blob(k + 6.5, y + 5, 2.5, 2.5, dark)
                p.rect(k + 6, y, 1, 15, dark)
                p.rect(k - 2, y + 16, 17, 2, lit)
        # shops at street level, with awnings
        p.rect(x, 184, w, 52, dark)
        for k in range(x + 6, x + w - 34, 44):
            p.rect(k, 196, 36, 32, "ffc857")
            p.rect(k + 2, 198, 32, 12, "fff0b0")
            for j in range(3):
                p.rect(k + 4 + j * 11, 212, 7, 16, "c2703a")
            for j in range(6):
                p.rect(k - 2 + j * 7, 188, 7, 9, ("e5384f", "fff0d8")[j % 2])
            p.rect(k - 2, 197, 42, 1, INK)
        sign(p, x + w - 20, top + 30, n % 4, NEON[n % 4])
        # what stands on roofs
        if n % 2:
            p.rect(x + 14, top - 26, 22, 18, "4a2a44")
            p.rect(x + 14, top - 26, 22, 2, "8a5060")
            p.poly([(x + 11, top - 26), (x + 25, top - 36), (x + 39, top - 26)], "2c1a3c")
            for k in (16, 32):
                p.rect(x + k, top - 9, 2, 5, "2c1a3c")
        else:
            p.rect(x + 20, top - 24, 1, 20, INK)
            for k in range(3):
                p.rect(x + 13 + k, top - 22 + k * 5, 15 - k * 2, 1, INK)
        x, n = x + w, n + 1
    return p


def tunnel():
    p = Paint(W, 270, 64)
    p.rect(0, 0, W, 270, "3c2038")
    for r in range(0, 210, 9):  # tiles, in rows that get lighter toward the lamps
        tone = ("4a2440", "5e2c46", "783a4a", "8e4a4c", "783a4a", "5e2c46", "4a2440")[min(6, r // 30)]
        for x in range(-(r // 9 % 2) * 11, W, 22):
            c = tone if p.r.random() > 0.12 else "9a5a50"
            p.rect(x, r, 21, 8, c)
            p.rect(x, r, 21, 1, "a86a58" if 70 < r < 130 else "6a3450")
    p.rect(0, 0, W, 30, "1c1028")  # the ceiling, with pipes
    for y, c in ((8, "4a4a78"), (18, "7a3a5a")):
        p.rect(0, y, W, 6, INK)
        p.rect(0, y + 1, W, 4, c)
        p.rect(0, y + 1, W, 1, "9a9ad0")
    for x in range(0, W, 160):  # ribs, and a lamp between two of them
        p.rect(x, 0, 22, 214, INK)
        p.rect(x + 2, 0, 18, 214, "4c3a68")
        p.rect(x + 2, 0, 4, 214, "8470ae")
        for y in range(38, 210, 22):
            p.rect(x + 9, y, 4, 4, "2a1c44")
        p.rect(x + 74, 62, 46, 12, INK)
        p.rect(x + 76, 64, 42, 8, "ffb84a")
        p.rect(x + 78, 65, 38, 3, "fff6d0")
        for k in range(4):
            p.rect(x + 80 - k * 8, 76 + k * 9, 34 + k * 16, 1, "c87a4c")
    p.rect(0, 178, W, 14, "e8b83a")  # a warning band along the wall
    for x in range(0, W, 24):
        p.poly([(x, 192), (x + 12, 192), (x + 20, 178), (x + 8, 178)], "2a1828")
    p.rect(0, 192, W, 44, "2c1830")
    p.rect(0, 192, W, 2, "6a4460")
    return p


def sea():
    """Water to the horizon, and the lighthouse, small and far away."""
    p = Paint(W, 236, 65)
    p.rect(0, 150, W, 86, "2a2a74")
    for y in range(150, 236, 3):
        t = (y - 150) / 86
        for _ in range(int(46 - t * 22)):
            x, w = p.r.randrange(W), 3 + int(p.r.randrange(4, 14) * (0.5 + t * 1.5))
            p.rect(x, y, w, 1, p.r.choice(("4438a0", "3a4cb0", "7a4ab0", "1e2060")))
    for y in range(152, 234, 4):  # the moon's road
        w = 8 + (y - 150) * 0.5
        for _ in range(4):
            p.rect(700 + p.r.uniform(-w, w), y, p.r.randrange(4, 12), 1, "ffd9a0")
    # an island, a tower with bands, a lamp
    x = 330
    p.poly([(x - 60, 153), (x - 34, 143), (x + 6, 139), (x + 40, 146), (x + 66, 153)], "1c1546")
    p.poly([(x - 8, 141), (x - 5, 96), (x + 5, 96), (x + 8, 141)], "f0dfe8")
    p.poly([(x + 1, 141), (x + 1, 96), (x + 5, 96), (x + 8, 141)], "b8a0c8")
    for y in (104, 122):
        p.rect(x - 6 - (y - 96) * 0.06, y, 13 + (y - 96) * 0.12, 8, "e5384f")
    p.rect(x - 8, 93, 17, 3, INK)
    p.rect(x - 4, 84, 9, 9, "fff3b8")
    p.poly([(x - 7, 84), (x + 0.5, 76), (x + 8, 84)], "8f1c34")
    # little lights of a harbor
    for k in range(14):
        hx = 520 + k * 9 + p.r.randrange(5)
        p.rect(hx, 148 - p.r.randrange(4), 2, 2, p.r.choice(("ffc857", "ff8f6a", "7fe0e8")))
    p.rect(510, 149, 150, 3, "1c1546")
    return p


def bridge():
    """Cables and posts of the bridge, close by."""
    p = Paint(W, 236, 66)
    for x in (120, 600):
        for y in range(236):  # the great cable, sagging from tower to tower
            pass
        p.rect(x - 2, 0, 28, 236, INK)
        p.rect(x, 0, 24, 236, "b83a4a")
        p.rect(x, 0, 6, 236, "ff7a6a")
        p.rect(x + 18, 0, 6, 236, "7a2044")
        for y in range(6, 230, 30):
            p.poly([(x + 6, y), (x + 18, y + 14), (x + 18, y + 18), (x + 6, y + 4)], "7a2044")
            p.poly([(x + 18, y), (x + 6, y + 14), (x + 6, y + 18), (x + 18, y + 4)], "d85058")
    for x in range(W):
        k = (x - 132) % 480 / 480
        y = 14 + 150 * (1 - (2 * k - 1) ** 2)
        if 14 < (x - 118) % 480 < 478:
            p.rect(x, y - 1, 1, 6, INK)
            p.rect(x, y, 1, 3, "ff8f7a")
            if x % 30 == 0:
                p.rect(x, y + 4, 2, 200 - y, "5a3a70")
    p.rect(0, 196, W, 5, INK)
    p.rect(0, 197, W, 2, "ff8f7a")
    p.rect(0, 216, W, 20, "7a2044")
    p.rect(0, 216, W, 2, "ff7a6a")
    for x in range(0, W, 30):
        p.rect(x, 198, 4, 20, INK)
        p.rect(x + 1, 198, 2, 20, "b83a4a")
    return p


def road():
    """Deep enough for a phone held low: a kerb, two lanes with a dashed line, and the far edge of the picture."""
    p = Paint(W, 128, 67)
    p.rect(0, 0, W, 128, "2a2350")
    p.rect(0, 0, W, 3, "6a5a9c")
    p.rect(0, 3, W, 4, "1a1438")
    for y in range(8, 128, 2):  # grain, drawn long because it is fast
        for _ in range(9):
            p.rect(p.r.randrange(W), y, p.r.randrange(10, 60), 1, p.r.choice(("322a5e", "231c46", "3c326c")))
    for x in range(0, W, 96):
        p.rect(x, 34, 56, 4, "ffc857")
        p.rect(x, 34, 56, 1, "fff0b0")
        p.rect(x + 48, 82, 56, 6, "e8b83a")
    return p


out = Path(sys.argv[1])
for name, draw in {"night-sky": sky, "city-far": city_far, "city-near": city_near, "tunnel": tunnel, "sea": sea, "bridge": bridge, "road": road}.items():
    draw().save(out / f"{name}.png")
