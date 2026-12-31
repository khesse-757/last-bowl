"""The last stand: two hands, a bowl with four parts, golden blisters, and what is under the mask."""
import math

import numpy as np
from bluekit import DARK, GOLD, SKIN, noise, quick, shade, cut
from px import Px, rgb
from stinky import STINK

CREW = [["8a3208", "d8541a", "ff7a2f", "ffb27a"], ["7a1024", "c81e3a", "ff3b4e", "ff9aa4"], ["4a2090", "7a42d8", "a066ff", "d4b8ff"], ["12603a", "249a54", "3bd671", "a8f5c4"]]
CLAY = ["2a2150", "3b3070", "4c4090"]
CREAM = ["c89a5a", "f0d9b5", "fff6d8"]


def hand(mood, t=0):
    """A left hand as tall as a hero, its palm to the right. Light comes from the bowl."""
    p = Px(110, 120)
    x, y = 52, 66
    lean = {"open": 0, "ready": -5, "clap": 5}[mood]
    p.limb((x - 9, y + 40), (x - 4, y + 14), 17, 15, SKIN[1:5], edge=DARK)
    fan = {"open": 1.0, "ready": 1.5, "clap": 0.35}[mood]
    for k, (length, wide) in enumerate(((34, 8), (39, 8.6), (37, 8.4), (29, 7.4))):
        a = math.radians(-112 + k * 15 * fan + lean + t * 2 + (12 if mood == "clap" else 0))
        base = (x - 14 + k * 9, y - 10 + abs(k - 1.5) * 2)
        tip = (base[0] + math.cos(a) * length, base[1] + math.sin(a) * length)
        mid = ((base[0] + tip[0]) / 2 - 2, (base[1] + tip[1]) / 2)
        p.limb(base, mid, wide, wide, SKIN[1:6], edge=DARK)
        p.limb(mid, tip, wide, wide * 0.86, SKIN[2:6], edge=DARK)
        p.ellipse(tip[0] + 2, tip[1] + 2, 3.4, 3, SKIN[5:7])
    p.ellipse(x, y + 4, 25, 22, SKIN[1:6], edge=DARK)
    p.limb((x + 8, y + 16), (x + 27, y + 2 + lean), 9, 7, SKIN[2:6], edge=DARK)
    p.ellipse(x + 6, y + 2, 11, 9, SKIN[3:6])
    for cx, cy, r in ((-10, 8, 4), (2, 14, 3), (-14, -4, 2.6)):
        p.ellipse(x + cx, y + cy, r, r * 0.8, [SKIN[1], SKIN[2]])
    for k in range(7):  # it came up through the floor
        a = k / 6
        p.ellipse(x - 34 + a * 50, y + 36 + math.sin(a * math.pi) * 6 + (k % 2) * 2, 8 + (k % 3), 6, ["8a4a16", "d8862a", "ffcf6a"], edge=DARK)
    return p.finish(DARK)


def grip(t=0):
    """The arm of the Stink. It comes down between the eyes and holds on to the rim."""
    p = Px(84, 150)
    for k in range(11):
        yy = 2 + k * 9
        p.ellipse(42 + math.sin(k * 0.7 + t * 1.6) * 3, yy, 10 + k * 0.25, 8, STINK[1:4])
    p.ellipse(42, 100, 15, 11, STINK[1:], edge=STINK[0])
    for s, reach in ((-1, 25), (-1, 11), (1, 11), (1, 25)):
        p.limb((42 + s * 6, 102), (42 + s * reach, 112), 5.5, 5, STINK[1:], edge=STINK[0])
        p.limb((42 + s * reach, 112), (42 + s * (reach + 1), 125), 5, 3.8, STINK[2:], edge=STINK[0])
    return p.finish(DARK)


def sleeve(t=0):
    """More of the same arm, for when it has to reach far down."""
    p = Px(84, 150)
    for k in range(17):
        p.ellipse(42 + math.sin(k * 0.7 + 0.4 + t * 1.6) * 3, 1 + k * 9, 10, 8, STINK[1:4])
    return p.finish(DARK)


def bowl(part=-1, level=6, lit=0):
    """Four staves, one for each of them. `part` -1 is the empty bowl, else only one stave, filled from the bottom."""
    p = Px(130, 100)
    x, y = 65, 36
    u = (p.xx + 0.5 - x) / 49
    v = (p.yy + 0.5 - y) / 44
    side = np.sqrt(np.clip(1 - np.clip(v, 0, 1) ** 2.4 * 0.66, 0, 1))
    body = (v >= 0) & (v <= 1) & (np.abs(u) <= side)
    s = u / np.maximum(side, 0.05)
    which = np.clip(np.floor((s + 1) * 2), 0, 3).astype(int)
    seam = np.abs(((s + 1) * 2) % 1 - 0.5) > 0.45
    if part < 0:
        # steam, noodles, an egg: it is dinner, whatever else it is
        for k in range(3):
            p.limb((46 + k * 18, 18), (50 + k * 18, 6), 1.8, 1.2, ["fff6d8"])
        p.poly([(49, y + 41), (81, y + 41), (77, y + 52), (53, y + 52)], CLAY, edge=DARK)
        p.a |= body
        shade(p, body, 0.75 - v * 0.6 + (which % 2) * 0.08, CLAY, 0.3)
        p.c[body & seam] = rgb(DARK)
        p.ellipse(x, y, 51, 11, CREAM, edge=DARK)
        p.ellipse(x, y, 45, 8, ["b8661c", "e8982a", "ffc145"])
        for k in range(6):
            p.limb((32 + k * 9, y + 3), (41 + k * 9, y - 3), 1.8, 1.8, ["fff0a8"])
        p.ellipse(49, y - 3, 10, 6, ["f0e6e0", "ffffff"], edge="c89a5a")
        p.ellipse(49, y - 3.6, 4.6, 3.2, ["ff9a3c", "ffc145"])
        for k in range(3):
            p.limb((76 + k * 5, y), (80 + k * 6, y - 14), 2.2, 1.6, ["2f8a3a", "6fd06a"], edge=DARK)
        return p.finish(DARK)
    ramp = CREW[part]
    under_rim = p.yy + 0.5 > y + 13 * np.sqrt(np.clip(1 - u**2, 0, 1)) + 1
    full = body & ~seam & (which == part) & under_rim & (v >= 1 - level / 6 * 0.9)
    if level == 0:  # nothing in it yet, only a glimmer at the bottom that says whose it is
        full = body & ~seam & (which == part) & (v > 0.9)
    shade(p, full, 0.86 - v * 0.5 + lit * 0.14, ramp, 0.3)
    top = full & ~np.pad(full, ((1, 0), (0, 0)))[:-1]
    p.c[top] = rgb("ffffff" if lit else ramp[3])
    return cut(p, p.w)[0][0]


def blister(t, hurt=False):
    p = Px(44, 44)
    r = (12, 13.4, 12.6)[t] if not hurt else 14
    p.ellipse(22, 25, r + 3, r * 0.9 + 3, SKIN[1:4], edge=DARK)
    p.ellipse(22, 23, r, r, ["ffffff"] if hurt else GOLD, edge=DARK)
    p.ellipse(18, 18, 4, 3, ["ffffff"])
    for k in range(3):
        a = k * 2.1 + t * 0.5
        p.ellipse(22 + math.cos(a) * 6, 26 + math.sin(a) * 4, 1.6, 1.6, [GOLD[1]])
    return p.finish(DARK)


def under(k, t=0):
    """A quarter of the mask is off: 0 upper left, 1 upper right, 2 lower left, 3 lower right. There is somebody in there."""
    p = Px(330, 270)
    x, y = 165, 128
    dx, dy = (p.xx - x) / 148, (p.yy - y) / 122
    wob = np.sin(np.arctan2(dy, dx) * 7) * 0.035 + np.sin(np.arctan2(dy, dx) * 13 + 1) * 0.02
    r2 = np.sqrt(np.abs(dx) ** 2.5 + np.abs(dy) ** 2.5) + wob
    jag_x = np.abs((p.yy + 5) % 34 - 17) * 0.9 - np.abs(p.yy % 13 - 6) * 0.7 - 5
    jag_y = np.abs((p.xx + 9) % 38 - 19) * 0.8 - np.abs(p.xx % 15 - 7) * 0.7 - 5
    sx = -1 if k % 2 == 0 else 1
    sy = -1 if k < 2 else 1
    if k == 4:  # all of it is off
        sx = sy = jag_x = jag_y = 0
    deep = (0.95 - r2) * 120 if k == 4 else np.minimum(np.minimum(sx * (p.xx - x) - jag_x, sy * (p.yy - y - 6) - jag_y), (0.95 - r2) * 120)
    m = deep > 0
    n = noise(330, 270, 22, 5 + k) * 0.6 + noise(330, 270, 8, 9 + k) * 0.3
    shade(p, m, 0.5 + n * 0.22 - np.exp(-deep / 9) * 0.34, STINK[:4], 0.3)
    p.n[m] = np.dstack([dx, dy, np.full_like(dx, 0.7)])[m]
    p.c[m & (deep < 5)] = rgb(DARK)
    p.c[m & (deep >= 5) & (deep < 8)] = rgb(SKIN[5])
    keep = p.a.copy()
    for sx in (-1, 1) if k == 4 else (sx,) if k < 2 else ():  # an eye that has been crying
        ex, ey = x + sx * 74, y - 54
        p.ellipse(ex, ey, 27, 25, ["e8d890", "fff8c8", "ffffff"], edge=DARK, only=keep)
        p.ellipse(ex - sx * 5, ey + 6, 9, 11, ["c2203a", DARK], only=keep)
        p.ellipse(ex - sx * 5 - 3, ey + 1, 3, 3, ["ffffff"], only=keep)
        p.limb((ex - sx * 27, ey - 32), (ex + sx * 26, ey - 22), 4, 4, STINK[:2], edge=DARK, only=keep)
        p.ellipse(ex + sx * 12, ey + 32 + t * 5, 4, 6, ["79b0f2", "b4dcff", "ffffff"], only=keep)
    if k > 1:  # half of a mouth that does not know what to say
        c = y + 74 + 0.006 * (p.xx - x) ** 2 + np.sin(p.xx * 0.25 + t * 2) * 2
        lip = keep & (np.abs(p.yy - c) < 8) & (np.abs(p.xx - x) < 50) & (deep > 8 if k < 4 else True)
        p.c[lip] = rgb(DARK)
        p.c[lip & (np.abs(p.yy - c) < 5)] = rgb("5a1238")
    return cut(p, p.w)[0][0]


def shard(k):
    """A piece of the mask on its way down."""
    p = Px(40, 40)
    pts = [[(6, 10), (30, 5), (34, 24), (16, 33)], [(10, 5), (32, 14), (24, 34), (7, 24)], [(5, 16), (22, 5), (35, 18), (20, 35)]][k]
    p.poly(pts, SKIN[2:5], edge=DARK)
    p.ellipse(20, 18, 5, 4, SKIN[1:3])
    return p.finish(DARK)


SHEETS = quick({
    "moonhand": ({"open": [(hand("open", t), 8) for t in (0, 1)], "ready": [(hand("ready", t), 2) for t in (0, 1)], "clap": [(hand("clap"), 1)]}, (52, 100)),
    "stinkgrip": ({"loop": [(grip(t), 9) for t in range(3)], "sleeve": [(sleeve(t), 9) for t in range(3)]}, (42, 118)),
    "standbowl": ({"empty": [(bowl(), 1)], **{f"p{k}": [(bowl(k, n), 1) for n in range(7)] for k in range(4)}, **{f"f{k}": [(bowl(k, 6, 1), 3), (bowl(k, 6), 3)] for k in range(4)}}, (65, 50)),
    "blister": ({"loop": [(blister(t), 7) for t in range(3)], "hurt": [(blister(1, True), 1)]}, (22, 38)),
    "undermask": ({f"q{k}": [(under(k, t), 14) for t in range(2)] for k in range(5)}, (165, 128)),
    "maskshard": ({"loop": [(shard(k), 3) for k in range(3)]}, (20, 20)),
})
