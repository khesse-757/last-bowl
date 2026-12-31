"""Pictures instead of words: photos of the regulars on the wall, and what somebody thinks, in a bubble. Heads are cut from the finished sheets."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from hired import pictures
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


def bowls(p, x, y, n, k=1.0):
    for i in range(n):
        q = y - i * 5 * k
        p.poly([(x - 9 * k, q - 7 * k), (x + 9 * k, q - 7 * k), (x + 5 * k, q), (x - 5 * k, q)], RED, (0, -0.3, 0.9), edge=DARK, round_x=0.6)


# ---- photos on the wall
def photo(n):
    p = Px(72, 72)
    w, h = (28, 25) if n == 3 else (22, 22)
    cx, cy = 36, 36
    p.limb((cx, cy - h - 7), (cx - 9, cy - h), 0.8, 0.8, ["2a1326"])
    p.limb((cx, cy - h - 7), (cx + 9, cy - h), 0.8, 0.8, ["2a1326"])
    rect(p, cx - w, cy - h, cx + w, cy + h, ["7a3e1c", "c98a3c", "ffd070"], edge=DARK)
    back = ("8fb8e8", "ff9a5a", "7ae0c8", "ffcf7a", "3a2f58")[n]
    q = Px(72, 72)
    rect(q, 0, 0, 72, 72, [back])
    if n == 0:  # asleep against the chimney of the shop
        rect(q, 10, 50, 72, 72, ["8a3a3a", "b85a4a"], edge=DARK)
        lay(q, COO("idle"), 34, 62)
    elif n == 1:  # him and his truck
        rect(q, 0, 44, 72, 62, ["c9283f"], edge=DARK)
        rect(q, 0, 44, 72, 47, ["ffe27a"])
        lay(q, HOG(), 38, 60)
    elif n == 2:  # nine years in a row
        lay(q, CHAMP(), 31, 58)
        bowls(q, 50, 58, 7, 0.8)
    elif n == 3:
        jarl, spider, ink, coach = heads()
        for a, x, y in ((spider, 26, 41), (ink, 47, 41), (jarl, 20, 60), (coach, 53, 59)):
            lay(q, a, x, y)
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


def truth(t):
    """There it is. It was in there all the time."""
    p = bubble(t, ("ffe27a", "fff3b8"))
    lay(p, cut("things", "tired", "loop", (-52, -60, 34, 6), t), 50, 72)
    for i in range(1):
        p.poly([(104, 14), (116, 14), (113, 42), (107, 42)], RED, edge=DARK)
        p.ellipse(110, 51, 5, 5, RED, edge=DARK)
    return p.finish(DARK)


SHEETS = {
    "photos": ({f"p{n}": [(photo(n), 1)] for n in range(5)}, (36, 36)),
    "tales": ({n: [(f(t), 14) for t in range(2)] for n, f in pictures(bubble, lay, COO, HOG, CHAMP, truth).items()}, (36, 90)),
}
