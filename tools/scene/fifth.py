"""Inside, after everything: four friends, one bowl, and a fifth chair. Drawn at half size, like the window in the opening."""
import json
import math
from pathlib import Path

import numpy as np
from paint import Paint
from PIL import Image
from story import H, HALF_H, HALF_W, W, glow, puff

ASSETS = Path(__file__).resolve().parents[2] / "src/assets"
BASE = 104
SEATS = (("jarl", 86), ("spider", 121), ("ink", 160), ("coach", 193))
FIFTH = 236
BOWL_X = 139
HOG = ("idle", 0, 46, 60)


def cast(p, book, name, clip, frame, x, y, flip=False, cut=0):
    """Somebody we know, cut from the finished sheet."""
    info = json.loads((ASSETS / book / "book.json").read_text())[name]
    frames = info["clips"][clip]["frames"]
    f = frames[frame % len(frames)]
    x0, y0 = f % info["cols"] * info["w"], f // info["cols"] * info["h"]
    art = np.array(Image.open(ASSETS / book / f"{name}.png").convert("RGBA").crop((x0, y0, x0 + info["w"], y0 + info["h"])))
    if cut:
        art[:, : info["footX"] - cut] = 0
    foot = info["footX"]
    if flip:
        art, foot = art[:, ::-1], info["w"] - 1 - foot
    left, top = x - foot, y - info["footY"]
    ax, ay = max(0, -left), max(0, -top)
    art = art[ay : ay + max(0, p.h - top - ay), ax : ax + max(0, p.w - left - ax)]
    m = art[..., 3] > 0
    p.a[top + ay : top + ay + art.shape[0], left + ax : left + ax + art.shape[1]][m] = art[m]


def little(p, x, y, look="up", bite=False, t=0):
    """It is the same one. It is only not angry any more."""
    for dx, dy, r in ((13, 8, 9), (-13, 8, 9), (0, 14, 16), (4, 28, 9)):
        puff(p, x + dx, y - dy + t % 2, r)
    ex, ey = x, y - 17 + t % 2
    for d in (-7, 7):
        if look == "happy":
            for i in range(-4, 5):
                p.rect(ex + d + i, ey - 2 + (i * i) // 5, 1, 2, "1a1026")
            continue
        p.blob(ex + d, ey, 6, 6, "1a1026")
        p.blob(ex + d, ey, 5, 5, "fff8c8")
        gx, gy = {"up": (-2, 1), "bowl": (-2, 2), "wide": (0, 0), "out": (2, -1)}[look]
        p.blob(ex + d + gx, ey + gy, 1.6 if look == "wide" else 2.6, 1.8 if look == "wide" else 3.2, "1a1026")
        p.rect(ex + d - 3, ey - 3, 2, 2, "ffffff")
    if look == "happy":
        for d in (-12, 12):
            p.blob(ex + d, ey + 5, 3, 2, "ff9a86")
        p.poly([(ex - 4, ey + 5), (ex + 4, ey + 5), (ex + 2, ey + 9), (ex - 2, ey + 9)], "7a1c34")
    else:
        p.blob(ex, ey + 8, 3 if look == "wide" else 2, 3 if look == "wide" else 1, "1a1026")
    if bite:
        for k in range(3):
            p.line(ex - 3 + k * 3, ey + 7, ex - 4 + k * 3, ey + 17 - k, "ffe9a0")


def chair(p, x, y):
    """The fifth one. It does not match the others, because nobody ever needed it."""
    for s in (-13, 13):
        p.rect(x + s - 2, y - 46, 5, 50, "2a1326")
        p.rect(x + s - 1, y - 45, 3, 50, "f0a03c")
    p.rect(x - 14, y - 44, 29, 11, "2a1326")
    p.rect(x - 13, y - 43, 27, 9, "3bb0a0")
    p.rect(x - 13, y - 43, 27, 2, "8ae8d0")
    p.rect(x - 14, y - 26, 29, 6, "2a1326")
    p.rect(x - 13, y - 25, 27, 4, "3bb0a0")


def sticks(p, x, y, dx, dy, col):
    for k in (0, 3):
        p.line(x, y + k, x + dx, y + dy + k * 0.4, "1a1026", 3)
        p.line(x, y + k, x + dx, y + dy + k * 0.4, col, 1)


def ramen(p, bx, y, t=0):
    """The last bowl, `y` is where it stands."""
    p.blob(bx + 1, y, 15, 2, "9a6236")
    p.poly([(bx - 19, y - 14), (bx + 19, y - 14), (bx + 12, y), (bx - 12, y)], "1a1026")
    p.poly([(bx - 18, y - 14), (bx + 18, y - 14), (bx + 11, y - 1), (bx - 11, y - 1)], "e5384f")
    p.poly([(bx - 18, y - 14), (bx - 8, y - 14), (bx - 7, y - 1), (bx - 11, y - 1)], "ff7a86")
    p.blob(bx, y - 14, 18, 4, "1a1026")
    p.blob(bx, y - 14, 17, 3, "ffd36e")
    p.blob(bx - 2, y - 15, 11, 2, "fff0c2")
    p.blob(bx - 7, y - 15, 4, 2, "ffffff")
    p.rect(bx - 8, y - 16, 3, 2, "ff9a2c")
    for i in range(3):
        p.rect(bx + 4 + i * 4, y - 16, 3, 3, "a8541c")


def fifth(t):
    """0 a gap, 1 a chair, 2 it sits, 3 and 4 everybody, 5 a bite, 6 joy, 7 and 8 that, 9 all eyes on COACH, 10 and 11 the window."""
    p = Paint(HALF_W, HALF_H, 5)
    p.rect(0, 0, HALF_W, HALF_H, "e8963a")
    p.rect(0, 0, HALF_W, 34, "d07c34")
    for x in range(0, HALF_W, 13):
        p.rect(x, 0, 1, HALF_H, "c8742e")
    # shelf, photos of the regulars, two lamps
    p.rect(8, 24, 62, 2, "8a4a24")
    for i in range(8):
        p.rect(11 + i * 7, 17, 5, 7, ("c9283f", "3f6a5a", "fff0c8")[i % 3])
    for i, col in enumerate(("b0bede", "e0a078", "a060d0", "8fa032")):
        if i == 3 and t < 2:
            continue
        p.rect(188 + i * 16, 8, 13, 13, "5a2c1a")
        p.rect(189 + i * 16, 9, 11, 11, "ffe0a0")
        p.blob(194 + i * 16, 16, 3, 4, col)
    for x in (108, 172):
        p.line(x, 0, x, 14, "2a1326")
        p.poly([(x - 12, 22), (x - 6, 14), (x + 7, 14), (x + 13, 22)], "8f1c34")
        p.rect(x - 8, 22, 17, 2, "fff6d0")
    # the window, and the night behind it
    p.rect(278, 26, 60, 58, "2a1326")
    p.rect(281, 29, 60, 52, "141a4c")
    for x, y in ((288, 36), (300, 44), (312, 33), (294, 58), (316, 52)):
        p.rect(x, y, 1, 1, "e8ecff")
    p.rect(281, 66, 60, 15, "2a2466")
    p.poly([(290, 68), (302, 60), (316, 62), (320, 68)], "1c1440")
    p.rect(300, 28, 3, 54, "2a1326")
    if t > 9:
        p.rect(289, 42, 4, 22, "f0c8d8")
        p.rect(289, 48, 4, 4, "c9405a")
        p.rect(289, 57, 4, 4, "c9405a")
        p.blob(290, 39, 6 + t % 2, 6 + t % 2, "ffe27a")
        p.blob(290, 39, 3, 3, "fffbe0")
    full = t > 2
    if full:
        cast(p, "things", "hog", HOG[0], HOG[1] + t % 2, HOG[2], BASE + HOG[3])
        cast(p, "things", "champ", "hug", t % 2, 272, BASE + 58, flip=True)
        cast(p, "things", "coo", "idle", t, 142, BASE + 26, flip=False)
        cast(p, "things", "cook", "stand", 0, 214, BASE - 22)
    if t:
        chair(p, FIFTH + (3 if t == 1 else 0), BASE)
    for i, (name, x) in enumerate(SEATS):
        # COACH has seen it first
        turned = name == "coach" and t in (1, 2)
        stare = t in (8, 9)
        clip = "idle" if turned or stare else "eat"
        cast(p, "heroes", name, clip, t * 2 + i * 3 if clip == "eat" else 0, x, BASE + (12 if clip == "idle" else 6), cut=21 if name == "jarl" else 0)
    if t == 0:  # one eye round the corner
        little(p, HALF_W - 4, BASE + 16, "bowl")
    elif t == 1:
        little(p, HALF_W - 26, BASE + 16, "wide")
    else:
        look = {2: "bowl", 3: "up", 4: "bowl", 5: "bowl", 6: "happy", 7: "happy", 8: "wide", 9: "up", 10: "out", 11: "out"}[t]
        little(p, FIFTH, BASE - 2, look, t == 5, t)
    if t in (7, 8, 9):
        for k, (dx, dy, r) in enumerate(((20, 12, 8), (29, 24, 10), (22, 38, 7), (34, 40, 5))[: 2 if t == 7 else 4]):
            puff(p, FIFTH + dx, BASE - dy, r)
    # the table is deep enough that the bowl stands in front of everybody, and never in front of a face
    p.rect(0, BASE - 2, HALF_W, 19, "c98a50")
    p.rect(0, BASE - 2, HALF_W, 2, "f4c47a")
    for y in (BASE + 4, BASE + 11):
        p.rect(0, y, HALF_W, 1, "b87a44")
    p.rect(0, BASE + 17, HALF_W, HALF_H - BASE, "8a4a24")
    p.rect(0, BASE + 17, HALF_W, 2, "5a2c1a")
    ramen(p, BOWL_X, BASE + 15, t)
    if 1 < t < 7:
        sticks(p, FIFTH - 15, BASE - 5, -22 if t != 5 else 9, 4 if t != 5 else -4, "ffd34d")
    if t > 9:
        sticks(p, FIFTH + 15, BASE - 14, 30, -24, "ffd34d")
    glow(p, 160, 74, 170, 90, "ffb04a", 0.22)
    if t == 9:  # nobody has to say it
        yy, xx = np.mgrid[0:HALF_H, 0:HALF_W]
        cone = np.abs(xx - 193) < 9 + np.maximum(0, yy - 20) * 0.24
        dark = p.a[..., :3].astype(float) * (0.42, 0.36, 0.55)
        p.a[..., :3] = np.where(cone[..., None], np.minimum(255, p.a[..., :3] * 1.06 + 8), dark).astype(np.uint8)
    out = Paint(W, H)
    out.a = np.repeat(np.repeat(p.a, 2, 0), 2, 1)[:H, :W]
    return out


def bigger(p, lamp, t):
    """Behind the old walls something opens its eyes. They are much further apart than the ones we know."""
    wide = (0, 0, 0, 3, 11, 13)[t]
    if not wide:
        return
    for s in (-1, 1):
        x, y = 262 + s * 58, 62
        p.blob(x, y, 34, wide + 3, "1a1030")
        p.blob(x, y, 31, wide, "d9e85c")
        if wide > 5:
            p.blob(x + (4 if t == 5 else 0), y + 2, 7, wide - 2, "1a1030")
            p.blob(x - 10, y - 4, 5, 3, "fbffd0")


__all__ = ["fifth", "bigger", "math"]
