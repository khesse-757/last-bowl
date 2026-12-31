"""The drawn pictures before dinner goes wrong: the street, the pot, the cook and the last bowl. Frames of 640 by 270, one below the other."""
import json
import math
import sys
from pathlib import Path

import numpy as np
from paint import BAYER, Paint, rgb
from PIL import Image

W, H = 640, 270
FONT = json.loads((Path(__file__).resolve().parents[2] / "src/ui/font.json").read_text())
FLOOR = 214


def glow(p, cx, cy, rx, ry, col, power=0.5, steps=5):
    """Warm light in hard steps with a dithered edge between them."""
    yy, xx = np.mgrid[0 : p.h, 0 : p.w]
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    k = np.clip(1 - d, 0, 1) * steps
    k = np.floor(k + np.tile(BAYER, (p.h // 4 + 1, p.w // 4 + 1))[: p.h, : p.w]) / steps * power
    base = p.a[..., :3].astype(float)
    # light multiplies what is there and adds a little of itself
    lit = base * (1 + k[..., None] * 1.3) + np.array(rgb(col)) * k[..., None] * 0.35
    p.a[..., :3] = np.clip(lit, 0, 255).astype(np.uint8)


def steam(p, x, y, t, n=7, col="cdbfe6", size=6, up=12):
    for i in range(n):
        a = i + (t % 4) * 0.25
        p.blob(x + math.sin((a + x) * 1.3) * (4 + i * 1.6), y - a * up, size + i * 0.9, size * 0.7 + i * 0.6, col)


def house(p, x, top, w, wall, roof, seed):
    p.rect(x, top, w, FLOOR - top, wall)
    p.poly([(x - 10, top + 4), (x + 12, top - 24), (x + w - 12, top - 24), (x + w + 10, top + 4)], roof)
    for i in range(4):
        p.rect(x - 6 + i * 3, top - 4 - i * 6, w + 12 - i * 6, 1, "2b2250")
    for r in range((FLOOR - top) // 52):
        for c in range(w // 44):
            wx, wy = x + 14 + c * 44, top + 14 + r * 50
            p.rect(wx, wy, 20, 26, "141031")
            p.rect(wx + 1, wy + 1, 18, 24, "232052")
            p.rect(wx + 9, wy + 1, 2, 24, "141031")
            p.rect(wx - 2, wy + 26, 24, 3, "4a4482")


def dandelion(p, x, y, k=1.0, col="ffe9a0"):
    """The shop's flower: a clock of seeds, two of them on their way."""
    for i in range(12):
        a = i / 12 * math.tau
        p.line(x + math.cos(a) * 3 * k, y + math.sin(a) * 3 * k, x + math.cos(a) * 9 * k, y + math.sin(a) * 9 * k, col)
        p.rect(x + math.cos(a) * 10 * k - 1, y + math.sin(a) * 10 * k - 1, 2, 2, "ffffff")
    p.blob(x, y, 2.6 * k, 2.6 * k, "ff9a3c")
    p.line(x, y + 4, x - 2, y + 20 * k, "8fd06a", 2)
    for dx, dy in ((15, -9), (22, -14)):
        p.rect(x + dx * k, y + dy * k, 2, 2, "ffffff")
        p.line(x + dx * k, y + dy * k + 2, x + (dx - 2) * k, y + dy * k + 5, col)


def street(t, lit=True):
    p = Paint(W, H, 5)
    p.bands([(0, "0b0d2c"), (70, "131743"), (140, "232763"), (214, "3a3d86")])
    for i in range(70):
        p.dot(p.r.randrange(W), p.r.randrange(110), p.r.choice(["5a63b0", "8fa0e8", "e8ecff"]))
    p.blob(520, 44, 17, 17, "dfe4ff")
    p.blob(513, 40, 15, 15, "0f1238")
    for x, top, w in ((-30, 86, 116), (92, 110, 96), (452, 100, 104), (562, 78, 110)):
        house(p, x, top, w, "272257", "1b1742", x)
    # the shop: lower, older, and the only one with a light on
    x0, x1, top = 206, 434, 104
    p.rect(x0, top, x1 - x0, FLOOR - top, "6a3140")
    for y in range(top + 6, FLOOR, 9):
        p.rect(x0, y, x1 - x0, 1, "54263a")
    p.poly([(x0 - 22, top + 6), (x0 + 16, top - 30), (x1 - 16, top - 30), (x1 + 22, top + 6)], "3a2148")
    for i in range(6):
        p.rect(x0 - 18 + i * 6, top - i * 6, x1 - x0 + 36 - i * 12, 2, "54305e")
    for i in range(0, x1 - x0 + 40, 14):  # snow on the edge of the roof
        p.blob(x0 - 18 + i, top + 3, 9, 4, "dfe6ff")
    p.rect(396, 52, 15, 28, "4a2a3c")
    p.rect(393, 49, 21, 5, "dfe6ff")
    steam(p, 403, 42, t, 6, "565a9c")
    steam(p, 401, 42, t, 5, "7c80bc", 4)
    # the sign
    p.rect(248, 78, 144, 24, "2a1326")
    p.rect(250, 80, 140, 20, "8f1c34")
    p.rect(250, 80, 140, 2, "c9283f")
    dandelion(p, 260, 89, 0.62)
    # letters come from the game's own font, drawn by the game
    # the window
    p.rect(226, 122, 112, 62, "2a1326")
    p.rect(229, 125, 106, 56, "ffb648" if lit else "3a2a5e")
    p.rect(229, 125, 106, 16, "ffd36e" if lit else "443470")
    p.rect(229, 165, 106, 16, "f0902c" if lit else "30224e")
    # inside: a shelf, the old pot, and somebody stirring it
    p.rect(233, 139, 40, 2, "a8541c")
    for i in range(5):
        p.rect(235 + i * 8, 132, 5, 7, ("c2451c", "8a3a16", "d9772a")[i % 3])
    p.blob(304, 168, 17, 13, "5a1f1a")
    p.rect(286, 156, 36, 5, "7a2c1e")
    if lit:
        steam(p, 304, 154, t, 3, "fff0c2", 4, 8)
    bob = t % 2
    p.blob(274, 153 + bob, 7, 7, "7a2c1e")
    p.blob(274, 146 + bob, 5, 4, "5a1f1a")
    p.poly([(262, 181), (265, 162), (283, 162), (287, 181)], "7a2c1e")
    p.line(282, 165, 299, 157 + bob, "7a2c1e", 3)
    p.rect(281, 125, 3, 56, "6a2c1a")
    p.rect(229, 151, 106, 2, "6a2c1a")
    # the door and its curtain
    p.rect(356, 128, 50, FLOOR - 128, "2a1326")
    p.rect(360, 132, 42, FLOOR - 132, "c86a24" if lit else "3a2448")
    for i in range(3):
        p.rect(360 + i * 14, 132, 13, 26 + (i % 2) * 2, "8f1c34")
        p.rect(360 + i * 14, 132, 13, 3, "c9283f")
    # two lanterns
    for lx in (216, 420):
        p.line(lx, 108, lx, 118, "1a1026")
        p.blob(lx, 129, 9, 11, "ff5a3a" if lit else "6a3050")
        p.blob(lx - 2, 127, 5, 8, "ffb060" if lit else "7a3c5c")
        p.rect(lx - 5, 117, 10, 2, "2a1326")
        p.rect(lx - 5, 139, 10, 2, "2a1326")
    # snow on the street, and nobody's footprints but four pairs going in
    p.rect(0, FLOOR, W, H - FLOOR, "4a4f9c")
    p.rect(0, FLOOR, W, 3, "aab4f0")
    for i in range(150):
        p.rect(p.r.randrange(W), p.r.randrange(FLOOR + 5, H), p.r.randrange(4, 18), 1, p.r.choice(["5a60b0", "6a72c4", "434892"]))
    p.poly([(230, FLOOR + 1), (336, FLOOR + 1), (382, H), (176, H)], "8a6a8e")
    p.poly([(360, FLOOR + 1), (402, FLOOR + 1), (438, H), (352, H)], "a87a80")
    for n in range(4):
        for i in range(7):
            u = i / 6
            p.rect(384 + (n - 1.5) * (7 + u * 11) + (i % 2) * 3, FLOOR + 6 + u * 48, 3 + u * 2, 2, "3a3d86")
    if not lit:
        return p
    glow(p, 282, 170, 200 + (t % 2) * 4, 130, "ff8a2a", 0.34)
    glow(p, 381, 190, 96, 90, "ff8a2a", 0.22)
    return p


def fire(p, cx, y, w, h, t, small=False):
    for k, (sx, sy, col) in enumerate(((1, 1, "c2203a"), (0.84, 0.8, "ff5a2a"), (0.62, 0.56, "ffb52c"), (0.36, 0.3, "fff3b8"))):
        n = 2 if small else 7
        for i in range(n):
            u = (i + 0.5) / n * 2 - 1
            tall = h * sy * (1 - 0.45 * u * u) * (0.8 + 0.2 * math.sin(i * 2.3 + t * 1.57 + k))
            bx = cx + u * w * sx
            half = w * sx / n * 1.45
            p.poly([(bx - half, y), (bx - half * 0.7, y - tall * 0.5), (bx + math.sin(t * 1.57 + i) * 3, y - tall), (bx + half * 0.7, y - tall * 0.5), (bx + half, y)], col)


def pot(t, heat=3):
    """`heat` 3 is every night for a hundred years. 0 is one ember, 1 a spark, 2 a small fire."""
    p = Paint(W, H, 9)
    p.rect(0, 0, W, H, "2a1830")
    for y in range(0, H, 22):  # old bricks
        for x in range(-40, W, 48):
            sx = x + (24 if (y // 22) % 2 else 0)
            p.rect(sx + 1, y + 1, 46, 20, p.r.choice(["3d2238", "432640", "38203a"]))
            p.rect(sx + 1, y + 1, 46, 2, "54304c")
    # a hundred years of ladles
    p.rect(70, 48, 130, 4, "7a4a2e")
    for i, n in enumerate((40, 58, 48, 64)):
        x = 86 + i * 32
        p.line(x, 52, x, 52 + n, "b98a5a", 3)
        p.blob(x + 1, 56 + n, 9, 7, "8a5a3a")
        p.blob(x + 1, 54 + n, 7, 4, "3a2030")
    p.rect(446, 92, 140, 5, "7a4a2e")
    for i in range(5):
        p.rect(456 + i * 26, 66, 18, 26, ("8f1c34", "3f6a5a", "c98a3c", "6a4a8a", "8f1c34")[i])
        p.rect(456 + i * 26, 66, 18, 3, "fff6d8")
        p.rect(460 + i * 26, 74, 10, 9, "fff6d8")
    # the hearth
    p.poly([(176, H), (176, 196), (206, 176), (434, 176), (464, 196), (464, H)], "5a4a62")
    for i in range(6):
        p.rect(182 + i * 47, 198, 44, 3, "7a688a")
    p.poly([(214, 262), (214, 214), (240, 196), (400, 196), (426, 214), (426, 262)], "170a18")
    for i in range(4):
        p.line(246 + i * 40, 258, 276 + i * 34, 248, "5a2c1a", 7)
    if heat > 1:
        fire(p, 320, 258, 84 if heat > 2 else 44, (56 if heat > 2 else 34) + (t % 2) * 5, t)
    else:
        p.blob(320, 252, 9 + heat * 5, 5 + heat * 2, "8f1c34")
        p.blob(320, 251, 6 + heat * 5, 3 + heat * 2, "ff7a2f")
        p.blob(319, 250, 3 + heat * 4, 1 + heat * 2, "ffe27a")
    # the pot, big, black and dented, with a repair for every generation
    p.blob(320, 142, 112, 66, "1a1020")
    p.blob(320, 140, 108, 62, "4a3a56")
    p.blob(308, 134, 88, 50, "5f4c6e")
    p.blob(288, 124, 50, 28, "7d688e")
    p.blob(272, 114, 18, 9, "b39cc4")
    for x, y in ((392, 140), (366, 170), (244, 164)):
        p.rect(x - 9, y - 7, 18, 14, "a8641a")
        p.rect(x - 9, y - 7, 18, 2, "ffb84a")
        for dx, dy in ((-7, -5), (5, -5), (-7, 4), (5, 4)):
            p.rect(x + dx, y + dy, 2, 2, "ffe9a0")
    for s in (-1, 1):
        p.blob(320 + s * 116, 112, 15, 13, "1a1020")
        p.blob(320 + s * 116, 112, 8, 7, "2a1830")
    p.blob(320, 84, 102, 21, "1a1020")
    p.blob(320, 82, 98, 18, "8a7499")
    p.blob(320, 84, 88, 14, "a8541c" if heat > 1 else "241628")
    if heat > 1:
        p.blob(320, 86, 82, 11, "f0a03c")
    for i in range(7 if heat > 1 else 0):  # it simmers
        a = i * 2.4
        r = 2 + (i + t) % 4
        p.blob(320 + math.cos(a) * 58, 86 + math.sin(a) * 6, r + 1, r * 0.6 + 1, "ffe9a0")
        p.blob(320 + math.cos(a) * 58, 86 + math.sin(a) * 6, r, r * 0.6, "f7b850")
    for dx in (-44, 6, 52) if heat > 1 else ():
        steam(p, 320 + dx, 70, t + dx, 6, "a890b8", 9, 13)
        steam(p, 317 + dx, 72, t + dx, 4, "e6d6ee", 6, 12)
    glow(p, 320, 236, *((50, 34), (110, 80), (210, 150), (300, 200 + (t % 2) * 6))[heat], "ff7a2a", 0.6)
    return p


def bowl(p, cx, cy, k=1.0, steps=True):
    p.poly([(cx - 40 * k, cy), (cx + 40 * k, cy), (cx + 32 * k, cy + 22 * k), (cx + 17 * k, cy + 34 * k), (cx - 17 * k, cy + 34 * k), (cx - 32 * k, cy + 22 * k)], "1a1026")
    p.poly([(cx - 38 * k, cy), (cx + 38 * k, cy), (cx + 30 * k, cy + 21 * k), (cx + 16 * k, cy + 32 * k), (cx - 16 * k, cy + 32 * k), (cx - 30 * k, cy + 21 * k)], "c9283f")
    p.poly([(cx - 36 * k, cy), (cx - 8 * k, cy), (cx - 12 * k, cy + 30 * k), (cx - 28 * k, cy + 20 * k)], "ff5f6b")
    for i in range(-3, 4):
        p.rect(cx + i * 10 * k - 3 * k, cy + 12 * k, 6 * k, 2 * k, "ffe27a")
        p.rect(cx + i * 10 * k + 1 * k, cy + 12 * k, 2 * k, 6 * k, "ffe27a")
    p.blob(cx, cy, 40 * k, 12 * k, "1a1026")
    p.blob(cx, cy, 38 * k, 10.6 * k, "f7eedd")
    p.blob(cx, cy + 1, 33 * k, 8 * k, "e08a2c")
    p.blob(cx - 3 * k, cy, 28 * k, 6 * k, "ffb84a")
    for i in range(7):
        p.line(cx - (24 - i * 7) * k, cy + (2 - i % 2 * 3) * k, cx - (14 - i * 7) * k, cy - (2 - i % 2 * 3) * k, "ffe9a0", max(1, round(1.6 * k)))
    # everything that is about to be stolen: egg, cutlet, chili and greens
    p.blob(cx - 15 * k, cy - 3 * k, 9 * k, 6 * k, "ffffff")
    p.blob(cx - 15 * k, cy - 3 * k, 5 * k, 3.4 * k, "ff9a2c")
    for i in range(4):
        p.poly([(cx + (i * 7) * k, cy - 11 * k), (cx + (5.5 + i * 7) * k, cy - 11 * k), (cx + (8 + i * 7) * k, cy + 2 * k), (cx + (2 + i * 7) * k, cy + 2 * k)], "a8541c")
        p.rect(cx + (1 + i * 7) * k, cy - 9 * k, 4 * k, 7 * k, "ffdca0")
    p.blob(cx - 2 * k, cy + 4 * k, 6 * k, 3 * k, "e5384f")


def cook(p, x, y, t, smile):
    """Small, round and quick. She has done this every night for a very long time."""
    dy = t % 2 if not smile else 0
    p.poly([(x - 52, H), (x - 44, y + 62), (x - 24, y + 40), (x + 24, y + 40), (x + 44, y + 62), (x + 52, H)], "1a1026")
    p.poly([(x - 49, H), (x - 41, y + 63), (x - 22, y + 42), (x + 22, y + 42), (x + 41, y + 63), (x + 49, H)], "2f6a7a")
    p.poly([(x - 49, H), (x - 41, y + 63), (x - 22, y + 42), (x - 12, y + 42), (x - 26, H)], "4a94a0")
    p.poly([(x - 26, H), (x - 20, y + 58), (x + 20, y + 58), (x + 26, H)], "fff0d8")
    p.rect(x - 20, y + 58, 40, 3, "d8bca8")
    p.line(x - 18, y + 58, x - 10, y + 42, "fff0d8", 5)
    p.line(x + 14, y + 58, x + 7, y + 42, "fff0d8", 5)
    hy = y + dy
    p.blob(x + 6, hy - 34, 17, 14, "1a1026")
    p.blob(x + 6, hy - 34, 15, 12, "a8a0bc")
    p.blob(x + 2, hy - 38, 8, 6, "dcd6ea")
    p.line(x - 14, hy - 40, x + 26, hy - 30, "ffc145", 3)
    p.blob(x, hy + 10, 35, 34, "1a1026")
    p.blob(x, hy + 10, 33, 32, "a8a0bc")
    p.blob(x, hy + 14, 29, 28, "e8ae86")
    p.blob(x - 5, hy + 10, 22, 21, "ffcfa4")
    p.poly([(x - 34, hy + 2), (x - 26, hy - 18), (x, hy - 26), (x + 26, hy - 18), (x + 34, hy + 2), (x + 18, hy - 6), (x - 18, hy - 6)], "c9283f")
    p.poly([(x - 32, hy + 1), (x - 25, hy - 16), (x - 6, hy - 23), (x - 14, hy - 6)], "ff5f6b")
    for dx, dy_ in ((-16, -14), (0, -18), (15, -13)):
        p.rect(x + dx, hy + dy_, 3, 3, "ffe9a0")
    for s in (-1, 1):
        ex = x + s * 12
        if smile:  # eyes shut, all of it a smile
            for i in range(-5, 6):
                p.rect(ex + i, hy + 12 + (i * i) // 9, 1, 3, "3a1c2a")
        else:
            p.rect(ex - 5, hy + 8, 10, 2, "a8a0bc")
            p.blob(ex, hy + 15, 3, 3, "3a1c2a")
            p.rect(ex - 1, hy + 13, 1, 1, "ffffff")
        p.blob(x + s * 20, hy + 22, 6, 4, "ff9a86")
    p.blob(x, hy + 20, 4, 3, "e0946e")
    if smile:
        p.poly([(x - 11, hy + 26), (x + 11, hy + 26), (x + 6, hy + 35), (x - 6, hy + 35)], "7a1c34")
        p.rect(x - 9, hy + 26, 18, 3, "ffffff")
    else:
        p.rect(x - 5, hy + 30, 10, 2, "8a3a3a")


def last(t):
    """0 and 1: she scrapes the bottom. 2 and 3: she holds up what there was."""
    p = Paint(W, H, 3)
    smile = t > 1
    p.rect(0, 0, W, H, "3a2038")
    for x in range(0, W, 32):
        p.rect(x, 0, 30, H, "432742")
        p.rect(x, 0, 2, H, "54324e")
    p.rect(0, 70, W, 6, "7a4a2e")
    p.rect(0, 70, W, 2, "a86a3a")
    for i in range(20):
        if 230 < i * 34 < 400:
            continue
        h = 18 + (i * 7) % 12
        p.rect(8 + i * 34, 70 - h, 20, h, ("8f1c34", "3f6a5a", "c98a3c", "6a4a8a")[i % 4])
        p.rect(8 + i * 34, 70 - h, 20, 3, "fff6d8")
        # every chair is up. It is late
    for x in (40, 118, 500, 580):
        p.rect(x - 34, 186, 68, 6, "8a5530")
        p.rect(x - 34, 186, 68, 2, "c07a40")
        p.rect(x - 3, 192, 6, H, "5a3426")
        p.poly([(x - 16, 186), (x - 16, 158), (x - 11, 158), (x - 11, 180), (x + 14, 180), (x + 14, 186)], "6a3e2a")
        p.rect(x + 9, 152, 4, 28, "6a3e2a")
    for x in (170, 470):
        p.line(x, 0, x, 28, "1a1026")
        p.blob(x, 42, 16, 17, "ff5a3a")
        p.blob(x - 3, 40, 9, 13, "ffb060")
    glow(p, 320, 170, 270, 180, "ff9a3c", 0.5)
    cook(p, 320, 92, t, smile)
    if smile:
        up = 176 + (t % 2) * 2
        bowl(p, 320, up, 1.25)
        for s in (-1, 1):
            p.line(320 + s * 34 - 8, 146, 320 + s * 56 - 8, up + 2, "1a1026", 18)
            p.line(320 + s * 34 - 7, 147, 320 + s * 56 - 7, up + 2, "2f6a7a", 16)
            p.line(320 + s * 34 - 7, 147, 320 + s * 56 - 7, up + 2, "4a94a0", 6)
            p.blob(320 + s * 46, up + 24, 11, 10, "1a1026")
            p.blob(320 + s * 46, up + 24, 9, 8, "ffcfa4")
        for dx in (-46, 44):
            steam(p, 320 + dx, up - 14, t * 2 + dx, 4, "f4e6f0", 4, 10)
    else:
        # deep in the pot with the ladle, one shoulder down
        p.blob(320, 252, 126, 46, "1a1020")
        p.blob(320, 254, 122, 44, "4a3a56")
        p.blob(320, 214, 108, 20, "1a1020")
        p.blob(320, 212, 104, 17, "8a7499")
        p.blob(320, 214, 94, 13, "2a1628")
        p.blob(322, 219, 46, 6, "c9742a")
        sx = 24 * (1 if t else -1)
        p.line(281, 146, 293 + sx, 184, "1a1026", 17)
        p.line(282, 147, 294 + sx, 184, "2f6a7a", 15)
        p.line(282, 147, 294 + sx, 184, "4a94a0", 6)
        p.blob(304 + sx, 194, 10, 9, "ffcfa4")
        p.line(304 + sx, 178, 316 + sx, 218, "d8b07a", 5)
        p.blob(318 + sx, 218, 14, 6, "b98a5a")
        p.line(343, 146, 383, 188, "1a1026", 17)
        p.line(344, 147, 384, 188, "2f6a7a", 15)
        p.blob(394, 202, 10, 9, "ffcfa4")
        for i in range(3):
            p.line(330 + sx + i * 9, 206 - i * 3, 336 + sx + i * 9, 200 - i * 3, "ffe9a0", 2)
    return p


ARMS = (  # where from, the sleeve in two shades, a cuff and the skin
    (-30, 60, "1e3fa8", "2c62e0", "c98a5a", "f4b790"),
    (670, 54, "5f7a5a", "8aa884", "2a2a34", "ae6f41"),
    (-20, 250, "a83a6a", "3fa87a", "ffd34d", "dd9d68"),
    (664, 256, "6a6a78", "94949e", "e6e0ec", "f2bd96"),
)


def table(t, plain=False):
    """From above: the bowl in the middle, and one more pair of chopsticks with every frame."""
    p = Paint(W, H, 4)
    p.rect(0, 0, W, H, "7a4630")
    for y in range(0, H, 34):
        p.rect(0, y, W, 32, ("85502f", "8f5733", "7f4a2e")[(y // 34) % 3])
        p.rect(0, y, W, 2, "a86a3c")
        for i in range(9):
            p.rect(p.r.randrange(W), y + p.r.randrange(6, 28), p.r.randrange(20, 80), 1, "74422a")
    cx, cy = 320, 138
    p.blob(cx + 4, cy + 10, 96, 78, "4a2a26")
    p.blob(cx, cy, 92, 74, "1a1026")
    p.blob(cx, cy, 90, 72, "c9283f")
    p.blob(cx - 3, cy - 3, 84, 66, "ff5f6b")
    for i in range(20):
        a = i / 20 * math.tau
        p.rect(cx + math.cos(a) * 82 - 2, cy + math.sin(a) * 65 - 2, 5, 4, "ffe27a")
    p.blob(cx, cy, 76, 59, "1a1026")
    p.blob(cx, cy, 74, 57, "e08a2c")
    p.blob(cx - 6, cy - 5, 62, 46, "ffb84a")
    for i in range(16):
        a = i * 2.4
        x, y = cx + math.cos(a) * 34, cy + math.sin(a) * 26
        for k in range(14):
            u = k / 13 * 2 - 1
            p.rect(x + u * 24, y + math.sin(u * 3 + i) * 7, 3, 2, ("ffe9a0", "f0c060")[i % 2])
    for ex, ey in () if plain else ((286, 116), (308, 104)):
        p.blob(ex, ey, 17, 14, "d8cbb8")
        p.blob(ex - 1, ey - 1, 15, 12, "ffffff")
        p.blob(ex, ey, 8, 7, "f08a1c")
        p.blob(ex - 1, ey - 1, 5, 4, "ffc84a")
    for i in range(0 if plain else 5):
        x = 330 + i * 11
        p.poly([(x, 112 + i * 3), (x + 9, 110 + i * 3), (x + 15, 146 + i * 3), (x + 5, 148 + i * 3)], "8a4418")
        p.poly([(x + 2, 115 + i * 3), (x + 8, 113 + i * 3), (x + 12, 142 + i * 3), (x + 6, 144 + i * 3)], "ffd79a")
    if not plain:
        p.blob(304, 168, 15, 9, "8f1c24")
        p.blob(302, 166, 12, 7, "e5384f")
        p.blob(299, 164, 4, 2, "ff9a86")
    for i in range(12):
        p.rect(262 + p.r.randrange(30), 134 + p.r.randrange(26), 5, 4, p.r.choice(["5fbf3c", "a8f06a", "2f7a34"]))
    for i in range(5):
        x, y = 348 + (i % 3) * 13, 166 + (i // 3) * 9
        p.blob(x, y, 6, 5, "ffffff")
        p.blob(x, y, 3, 2, "ff3f8e")
    glow(p, cx, cy, 330, 190, "ffb04a", 0.24)
    for n, (ax, ay, dark, light, cuff, skin) in enumerate(ARMS):
        if n >= t:
            break
        s = 1 if ax < cx else -1
        down = 1 if ay < cy else -1
        hx, hy = cx - s * 118, cy - down * 44
        p.line(ax - s * 6, ay - 21, hx - s * 14, hy - 17, "1a1026", 34)
        p.line(ax, ay - 18, hx - s * 14, hy - 14, dark, 28)
        p.line(ax, ay - 18, hx - s * 14, hy - 14, light, 13)
        if n == 2:  # every flower there is
            for i in range(26):
                u = i / 26
                p.blob(ax + (hx - s * 14 - ax) * u + 10, ay + (hy - ay) * u - 14 + (i * 7) % 24, 3, 3, ("ff6f9f", "ffd34d", "8affb0", "a066ff")[i % 4])
        p.rect(hx - (18 if s > 0 else -6), hy - 14, 12, 28, cuff)
        # two sticks that meet in the bowl
        for off in (-5, 5):
            p.line(hx - s * 6, hy + off * 1.2, cx - s * 44, cy - down * 12 + off * 0.5, "1a1026", 5)
            p.line(hx - s * 6, hy + off * 1.2, cx - s * 44, cy - down * 12 + off * 0.5, ("ffd34d", "ff7a86", "c9a0ff", "9af0b8")[n], 3)
        p.blob(hx + s * 2, hy, 17, 15, "1a1026")
        p.blob(hx + s * 2, hy, 15, 13, skin)
        for i in range(4):
            p.line(hx + s * 6, hy - 9 + i * 6, hx + s * 17, hy - 8 + i * 5, "1a1026", 6)
            p.line(hx + s * 6, hy - 8 + i * 6, hx + s * 16, hy - 7 + i * 5, skin, 4)
    return p


def far_fort():
    """Across the water: an old star of stone with a lighthouse on it, and something green that gathers over it."""
    p = Paint(230, 130, 2)
    p.rect(0, 112, 230, 18, "5a3a7e")
    for i in range(60):
        p.rect(p.r.randrange(230), 113 + p.r.randrange(16), p.r.randrange(4, 16), 1, p.r.choice(["ff8f9a", "8a5a9e", "ffc08a"]))
    for i, (x, y, r) in enumerate(((60, 34, 15), (84, 24, 20), (112, 28, 17), (136, 38, 13), (40, 44, 10), (100, 40, 22), (154, 46, 9))):
        p.blob(x, y, r * 1.5, r, "4f3f6e")
    for i, (x, y, r) in enumerate(((60, 31, 11), (84, 20, 16), (112, 25, 12), (134, 36, 8))):
        p.blob(x, y, r * 1.4, r, "5e4e78")
    for x, y, r in ((78, 14, 7), (108, 20, 5)):
        p.blob(x, y, r * 1.6, r, "716086")
    # the star: points left and right, walls that lean
    p.poly([(4, 114), (30, 92), (52, 98), (76, 84), (116, 92), (156, 84), (178, 98), (202, 92), (226, 114)], "2c1a48")
    p.poly([(12, 114), (32, 95), (52, 101), (76, 87), (116, 95), (116, 114)], "4a2f6a")
    p.poly([(76, 87), (116, 95), (116, 114), (90, 114)], "5c3c7c")
    p.poly([(116, 95), (156, 87), (142, 114), (116, 114)], "3c2658")
    for x in range(34, 200, 8):
        p.rect(x, 91 - (4 if 70 < x < 160 else -3), 4, 4, "2c1a48")
    for x in (44, 66, 172, 190):
        p.rect(x, 104, 3, 4, "b7c94a")
    p.rect(108, 100, 15, 14, "1a1030")
    p.rect(110, 102, 11, 12, "8fa032")
    # the lighthouse
    p.poly([(140, 88), (144, 42), (154, 42), (158, 88)], "2c1a48")
    p.poly([(142, 88), (145, 44), (149, 44), (149, 88)], "f0d9e8")
    for y in (52, 66, 80):
        p.poly([(143, y), (155, y), (156, y + 7), (142, y + 7)], "c23a5e")
    p.rect(141, 38, 16, 4, "2c1a48")
    p.rect(145, 29, 8, 9, "fff3b8")
    p.poly([(143, 29), (149, 22), (155, 29)], "8f1c34")
    return p


def far_sign(k):
    """The sign of the shop, still on. It is a little further away every time."""
    w, h = round(84 * k), round(30 * k)
    p = Paint(w + 30, h + 34, 2)
    cx, cy = p.w / 2, h / 2 + 10
    for r, col in ((1.0, "6a3a78"), (0.8, "a84a6e")):
        yy, xx = np.mgrid[0 : p.h, 0 : p.w]
        d = ((xx - cx) / (w / 2 + 14) / r) ** 2 + ((yy - cy) / (h / 2 + 10) / r) ** 2
        m = (d < 1) & (np.tile(BAYER, (p.h // 4 + 1, p.w // 4 + 1))[: p.h, : p.w] < (1 - d) * 1.6)
        p.a[m] = (*rgb(col), 255)
    p.rect(cx - 2, cy, 3, p.h, "2c1a48")
    p.rect(cx - w / 2 - 1, cy - h / 2 - 1, w + 2, h + 2, "2a1326")
    p.rect(cx - w / 2, cy - h / 2, w, h, "e5384f")
    p.rect(cx - w / 2, cy - h / 2, w, max(1, 3 * k), "ff9a86")
    if w > 54:
        # close enough to read. The next one only has room for the name
        near = w > 75
        if near:
            dandelion(p, cx - w / 2 + 11 * k, cy - 1, 0.75 * k)
        x = round(cx + w / 2 - 56 if near else cx - 25)
        for c in "DANDELION":
            for i, bits in enumerate(FONT[c]):
                for row in range(8):
                    if bits >> row & 1:
                        p.rect(x + i, round(cy) - 3 + row, 1, 1, "fff3b8")
            x += len(FONT[c]) + 1
    else:
        p.rect(cx - w / 4, cy - 1, w / 2, 2, "fff3b8")
    return p


HALF_W, HALF_H = W // 2, H // 2
HEROES = Path(__file__).resolve().parents[2] / "src/assets/heroes"
EATERS = (("jarl", 112), ("spider", 146), ("ink", 180), ("coach", 212))
SEASONS = (  # sky, wall, wall lines, what grows, what lies on the sill
    ("5a7ac8", "8a5a6a", "7a4c5e", ("ff8fc0", "ffc0dc", "ff5fa0"), None),
    ("2f8fb0", "94605a", "82504e", ("3f9a4a", "6ac05a", "2a7a4a"), None),
    ("6a4a8a", "7a4a52", "6a3c48", ("ff7a2f", "ffc145", "c9402f"), "ff9a3c"),
    ("1a2458", "4e4470", "423a62", ("4a4470", "5a5484", "3a3460"), "f2f7ff"),
)


def eater(p, name, x, y, frame):
    """A friend at the table, cut from his own finished sheet."""
    info = json.loads((HEROES / "book.json").read_text())[name]
    f = info["clips"]["eat"]["frames"][frame % len(info["clips"]["eat"]["frames"])]
    x0, y0 = f % info["cols"] * info["w"], f // info["cols"] * info["h"]
    art = np.array(Image.open(HEROES / f"{name}.png").convert("RGBA").crop((x0, y0, x0 + info["w"], y0 + info["h"])))
    # his hammer waits outside
    if name == "jarl":
        art[:, : info["footX"] - 21] = 0
    x, y = x - info["footX"], y - info["footY"]
    m = art[..., 3] > 0
    p.a[y : y + info["h"], x : x + info["w"]][m] = art[m]


def puff(p, x, y, r):
    p.blob(x, y, r + 1, r * 0.86 + 1, "3f5218")
    p.blob(x, y, r, r * 0.86, "8fa032")
    p.blob(x - r * 0.2, y - r * 0.22, r * 0.66, r * 0.5, "b7c94a")
    p.blob(x - r * 0.3, y - r * 0.36, r * 0.3, r * 0.22, "e8f27a")


def nights(t):
    """One window, four seasons, the same four friends. What COACH lets go of has to go somewhere, and at the end it has eyes."""
    n = (0, 0, 0, 1, 2, 3, 3, 3)[t]
    sky, wall, lines, crown, _ = SEASONS[n]
    p = Paint(HALF_W, HALF_H, 7 + n)
    p.rect(0, 0, HALF_W, HALF_H, wall)
    for y in range(0, HALF_H, 9):
        p.rect(0, y, HALF_W, 1, lines)
        for x in range(-8, HALF_W, 22):
            p.rect(x + (11 if (y // 9) % 2 else 0), y, 1, 9, lines)
    x0, y0, x1, y1 = 80, 14, 236, 98
    p.rect(x0 - 7, y0 - 7, x1 - x0 + 14, y1 - y0 + 12, "2a1326")
    p.rect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 8, "7a3e2a")
    p.rect(x0 - 5, y0 - 5, x1 - x0 + 10, 2, "b0683c")
    p.rect(x0, y0, x1 - x0, y1 - y0, "e8963a")
    p.rect(x0, y0, x1 - x0, 26, "d07c34")
    for x in range(x0, x1, 13):
        p.rect(x, y0, 1, y1 - y0, "c8742e")
    # inside: a shelf, photos of the regulars and one lamp
    p.rect(x0, y0 + 12, 44, 2, "8a4a24")
    for i in range(6):
        p.rect(x0 + 2 + i * 7, y0 + 5, 5, 7, ("c9283f", "3f6a5a", "fff0c8")[i % 3])
    for i, col in enumerate(("b0bede", "e0a078", "a060d0")):
        p.rect(172 + i * 15, y0 + 6, 12, 12, "5a2c1a")
        p.rect(173 + i * 15, y0 + 7, 10, 10, "ffe0a0")
        p.blob(178 + i * 15, y0 + 13, 3, 4, col)
    p.line(148, y0, 148, y0 + 8, "2a1326")
    p.poly([(138, y0 + 15), (143, y0 + 8), (154, y0 + 8), (159, y0 + 15)], "8f1c34")
    p.rect(141, y0 + 15, 15, 2, "fff6d0")
    base = 91
    for i, (name, x) in enumerate(EATERS):
        lean = name == "coach" and t == 1
        eater(p, name, x + (-5 if lean else 0), base + (2 if lean else 0), 0 if lean else (t * 2 + i * 3) % 6)
    # the table, and one bowl in the middle of it
    p.rect(x0, base - 6, x1 - x0, y1 - base + 6, "c98a50")
    p.rect(x0, base - 6, x1 - x0, 2, "f4c47a")
    # low enough that it never stands in front of a face
    bx, by = 161, y1 - 1
    p.poly([(bx - 13, by - 9), (bx + 13, by - 9), (bx + 8, by), (bx - 8, by)], "1a1026")
    p.poly([(bx - 12, by - 9), (bx + 12, by - 9), (bx + 7, by - 1), (bx - 7, by - 1)], "e5384f")
    p.blob(bx, by - 9, 12, 3, "ffd36e")
    # frames of the glass. The one on the right stands open
    for x in (x0 + 78,):
        p.rect(x, y0, 3, 18, "7a3e2a")
    p.poly([(x1, y0), (x1 + 17, y0 - 5), (x1 + 17, y1 + 5), (x1, y1)], "2a1326")
    p.poly([(x1 + 2, y0 + 3), (x1 + 15, y0 - 1), (x1 + 15, y1 + 1), (x1 + 2, y1 - 3)], "8fc8e8" if n < 3 else "8aa0e0")
    p.poly([(x1 + 4, y0 + 30), (x1 + 13, y0 + 12), (x1 + 13, y0 + 22), (x1 + 4, y0 + 42)], "dff4ff")
    # the sill, wide enough for a cold evening
    p.rect(x0 - 14, y1 + 4, x1 - x0 + 84, 8, "2a1326")
    p.rect(x0 - 13, y1 + 5, x1 - x0 + 82, 6, "a8643c")
    p.rect(x0 - 13, y1 + 5, x1 - x0 + 82, 2, "f2f7ff" if n == 3 else "e09a5c")
    # what the year does to a tree
    p.line(0, 58, 46, 26, "3a2030", 5)
    p.line(30, 38, 62, 10, "3a2030", 3)
    p.line(20, 46, 34, 14, "3a2030", 3)
    if n < 3:
        for i in range(26):
            p.blob(p.r.randrange(0, 60), p.r.randrange(0, 44), 8, 7, crown[(i % 3 + 2) % 3 if i < 9 else i % 2])
    else:
        for u in range(0, 46, 3):
            p.blob(u, 57 - u * 0.68, 3, 2, "f2f7ff")
        for x in range(-6, HALF_W + 8, 9):
            p.blob(x, HALF_H, 8, 6 + (x % 3), "f2f7ff")
    fall = ("ffc0dc", "ffe27a", "ffc145", "ffffff")[n]
    for i in range(16 if n != 1 else 5):
        x, y = p.r.randrange(HALF_W), p.r.randrange(HALF_H)
        if not (x0 < x < x1 and y0 < y < y1):
            p.rect(x, y, 2, 2 if n == 2 else 1, fall)
    glow(p, 158, 70, 150, 90, "ffb04a", 0.3)
    # and what COACH does to all of them
    sx, sy = 262, y1 + 4
    if t == 1:
        for x, y, r in ((206, 84, 3), (222, 74, 4), (240, 58, 6)):
            puff(p, x, y, r)
    heap = {2: ((sx, 9),), 3: ((sx + 10, 9), (sx - 6, 9)), 4: ((sx + 18, 9), (sx - 10, 9), (sx + 4, 12)), 5: (), 6: (), 7: ()}.get(t, ())
    for x, r in heap:
        puff(p, x, sy - r * 0.8, r)
    if t in (3, 4):
        puff(p, 238, 50 + t * 3, 5)
    if t > 4:
        dy = (0, 0, 2)[t - 5]
        for x, y, r in ((sx + 22, 11, 11), (sx - 14, 11, 11), (sx + 12, 22, 13), (sx - 6, 24, 13), (sx + 3, 14, 17)):
            puff(p, x - (2 if t == 7 else 0), sy - y + dy, r)
        for x, r in ((sx - 10, 5), (sx + 8, 6)):
            p.blob(x, sy - 38 + dy, r + 3, 3, "f2f7ff")  # snow on its head
        ex, ey = sx - 6 - (2 if t == 7 else 0), sy - 23 + dy
        for d in (-9, 9):
            if t == 5:  # not yet
                p.rect(ex + d - 5, ey, 10, 2, "1a1026")
                continue
            p.blob(ex + d, ey, 8, 8, "1a1026")
            p.blob(ex + d, ey, 7, 7, "fff8c8")
            p.blob(ex + d - 3, ey + 1, 3, 4, "1a1026")
            p.rect(ex + d - 5, ey - 1, 2, 2, "ffffff")
            if t == 7:  # a little sad
                s = 1 if d > 0 else -1
                p.poly([(ex + d - 8, ey - 9), (ex + d + 8, ey - 9), (ex + d + (8 if s > 0 else -8), ey - 2), (ex + d - s * 8, ey - 7)], "8fa032")
        if t == 7:
            p.blob(ex, ey + 13, 3, 2, "1a1026")
        # its breath on the cold air
    out = Paint(W, H)
    out.a = np.repeat(np.repeat(p.a, 2, 0), 2, 1)[:H]
    return out


def embers(t):
    """After every scene: the same pot, a little darker, a little less steam. The last one is a single spark."""
    level, twinkle = t // 2, t % 2
    p = pot(twinkle, (3, 3, 2, 2, 2, 1, 0)[level])
    # what is left of the steam, and of the light
    yy, xx = np.mgrid[0:H, 0:W]
    k = (0.92, 0.8, 0.74, 0.62, 0.5, 0.42, 0.3)[level]
    near = np.clip(1 - np.sqrt(((xx - 320) / 150) ** 2 + ((yy - 246) / 90) ** 2), 0, 1)
    light = np.clip(k + np.floor(near * 5) / 5 * (1 - k) * 1.2, 0, 1)[..., None]
    p.a[..., :3] = (p.a[..., :3] * light + np.array((10, 8, 30)) * (1 - light) * 0.6).astype(np.uint8)
    return p


PICTURES = {"story-embers": (embers, 14), "story-nights": (nights, 8), "story-street": (street, 4), "story-pot": (pot, 4), "story-last": (last, 4), "story-table": (table, 5)}

if __name__ == "__main__":
    out = Path(sys.argv[1])
    far_fort().save(out / "far-fort.png")
    for n, k in enumerate((1.0, 0.72, 0.5, 0.32, 0.2)):
        far_sign(k).save(out / f"far-sign{n}.png")
    for name, (make, count) in PICTURES.items():
        whole = np.concatenate([make(t).a[..., :3] for t in range(count)])
        # few colors, so four large frames stay a small file
        Image.fromarray(whole).quantize(128, dither=Image.Dither.NONE).save(out / f"{name}.png", optimize=True)
