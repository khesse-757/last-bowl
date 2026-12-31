"""On top of Blue Moon, and inside it: ground that never ends, a town far below, and a cathedral with a face in it."""
import math

import numpy as np
from bluekit import BAYER, DARK, GOLD, SKIN, VEIN, crater, cut, noise, quick, shade, vein, whole
from px import Px, rgb

LOOP = 768
WAX = ["3a1a12", "5c2c10", "8a4a16", "b8661c", "d8862a", "f0a83a", "ffcf6a"]


def around(w, h, scale, seed):
    """Noise whose right side fits its left side: the last quarter melts into what comes before the first column."""
    a = noise(w + w // 4, h, scale, seed)
    u = np.clip(np.arange(w) / (w * 0.25), 0, 1)[None, :]
    out = a[:, :w].copy()
    q = w // 4
    out[:, :q] = a[:, w : w + q] * (1 - u[:, :q]) + a[:, :q] * u[:, :q]
    return out


def ground():
    """Ground in strips of 16. Row 12 is where you stand."""
    p = Px(LOOP, 120)
    lumps = around(LOOP, 120, 30, 21) * 0.6 + around(LOOP, 120, 11, 22) * 0.4
    top = 12 + np.round(around(LOOP, 1, 14, 23)[0] * 1.6)
    deep = p.yy - top[None, :]
    body = deep >= 0
    shade(p, body, 0.2 + 0.6 * np.exp(-np.maximum(deep, 0) / 16) + lumps * 0.12, SKIN[:6], 0.3)
    p.n[body] = np.dstack([lumps * 0.5, -np.exp(-np.maximum(deep, 0) / 14), np.full_like(deep, 0.6)])[body]
    r = np.random.default_rng(5)
    for k in range(6):
        vein(p, 60 + k * 118, 40 + r.uniform(0, 20), r.uniform(-0.5, 0.8), 60, 70 + k, 2)
    for k in range(34):
        rx = r.choice([4, 6, 9, 13])
        crater(p, 20 + k * 21.6, r.uniform(28, 92), rx, rx * 0.5)
    p.c[body & (deep < 7)] = rgb(SKIN[5])
    p.c[body & (deep < 3)] = rgb(SKIN[6])
    p.c[body & (deep >= 7) & (deep < 8)] = rgb(SKIN[3])
    for k in range(48):  # crumbs and small pores along the edge
        x = 8 + k * 16 + r.uniform(-4, 4)
        if k % 3 == 0:
            p.ellipse(x, top[int(x) % LOOP], 4 + k % 4, 3, SKIN[4:7])
        else:
            p.dots([(x, top[int(x) % LOOP] + 5), (x + 1, top[int(x) % LOOP] + 5)], SKIN[2])
    above = np.pad(p.a, ((0, 1), (0, 0)))[1:] & ~p.a
    p.c[above] = rgb(DARK)
    p.a |= above
    return cut(p, 16)


def pit_edge():
    """The left side of a hole. The right one is its mirror."""
    p = Px(44, 110)
    r = np.random.default_rng(3)
    pts = [(4, 10), (30, 11)] + [(30 - 3 - k * 1.6 + r.uniform(-3, 3), 18 + k * 10) for k in range(9)] + [(4, 104)]
    p.poly(pts, [WAX[4]], edge=DARK)
    p.poly([(x - 5, y + 3) if x > 6 else (x, y) for x, y in pts], [WAX[3]])
    for k in range(5):
        p.ellipse(14 + (k * 5) % 9, 30 + k * 15, 3, 2.6, [WAX[1]])
    p.poly([(4, 8), (33, 9), (34, 13), (30, 18), (4, 17)], [SKIN[5]], edge=DARK)
    p.poly([(4, 8), (33, 9), (34, 11), (4, 11)], [SKIN[6]])
    return p.finish(DARK)


def turret(mood, t=0):
    """A small one that never saw anybody walk up here. It looks to the left."""
    p = Px(72, 56)
    x, y = 38, 46
    k = {"idle": 0, "warn": 3, "fire": -3}[mood]
    p.ellipse(x, y, 20, 21, SKIN[2:6], edge=DARK, only=p.yy < y)
    p.poly([(x - 23, y - 3), (x + 23, y - 3), (x + 25, y + 3), (x - 25, y + 3)], [SKIN[4], SKIN[5]], edge=DARK)
    p.limb((x - 6, y - 13), (x - 20 - k, y - 13), 8.5, 7, ["26348a", "4a78d2", "79b0f2"], edge=DARK)
    p.ellipse(x - 23 - k, y - 13, 4, 7, ["1d5a9a", "a8ecff"] if mood == "idle" else ["ff2a3c", "ff9a6a", "fff3b8"], edge=DARK)
    p.ellipse(x + 4, y - 18, 5, 4.4, ["fff8c8"], edge=DARK)
    p.dots([(x + 2, y - 18), (x + 3, y - 18), (x + 2, y - 17), (x + 3, y - 17)], "8f1c34")
    if mood != "idle":
        p.limb((x - 3, y - 25), (x + 9, y - 21), 1.4, 1.4, [SKIN[2]], edge=DARK)
    for dx, dy, s in ((12, -8, 3), (-3, -5, 2), (14, -17, 2)):
        p.ellipse(x + dx, y + dy, s, s * 0.8, [SKIN[1]])
    return p.finish(DARK)


def town():
    """Home, from very far up: the harbor, the streets, one bridge, and the old fort in the water."""
    p = Px(900, 130)
    r = np.random.default_rng(8)
    n = noise(900, 130, 40, 9)
    top = 26 + ((p.xx - 450) / 450) ** 2 * 44
    land = p.yy > top
    shade(p, land, 0.3 + (p.yy - top) / 200 + n * 0.1, ["0c1030", "10163e", "161c4c"], 0.4)
    sea = land & (p.xx + n * 26 + (p.yy - 60) * 0.7 > 540)
    shade(p, sea, 0.3 + n * 0.25 + (p.yy - top) / 260, ["0a1a44", "0f2858", "17386e"], 0.4)
    p.c[land & (p.yy - top < 2)] = rgb("3450ae")
    coast = sea & ~np.pad(sea, ((0, 0), (1, 0)))[:, :-1]
    p.c[coast] = rgb("4a78d2")
    for k in range(15):  # streets, all of them lit
        a, x, y = 0.08 + (k % 4) * 0.02, 30 + r.uniform(0, 60), 44 + k * 6
        for s in range(190):
            px, py = x + s * 3 + r.uniform(-0.5, 0.5), y + math.sin(s * 0.05 + k) * 4 + s * a * 0.3
            if 0 <= px < 900 and 0 <= py < 130 and land[int(py), int(px)] and not sea[int(py), int(px)] and r.random() < 0.6:
                p.dots([(px, py)], ("ffc145", "ff9a3c", "fff0a8", "8a4a16")[int(r.integers(4))])
    for k in range(150):
        px, py = r.uniform(0, 540), r.uniform(40, 128)
        if land[int(py), int(px)] and not sea[int(py), int(px)]:
            p.dots([(px, py)], ("5c4a6a", "ff9a3c", "ffc145")[k % 3])
    for k in range(60):  # its lights in the water
        px, py = r.uniform(520, 890), r.uniform(50, 128)
        if sea[int(py), int(px)]:
            p.dots([(px, py), (px + 1, py)], "2f5a9a")
    for s in range(40):  # the bridge
        p.dots([(542 + s * 2.4, 92 - s * 0.5)], "ffd98a" if s % 3 == 0 else "6a5a80")
    p.ellipse(716, 82, 11, 4, ["241a48", "3a2e70"])
    p.poly([(710, 80), (722, 80), (721, 74), (711, 74)], ["6a5a80"])
    p.dots([(716, 72), (716, 71)], "3a2e70")
    for k in range(5):  # clouds are below you
        cx, cy = 90 + k * 180 + r.uniform(-20, 20), 56 + r.uniform(0, 50)
        for q in range(6):
            m = ((p.xx - cx - q * 13 + 32) / 15) ** 2 + ((p.yy - cy - math.sin(q * 2 + k) * 2) / 5) ** 2 <= 1
            half = BAYER[p.yy.astype(int) % 4, p.xx.astype(int) % 4] < 0.55
            p.c[m & land & half] = rgb("2c3c94")
    return whole(p)


def cathedral():
    """Four hundred years of cheese. Pillars, pointed holes, and gold light through every one of them."""
    p = Px(832, 290)
    n = noise(832, 290, 44, 31) * 0.6 + noise(832, 290, 15, 32) * 0.4
    all_ = np.ones((290, 832), bool)
    mid = np.abs(p.xx - 416) / 416
    shade(p, all_, 0.16 + 0.22 * (1 - mid) + n * 0.1 + p.yy / 1500, WAX[:5], 0.35)
    for k in range(7):  # windows, far away
        x = 60 + k * 118
        for dx, s in ((0, 1),):
            w, top, low = 19 * s, 52 + abs(k - 3) * 10, 188
            frame = (np.abs(p.xx - x) < w + 5) & (p.yy < low + 5) & (p.yy > top) | (((p.xx - x) / (w + 5)) ** 2 + ((p.yy - top) / 36) ** 2 <= 1)
            hole = (np.abs(p.xx - x) < w) & (p.yy < low) & (p.yy > top) | (((p.xx - x) / w) ** 2 + ((p.yy - top) / 30) ** 2 <= 1)
            p.c[frame] = rgb(WAX[1])
            shade(p, hole, 0.95 - (p.yy - top + 30) / 260 + n * 0.12, [WAX[2], WAX[3], WAX[4], WAX[5], WAX[6]], 0.5)
            p.c[hole & (np.abs(p.xx - x) < 1.5)] = rgb(WAX[1])
            for b in (top + 20, top + 62, top + 104):
                p.c[hole & (np.abs(p.yy - b) < 1.5)] = rgb(WAX[1])
            for q in range(5):
                p.ellipse(x - 10 + (q * 9) % 21, top + 4 + q * 27, 4 + q % 3, 5 + q % 2, [WAX[2]], only=hole)
    for k in range(8):  # pillars like candles that melted
        x = 1 + k * 118
        for s, c in ((17, WAX[0]), (15, WAX[1]), (9, WAX[2]), (3, WAX[3])):
            m = np.abs(p.xx - x + (15 - s) * 0.4) < s + 3 * np.sin(p.yy * 0.07 + k) + np.maximum(0, 60 - p.yy) ** 1.5 * 0.05
            p.c[m] = rgb(c)
        for q in range(4):
            p.limb((x - 12 + q * 8, 150 + (q * 31) % 50), (x - 12 + q * 8, 178 + (q * 47) % 60), 3, 2.2, [WAX[1], WAX[2]])
    for k in range(27):  # stalactites
        x = k * 31 + 7
        p.poly([(x - 9, 0), (x + 9, 0), (x + 1, 16 + (k * 17) % 34)], [WAX[1], WAX[2]], edge=WAX[0])
    for k in range(9):
        vein(p, 40 + k * 96, 20 + (k * 53) % 180, 1.2 + (k % 3) * 0.4, 70, 200 + k, 2.2)
    return whole(p)


def side():
    """The wall on the left. The right one is its mirror, and it can come closer."""
    p = Px(140, 290)
    n = noise(140, 290, 20, 41)
    edge = 122 + np.round(noise(290, 1, 16, 42)[0] * 7)[:, None]
    m = p.xx < edge
    shade(p, m, 0.75 - (edge - p.xx) / 200 + n * 0.12, WAX[1:6], 0.35)
    p.c[m & (p.xx > edge - 4)] = rgb(WAX[6])
    p.c[m & (p.xx > edge - 1)] = rgb(DARK)
    for k in range(11):
        r = 5 + (k * 5) % 11
        x, y = 20 + (k * 37) % 74, 16 + k * 25
        p.ellipse(x, y, r, r * 0.9, [WAX[1], WAX[2]], edge=WAX[0])
        p.c[(np.hypot(p.xx - x, p.yy - y - 1) < r + 1.6) & (np.hypot(p.xx - x, p.yy - y) > r) & (p.yy > y)] = rgb(WAX[5])
    return whole(p)


def floor():
    """The floor in strips of 32. Row 6 is where you stand."""
    p = Px(384, 80)
    n = around(384, 80, 16, 51)
    top = 6 + np.round(around(384, 1, 24, 52)[0] * 1.4)
    deep = p.yy - top[None, :]
    m = deep >= 0
    shade(p, m, 0.7 - deep / 110 + n * 0.12, WAX[1:6], 0.35)
    for k in range(17):
        r = 4 + (k * 5) % 7
        p.ellipse(14 + k * 22, 28 + (k * 19) % 40, r, r * 0.6, [WAX[1], WAX[2]], edge=WAX[0])
    p.c[m & (deep < 4)] = rgb(WAX[6])
    p.c[m & (deep >= 4) & (deep < 5)] = rgb(WAX[3])
    p.c[m & (deep < 1)] = rgb(DARK)
    return cut(p, 32)


def pool(t):
    """Where the floor melted."""
    p = Px(140, 44)
    p.ellipse(70, 14, 62, 9, ["8a2a10"], edge=DARK)
    p.ellipse(70, 15, 58, 7.4, ["ff7a2f", "ffb03a"])
    for k in range(6):
        a = t * 1.05 + k * 2.1
        p.ellipse(24 + k * 18, 14 + math.sin(k * 3) * 3, 2.5 + 2.4 * abs(math.sin(a)), 1.6 + 1.6 * abs(math.sin(a)), ["ffe27a", "fff6c0"], edge="e5552c")
    for k in range(3):
        h = 6 * abs(math.sin(t * 0.8 + k * 2))
        p.limb((36 + k * 32, 12), (36 + k * 32, 10 - h), 1.6, 1, ["ffb03a", "ffe27a"], edge="e5552c")
    return p.finish(DARK)


def face(mouth, t=0):
    """As tall as the room. The eyes are drawn on top, and the bowl hangs where its nose would be."""
    p = Px(330, 270)
    x, y = 165, 128
    n = noise(330, 270, 26, 61) * 0.7 + noise(330, 270, 9, 62) * 0.3
    dx, dy = (p.xx - x) / 148, (p.yy - y) / 122
    wob = np.sin(np.arctan2(dy, dx) * 7) * 0.035 + np.sin(np.arctan2(dy, dx) * 13 + 1) * 0.02
    r2 = np.sqrt(np.abs(dx) ** 2.5 + np.abs(dy) ** 2.5) + wob
    m = r2 <= 1
    shade(p, m, 0.62 - r2 * 0.36 + dy * 0.16 + n * 0.1, SKIN[:6], 0.3)
    p.n[m] = np.dstack([dx, dy, np.full_like(dx, 0.7)])[m]
    p.c[m & (r2 > 0.93)] = rgb(SKIN[1])
    p.c[m & (r2 > 0.975)] = rgb(WAX[1])
    for k in range(5):
        vein(p, x + (-120, 118, -60, 66, 0)[k], y + (20, 34, -96, -100, -112)[k], (0.9, 2.2, 1.9, 1.2, 1.5)[k], 60, 90 + k, 2.2)
    for cx, cy, r in ((-112, -20, 9), (118, -34, 7), (-96, 62, 11), (102, 70, 9), (-30, -100, 8), (36, -104, 6), (-126, 24, 5), (0, -84, 5)):
        crater(p, x + cx, y + cy, r, r * 0.8)
    for s in (-1, 1):  # cheeks and brow
        p.ellipse(x + s * 88, y + 40, 24, 17, SKIN[2:6])
        p.limb((x + s * 30, y - 74 + (12 if mouth in ("mad", "bite") else 0)), (x + s * 112, y - 82 - (8 if mouth in ("mad", "bite") else -14 if mouth in ("sad", "wail") else 0)), 10, 7, SKIN[2:6], edge=SKIN[1])
    my = y + 62
    wide, open_, bend = {"calm": (44, 7, 5), "talk": (42, 15 + t * 9, 2), "mad": (56, 22, -4), "bite": (56, 9, -4), "sad": (36, 6, -13), "wail": (50, 34 + t * 5, -12)}[mouth]
    c = my + bend * ((p.xx - x) / wide) ** 2 * -1 + bend
    inside = (((p.xx - x) / wide) ** 2 + ((p.yy - c) / open_) ** 2) <= 1
    lip = (((p.xx - x) / (wide + 7)) ** 2 + ((p.yy - c) / (open_ + 6)) ** 2) <= 1
    shade(p, lip, 0.62 + (p.yy - my) / 80, SKIN[2:6], 0.3)
    p.c[inside] = rgb("2a0c2e")
    if open_ > 12:
        gum = inside & (((p.xx - x) / (wide - 10)) ** 2 + ((p.yy - c - open_ * 0.7) / (open_ * 0.6)) ** 2 <= 1)
        shade(p, gum, 0.5 + (p.yy - my) / 70, ["8f1c4a", "e5586f", "ff8a9a"], 0.3)
    if open_ > 8 or mouth == "bite":
        for k in range(8):
            tx = x - wide + (k + 0.5) * wide / 4
            tooth = inside & (np.abs(p.xx - tx) < wide / 8 - 1) & (p.yy < c - open_ * 0.35 + (5 if k % 2 else 3))
            p.c[tooth] = rgb("fff7e2")
    if mouth in ("sad", "wail"):  # it does not want you to see that
        for s in (-1, 1):
            for k in range(4):
                yy = y - 22 + (k * 23 + t * 11) % 92
                p.ellipse(x + s * 74 + s * k, yy, 4.5, 7, ["79b0f2", "b4dcff", "ffffff"], edge=SKIN[2])
    return p.finish(DARK)


def clamp(mood):
    """An iron jaw that holds one string. It opens its eye when it is its turn."""
    p = Px(64, 64)
    x, y = 32, 34
    a = {"shut": 0, "open": 1, "hot": 2, "hurt": 3}[mood]
    body = [["2a2440", "3a3358", "4c4468"], ["6a3a12", "d8862a", "ffcf6a"], ["8f1c34", "ff5f3a", "ffcf6a"], ["c0b8dc", "ffffff"]][a]
    p.limb((x, y - 24), (x, y - 14), 3, 3, ["8a4a16", "ffcf6a"], edge=DARK)
    p.poly([(x - 18, y - 13), (x + 18, y - 13), (x + 21, y + 1), (x + 15, y + 17), (x - 15, y + 17), (x - 21, y + 1)], body, round_x=0.75, edge=DARK)
    for s in (-1, 1):
        p.poly([(x + s * 21, y - 9), (x + s * 27, y - 3), (x + s * 27, y + 9), (x + s * 19, y + 13)], body, edge=DARK)
        p.ellipse(x + s * 13, y - 8, 2, 2, [body[-1]], edge=DARK)
    if a in (1, 2):
        p.ellipse(x, y + 2, 9, 7.5, ["fff8c8", "ffffff"], edge=DARK)
        p.ellipse(x, y + 2, 3.6, 5, ["e5384f"], edge=DARK)
        p.dots([(x - 2, y), (x - 1, y)], "ffffff")
    else:
        p.limb((x - 8, y + 2), (x + 8, y + 2), 1.4, 1.4, [DARK])
    return p.finish(DARK)


def board(wide, kind):
    p = Px(140, 60)
    x, y = 70 - wide // 2, 12
    if kind == "tongue":
        p.poly([(x, y + 1), (x + wide, y + 1), (x + wide - 6, y + 13), (x + wide - 20, y + 19), (x + 20, y + 19), (x + 6, y + 13)], ["8f1c4a", "c2405a", "e5586f"], edge=DARK)
        p.poly([(x + 3, y), (x + wide - 3, y), (x + wide - 5, y + 5), (x + 5, y + 5)], ["ff8a9a"], edge=DARK)
        p.limb((x + 14, y + 9), (x + wide - 14, y + 9), 0.8, 0.8, ["8f1c4a"])
        for k in range(8):
            p.dots([(x + 9 + k * 9, y + 2)], "ffd0d8")
        return p.finish(DARK)
    if kind == "bar":  # what the Champ carries: a piece of ceiling
        p.poly([(x - 2, y + 7), (x + wide + 2, y + 7), (x + wide - 9, y + 20), (x + 9, y + 20)], WAX[2:5], edge=DARK)
    p.poly([(x, y), (x + wide, y), (x + wide - 4, y + 11), (x + 4, y + 11)], [WAX[4], WAX[5]], edge=DARK)
    p.poly([(x, y), (x + wide, y), (x + wide, y + 3), (x, y + 3)], [WAX[6]])
    for k in range(wide // 17):
        p.ellipse(x + 11 + k * 17, y + 7, 3, 1.8, [WAX[2]])
    for k in range(4):
        d = 14 + (k * 23) % 17
        p.limb((x + 12 + k * (wide - 24) / 3, y + 10), (x + 12 + k * (wide - 24) / 3, y + d), 2.4, 1.6, [WAX[4], WAX[5]], edge=WAX[1])
    return p.finish(DARK)


def bead(on):
    """Strings are made of these."""
    p = Px(12, 12)
    p.ellipse(6, 6, 3.6, 3.2, [GOLD[1], GOLD[2], GOLD[3]] if on else [WAX[2], WAX[3], WAX[4]])
    return p.finish("8a4a16" if on else WAX[0])


def shaft():
    """A column of gold that falls on the bowl, wide at the bottom, in three steps."""
    p = Px(120, 150)
    d = np.abs(p.xx + 0.5 - 60) / (24 + p.yy * 0.16)
    grid = BAYER[p.yy.astype(int) % 4, p.xx.astype(int) % 4]
    ends = np.clip((150 - p.yy) / 40, 0, 1)
    p.c[:] = rgb("e8982a")
    p.c[d < 0.74] = rgb("ffc145")
    p.c[d < 0.4] = rgb("ffe27a")
    p.a = (d < 1) & (grid < ends) & ((d < 0.86) | (grid < 0.5))
    return whole(p)[0]


def hollow(kind):
    """What you see where there is no ground: melted cheese, or the inside of an eye."""
    p = Px(16, 120)
    d = p.yy - 12
    m = d >= 0
    tones = {"hole": ["0a0618", "0a0618", "2a1020", "5c2c10", "b8661c", "ffb03a"], "white": ["ffe98a", "fff8c8"], "red": ["ffe98a", "e5384f", "c2283f"], "dark": ["ffe98a", "e5384f", "8f1c34", "120b2b", "120b2b"]}[kind]
    shade(p, m, d / (70 if kind == "hole" else 46), tones, 0.4)
    p.a = m
    return whole(p)


def rubble(t):
    """The hole the Hog came through."""
    p = Px(96, 120)
    r = np.random.default_rng(4)
    pts = [(48 + math.cos(k / 15 * math.tau) * (32 + (k % 2) * 9 + r.uniform(-2, 2)), 66 + math.sin(k / 15 * math.tau) * (40 + (k % 2) * 9)) for k in range(15)]
    p.poly(pts, [WAX[6]], edge=DARK)
    p.poly([(48 + (a - 48) * 0.85, 66 + (b - 66) * 0.87) for a, b in pts], ["0c0a26"], edge=DARK)
    for k in range(9):
        p.dots([(48 + r.uniform(-18, 18), 62 + r.uniform(-26, 26))], ("ffffff", "d6cbff", "8f7fd0")[(k + t) % 3])
    return p.finish(DARK)


SHEETS = quick({
    "moonground": ({"strip": ground()}, (0, 12)),
    "pitedge": ({"loop": [(pit_edge(), 1)]}, (32, 10)),
    "turret": ({"idle": [(turret("idle"), 9)], "warn": [(turret("warn"), 5), (turret("idle"), 5)], "fire": [(turret("fire"), 3)]}, (38, 48)),
    "farhome": ({"loop": [town()]}, (450, 26)),
    "cathedral": ({"loop": [cathedral()]}, (416, 10)),
    "cheeseside": ({"loop": [side()]}, (122, 10)),
    "cheesefloor": ({"strip": floor()}, (0, 6)),
    "hotpool": ({"loop": [(pool(t), 7) for t in range(6)]}, (70, 12)),
    "wallface": ({m: [(face(m, t), 8) for t in range(2 if m in ("talk", "wail", "sad") else 1)] for m in ("calm", "talk", "mad", "bite", "sad", "wail")}, (165, 128)),
    "clamp": ({m: [(clamp(m), 6)] for m in ("shut", "open", "hot", "hurt")}, (32, 54)),
    "cheeseboard": ({"ledge": [(board(116, "ledge"), 1)], "small": [(board(92, "ledge"), 1)], "tongue": [(board(84, "tongue"), 1)], "bar": [(board(116, "bar"), 1)]}, (70, 12)),
    "cheesebead": ({"on": [(bead(1), 1)], "off": [(bead(0), 1)]}, (6, 6)),
    "goldlight": ({"loop": [(shaft(), 1)]}, (60, 0)),
    "hollow": ({k: [hollow(k)] for k in ("hole", "white", "red", "dark")}, (0, 12)),
    "hoghole": ({"loop": [(rubble(t), 9) for t in range(3)]}, (48, 112)),
})
