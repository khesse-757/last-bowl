"""The ways between the parts of Blue Moon: a moon that comes closer, a piece of the street, an eye on the horizon and a tunnel of cheese."""
import math

import numpy as np
from bluein import WAX, around
from bluekit import DARK, SKIN, crater, eyeball, noise, quick, shade, vein, whole
from px import Px, rgb

STREET = ["2a1038", "43195a", "5a2472", "74328c", "9a50b0"]


def piece(k):
    """Somebody was standing on this. Its top is street, and the rest of it is what is under a street."""
    p = Px(84, 56)
    r = np.random.default_rng(20 + k)
    pts = [(8, 10), (76, 10), (74, 20), (66, 27), (60, 38 + k * 3), (50, 32), (42, 45 - k * 2), (33, 33), (22, 39), (17, 26), (10, 20)]
    p.poly(pts, ["3a2230", "5a3440", "7a4a4c"], edge=DARK)
    for _ in range(9):
        p.ellipse(r.uniform(20, 64), r.uniform(20, 32), r.uniform(2, 4), r.uniform(1.6, 3), ["2a1626", "8a5a54"])
    p.poly([(8, 9), (76, 9), (75, 17), (9, 17)], STREET[1:4], edge=DARK)
    p.c[(p.yy >= 9) & (p.yy < 11) & p.a & (p.xx > 8) & (p.xx < 76)] = rgb(STREET[4])
    for x in (24, 47, 62):
        p.limb((x, 12), (x + 4 - k * 3, 17), 0.8, 0.8, [STREET[0]])
    p.limb((60, 24), (73, 30 + k * 4), 1.6, 1.4, ["8f7fd0"], edge=DARK)  # a pipe that led somewhere
    return p.finish(DARK)


def globe(r, wide, high, x, y, lid):
    """The same moon at any size. Everything on it grows with it, so it can only be coming closer."""
    p = Px(wide, high)
    dx, dy = (p.xx + 0.5 - x) / r, (p.yy + 0.5 - y) / r
    d2 = dx * dx + dy * dy
    body = d2 <= 1
    lumps = noise(wide, high, max(4, r * 0.3), 3)
    rim = np.sqrt(np.clip(d2, 0, 1))
    shade(p, body, 0.34 + 0.2 * dy + 0.36 * rim**7 + lumps * 0.12, SKIN[1:6], 0.3)
    z = np.sqrt(np.clip(1 - d2, 0, 1))
    if r < 150:  # close up it is a wall, and a wall is flat
        p.n[body] = np.dstack([dx, -dy, z + 0.2])[body]
    if r > 40:
        for k, (u, v, a) in enumerate(((-0.62, -0.2, 0.7), (0.5, -0.55, 2.4), (0.62, 0.3, 3.9), (-0.3, 0.62, 5.4))):
            vein(p, x + u * r, y + v * r, a, r * 0.5, 50 + k, max(1, min(3, r * 0.014)))
    for u, v, s in ((-0.58, -0.42, 0.13), (0.6, 0.5, 0.15), (-0.45, 0.58, 0.1), (0.66, -0.36, 0.09), (-0.74, 0.16, 0.08), (0.12, 0.74, 0.11), (0.08, -0.74, 0.1), (0.34, -0.62, 0.05), (-0.2, 0.86, 0.05), (0.84, 0.08, 0.06)):
        if r * s > 1.4:
            crater(p, x + u * r, y + v * r, r * s, r * s * 0.8)
    edge = body & (d2 > (1 - max(1.6, r * 0.018) / r) ** 2)
    p.c[edge] = rgb(SKIN[5])
    # one eye, with a lid of its own rind
    ex, ey = r * 0.36, r * 0.25
    p.ellipse(x, y, ex + max(1.5, r * 0.06), ey + max(1.5, r * 0.06), [SKIN[4], SKIN[5]], edge=SKIN[1])
    if lid < 1:
        eyeball(p, x, y, ex, ey)
        p.ellipse(x - r * 0.02, y + r * 0.02, ey * 0.62, ey * 0.66, ["8f1c34", "e5384f"], edge=DARK)
        p.ellipse(x - r * 0.02, y + r * 0.02, max(1, ey * 0.2), ey * 0.5, [DARK])
    inside = ((p.xx + 0.5 - x) / ex) ** 2 + ((p.yy + 0.5 - y) / ey) ** 2 <= 1
    shut = inside & (p.yy + 0.5 < y - ey + 2 * ey * lid)
    shade(p, shut, 0.5 + (p.yy - y) / (ey * 5), SKIN[1:5], 0.3)
    line = np.pad(shut, ((max(1, int(r * 0.02)), 0), (0, 0)))[: p.h] & inside & ~shut
    p.c[line] = rgb(DARK)
    out = np.pad(body, 1)
    ring = (out[2:, 1:-1] | out[:-2, 1:-1] | out[1:-1, 2:] | out[1:-1, :-2]) & ~body
    p.c[ring] = rgb(DARK)
    p.a |= ring
    return whole(p)[0]


SIZES = [22 * 1.145**k for k in range(24)]
LIDS = [1, 1, 1, 1, 0.8, 0.5, 0.2, 0.3] + [0.36] * 16
SMALL = 14


def horizon(k):
    """The great eye, far away. Its lower half is behind the ground."""
    p = Px(260, 130)
    s = 0.13 + 0.87 * (k / 11) ** 1.5
    x, y = 130, 128
    p.ellipse(x, y, 124 * s, 112 * s, SKIN[1:5], edge=DARK)
    p.ellipse(x, y, 116 * s, 100 * s, [SKIN[2], SKIN[3], SKIN[4]])
    for q in range(11):
        a = math.pi + (q + 0.5) / 11 * math.pi
        p.ellipse(x + math.cos(a) * 112 * s, y + math.sin(a) * 98 * s, 15 * s, 12 * s, SKIN[3:7], edge=SKIN[1])
    p.ellipse(x, y, 92 * s, 76 * s, ["ffe98a", "fff8c8", "ffffff"], edge=DARK)
    p.ellipse(x - 16 * s, y - 14 * s, 44 * s, 50 * s, ["8f1c34", "c2283f", "e5384f"], edge=DARK)
    p.ellipse(x - 18 * s, y - 14 * s, 14 * s, 40 * s, [DARK])
    p.ellipse(x - 32 * s, y - 40 * s, 8 * s, 6 * s, ["ffffff"])
    return p.finish(DARK)


def wall():
    """The left wall of the tunnel. It fits onto itself, so it can go on forever."""
    p = Px(330, 256)
    n = around(256, 330, 26, 61).T
    edge = 318 + np.round(around(256, 1, 22, 62)[0] * 9)[:, None]
    m = p.xx < edge
    shade(p, m, 0.86 - (edge - p.xx) / 170 + n * 0.12, WAX[1:6], 0.35)
    p.c[m & (p.xx > edge - 5)] = rgb(WAX[6])
    p.c[m & (p.xx > edge - 1.5)] = rgb(DARK)
    for k in range(13):
        r = 6 + (k * 7) % 15
        x, y = 300 - (k * 53) % 250, 14 + (k * 97) % 228
        y = min(255 - r - 3, max(r + 3, y))
        p.ellipse(x, y, r, r * 0.9, [WAX[0], WAX[1], WAX[2]], edge=WAX[0])
        p.c[(np.hypot(p.xx - x, p.yy - y - 1) < r + 1.8) & (np.hypot(p.xx - x, p.yy - y) > r) & (p.yy > y) & m] = rgb(WAX[6])
    return whole(p)[0]


def back(k):
    """Bubbles in the far side of the tunnel. They go by slower than the walls."""
    p = Px(72, 64)
    r = (28, 20, 13)[k]
    p.ellipse(36, 32, r, r * 0.88, [WAX[0], WAX[1]], edge="2a120c")
    p.ellipse(36, 32 + r * 0.2, r * 0.8, r * 0.62, ["2a120c", WAX[0]])
    return p.finish("2a120c")


SHEETS = quick({
    "streetpiece": ({f"p{k}": [(piece(k), 1)] for k in range(3)}, (42, 9)),
    "mooncomes": ({"grow": [(globe(r, 300, 300, 150, 150, LIDS[k]), 1) for k, r in enumerate(SIZES[:SMALL])]}, (150, 150)),
    "moonclose": ({"grow": [(globe(r, 760, 200, 380, 70, LIDS[SMALL + k]), 1) for k, r in enumerate(SIZES[SMALL:])]}, (380, 70)),
    "horizoneye": ({"grow": [(horizon(k), 1) for k in range(12)]}, (130, 126)),
    "shaftwall": ({"loop": [(wall(), 1)]}, (318, 0)),
    "shaftback": ({f"b{k}": [(back(k), 1)] for k in range(3)}, (36, 32)),
})
