"""Things that stand in the lane: the wall of scent, COACH's camp and JARL's printed wall."""
import math
import random

import numpy as np
from jarl_b_poses import BRICKS
from px import Px, rgb

DARK = "1a1026"


def scent(t, share=1.0):
    """A pink haze at head height in three hard tones, with hearts that have seen better days. Low enough to duck."""
    p = Px(64, 88)
    r = random.Random(4)
    balls = []
    for i in range(20):
        y = 50 - (i / 20) * 36 * share
        balls.append((32 + math.sin(i * 2.4 + t * 0.8) * 9, y - (t * 1.5 + i * 3) % 6, (6.5 + r.random() * 4) * (0.55 + 0.45 * share)))
    for grow, col in ((1.18, "8f2f86"), (1.0, "d95ab8"), (0.72, "ff9ad8"), (0.36, "ffd6f2")):
        for x, y, s in balls:
            k = s * grow
            up = 0 if grow > 1 else (1 - grow) * 5
            p.ellipse(x - up * 0.6, min(y, 56 - k) - up, k, k, [col])
    # see through, but only a little, in a checker that stays on the grid
    yy, xx = np.mgrid[0:88, 0:64]
    rim = (p.c == rgb("8f2f86")).all(2)
    p.a &= ~(rim & ((xx + yy) % 2 == 0))
    for i in range(3):
        y = 46 - ((t * 5 + i * 14) % 34) * share
        p.stamp(26 + (i * 7) % 14, y, ["r.r", "rrr", ".r."], {"r": "c2305a"})
    for i in range(5):  # a few drips, so it clearly hangs in the air
        p.dots([(17 + i * 7, 57 + (t * 3 + i * 5) % 11)], "ff9ad8")
    c, n = p.finish(DARK)
    c[~p.a] = n[~p.a] = 0
    return c, n


SCENT = {"open": [(scent(0, s), 1) for s in (0.25, 0.55, 0.85, 1.0)], "loop": [(scent(t), 1) for t in range(8)]}


def camp(t):
    """A striped blanket, a low table with a board game, a lantern on a post and string lights."""
    p = Px(176, 88)
    cx, gy = 88, 80
    p.poly([(cx - 66, gy - 5), (cx + 66, gy - 5), (cx + 74, gy), (cx - 74, gy)], ["2f7a4e"], edge=DARK)
    for i in range(-6, 7):
        x = cx + i * 11
        p.poly([(x - 2 + i * 0.2, gy - 4), (x + 2 + i * 0.2, gy - 4), (x + 2 + i * 0.9, gy), (x - 2 + i * 0.9, gy)], ["e5384f" if i % 2 else "f7eedd"])
    for x in (cx - 68, cx + 68):  # posts and lights
        p.limb((x, gy - 2), (x, gy - 58), 1.4, 1.2, ["4a2814", "7c4a22", "a86d36"], edge=DARK)
    for i in range(17):
        u = i / 16
        x, y = cx - 68 + u * 136, gy - 57 + math.sin(u * math.pi) * 13
        p.dots([(x, y), (x + 1, y), (x + 3, y + 0.5), (x + 5, y + 0.5)], "2a1c44")
        if i % 2:
            on = (i // 2 + t) % 3 != 0
            p.ellipse(x, y + 3, 2.2, 2.4, ["ffd34d" if on else "d98a2f", "fff6d8" if on else "ffc145"])
    p.poly([(cx - 22, gy - 14), (cx + 18, gy - 14), (cx + 20, gy - 10), (cx - 24, gy - 10)], ["7c4a22", "a86d36"], (0, -0.7, 0.7), edge=DARK)
    for x in (cx - 19, cx + 15):
        p.poly([(x - 2, gy - 10), (x + 2, gy - 10), (x + 2, gy - 3), (x - 2, gy - 3)], ["4a2814"], edge=DARK)
    p.poly([(cx - 14, gy - 17), (cx + 4, gy - 17), (cx + 5, gy - 14), (cx - 15, gy - 14)], ["2b4c94", "5d93ff"], (0, -0.7, 0.7))
    p.dots([(cx - 10, gy - 18), (cx - 5, gy - 18), (cx, gy - 18)], "e5384f")
    glow = ("ffc145", "ffd98a", "fff0b0", "ffd98a")[t % 4]
    p.poly([(cx + 9, gy - 24), (cx + 16, gy - 24), (cx + 16, gy - 15), (cx + 9, gy - 15)], [glow], edge=DARK)
    p.dots([(cx + 12, gy - 20 - t % 2), (cx + 13, gy - 21), (cx + 12, gy - 19), (cx + 13, gy - 19)], "ffffff")
    p.poly([(cx + 8, gy - 26), (cx + 17, gy - 26), (cx + 15, gy - 29), (cx + 10, gy - 29)], ["2f9a5c", "3bd671"], edge=DARK)
    return p.finish(DARK)


CAMP = {"loop": [(camp(t), 2) for t in range(12)][:12]}


# cracks run along the seams, then whole bricks go missing
CRACKS = [[(17, 24), (17, 25), (18, 26), (18, 27), (19, 28), (20, 29), (20, 30), (21, 31), (21, 32), (22, 33), (23, 34)],
          [(33, 27), (32, 28), (31, 29), (31, 30), (30, 31), (29, 32), (28, 33), (28, 34), (27, 35), (26, 36), (26, 37), (25, 38)],
          [(10, 34), (11, 35), (12, 35), (13, 36), (14, 37), (15, 37), (16, 38), (17, 39), (18, 40), (19, 41), (20, 42)]]


def ring(t):
    """The edge of the camp on the ground, with a glow that walks around it."""
    p = Px(176, 32)
    for i in range(180):
        a = math.tau * i / 180
        x, y = 88 + math.cos(a) * 74, 16 + math.sin(a) * 9
        lit = (i // 9 + t) % 4 != 0
        p.dots([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)], ("eafff0" if (i // 9 + t) % 4 == 1 else "3bd671") if lit else "17603c")
    c, n = p.finish(DARK)
    c[~p.a] = n[~p.a] = 0
    return c, n


RING = {"loop": [(ring(t), 1) for t in range(4)]}


def wall(rows, crack=0):
    """Plastic bricks, printed one row at a time."""
    p = Px(48, 48)
    x0, y0 = 9, 44
    for r in range(rows):
        y = y0 - (r + 1) * 5
        off = -3 if r % 2 else 0
        for i in range(5):
            a, b = max(x0 + off + i * 8, x0), min(x0 + off + i * 8 + 8, x0 + 30)
            if b - a < 2:
                continue
            c = BRICKS[(i * 3 + r * 2) % 4]
            p.poly([(a, y), (b, y), (b, y + 5), (a, y + 5)], [c["b"]], edge=c["d"])
            p.dots([(v, y + 1) for v in range(int(a) + 1, int(b) - 1)], c["q"])
            if r == rows - 1:
                p.dots([(a + 2, y - 1), (a + 3, y - 1), (b - 3, y - 1), (b - 2, y - 1)], c["q"])
    for line in CRACKS[:crack]:
        p.dots(line + [(x + 1, y) for x, y in line], DARK)
    if crack > 1:
        p.a[22:29, 30:42] = False
    if crack > 2:
        p.a[22:29, 7:18] = False
        p.a[29:34, 32:42] = False
    if rows < 4:
        nx = x0 + 6 + (rows * 9) % 20
        p.poly([(nx - 3, y0 - rows * 5 - 9), (nx + 3, y0 - rows * 5 - 9), (nx, y0 - rows * 5 - 2)], ["ffc145", "fff6d8"], edge=DARK)
    return p.finish(DARK)


WALL = {"print": [(wall(n), 1) for n in (1, 2, 3, 4)], "loop": [(wall(4), 1)], **{f"crack{n}": [(wall(4, n), 1)] for n in (1, 2, 3)}}


def table(seats, t):
    """The low ramen table. One steaming bowl for every friend, in front of where they sit."""
    p = Px(176, 48)
    cx, gy = 88, 40
    half = (seats - 1) * SEAT / 2 + 21
    p.poly([(cx - half, gy - 11), (cx + half, gy - 11), (cx + half + 3, gy - 6), (cx - half - 3, gy - 6)], ["7c4a22", "a86d36", "c98a4c"], (0, -0.6, 0.8), edge=DARK)
    p.poly([(cx - half - 3, gy - 6), (cx + half + 3, gy - 6), (cx + half + 3, gy - 3), (cx - half - 3, gy - 3)], ["4a2814"])
    for s in (-1, 1):
        x = cx + s * (half - 4)
        p.poly([(x - 3, gy - 3), (x + 3, gy - 3), (x + 3, gy + 1), (x - 3, gy + 1)], ["4a2814"])
    for i in range(seats):
        at = (i - (seats - 1) / 2) * SEAT
        x = round(cx + at - (7 if at > 0 else -7))
        p.poly([(x - 7, gy - 17), (x + 7, gy - 17), (x + 4, gy - 9), (x - 4, gy - 9)], ["c9b8a8", "fff6e0"], (0, -0.4, 0.9), edge=DARK)
        p.dots([(x + d, gy - 13) for d in (-4, -2, 0, 2, 4)], "e5384f")
        p.ellipse(x, gy - 17, 6.6, 1.8, ["d98a2f", "ffc145"])
        p.dots([(x - 3, gy - 18), (x - 1, gy - 17), (x + 1, gy - 18)], "fff0b0")
        p.dots([(x + 3, gy - 18), (x + 4, gy - 17)], "3bd671")
        p.dots([(x + round(math.sin((k + t + i) * 1.3)), gy - 21 - k * 2) for k in range(4)], "f7eedd")
    return p.finish(DARK)


def shared(t, there=True):
    """One bowl in the middle of the table, and a pair of chopsticks for everybody. Or the ring it left."""
    p = Px(176, 72)
    cx, gy = 88, 64
    half = 75
    p.poly([(cx - half, gy - 11), (cx + half, gy - 11), (cx + half + 3, gy - 6), (cx - half - 3, gy - 6)], ["7c4a22", "a86d36", "c98a4c"], (0, -0.6, 0.8), edge=DARK)
    p.poly([(cx - half - 3, gy - 6), (cx + half + 3, gy - 6), (cx + half + 3, gy - 3), (cx - half - 3, gy - 3)], ["4a2814"])
    for s in (-1, 1):
        x = cx + s * (half - 4)
        p.poly([(x - 3, gy - 3), (x + 3, gy - 3), (x + 3, gy + 1), (x - 3, gy + 1)], ["4a2814"])
    for i in range(4):
        x = cx + (i - 1.5) * 40
        for d in (0, 3):
            p.limb((x - 8, gy - 9 + d / 2), (x + 8, gy - 10 + d / 2), 0.8, 0.8, [("ffd34d", "ff7a86", "c9a0ff", "9af0b8")[i]])
    if not there:
        p.dots([(cx + k, gy - 8) for k in range(-9, 10, 2)], "f7eedd")
        return p.finish(DARK)
    p.poly([(cx - 17, gy - 24), (cx + 17, gy - 24), (cx + 13, gy - 13), (cx + 7, gy - 8), (cx - 7, gy - 8), (cx - 13, gy - 13)], ["8f1c34", "c9283f", "ff5f6b"], (-0.3, -0.4, 0.9), edge=DARK)
    p.dots([(cx + d, gy - 17) for d in range(-10, 11, 4)], "ffe27a")
    p.ellipse(cx, gy - 24, 17, 4.4, ["f7eedd"], edge=DARK)
    p.ellipse(cx, gy - 24, 14.5, 3.2, ["d98a2f", "ffb84a"])
    p.ellipse(cx - 7, gy - 26, 5, 3, ["ffffff"], edge="a8641a")
    p.ellipse(cx - 7, gy - 26, 2.4, 1.6, ["ff9a2c"])
    for k in range(3):
        p.poly([(cx + 1 + k * 4, gy - 30), (cx + 4 + k * 4, gy - 30), (cx + 5 + k * 4, gy - 24), (cx + 2 + k * 4, gy - 24)], ["ffdca0"], edge="a8541c")
    for n in (-6, 2, 9):
        p.dots([(cx + n + round(math.sin((k + t + n) * 1.1) * 1.6), gy - 34 - k * 3 - t % 3) for k in range(6)], "f7eedd")
    return p.finish(DARK)


SEAT = 36  # the same as seatWidth in the tuning file
TABLE = {f"seats{n}": [(table(n, t), 2) for t in range(5)] for n in (2, 3, 4)}
SHEETS = {"scent": (SCENT, (32, 84)), "camp": (CAMP, (88, 80)), "wall": (WALL, (24, 44)), "ring": (RING, (88, 16)), "table": (TABLE, (88, 40)), "shared": ({"full": [(shared(t), 2) for t in range(4)], "bare": [(shared(0, False), 1)]}, (88, 64))}
