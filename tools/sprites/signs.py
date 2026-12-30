"""The big pieces around the signatures: a motorbike, a bolt, a split in the lane, a violet wave, a seal, light, and The Big One."""
import math

import numpy as np
from car import CHROME, DARK, RED
from ink_rig import HOT, petals
from jarl_b_poses import BRICK, BRICKS
from px import Px
from spider_rig import BALL_PAL, BALLS
from things import bare

FIRE = ["8f1c34", "ff3b4e", "ff9a4a", "ffe27a", "fffbe6"]
ICE = ["2c62e0", "5a7cff", "bcd4ff", "ffffff"]
JADE = ["17603c", "3bd671", "ffe27a", "fffbe6"]
CREW = ["ff7a2f", "ff3b4e", "a066ff", "3bd671"]


def bike(t):
    """Red, loud and older than him. The front wheel is barely interested in the ground."""
    p = Px(104, 60)
    x, y = 50, 54
    up = (0, 1, 0, 2)[t % 4]
    front, back = (x + 27, y - 10 - up), (x - 25, y - 10)
    for wx, wy in (back, front):
        p.ellipse(wx, wy, 10, 10, ["0c0a18", "1f1c34", "34304e"], edge="0c0a18")
        p.ellipse(wx, wy, 6, 6, CHROME)
        for k in range(4):
            a = math.tau * k / 4 + t * 0.5
            p.limb((wx, wy), (wx + math.cos(a) * 5, wy + math.sin(a) * 5), 0.8, 0.6, ["3a3f5e"])
        p.ellipse(wx, wy, 1.8, 1.8, ["ff3b4e"])
    # exhaust and frame
    p.limb((x - 4, y - 9), (x - 36, y - 13), 2.2, 2.8, CHROME, edge="6b7396")
    p.limb(back, (x - 6, y - 18), 1.8, 1.8, ["34304e", "6b7396"], edge=DARK)
    p.limb(front, (x + 15, y - 30 - up / 2), 1.8, 1.8, CHROME, edge="6b7396")
    # engine: two fat ribbed cylinders
    p.ellipse(x + 2, y - 12, 9, 7, ["34304e", "6b7396", "c3cae0"], edge=DARK)
    for k in range(4):
        p.limb((x - 4 + k * 3, y - 17), (x - 3 + k * 3, y - 11), 0.8, 0.8, ["c3cae0" if k % 2 else "3a3f5e"])
    # tank, seat, tail
    p.poly([(x - 6, y - 20), (x + 14, y - 22), (x + 17, y - 29), (x + 6, y - 31), (x - 5, y - 27)], [RED[2]], edge=RED[0])
    p.poly([(x - 3, y - 27), (x + 6, y - 30), (x + 15, y - 28), (x + 14, y - 26), (x - 3, y - 25)], [RED[3]])
    p.dots([(x + 3 + k, y - 29) for k in range(6)], RED[4])
    p.poly([(x - 30, y - 27), (x - 5, y - 25), (x - 4, y - 21), (x - 26, y - 21)], ["1d1b33", "34304e", "6a4a3a"], edge=DARK)
    p.poly([(x - 36, y - 27), (x - 24, y - 23), (x - 26, y - 19), (x - 35, y - 21)], [RED[2]], edge=RED[0])
    p.dots([(x - 36, y - 25), (x - 36, y - 24), (x - 35, y - 25), (x - 35, y - 24)], "ffe27a")
    # bars and lamp
    p.limb((x + 15, y - 30), (x + 7, y - 37), 1.3, 1.3, CHROME, edge="6b7396")
    p.ellipse(x + 21, y - 28 - up / 2, 3.6, 3.8, ["eda62c", "ffe27a", "fffbe6"], edge="6b7396")
    c, n = p.finish("ff3b4e")
    # it spits
    q = Px(104, 60)
    for col, r in ((FIRE[1], 5), (FIRE[2], 3.6), (FIRE[4], 2)):
        q.poly([(x - 37, y - 13 - r * 0.6), (x - 37, y - 13 + r * 0.6), (x - 37 - r * (1.4 + t % 2 * 0.7), y - 13 + t % 3 - 1)], [col])
    show = (c[..., 3] == 0) & q.a
    c[show, :3], c[show, 3] = q.c[show], 255
    n[show] = (128, 128, 255, 255)
    return c, n


def bolt(t):
    """From off the screen to the edge of the axe. The kinks move, the end does not."""
    p = Px(96, 250)
    rng = np.random.default_rng(40 + t)
    pts = [(48 + (rng.random() - 0.5) * 60, 0)]
    for k in range(1, 9):
        pts.append((48 + (rng.random() - 0.5) * 34 * (1 - k / 10) + (7 if k % 2 else -7), k * 29))
    pts.append((48, 248))
    w = (5.5, 4, 5, 2.4)[t]
    for col, r in (("2c62e0", w), ("bcd4ff", w * 0.62), ("ffffff", w * 0.36)):
        for a, b in zip(pts, pts[1:]):
            p.limb(a, b, r, r * 0.9, [col])
        for k in (2, 4, 6):
            x, y = pts[k]
            s = 1 if (k + t) % 4 else -1
            p.limb((x, y), (x + s * 16, y + 14), r * 0.5, r * 0.3, [col])
            p.limb((x + s * 16, y + 14), (x + s * 20, y + 28), r * 0.3, 0.4, [col])
    return bare(p)


def split(t):
    """One stretch of the lane coming apart: light first, slabs up, slabs down, a glow left behind."""
    p = Px(64, 104)
    x, y = 32, 92
    high = (54, 80, 62, 34, 12, 0)[t]
    if high:
        for col, k in zip(ICE, (1, 0.8, 0.56, 0.3)):
            for off, share in ((-13, 0.55), (0, 1), (12, 0.7)):
                w = 7 * k
                p.poly([(x + off - w, y), (x + off + w, y), (x + off + 6 + t, y - high * share * (0.4 + 0.6 * k))], [col])
    lift = (4, 16, 24, 18, 5, 0)[t]
    for i, (dx, w) in enumerate(((-20, 9), (-5, 11), (13, 10))):
        yy = y - lift * (0.7, 1, 0.8)[i]
        tilt = (-3, 2, 4)[i] * (1 if t < 4 else 0.4)
        if t < 5:
            p.poly([(x + dx - w, yy + tilt), (x + dx + w, yy - tilt), (x + dx + w - 3, yy - tilt + 7), (x + dx - w + 3, yy + tilt + 7)], ["2a2344", "4a4070"], edge="120b2b")
            p.limb((x + dx - w + 1, yy + tilt), (x + dx + w - 1, yy - tilt), 1, 1, ["bcd4ff" if t < 3 else "5a7cff"])
    p.poly([(x - 31, y + 1), (x - 12, y - 2), (x + 8, y + 1), (x + 31, y - 1), (x + 12, y + 5), (x - 10, y + 4)], ["5a7cff" if t > 3 else "ffffff"])
    p.limb((x - 28, y + 1), (x + 28, y + 1), 1, 1, ["bcd4ff"])
    if 0 < t < 4:
        for i in range(4):
            p.stamp(x - 24 + i * 15, y - 20 - t * 14 - i * 11 % 17, BRICK, BRICKS[(i + t) % 4])
    return bare(p)


def fireball(t):
    """The blazing volley: bigger than any ball has a right to be."""
    p = Px(152, 72)
    x, y = 118, 36
    for col, r, ln in zip(FIRE, (24, 20, 16, 11, 7), (108, 84, 60, 38, 20)):
        for j, off in enumerate((-0.44, 0, 0.42)):
            wob = math.sin(t * 1.6 + j * 2.1) * 5
            k = (0.74, 1, 0.66)[j]
            p.poly([(x, y + off * r - r * 0.54), (x, y + off * r + r * 0.54), (x - ln * k - (t * 5 + j * 4) % 9, y + off * r * 1.2 + wob)], [col])
        p.ellipse(x, y, r, r * 0.94, [col])
    for i in range(7):
        d = (i * 17 + t * 11) % 90
        p.dots([(x - 18 - d, y - 22 + i * 7), (x - 17 - d, y - 22 + i * 7)], FIRE[2 + i % 3])
    p.stamp(x - 4, y - 4, BALLS[t % 4], BALL_PAL)
    return bare(p)


def wave(t):
    """The front edge of Full Send: a tall curling wall of violet light."""
    p = Px(140, 190)
    x, y = 84, 184
    for j, (up, ln) in enumerate(((16, 58), (31, 30), (58, 70), (74, 24), (101, 48), (133, 34), (150, 16))):  # torn light trailing behind, all lengths
        ln += (t * 7 + j * 5) % 13
        for col, k, h in ((HOT[0], 1, 7), (HOT[1], 0.7, 4.5), (HOT[2], 0.4, 2)):
            p.poly([(x + 6, y - up - h), (x + 6, y - up + h), (x - ln * k, y - up + 3)], [col])
    for i, (col, w) in enumerate(zip(HOT, (46, 34, 21, 9))):
        out, back = [], []
        for k in range(17):  # a tall crescent, fat in the middle, with an edge that licks
            s = k / 16
            belly = math.sin(math.pi * min(1, 0.16 + s * 0.84))
            lick = math.sin(k * 1.3 + t * 1.57) * 2.4
            out.append((x - 14 + belly * 34 - i * 3, y - s * (178 - i * 9)))
            back.append((x - 14 + belly * (34 - w) - i * 3 - 1 + lick * (1 - i * 0.2), y - s * (178 - i * 9)))
        p.poly(out + back[::-1], [col])
    petals(p, [(x - 24 - (i * 23 + t * 8) % 60, y - 12 - (i * 41) % 160) for i in range(11)])
    return bare(p)


def seal(t, share=1.0):
    """The ring of cards, once it lies on the ground. Flat, and turning."""
    p = Px(200, 48)
    x, y = 100, 26
    for rx, col, w in ((92, JADE[0], 7), (90, JADE[1], 3.4), (70, JADE[0], 4), (69, JADE[2], 1.8)):
        rx *= share
        ry = rx * 0.2
        d = ((p.xx + 0.5 - x) / rx) ** 2 + ((p.yy + 0.5 - y) / ry) ** 2
        inner = ((p.xx + 0.5 - x) / max(1, rx - w)) ** 2 + ((p.yy + 0.5 - y) / max(0.5, ry - w * 0.4)) ** 2
        p.put((d <= 1) & (inner > 1), p.n, [col])
    pts = [(x + math.cos(math.tau * k / 8 + t * 0.13) * 68 * share, y + math.sin(math.tau * k / 8 + t * 0.13) * 13.4 * share) for k in range(8)]
    for k in range(8):
        p.limb(pts[k], pts[(k + 3) % 8], 1, 1, [JADE[2] if k % 2 else JADE[1]])
    if share == 1:
        for k in range(8):
            cx, cy = x + math.cos(math.tau * k / 8 - t * 0.1) * 81, y + math.sin(math.tau * k / 8 - t * 0.1) * 16
            p.poly([(cx - 5, cy - 2), (cx + 5, cy - 2), (cx + 4, cy + 2), (cx - 6, cy + 2)], ["fff8e8"], edge=JADE[1])
    return bare(p)


def flying_card(t):
    """One big card turning as it circles him."""
    p = Px(24, 32)
    w = (8, 6, 3, 1, 3, 6)[t]
    face = t < 3
    p.poly([(12 - w, 5), (12 + w, 5), (12 + w, 26), (12 - w, 26)], ["fff8e8" if face else "2b4c94"], edge="17603c")
    if w > 2:
        p.poly([(12 - w + 2, 8), (12 + w - 2, 8), (12 + w - 2, 15), (12 - w + 2, 15)], [JADE[1] if face else "f2a02c"])
        if face:
            p.limb((12 - w + 2, 19), (12 + w - 3, 19), 0.8, 0.8, ["6b7396"])
            p.limb((12 - w + 2, 22), (12 + w - 4, 22), 0.8, 0.8, ["6b7396"])
        else:
            p.ellipse(12, 18, w - 2, 3, ["ffd34d"])
    return p.finish(JADE[1])


def pillar(t, slim=False):
    """Light standing up out of the lane, all at once and without a sound of its own."""
    p = Px(72, 200)
    x, y = 36, 194
    size = 0.5 if slim else 1
    wide = size * (0.5, 1, 0.92, 0.7, 0.42, 0.18)[t]
    high = (0.62 if slim else 1) * (120, 190, 176, 150, 110, 60)[t]
    for col, w, k in zip(JADE, (30, 22, 13, 6), (0.78, 0.9, 1, 0.94)):
        w *= wide
        steps = 9
        left = [(x - w * math.sqrt(1 - (n / steps) ** 2.4) + math.sin(n * 1.9 + t) * 1.6 * (n < steps), y - high * k * n / steps) for n in range(steps + 1)]
        right = [(2 * x - a, b) for a, b in left]
        p.poly(left + right[::-1], [col])
    for i in range(6):
        yy = y - 20 - (i * 37 + t * 22) % max(30, high)
        xx = x + (i * 19 % 50) - 25
        p.poly([(xx - 3, yy - 4), (xx + 3, yy - 5), (xx + 4, yy + 3), (xx - 2, yy + 4)], [("fff8e8", JADE[2], JADE[1])[i % 3]])
    return bare(p)


def nova(t):
    """The Big One. Four colors, one bad idea."""
    p = Px(420, 240)
    x, y = 210, 214
    r = (50, 110, 158, 184, 196, 200)[t]
    hole = (0, 0, 52, 110, 156, 184)[t]
    rays = 16
    for i in range(rays):
        a = math.pi + math.pi * (i + 0.5) / rays
        ln = r * (1.06 if i % 2 else 0.9)
        if t < 5:
            p.poly([(x + math.cos(a - 0.06) * hole, y + math.sin(a - 0.06) * hole), (x + math.cos(a) * ln, y + math.sin(a) * ln), (x + math.cos(a + 0.06) * hole, y + math.sin(a + 0.06) * hole)], ["ffffff" if t < 2 else CREW[i % 4]])
    rng = np.random.default_rng(9)
    thick = r - hole
    size = (16, 30, 34, 27, 18, 9)[t]
    for k in range(40):  # a crown of round puffs in every color, pale on top, thinning out unevenly
        a = math.pi + math.pi * k / 39
        d = hole + thick * (0.25 + 0.6 * rng.random())
        q = size * (0.55 + 0.6 * rng.random())
        if t > 3 and rng.random() < (t - 3) * 0.3:
            continue
        cx, cy = x + math.cos(a) * d, y + math.sin(a) * d
        col = CREW[int(rng.integers(4))]
        p.ellipse(cx, cy, q, q, [col])
        p.ellipse(cx - q * 0.15, cy - q * 0.22, q * 0.66, q * 0.62, [{"ff7a2f": "ffc145", "ff3b4e": "ff9a8a", "a066ff": "d9bcff", "3bd671": "b6ffd0"}[col]])
    if t < 3:
        for col, k in (("ffe27a", 0.62), ("fffbe6", 0.44)):
            p.ellipse(x, y, r * k, r * k, [col])
        if hole:
            p.a &= ~(((p.xx - x) ** 2 + (p.yy - y) ** 2) < hole * hole)
    return bare(p)


def every(draw, n, hold=1):
    return [(draw(t), hold) for t in range(n)]


SHEETS = {
    "bike": ({"loop": every(bike, 12)}, (50, 54)),
    "bolt": ({"loop": every(bolt, 4)}, (48, 248)),
    "split": ({"split": every(split, 6)}, (32, 92)),
    "fireball": ({"loop": every(fireball, 4)}, (118, 36)),
    "wave": ({"loop": every(wave, 4)}, (84, 184)),
    "seal": ({"open": [(seal(0, s), 1) for s in (0.4, 0.8)], "loop": every(seal, 12)}, (100, 26)),
    "bigcard": ({"loop": every(flying_card, 6)}, (12, 16)),
    "pillar": ({"rise": every(pillar, 6), "slim": every(lambda t: pillar(t, True), 6)}, (36, 194)),
    "nova": ({"nova": every(nova, 6)}, (210, 214)),
}
