"""Things the heroes conjure up: COACH's step card and the shock under JARL's hammer."""
import math

from px import Px
from things import bare

DARK = "1a1026"


def step(t, share=1.0):
    """A big card lying flat and glowing, with light falling out of it."""
    p = Px(64, 40)
    cx, y = 32, 8
    half = 18 * share
    for i, (w, h, col) in enumerate(((half - 1, 13, "17603c"), (half - 4, 9 + t % 2, "2f9a5c"), (half - 8, 5, "3bd671"))):
        if w > 1:
            p.poly([(cx - w, y + 3), (cx + w, y + 3), (cx + w - 4, y + 3 + h), (cx - w + 4, y + 3 + h)], [col])
    # light in a checker, so the lane shows through
    even = (p.xx + p.yy) % 2 == 0
    p.a &= ~(even & (p.yy > y + 5))
    glow = p.a.copy()
    p.poly([(cx - half, y), (cx + half, y), (cx + half - 2, y + 4), (cx - half + 2, y + 4)], ["eafff0"])
    p.poly([(cx - half + 1, y + 1), (cx + half - 1, y + 1), (cx + half - 3, y + 3), (cx - half + 3, y + 3)], ["fff8e8"])
    if share == 1:
        at = cx - 14 + (t * 7) % 28
        p.poly([(cx - 5, y + 1), (cx + 5, y + 1), (cx + 4, y + 3), (cx - 4, y + 3)], ["3bd671"])
        p.dots([(at, y), (at + 1, y), (at + 2, y)], "ffffff")
        p.dots([(cx - 11, y + 2), (cx + 10, y + 2)], "e5384f")
    c, n = p.finish("3bd671")
    ring = (c[..., 3] > 0) & ~p.a
    c[ring & (p.yy > y + 5)] = 0
    c[glow & (p.yy > y + 5), 3] = 255
    return c, n


def shock():
    """A flat ring that slams outward, with sparks thrown up at its ends."""
    out = []
    for i, (rx, ry, w) in enumerate(((16, 4, 7), (30, 6, 6), (40, 7, 4), (46, 7, 2), (50, 6, 1.2))):
        p = Px(112, 48)
        cx, cy = 56, 30
        for col, k in (("c23a1c", 1.0), ("ff7a2f", 0.86), ("ffc145", 0.66), ("fffbe6", 0.4)):
            ww = w * k
            d = ((p.xx + 0.5 - cx) / rx) ** 2 + ((p.yy + 0.5 - cy) / ry) ** 2
            inner = ((p.xx + 0.5 - cx) / max(rx - ww * 2, 1)) ** 2 + ((p.yy + 0.5 - cy) / max(ry - ww * 0.8, 0.5)) ** 2
            p.put((d <= 1) & (inner > 1), p.n, [col])
        for s in (-1, 1):
            for k in range(3):
                x, y = cx + s * (rx - 2 - k * 7), cy - 5 - i * 3 + k * 3
                if i < 4:
                    p.poly([(x - 2, y + 4), (x + 2, y + 4), (x + s * 2, y - 4 + i)], ["ffc145" if k else "fffbe6"])
        out.append((bare(p), 1))
    return out


STEP = {"open": [(step(0, s), 1) for s in (0.35, 0.8)], "loop": [(step(t), 2) for t in range(6)]}
SHEETS = {"step": (STEP, (32, 8)), "shock": ({"shock": shock()}, (56, 30))}
