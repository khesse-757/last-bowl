"""What every picture of Blue Moon shares: its colors, its noise, its craters. Light comes from below, off the wet street."""
import math

import numpy as np
from px import Px, rgb

DARK = "120b2b"
# from the shadow in a crater to the powder on the lip
SKIN = ["1b2468", "26348a", "3450ae", "4a78d2", "79b0f2", "b4dcff", "f0faff"]
VEIN = ["1c4c78", "2f8494", "6fd0b8"]
GOLD = ["8a4a16", "d8862a", "ffc145", "fff0a8"]
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32


def noise(w, h, scale, seed):
    """Smooth lumps between -1 and 1."""
    r = np.random.default_rng(seed)
    gw, gh = math.ceil(w / scale) + 3, math.ceil(h / scale) + 3
    g = r.uniform(-1, 1, (gh, gw))
    y, x = np.mgrid[0:h, 0:w] / scale
    x0, y0 = x.astype(int), y.astype(int)
    u, v = x - x0, y - y0
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (g[y0, x0] * (1 - u) + g[y0, x0 + 1] * u) * (1 - v) + (g[y0 + 1, x0] * (1 - u) + g[y0 + 1, x0 + 1] * u) * v


def shade(p, mask, value, ramp, soft=0.35):
    """`value` 0 to 1 picks a tone. The border between two tones is dithered, but only a little."""
    v = np.clip(value, 0, 0.999) * len(ramp)
    grid = BAYER[np.mgrid[0 : p.h, 0 : p.w][0] % 4, np.mgrid[0 : p.h, 0 : p.w][1] % 4]
    i = np.floor(v)
    f = v - i
    up = f > 1 - soft * (1 - grid)
    idx = np.clip(i + up, 0, len(ramp) - 1).astype(int)
    cols = np.array([rgb(c) for c in ramp], np.uint8)
    p.c[mask] = cols[idx][mask]
    p.a |= mask


def crater(p, x, y, rx, ry, deep=1.0, floor=None):
    """A dent: dark under its upper edge, lit on the lower one."""
    dx, dy = (p.xx + 0.5 - x) / rx, (p.yy + 0.5 - y) / ry
    r2 = dx * dx + dy * dy
    k = (rx + 3) / rx
    ring = ((dx / k) ** 2 + (dy / k) ** 2 <= 1) & (r2 > 1) & p.a
    low = dy > 0.25
    p.c[ring & low] = rgb(SKIN[5])
    p.c[ring & ~low] = rgb(SKIN[2])
    m = (r2 <= 1) & p.a
    v = 0.5 + dy * 0.45 - 0.2 * deep
    shade(p, m, v, floor or SKIN[:4], 0.3)
    p.c[m & (dy < -0.35) & (r2 > 0.55)] = rgb(DARK)
    p.n[m] = (0, 0.5, 0.8)


def vein(p, x, y, a, length, seed, wide=2.4):
    """Mold grows like a river seen from the air."""
    r = np.random.default_rng(seed)
    while length > 0:
        p.limb((x, y), (x + math.cos(a) * 7, y + math.sin(a) * 7), wide, wide * 0.94, [VEIN[1]], only=p.a.copy())
        p.dots([(x, y - wide * 0.5), (x + math.cos(a) * 3, y + math.sin(a) * 3 - wide * 0.5)], VEIN[2] if r.random() < 0.6 else VEIN[0])
        x, y = x + math.cos(a) * 6, y + math.sin(a) * 6
        a += r.uniform(-0.55, 0.55)
        length -= 6
        wide = max(0.8, wide * 0.965)
        if r.random() < 0.13 and length > 18:
            vein(p, x, y, a + r.choice([-0.9, 0.9]), length * 0.55, int(r.integers(1e6)), wide * 0.8)


def cracks(p, x, y, n, length, seed, inside=GOLD[2]):
    """Where it breaks you see that it is only cheese."""
    r = np.random.default_rng(seed)
    was = p.a.copy()
    lines = []
    for k in range(n):
        a = k / n * math.tau + r.uniform(-0.3, 0.3)
        q = (x + math.cos(a) * 13, y + math.sin(a) * 12)
        for s in range(int(length / 6)):
            a += r.uniform(-0.6, 0.6)
            to = (q[0] + math.cos(a) * 6, q[1] + math.sin(a) * 6)
            wide = 2.6 * (1 - s / (length / 6)) + 0.6
            lines.append((q, to, wide))
            q = to
    for q, to, wide in lines:
        p.limb(q, to, wide * 0.8 + 1, wide * 0.7 + 1, [DARK], only=was)
    for q, to, wide in lines:
        p.limb(q, to, wide * 0.55, wide * 0.45, [inside], only=was)


def eyeball(p, x, y, rx, ry, open_=1.0, tone=("ffe98a", "fff8c8", "ffffff")):
    p.ellipse(x, y, rx, ry * open_, list(tone), edge=DARK)


def cut(p, wide, outline=None):
    """A long picture in upright strips, so every strip can go its own way."""
    c, n = np.zeros((p.h, p.w, 4), np.uint8), np.zeros((p.h, p.w, 4), np.uint8)
    c[..., :3], c[..., 3] = p.c, np.where(p.a, 255, 0)
    nn = p.n / np.maximum(np.linalg.norm(p.n, axis=2, keepdims=True), 1e-6)
    n[..., :3], n[..., 3] = np.clip((nn * 0.5 + 0.5) * 255, 0, 255), c[..., 3]
    return [((c[:, x : x + wide], n[:, x : x + wide]), 1) for x in range(0, p.w, wide)]


def quick(sheets):
    """Holds are written in steps of a sixtieth times fifteen here, and in twelfths of a second in the book."""
    return {n: ({c: [(f, max(1, round(h / 4))) for f, h in fs] for c, fs in clips.items()}, foot) for n, (clips, foot) in sheets.items()}


def whole(p):
    return cut(p, p.w)[0]


__all__ = ["Px"]
