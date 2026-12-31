"""Blue Moon over the street: the rind that is the sky, its eye, its guns, and everything that comes out of them."""
import math

import numpy as np
from bluekit import DARK, GOLD, SKIN, VEIN, crater, cracks, cut, eyeball, noise, quick, shade, vein
from px import Px, rgb

LEFT, WIDE, HIGH, LINE = -36, 832, 306, 194
GUNS = (104, 286, 474, 656)


def rind_at(x):
    return 104 - 46 * ((x - 380) / 460) ** 2


def rind(top=False):
    """`top` is its upper edge, for when it comes up behind the roofs. Drawn as if it did not hang low. `LINE` is where the top of the screen is."""
    p = Px(WIDE, HIGH)
    x = p.xx + LEFT
    lumps = noise(WIDE, HIGH, 34, 3) * 0.6 + noise(WIDE, HIGH, 12, 4) * 0.4
    crust = noise(WIDE, HIGH, 9, 5)[0] * 2.4 + noise(WIDE, HIGH, 26, 6)[0] * 2.6
    edge = LINE + rind_at(x) + np.round(crust)[None, :]
    up = edge - p.yy
    body = up >= 0
    # bright powder on the lip, then falling off into the dark overhead
    v = 0.16 + 0.62 * np.exp(-np.maximum(up, 0) / 30) + lumps * 0.13
    shade(p, body, v, SKIN[:6], 0.3)
    p.n[body] = np.dstack([lumps * 0.5, np.exp(-np.maximum(up, 0) / 40) * 0.7, np.full_like(up, 0.75)])[body]
    r = np.random.default_rng(11)
    for k in range(9):
        vein(p, 30 + k * 96 + r.uniform(-20, 20), LINE - 60 + r.uniform(0, 90), r.uniform(0.2, 2.8), 120, 40 + k)
    spots = [(g, 60) for g in GUNS] + [(380, 60)]
    done = 0
    while done < 54:
        cx, cy = r.uniform(LEFT, LEFT + WIDE), r.uniform(-170, 92)
        if any(abs(cx - a) < 56 and abs(cy - b) < 62 for a, b in spots) or cy > rind_at(cx) - 12:
            continue
        rx = r.choice([4, 5, 7, 10, 15, 22], p=[0.24, 0.24, 0.2, 0.16, 0.1, 0.06])
        spots.append((cx, cy)) if rx > 9 else None
        crater(p, cx - LEFT, cy + LINE, rx, rx * 0.74)
        done += 1
    # the skin of an old cheese: a pale hard edge, a line under it, and crumbs that hang on
    p.c[body & (up < 9)] = rgb(SKIN[5])
    p.c[body & (up < 5)] = rgb(SKIN[6])
    p.c[body & (up >= 9) & (up < 11)] = rgb(SKIN[3])
    p.c[body & (up < 1.5)] = rgb(SKIN[4])
    for k in range(0 if top else 64):
        cx = k * 13 + r.uniform(-4, 4)
        y = LINE + rind_at(cx + LEFT)
        deep = r.choice([3, 5, 8, 12], p=[0.4, 0.3, 0.2, 0.1])
        p.limb((cx, y - 3), (cx + r.uniform(-1, 1), y + deep), 3.4, 1.2, [SKIN[3], SKIN[5]])
        if r.random() < 0.4:
            p.dots([(cx + 5, y - 7), (cx + 6, y - 7), (cx + 5, y - 6)], VEIN[1])
    below = np.pad(p.a, ((1, 0), (0, 0)))[:-1] & ~p.a
    p.c[below] = rgb(DARK)
    p.a |= below
    if top:
        p.c, p.a, p.n = p.c[::-1].copy(), p.a[::-1].copy(), p.n[::-1].copy()
    return cut(p, 32)


def gun(t, mood="idle", worn=0):
    """A crater that pushes a lens out when it means it."""
    p = Px(92, 92)
    x, y = 46, 46
    out = {"idle": 0, "warn": 5 + t % 2, "fire": 9 - t % 2 * 3, "hurt": -3}[mood]
    p.ellipse(x, y, 34, 32, [SKIN[2], SKIN[4], SKIN[5]])
    for k in range(11):
        a = k / 11 * math.tau + 0.2
        p.ellipse(x + math.cos(a) * 31, y + math.sin(a) * 29, 7, 6, [SKIN[2], SKIN[4], SKIN[5], SKIN[6]] if math.sin(a) > -0.3 else SKIN[1:4])
    p.ellipse(x, y, 26, 24, [DARK, SKIN[0]], edge=DARK)
    glow = {"idle": ["1d5a9a", "3fa0e8", "a8ecff", "ffffff"], "warn": ["8f1c34", "ff2a3c", "ff9a6a", "fff3b8"], "fire": ["ff2a3c", "ff9a6a", "fff3b8", "ffffff"], "hurt": ["3a3a78", "5a5ab0", "8f8fe0", "d6cbff"]}[mood]
    # the barrel, two rings of iron cheese
    p.ellipse(x, y + 2 + out * 0.4, 21, 19, ["26348a", "4a78d2", "79b0f2"], edge=DARK)
    p.ellipse(x, y + 3 + out * 0.8, 16.5, 15, ["1b2468", "3450ae", "4a78d2"], edge=DARK)
    ry = 11 + max(0, out) * 0.3 if mood != "hurt" else 4
    p.ellipse(x, y + 4 + out, 12.5 + max(0, out) * 0.2, ry, glow[:3], edge=DARK)
    if mood != "hurt":
        lx = (0, 1, 0, -1)[t % 4] if mood == "idle" else 0
        p.ellipse(x + lx, y + 5 + out, 5.5, 5.5, glow[2:], edge=glow[0])
        p.dots([(x - 6, y - 1 + out), (x - 5, y - 1 + out), (x - 6, y + out)], "ffffff")
    else:
        p.limb((x - 9, y + 2), (x, y - 1), 1.3, 1.3, [DARK])
        p.limb((x + 9, y + 2), (x, y - 1), 1.3, 1.3, [DARK])
    if worn:
        cracks(p, x, y, 3 + worn * 2, 16 + worn * 8, 60 + worn, GOLD[2])
    return p.finish(DARK)


def torn(t):
    """What is left of a gun: a hole, and in the hole it is warm."""
    p = Px(120, 136)
    x, y = 60, 52
    r = np.random.default_rng(9)
    pts = [(x + math.cos(k / 17 * math.tau) * (36 + (k % 2) * 9 + r.uniform(-3, 3)), y + math.sin(k / 17 * math.tau) * (30 + (k % 2) * 8)) for k in range(17)]
    p.poly(pts, [SKIN[5]], edge=DARK)
    p.poly([(x + (a - x) * 0.86, y + (b - y) * 0.86) for a, b in pts], ["5c2c10"], edge=DARK)
    p.poly([(x + (a - x) * 0.72, y + 3 + (b - y) * 0.7) for a, b in pts], ["a85a1c"])
    p.poly([(x + (a - x) * 0.52, y + 6 + (b - y) * 0.52) for a, b in pts], [GOLD[1]])
    p.ellipse(x, y + 8, 14, 10, [GOLD[2]])
    for dx, dy, s in ((-14, -4, 4), (12, 2, 5), (3, -12, 3), (-4, 13, 3)):
        p.ellipse(x + dx, y + dy, s, s * 0.8, ["5c2c10"])
    for k, (dx, long_) in enumerate(((-20, 26), (-6, 46), (9, 32), (22, 18))):
        n = long_ + math.sin(t * 1.57 + k * 1.7) * 4
        p.limb((x + dx, y + 20), (x + dx, y + 24 + n), 3.6, 2, [GOLD[1], GOLD[2]], edge="8a4a16")
        p.ellipse(x + dx, y + 25 + n, 3.4, 4, [GOLD[1], GOLD[2], GOLD[3]], edge="8a4a16")
    return p.finish(DARK)


def cave(crew, open_):
    """The one crater that is deep enough to stand in. It opens over the bright spot before the sky comes down."""
    p = Px(280, 170)
    x, y, wide = 140, 150, (128 + crew * 26) / 2 + 10
    high = 122 * open_ + 4
    dx, up = (p.xx + 0.5 - x) / wide, (y - p.yy) / high
    r = np.abs(dx) ** 2.6 + np.clip(up, 0, 9) ** 2.2
    k = 9 / wide
    rim = (np.abs(dx) / (1 + k)) ** 2.6 + (np.clip(up, 0, 9) / (1 + 10 / high)) ** 2.2 <= 1
    floor = p.yy < y
    shade(p, rim & floor, 0.5 + noise(280, 170, 9, 77) * 0.24 - dx * 0.2, SKIN[2:7], 0.25)
    m = (r <= 1) & floor
    lumps = noise(280, 170, 15, 78)
    shade(p, m, 0.96 - r * 0.72 + lumps * 0.08, ["3a1a12", "5c2c10", "8a4a16", "b8661c", "d8862a", "f0a83a"], 0.3)
    p.c[m & (r > 0.93)] = rgb(DARK)
    for q in range(8):
        a = 0.35 + q * 0.35
        s = 3 + q % 3 * 2
        p.ellipse(x + math.cos(a) * wide * 0.72, y - math.sin(a) * high * 0.72, s, s * 0.8, ["3a1a12", "8a4a16"], only=m.copy())
    return p.finish(DARK)


def looking(dx):
    """The eye with its pupil in it, for the page about it."""
    c, n = (a.copy() for a in eye(1))
    q, _ = pupil(0)
    y0, x0 = 52 - q.shape[0] // 2, 66 + dx - q.shape[1] // 2
    m = q[..., 3] > 0
    c[y0 : y0 + q.shape[0], x0 : x0 + q.shape[1]][m] = q[m]
    return c, n


def eye(open_, mood="calm"):
    """The crater in the middle. It has lids of its own rind, and no pupil: that one moves by itself."""
    p = Px(132, 104)
    x, y = 66, 52
    p.ellipse(x, y, 54, 39, [SKIN[2], SKIN[3], SKIN[5]])
    for k in range(15):
        a = k / 15 * math.tau
        p.ellipse(x + math.cos(a) * 50, y + math.sin(a) * 35, 8, 6, [SKIN[2], SKIN[4], SKIN[5], SKIN[6]] if math.sin(a) > -0.2 else SKIN[1:4])
    p.ellipse(x, y, 43, 29, [DARK], edge=DARK)
    if open_ > 0.08:
        eyeball(p, x, y, 40, 27)
        r = np.random.default_rng(2)
        for k in range(9):
            a = k / 9 * math.tau + 0.2
            q = (x + math.cos(a) * 38, y + math.sin(a) * 25)
            for s in range(3):
                to = (q[0] - math.cos(a) * 4 + r.uniform(-2, 2), q[1] - math.sin(a) * 3 + r.uniform(-1.5, 1.5))
                p.limb(q, to, 0.7, 0.5, ["ff9a8a"], only=p.a.copy())
                q = to
    inside = ((p.xx + 0.5 - x) / 43) ** 2 + ((p.yy + 0.5 - y) / 29) ** 2 <= 1
    top = y - 29 + 30 * (1 - open_)
    low = y + 29 - 27 * (1 - open_)
    slant = {"calm": 0, "mad": 0.26, "sad": -0.26}[mood]
    dx = np.abs(p.xx - x) - 20
    bend = ((p.xx - x) / 43) ** 2 * 7
    lid = p.yy < top + bend - dx * slant + (6 if mood != "calm" else 0)
    shade(p, inside & lid, 0.3 + (p.yy - y + 29) / 90, SKIN[1:5], 0.3)
    under = p.yy > low - bend
    shade(p, inside & under, 0.55 - (p.yy - y) / 90, SKIN[1:5], 0.3)
    line = np.pad(lid, ((1, 0), (0, 0)))[:-1] & ~lid | np.pad(under, ((0, 1), (0, 0)))[1:] & ~under
    thick = line | np.pad(line, ((1, 0), (0, 0)))[:-1]
    p.c[inside & thick] = rgb(DARK)
    return p.finish(DARK)


def pupil(t, wide=1.0):
    p = Px(44, 44)
    p.ellipse(22, 22, 15, 16, ["8f1c34", "e5384f", "ff7a5a"], edge=DARK)
    p.ellipse(22, 22, 7.5 * wide, 11, [DARK])
    p.ellipse(17, 15, 3.6, 3.2, ["ffffff"])
    p.dots([(28, 29), (29, 29), (28, 28)], "ffd0c0")
    return p.finish(DARK)


IRON = ["2a2440", "4c4468", "7a7298", "c0b8dc"]
HOT = ["8f2a1c", "e5552c", "ffb03a", "fff3b8"]
BRASS = ["6a3a12", "b8782a", "f0b83a", "fff0a8"]


def wok(pose, t=0):
    """The oldest trick of the shop: iron does not mind."""
    p = Px(84, 84)
    x, y = 42, 76
    # a little stove on a box
    p.poly([(x - 13, y - 15), (x + 13, y - 15), (x + 15, y), (x - 15, y)], ["5a3a2a", "8a5a3a", "b8804a"], edge=DARK)
    for k in (-8, 2):
        p.poly([(x + k, y - 11), (x + k + 6, y - 11), (x + k + 6, y - 4), (x + k, y - 4)], ["ffb03a" if (t + k) % 2 else "ff7a2f"], edge=DARK)
    if pose in ("down", "glow"):
        iron = HOT if pose == "glow" else IRON
        p.limb((x + 18, y - 20), (x + 33, y - 25), 2, 2.4, ["6a4630", "a8663a", "e0a060"], edge=DARK)
        p.poly([(x - 24, y - 24), (x + 24, y - 24), (x + 14, y - 14), (x - 14, y - 14)], iron, round_x=0.8, edge=DARK)
        p.ellipse(x, y - 24, 24, 4.5, [iron[0], iron[1 + t % 2]], edge=DARK)
        p.dots([(x - 18 + k, y - 20) for k in range(8)], iron[3])
    elif pose == "flip":
        q = (0.35, 0.7)[t % 2]
        p.limb((x + 2, y - 14), (x - 4, y - 24), 2.2, 2.4, ["6a4630", "a8663a"], edge=DARK)
        p.ellipse(x, y - 27, 24, 24 * q, IRON, edge=DARK)
    else:
        ramp = HOT if pose == "hot" else IRON
        p.limb((x, y - 12), (x, y - 26), 2.4, 2.4, ["6a4630", "a8663a", "e0a060"], edge=DARK)
        # a pan seen from below: flat rings, a rim, and its handle up in the air
        p.limb((x + 15, y - 54), (x + 25, y - 66), 2.4, 3, ["6a4630", "a8663a", "e0a060"], edge=DARK)
        for r, c in ((25, ramp[3]), (23, ramp[1]), (19, ramp[2]), (17.5, ramp[1]), (12, ramp[2]), (10.5, ramp[1])):
            p.ellipse(x, y - 34, r, r, [c], edge=DARK if r == 25 else None)
        p.poly([(x - 17, y - 42), (x - 9, y - 50), (x - 5, y - 47), (x - 15, y - 37)], [ramp[3]])
        # a bowl scratched into the bottom, a long time ago
        p.poly([(x - 8, y - 33), (x + 8, y - 33), (x + 4, y - 25), (x - 4, y - 25)], [ramp[3]])
    return p.finish(DARK)


def bell(pose, t=0):
    p = Px(84, 84)
    x, y = 42, 76
    for s in (-1, 1):
        p.limb((x + s * 21, y), (x + s * 21, y - 52), 2.4, 2.4, ["5a3a2a", "8a5a3a", "c08850"], edge=DARK)
    p.limb((x - 25, y - 54), (x + 25, y - 54), 2.8, 2.8, ["5a3a2a", "8a5a3a", "c08850"], edge=DARK)
    ramp = HOT if pose in ("hot", "glow") else BRASS
    if pose in ("down", "glow"):  # it lies in its frame, mouth down
        p.poly([(x - 15, y - 2), (x + 15, y - 2), (x + 11, y - 24), (x + 5, y - 31), (x - 5, y - 31), (x - 11, y - 24)], ramp, round_x=0.9, edge=DARK)
        p.poly([(x - 18, y - 6), (x + 18, y - 6), (x + 18, y - 1), (x - 18, y - 1)], ramp, round_x=0.9, edge=DARK)
        p.limb((x, y - 32), (x, y - 50), 0.9, 0.9, ["d6cbff"])
    else:
        wide = {"flip": (15, 21)[t % 2]}.get(pose, 24)
        p.ellipse(x, y - 30, wide, 24, ramp, edge=DARK)
        p.ellipse(x, y - 30, wide * 0.78, 19, ramp[:3], edge=ramp[3])
        p.ellipse(x - wide * 0.28, y - 38, 4.5, 4, [ramp[3]])
        p.ellipse(x, y - 28, 4.5, 4.5, [ramp[0], ramp[1]], edge=DARK)
    return p.finish(DARK)


def curd(t):
    p = Px(40, 40)
    a = t * math.tau / 8
    p.ellipse(20, 20, 12.5, 12, SKIN[3:7], edge=DARK)
    for k, (d, s) in enumerate(((7, 4), (8, 2.6), (6, 3), (9, 2))):
        b = a + k * 1.7
        p.ellipse(20 + math.cos(b) * d, 20 + math.sin(b) * d, s, s * 0.8, VEIN[:2] if k % 2 else SKIN[1:3], only=p.a.copy())
    p.ellipse(15, 14, 3, 2.2, ["ffffff"])
    return p.finish(DARK)


def pod(t):
    """Somebody rolled up three friends in one sock."""
    p = Px(48, 48)
    a = math.sin(t * math.tau / 6) * 0.16
    x, y = 24, 26
    p.ellipse(x, y, 14, 14.5 + (t % 2) * 0.6, ["8a90b8", "d6dcf4", "ffffff"], edge=DARK)
    for k, c in ((-6, "e5384f"), (1, "4a78d2"), (8, "e5384f")):
        m = np.abs(p.yy - (y + k + (p.xx - x) * a)) < 1.8
        p.c[m & p.a & (np.hypot(p.xx - x, p.yy - y) < 13)] = rgb(c)
    p.ellipse(x, 11, 6, 4, ["d6dcf4", "ffffff"], edge=DARK)
    p.limb((x - 6, 8), (x + 6, 8), 2, 2, ["e5384f"], edge=DARK)
    for s in (-1, 1):  # somebody is awake in there
        p.ellipse(x + s * 5, y + 4, 2.4, 2.8, ["fff8a8"], edge=DARK)
        p.dots([(x + s * 5, y + 4)], DARK)
    return p.finish(DARK)


def fog(t, size=0):
    """Mold with an appetite. The middle one has a face, the small ones only follow."""
    p = Px(72, 64)
    x, y = 36, 42
    tones = ["2a5a8a", "4a96b4", "8fdccc", "d8fff0"]
    r = (17, 12)[size]
    b = math.sin(t * math.tau / 6)
    for k in range(6):
        a = k / 6 * math.tau + t * 0.17
        p.ellipse(x + math.cos(a) * r * 0.72, y + 3 + math.sin(a) * r * 0.36 + b, r * 0.52, r * 0.5, tones[:3])
    p.ellipse(x, y - 1 + b, r * 0.92, r * 0.8, tones)
    for k in range(5):
        a = k * 2.4 + t * 0.5
        p.dots([(x + math.cos(a) * r * 1.35, y - 6 - ((t * 3 + k * 7) % 20))], tones[3])
    if not size:
        chew = (2, 5, 7, 5, 2, 1)[t % 6]
        for s in (-1, 1):
            p.ellipse(x + s * 6, y - 5 + b, 2.6, 3, ["fff8a8"], edge=DARK)
            p.dots([(x + s * 6, y - 4 + b)], DARK)
        p.ellipse(x, y + 5 + b, 6, chew, ["1c2c5c"], edge=DARK)
        if chew > 3:
            p.dots([(x - 4 + k * 4, y + 6 + b - chew) for k in range(3)], "ffffff")
    return p.finish("1c4c78")


def slab(wide, high):
    """A piece of rind on the street. Its top is flat, its inside is cheese."""
    p = Px(156, 72)
    x, y = 78 - wide // 2, 10
    r = np.random.default_rng(wide)
    low = [(x + wide - 4 - k * (wide - 8) / 9, y + high * (0.7 + 0.3 * r.random()) * (1 if 1 < k < 8 else 0.62)) for k in range(10)]
    p.poly([(x, y + 2), (x + wide, y + 2), *low], [GOLD[1], GOLD[1], GOLD[2]], edge=DARK)
    for k in range(wide // 14):
        p.ellipse(x + 10 + k * 14, y + 14 + (k * 7) % max(4, high - 22), 3 + k % 3, 2.4 + k % 2, ["8a4a16", "a85a1c"], only=p.a.copy())
    p.poly([(x - 2, y), (x + wide + 2, y), (x + wide - 1, y + 9), (x + 2, y + 9)], [SKIN[4]], edge=DARK)
    p.poly([(x, y), (x + wide, y), (x + wide, y + 3), (x, y + 3)], [SKIN[6]])
    for k in range(wide // 20):
        p.ellipse(x + 13 + k * 20, y + 6, 4, 1.6, [SKIN[2]])
    return p.finish(DARK)


def pothole(t):
    """There was a street here. Warm light comes up out of the cellar."""
    p = Px(120, 64)
    x, y = 60, 14
    p.poly([(x - 37, y), (x + 37, y), (x + 34, 63), (x - 34, 63)], ["0a0618"])
    for k in range(5):
        p.ellipse(x, 60 - k * 5, 26 - k * 5, 5, [("5c2c10", "8a4a16", "b8661c", "d8862a", "ffb03a")[k] if (t + k) % 2 or k < 3 else "b8661c"])
    r = np.random.default_rng(5)
    for s in (-1, 1):
        for k in range(5):
            h = 8 + k * 9
            p.poly([(x + s * 46, y - 3 + k * 9), (x + s * (36 - r.uniform(0, 7)), y - 2 + k * 9), (x + s * (35 - r.uniform(0, 4)), y + 5 + k * 9), (x + s * 46, y + 6 + k * 9)], ["4a2a4a", "6a4060"] if h > 14 else ["8a5a7a", "b080a0"], edge=DARK)
        p.poly([(x + s * 52, y - 4), (x + s * 35, y - 2), (x + s * 39, y + 3), (x + s * 52, y + 3)], ["b4dcff"], edge=DARK)
    return p.finish(DARK)


def few(f, n, hold, *a):
    return [(f(t, *a), hold) for t in range(n)]


SHEETS = quick({
    "rind": ({"strip": rind()}, (0, LINE)),
    "rindtop": ({"strip": rind(True)}, (0, HIGH - 1 - LINE - 104)),
    "moongun": ({f"{m}{w}": few(gun, n, h, m, w) for w in range(3) for m, n, h in (("idle", 4, 12), ("warn", 2, 4), ("fire", 2, 3), ("hurt", 1, 9))}, (46, 58)),
    "tornrind": ({"loop": few(torn, 4, 9)}, (60, 64)),
    "cave": ({f"c{c}": [(cave(c, o), 1) for o in (0.12, 0.4, 0.75, 1)] for c in range(4)}, (140, 150)),
    "mooneye": ({"idle": [(looking(d), h) for d, h in ((0, 60), (-14, 40), (14, 50))], "open": [(eye(o), 3) for o in (0, 0.25, 0.6, 1)], "loop": [(eye(1), 90), (eye(0.5), 4), (eye(0), 5), (eye(0.5), 4)], "mad": [(eye(1, "mad"), 40), (eye(0.9, "mad"), 8)], "sad": [(eye(0.95, "sad"), 60), (eye(0.2, "sad"), 7)], "hurt": [(eye(0.06), 1)]}, (66, 52)),
    "moonpupil": ({"loop": [(pupil(0), 1)], "small": [(pupil(0, 0.45), 1)]}, (22, 22)),
    "wok": ({"down": [(wok("down", t), 9) for t in range(2)], "flip": [(wok("flip", t), 2) for t in range(2)], "up": [(wok("up"), 1)], "hot": [(wok("hot", t), 3) for t in range(2)], "glow": [(wok("glow", t), 8) for t in range(2)]}, (42, 76)),
    "dinnerbell": ({"down": [(bell("down"), 9)], "flip": [(bell("flip", t), 2) for t in range(2)], "up": [(bell("up"), 1)], "hot": [(bell("hot"), 3)], "glow": [(bell("glow"), 9)]}, (42, 76)),
    "curd": ({"spin": few(curd, 8, 3)}, (20, 20)),
    "pod": ({"spin": few(pod, 6, 4)}, (24, 26)),
    "moldfog": ({"big": few(fog, 6, 7), "small": few(fog, 6, 7, 1)}, (36, 54)),
    "slab": ({"ramp": [(slab(104, 46), 1)], "roof": [(slab(128, 40), 1)]}, (78, 10)),
    "pothole": ({"loop": few(pothole, 2, 14)}, (60, 14)),
})
