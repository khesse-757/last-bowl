"""The Stink: a green tide with a face, and it is not sorry."""
import math

from px import Px
from things import bare

STINK = ["3f5218", "5f7426", "8fa032", "b7c94a", "d9e85c"]
DARK = "1a1026"


def edge(t):
    """The top of it. Period 32."""
    p = Px(64, 40)
    for x in range(-8, 72, 8):
        a = (x / 32) * math.tau + t / 4 * math.tau
        y = 20 + math.sin(a) * 4
        p.ellipse(x, y + 5, 9, 11, STINK[1:4])
    for x in range(-8, 72, 16):
        a = (x / 32) * math.tau + t / 4 * math.tau
        p.ellipse(x + 3, 15 + math.sin(a) * 4, 3.4, 3, STINK[3:])
    p.poly([(0, 26), (64, 26), (64, 40), (0, 40)], [STINK[1]])
    return tuple(a[:, 16:48].copy() for a in bare(p))


def fill(t):
    p = Px(64, 64)
    p.poly([(0, 0), (64, 0), (64, 64), (0, 64)], [STINK[1]])
    for i in range(3):
        for ox in (0, 32):
            for oy in (0, 32):
                x, y = (i * 11 + 5) % 32 + ox, (i * 17 + 6 - t * 8) % 32 + oy
                p.ellipse(x, y, 3.4 - i * 0.7, 3 - i * 0.6, [STINK[2], STINK[3]])
    return tuple(a[16:48, 16:48].copy() for a in bare(p))


def face(mouth=0.4, brow=0, blink=False, t=0):
    W, H = 168, 128
    p = Px(W, H)
    x, y = 84, 66
    for i in range(16):
        a = i / 16 * math.tau
        r = 1 + 0.07 * math.sin(t * 1.6 + i * 2.1)
        p.ellipse(x + math.cos(a) * 54 * r, y + math.sin(a) * 38 * r, 19, 17, STINK[1:4])
    p.ellipse(x, y, 60, 44, STINK[1:4])
    for s in (-1, 1):
        ex, ey = x + s * 25, y - 15
        if blink:
            p.limb((ex - 13, ey), (ex + 13, ey + 2), 2, 2, [DARK])
        else:
            p.ellipse(ex, ey, 15, 13, ["fff8c8"], edge=DARK)
            p.ellipse(ex - s * 4, ey + 3, 5, 6, ["c2203a", DARK])
            p.dots([(ex - s * 4 - 2, ey + 1), (ex - s * 4 - 1, ey + 1)], "ffffff")
        p.poly([(ex - 17, ey - 13 - (brow if s < 0 else -brow * 0.2)), (ex + 17, ey - 13 - (brow if s > 0 else -brow * 0.2)), (ex + 17 * (s < 0) - 2, ey - 3), (ex - 17 * (s > 0) + 2, ey - 3)], STINK[:2], edge=DARK)
    h = 8 + mouth * 24
    p.poly([(x - 38, y + 10), (x + 38, y + 10), (x + 30, y + 10 + h), (x - 30, y + 10 + h)], ["1a0c1c", "3a1230"], round_x=0.6, edge=DARK)
    for k in range(6):
        tx = x - 30 + k * 12
        p.poly([(tx - 5, y + 10), (tx + 5, y + 10), (tx, y + 18 + mouth * 5)], ["f0dfbd", "fff7e2"], edge=DARK)
    if mouth > 0.6:
        p.ellipse(x + 2, y + 5 + h, 18, 6, ["8fa032", "d9e85c"], edge=DARK)
    return p.finish(DARK)


def nose(p, x, y, wide):
    for s in (-1, 1):
        p.ellipse(x + s * 7, y, 3 + wide, 2.4 + wide * 0.8, [DARK])


def sniff(t):
    """It smells dinner. For one moment it is not a monster at all."""
    p = blob_of(t, 0.06)
    x, y = 84, 66
    for s in (-1, 1):
        ex, ey = x + s * 25, y - 11
        # eyes shut, and happy
        p.dots([(ex + i, ey - 6 + (i * i) // 22 + k) for i in range(-13, 14) for k in range(3)], DARK)
        p.ellipse(ex + s * 9, ey + 14, 8, 4, ["e8a05a"])
    nose(p, x, y + 6, 1.4 if t % 2 else 0)
    p.dots([(x + i, y + 25 - (i * i) // 40 + k) for i in range(-22, 23) for k in range(3)], DARK)
    return p.finish(DARK)


def stare(t):
    """Four people are looking at it."""
    p = blob_of(t, 0.03)
    x, y = 84, 66
    for s in (-1, 1):
        ex, ey = x + s * 26, y - 13
        p.ellipse(ex, ey, 19, 19, ["fff8c8"], edge=DARK)
        p.ellipse(ex, ey + 9, 4, 4, ["c2203a", DARK])
    p.ellipse(x + (t % 2), y + 23, 6, 4, ["1a0c1c"], edge=DARK)
    p.ellipse(x + 66, y - 34 + t * 2, 4, 6, ["8fd8ff", "e8f8ff"], edge=DARK)
    return p.finish(DARK)


def blob_of(t, wobble):
    p = Px(168, 128)
    for i in range(16):
        a = i / 16 * math.tau
        r = 1 + wobble * math.sin(t * 1.6 + i * 2.1)
        p.ellipse(84 + math.cos(a) * 54 * r, 66 + math.sin(a) * 38 * r, 19, 17, STINK[1:4])
    p.ellipse(84, 66, 60, 44, STINK[1:4])
    return p


def arm(t):
    """What it reaches with. The hand is at the top."""
    p = Px(64, 144)
    for k in range(13):
        y = 140 - k * 9
        x = 32 + math.sin(k * 0.6 + t * 1.5) * (6 if k < 11 else 3)
        p.ellipse(x, y, 13 - k * 0.45, 8, STINK[1:4])
    for a in (-16, -6, 5, 15):
        p.limb((32, 30), (32 + a, 11 + abs(a) * 0.5), 5, 3.2, STINK[1:], edge=STINK[0])
    p.ellipse(32, 32, 13, 11, STINK[1:])
    for s in (-4, 5):
        p.ellipse(32 + s, 31, 2.6, 3, ["fff8c8"], edge=DARK)
        p.dots([(32 + s, 31)], "c2203a")
    return p.finish(DARK)


def hang(done):
    """The same drawing coming down from above."""
    import numpy as np

    c, n = (np.flipud(a).copy() for a in done)
    n[..., 1] = np.where(n[..., 3] > 0, 255 - n[..., 1], n[..., 1])
    return c, n


def bubble(t):
    p = Px(64, 72)
    p.ellipse(32, 36, 25 + t % 2, 29 - t % 2, ["66b8f0"], edge="d6f4ff")
    import numpy as np

    c, n = p.finish("d6f4ff")
    yy, xx = np.mgrid[0:72, 0:64]
    inner = ((xx - 32) / 24) ** 2 + ((yy - 36) / 28) ** 2 < 0.86
    c[inner, 3] = 0
    c[14:22, 18:22] = (255, 255, 255, 255)
    c[12:15, 21:26] = (255, 255, 255, 255)
    return c, n


SHEETS = {
    "stinkface": ({"calm": [(face(0.2, 2, t=0), 3), (face(0.3, 2, t=1), 3), (face(0.2, 2, True, 2), 1), (face(0.3, 2, t=3), 3)], "roar": [(face(1, 6, t=0), 1), (face(0.85, 7, t=1), 1), (face(1, 6, t=2), 1)], "sniff": [(sniff(t), 5) for t in range(4)], "stare": [(stare(t), 6) for t in range(2)]}, (84, 66)),
    "goo": ({"edge": [(edge(t), 2) for t in range(4)]}, (0, 16)),
    "goofill": ({"loop": [(fill(t), 3) for t in range(4)]}, (0, 0)),
    "stinkarm": ({"reach": [(arm(t), 2) for t in range(3)]}, (32, 20)),
    "stinkhang": ({"reach": [(hang(arm(t)), 2) for t in range(3)]}, (32, 4)),
    "goohang": ({"edge": [(hang(edge(t)), 2) for t in range(4)]}, (0, 0)),
    "bubble": ({"loop": [(bubble(t), 5) for t in range(2)]}, (32, 62)),
}
