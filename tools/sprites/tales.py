"""Pictures instead of words: photos of the regulars on the wall, and what somebody thinks, in a bubble. Heads are cut from the finished sheets."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from px import Px
from stinky import DARK, STINK
from villain import dinner

ASSETS = Path(__file__).resolve().parents[2] / "src/assets"
BOOKS = {f: json.loads((ASSETS / f / "book.json").read_text()) for f in ("heroes", "things")}
WOOD = ["5a3018", "9a5a2c", "d0904a"]
RED = ["8f1c34", "e5384f", "ff8a8a"]
PAPER = ["fff6d8"]


def cut(folder, name, clip, box, n=0):
    """Part of a finished drawing. The box counts from the feet: left, top, right, bottom."""
    info = BOOKS[folder][name]
    f = info["clips"][clip]["frames"][n]
    x, y = f % info["cols"] * info["w"] + info["footX"], f // info["cols"] * info["h"] + info["footY"]
    x0, y0 = f % info["cols"] * info["w"], f // info["cols"] * info["h"]
    whole = Image.open(ASSETS / folder / f"{name}.png").convert("RGBA").crop((x0, y0, x0 + info["w"], y0 + info["h"]))
    return np.array(whole.crop((box[0] + x - x0, box[1] + y - y0, box[2] + x - x0, box[3] + y - y0)))


def lay(p, art, x, y, flip=False):
    """Middle at x, bottom at y."""
    if flip:
        art = art[:, ::-1]
    h, w = art.shape[:2]
    x, y = round(x - w / 2), round(y - h)
    for j, i in zip(*np.where(art[..., 3] > 0)):
        if 0 <= y + j < p.h and 0 <= x + i < p.w:
            p.c[y + j, x + i] = art[j, i, :3]
            p.a[y + j, x + i] = True
            p.n[y + j, x + i] = (0, 0, 1)


def rect(p, x0, y0, x1, y1, cols, **k):
    p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cols, (0, -0.3, 0.9), **k)


def heads():
    # hats and hair down to the chin
    return [cut("heroes", "jarl", "idle", (-13, -56, 15, -27)), cut("heroes", "spider", "idle", (-13, -50, 13, -25)), cut("heroes", "ink", "idle", (-17, -51, 15, -27)), cut("heroes", "coach", "idle", (-13, -50, 12, -26))]


COO = lambda clip="sleep": cut("things", "coo", clip, (0, -92, 72, -34))
HOG = lambda: cut("things", "hog", "idle", (-24, -126, 30, -74))
CHAMP = lambda clip="clean": cut("things", "champ", clip, (-24, -126, 24, -76))
COOK = lambda: cut("things", "cook", "stand", (-14, -50, 13, -18))


def bowls(p, x, y, n, k=1.0):
    for i in range(n):
        q = y - i * 5 * k
        p.poly([(x - 9 * k, q - 7 * k), (x + 9 * k, q - 7 * k), (x + 5 * k, q), (x - 5 * k, q)], RED, (0, -0.3, 0.9), edge=DARK, round_x=0.6)


# ---- photos on the wall
def photo(n):
    p = Px(72, 72)
    w, h = (28, 23) if n == 3 else (22, 22)
    cx, cy = 36, 36
    p.limb((cx, cy - h - 7), (cx - 9, cy - h), 0.8, 0.8, ["2a1326"])
    p.limb((cx, cy - h - 7), (cx + 9, cy - h), 0.8, 0.8, ["2a1326"])
    rect(p, cx - w, cy - h, cx + w, cy + h, ["7a3e1c", "c98a3c", "ffd070"], edge=DARK)
    back = ("8fb8e8", "ff9a5a", "7ae0c8", "ffcf7a", "3a2f58")[n]
    q = Px(72, 72)
    rect(q, 0, 0, 72, 72, [back])
    if n == 0:  # asleep against the chimney of the shop
        rect(q, 50, 20, 72, 72, ["8a3a3a", "b85a4a"], edge=DARK)
        lay(q, COO(), 27, 66)
    elif n == 1:  # him and his truck
        rect(q, 0, 44, 72, 62, ["c9283f"], edge=DARK)
        rect(q, 0, 44, 72, 47, ["ffe27a"])
        lay(q, HOG(), 38, 60)
    elif n == 2:  # nine years in a row
        lay(q, CHAMP(), 31, 58)
        bowls(q, 50, 58, 7, 0.8)
    elif n == 3:
        for i, a in enumerate(heads()):
            lay(q, a, 17 + i * 13, 58 - (i % 2) * 6)
        lay(q, COOK(), 36, 40)
    keep = np.zeros_like(p.a)
    keep[cy - h + 3 : cy + h - 3, cx - w + 3 : cx + w - 3] = True
    m = keep & q.a
    p.c[m] = q.c[m]
    p.n[m] = q.n[m]
    if n == 4:  # nobody ever took a picture of this one
        for i in range(-12, 13, 6):
            p.dots([(cx + i, cy + 14), (cx + i + 1, cy + 14)], "4a3f70")
    return p.finish(DARK)


# ---- what they think
BW, BH = 148, 98


def bubble(t, fill=("ffe9b8", "fff8e6")):
    p = Px(BW, BH)
    for x, y, r in ((36, 86, 3), (42, 79, 5)):
        p.ellipse(x, y, r, r * 0.8, [fill[1]], edge=DARK)
    for i in range(16):
        a = i / 16 * math.tau
        s = 1 if (i + t) % 2 else 0
        p.ellipse(72 + math.cos(a) * 48, 42 + math.sin(a) * 24, 15 + s, 12 + s, [fill[1]])
    p.ellipse(72, 42, 55, 30, [fill[1]])
    return p


def lie(t):
    """Four friends, cheeks full, and nothing left. It is not true."""
    p = bubble(t, ("d9e85c", "eef7b0"))
    for i, a in enumerate(heads()):
        lay(p, a, 28 + i * 28, 45 + ((i + t) % 2) * 2)
        x = 28 + i * 28
        for k in (-2, 1):  # noodles down the chin
            p.limb((x + k, 43 + ((i + t) % 2) * 2), (x + k - 1, 52), 1, 1, ["ffc145"])
    p.ellipse(70, 55, 17, 4.5, ["5a1c28", "7a2434"], edge=DARK)
    p.poly([(53, 55), (87, 55), (80, 68), (60, 68)], RED, (0, -0.3, 0.9), edge=DARK, round_x=0.6)
    p.ellipse(70, 55, 15, 3, ["f0dfbd"], edge=DARK)
    return p.finish(DARK)


def truth(t):
    """There it is. It was in there all the time."""
    p = bubble(t, ("ffe27a", "fff3b8"))
    lay(p, cut("things", "tired", "loop", (-52, -60, 34, 6), t), 50, 72)
    for i in range(1):
        p.poly([(104, 14), (116, 14), (113, 42), (107, 42)], RED, edge=DARK)
        p.ellipse(110, 51, 5, 5, RED, edge=DARK)
    return p.finish(DARK)


def flake(p, x, y, r):
    for i in range(3):
        a = i / 3 * math.pi
        p.limb((x - math.cos(a) * r, y - math.sin(a) * r), (x + math.cos(a) * r, y + math.sin(a) * r), 1.4, 1.4, ["4aa8f0"])


def cold(t):
    """Her warm chimney has gone out."""
    p = bubble(t, ("c8e4ff", "e8f6ff"))
    lay(p, COO("idle")[12:, :], 52, 60 + t)
    rect(p, 78, 28, 106, 66, ["8a3a3a", "b85a4a"], edge=DARK)
    for y in (36, 46, 56):
        rect(p, 79, y, 105, y + 1, ["6a2a34"])
    rect(p, 74, 22, 110, 30, ["a85048", "d8786a"], edge=DARK)
    flake(p, 92, 13, 7)
    flake(p, 112, 40 + t, 4)
    return p.finish(DARK)


def mine(t):
    """His truck."""
    p = bubble(t)
    lay(p, HOG(), 38, 64)
    x, y = 92, 52
    rect(p, x - 30, y - 24, x + 14, y, ["8f1c34", "c9283f"], edge=DARK)
    rect(p, x - 30, y - 24, x + 14, y - 21, ["ffe27a"])
    p.poly([(x + 14, y - 28), (x + 24, y - 28), (x + 32, y - 14), (x + 32, y), (x + 14, y)], ["1e3fa8", "2c62e0"], edge=DARK)
    p.poly([(x + 18, y - 24), (x + 23, y - 24), (x + 28, y - 14), (x + 18, y - 14)], ["c8f0ff"], edge=DARK)
    for d in (-20, 22):
        p.ellipse(x + d, y + 2, 6, 6, ["2a2440", "4a4468"], edge=DARK)
        p.ellipse(x + d, y + 2, 2, 2, ["c8d0e8"])
    bowls(p, x - 8, y - 6, 1)
    # a heart, because he loves it
    h = y - 38 - t
    for s in (-1, 1):
        p.ellipse(x - 8 + s * 3, h, 4, 4, ["ff4f6a"])
    p.poly([(x - 15, h + 1), (x - 1, h + 1), (x - 8, h + 9)], ["ff4f6a"])
    return p.finish(DARK)


def hungry(t):
    """Nine years of bowls, and tonight there is none."""
    p = bubble(t)
    lay(p, CHAMP("idle"), 44, 66)
    for i in range(3):
        bowls(p, 78 + i * 18, 62, (5, 7, 4)[i], 0.8)
    x, y = 96, 16 - t
    p.poly([(x - 9, y - 6), (x + 9, y - 6), (x + 5, y + 5), (x - 5, y + 5)], ["d08a1c", "ffc83a", "fff0a0"], edge=DARK, round_x=0.6)
    rect(p, x - 6, y + 7, x + 6, y + 10, ["d08a1c", "ffc83a"], edge=DARK)
    return p.finish(DARK)


SHEETS = {
    "photos": ({f"p{n}": [(photo(n), 1)] for n in range(5)}, (36, 36)),
    "tales": ({n: [(f(t), 14) for t in range(2)] for n, f in (("lie", lie), ("truth", truth), ("cold", cold), ("mine", mine), ("hungry", hungry))}, (36, 90)),
}
