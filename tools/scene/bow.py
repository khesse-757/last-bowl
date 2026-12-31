"""The bow on it: the stolen notes, the oldest card in the shop, a picture of everybody, and the way home. Half size drawings, like the shop."""
import math

import numpy as np
from fifth import cast, little, ramen
from paint import Paint
from story import H, HALF_H, HALF_W, W, dandelion, glow, puff

INK = "1a1026"


def twice(p):
    out = Paint(W, H)
    out.a = np.repeat(np.repeat(p.a, 2, 0), 2, 1)[:H, :W]
    return out


def wood(p, seed=0):
    for y in range(0, p.h, 17):
        p.rect(0, y, p.w, 16, ("85502f", "8f5733", "7f4a2e")[(y // 17 + seed) % 3])
        p.rect(0, y, p.w, 1, "a86a3c")
        for _ in range(5):
            p.rect(p.r.randrange(p.w), y + p.r.randrange(4, 14), p.r.randrange(12, 44), 1, "74422a")


def tilted(p, x, y, w, h, lean, col, edge=INK):
    """A piece of paper that nobody has put down straight."""
    p.poly([(x - 1, y - 1 + lean), (x + w + 1, y - 1), (x + w + 1, y + h + 1 - lean), (x - 1, y + h + 1)], edge)
    p.poly([(x, y + lean), (x + w, y), (x + w, y + h - lean), (x, y + h)], col)


def notes(p, x, y):
    """What it has written down: a nose, a bowl, a sock with a question mark, and a lot that is crossed out."""
    tilted(p, x + 5, y + 4, 62, 66, 3, "c9d48a")
    tilted(p, x, y, 62, 66, -3, "eef2b8")
    g = "5f7426"
    # the bowl it saw through the window, with lines of smell
    p.poly([(x + 9, y + 18), (x + 29, y + 18), (x + 24, y + 28), (x + 14, y + 28)], g)
    p.poly([(x + 11, y + 20), (x + 27, y + 20), (x + 23, y + 26), (x + 15, y + 26)], "eef2b8")
    for k in range(3):
        p.line(x + 13 + k * 6, y + 14, x + 15 + k * 6, y + 7, g)
    p.line(x + 34, y + 20, x + 39, y + 20, g, 2)
    p.line(x + 34, y + 24, x + 39, y + 24, g, 2)
    # and that is the sock
    p.line(x + 47, y + 9, x + 47, y + 22, g, 7)
    p.line(x + 47, y + 23, x + 55, y + 25, g, 6)
    p.line(x + 47, y + 9, x + 47, y + 21, "eef2b8", 3)
    p.rect(x + 44, y + 9, 7, 2, g)
    for row, wide in enumerate((44, 36, 48)):
        yy = y + 36 + row * 9
        for k in range(0, wide, 5):
            p.line(x + 7 + k, yy + (k // 5) % 2 * 3, x + 11 + k, yy + 3 - (k // 5) % 2 * 3, "8fa032")
        p.line(x + 5, yy + 3, x + 9 + wide, yy - 1, "c9402f", 2)


def card(p, x, y, back):
    """It has hung over the stove since the first pot. You can see every one of those years."""
    w, h = 172, 104
    tilted(p, x + 4, y + 5, w, h, 0, "5a3426", "5a3426")
    tilted(p, x, y, w, h, 0, "d9b47c")
    p.rect(x, y, w, 3, "ecd0a0")
    p.rect(x, y + h - 3, w, 3, "b88a50")
    for bx, by, r in ((26, 82, 13), (146, 24, 10), (120, 88, 7), (62, 14, 6)):  # grease
        p.blob(x + bx, y + by, r, r * 0.8, "c0945a")
        p.blob(x + bx - 1, y + by - 1, r * 0.6, r * 0.45, "cca468")
    p.poly([(x + w - 13, y), (x + w + 1, y), (x + w + 1, y + 13)], "85502f")
    p.poly([(x + w - 13, y), (x + w, y + 13), (x + w - 12, y + 12)], "b88a50")
    if back:  # only the flower
        dandelion(p, x + w // 2 - 4, y + 42, 2.0, "a8642c")
        return
    for k in range(3):
        yy = y + 32 + k * 26
        p.rect(x + 34, yy + 9, w - 48, 1, "a87a48")
    # a fire, a bowl with two pairs of sticks, a window that stands open
    fx, fy = x + 18, y + 38
    p.poly([(fx - 7, fy), (fx - 6, fy - 8), (fx - 2, fy - 5), (fx, fy - 13), (fx + 4, fy - 6), (fx + 7, fy - 9), (fx + 7, fy)], "c9283f")
    p.poly([(fx - 3, fy), (fx, fy - 7), (fx + 4, fy)], "ffb84a")
    fy += 26
    p.poly([(fx - 9, fy - 8), (fx + 9, fy - 8), (fx + 5, fy), (fx - 5, fy)], "c9283f")
    p.rect(fx - 9, fy - 9, 19, 2, "ffb84a")
    p.line(fx - 9, fy - 15, fx - 2, fy - 10, "5a3426")
    p.line(fx + 9, fy - 15, fx + 2, fy - 10, "5a3426")
    fy += 26
    p.rect(fx - 8, fy - 14, 13, 15, "5a3426")
    p.rect(fx - 6, fy - 12, 9, 11, "8fd8ff")
    p.poly([(fx + 5, fy - 14), (fx + 10, fy - 17), (fx + 10, fy + 3), (fx + 5, fy)], "5a3426")


def hand(p, x, y, s=1):
    """The cook's. The sleeve we know."""
    p.line(x + s * 14, y + 6, x + s * 62, y + 40, INK, 22)
    p.line(x + s * 14, y + 6, x + s * 62, y + 40, "2f6a7a", 19)
    p.line(x + s * 13, y + 3, x + s * 60, y + 36, "4a94a0", 7)
    p.blob(x, y, 12, 10, INK)
    p.blob(x, y, 11, 9, "ffcfa4")
    for i in range(3):
        p.line(x - s * 3, y - 6 + i * 5, x - s * 13, y - 7 + i * 5, INK, 5)
        p.line(x - s * 3, y - 6 + i * 5, x - s * 12, y - 7 + i * 5, "ffcfa4", 3)


def sorry(p, x, y, t):
    """The little one, close by. It knows exactly what it did."""
    for dx, dy, r in ((30, 18, 22), (-30, 18, 22), (8, -24, 20), (0, 4, 38)):
        puff(p, x + dx, y + dy, r)
    for s in (-1, 1):
        ex, ey = x + s * 15, y - 2
        p.blob(ex, ey, 13, 13, INK)
        p.blob(ex, ey, 11, 11, "fff8c8")
        p.blob(ex + (-1, 6)[t], ey + (6, 4)[t], 5, 5, INK)
        p.rect(ex + (-4, 3)[t], ey + (3, 1)[t], 3, 3, "ffffff")
        # brows that go up in the middle
        p.poly([(ex - 15, ey - 14), (ex + 15, ey - 14), (ex + 15, ey - (4 if s > 0 else 12)), (ex - 15, ey - (12 if s > 0 else 4))], "8fa032")
        p.line(ex - 12, ey - (11 if s > 0 else 3), ex + 12, ey - (3 if s > 0 else 11), "3f5218", 3)
        p.blob(x + s * 31, y + 14, 6, 4, "e8a05a")
    p.line(x - 5, y + 18, x + 5, y + 18, INK, 2)


def recipe(t):
    """0 it holds out what it took, 1 it looks away, 2 and 3 the card comes and is turned over, 4 there it is."""
    p = Paint(HALF_W, HALF_H, 8)
    wood(p)
    if t < 2:
        # the edge of the table, two eyes behind it
        p.rect(0, 0, HALF_W, 60, "e8963a")
        for x in range(0, HALF_W, 13):
            p.rect(x, 0, 1, 60, "c8742e")
        sorry(p, 160, 42, t)
        p.rect(0, 100, HALF_W, 35, "8f5733")
        p.rect(0, 100, HALF_W, 2, "f4c47a")
        up = 74 + t
        notes(p, 128, up)
        for s in (-1, 1):
            puff(p, 160 + s * 35, up + 30, 9)
    else:
        notes(p, 14, 30)
        if t == 2:
            card(p, 118, 16, True)
            hand(p, 284, 70)
        elif t == 3:  # half way over
            p.rect(196, 14, 16, 108, INK)
            p.rect(198, 15, 12, 106, "d9b47c")
            p.rect(198, 15, 3, 106, "ecd0a0")
            hand(p, 220, 72)
        else:
            card(p, 118, 16, False)
    glow(p, 200, 60, 200, 110, "ffb04a", 0.2)
    return twice(p)


# Somebody has held a pen. Strokes on a grid of 4 by 6, the second line of a letter after a None
PEN = {
    "N": [(0, 6), (0, 0), (4, 6), (4, 0)],
    "o": [(2, 2), (0, 3), (0, 5), (2, 6), (4, 5), (4, 3), (2, 2)],
    "d": [(4, 3), (2, 2), (0, 3), (0, 5), (2, 6), (4, 5), None, (4, -1), (4, 6)],
    "l": [(1, -1), (1, 5), (2, 6)],
    "e": [(0, 4), (4, 4), (4, 3), (2, 2), (0, 3), (0, 5), (2, 6), (4, 6)],
    "B": [(0, 6), (0, 0), (3, 0), (4, 1), (3, 3), (0, 3), None, (3, 3), (4, 4), (4, 5), (3, 6), (0, 6)],
    "y": [(0, 2), (2, 5), None, (4, 2), (1, 8)],
    "z": [(0, 2), (4, 2), (0, 6), (4, 6)],
}


def pen(p, text, x, y, k, col="2a2a6a", thick=2):
    for n, ch in enumerate(text):
        if ch == " ":
            x += 3 * k
            continue
        was = None
        hop = (0, 1, 0, -1)[n % 4]
        for at in PEN[ch]:
            if at and was:
                p.line(x + was[0] * k, y + was[1] * k + hop, x + at[0] * k, y + at[1] * k + hop, col, thick)
            was = at
        x += (3.4 if ch == "l" else 5.6) * k
    return x


PW, PH = 176, 92


def everybody():
    """The picture. Nobody is behind anything, and everybody looks into the lens."""
    q = Paint(PW, PH, 5)
    q.rect(0, 0, PW, PH, "f0a044")
    for x in range(0, PW, 13):
        q.rect(x, 0, 1, PH, "d8843a")
    q.rect(0, 0, PW, 12, "d8843a")
    cast(q, "things", "coo", "idle", 0, 47, 102)
    cast(q, "things", "cook", "stand", 0, 121, 58)
    cast(q, "things", "hog", "idle", 0, 24, 131)
    cast(q, "things", "champ", "clean", 0, 154, 131)
    for name, x, y in (("jarl", 28, 108), ("spider", 60, 104), ("ink", 119, 105), ("coach", 149, 104)):
        cast(q, "heroes", name, "idle", 0, x, y, cut=17 if name == "jarl" else 0)
    little(q, 90, 88, "happy")
    ramen(q, 90, 102)
    glow(q, PW / 2, 40, PW * 0.7, 74, "ffe0a0", 0.3)
    return q


def polaroid(p, x, y, seen):
    """`seen` is how much of it has come up, 0 to 4."""
    p.rect(x + 4, y + 5, PW + 16, PH + 32, "3a2030")
    p.rect(x - 1, y - 1, PW + 18, PH + 34, INK)
    p.rect(x, y, PW + 16, PH + 32, "fbf6ea")
    p.rect(x, y + PH + 28, PW + 16, 4, "dccfc0")
    p.rect(x + 7, y + 7, PW + 2, PH + 2, "b8a898")
    art = everybody().a[..., :3].astype(float)
    k = (0, 0.18, 0.5, 0.82, 1)[seen]
    art = np.array((44, 36, 58)) * (1 - k) + art * k
    high = max(0, min(PH, p.h - y - 8))
    p.a[y + 8 : y + 8 + high, x + 8 : x + 8 + PW, :3] = art[:high].astype(np.uint8)
    if seen == 4:
        pen(p, "Noodle Boyz", x + 40, y + PH + 13, 1.9)


def photo(t):
    """0 and 1 it is held up and says click, 2 to 6 it comes up slowly, and then somebody has written on it."""
    p = Paint(HALF_W, HALF_H, 8)
    if t < 2:
        a = everybody().a
        p.a[:] = np.repeat(np.repeat(a, 2, 0), 2, 1)[40 : 40 + HALF_H, 16 : 16 + HALF_W]
        # through the finder
        for x, y, sx, sy in ((26, 16, 1, 1), (294, 16, -1, 1), (26, 118, 1, -1), (294, 118, -1, -1)):
            p.line(x, y, x + sx * 16, y, "ffffff", 2)
            p.line(x, y, x, y + sy * 16, "ffffff", 2)
        if t:
            p.a[..., :3] = (p.a[..., :3] * 0.15 + 255 * 0.85).astype(np.uint8)
        return twice(p)
    wood(p)
    polaroid(p, 64, 5, t - 2)
    return twice(p)


def wall(t):
    """The frame that has been empty since the first scene. 0 it is, 1 the picture is on its way, 2 it hangs, 3 crooked, of course."""
    p = Paint(HALF_W, HALF_H, 8)
    p.rect(0, 0, HALF_W, HALF_H, "e8963a")
    for x in range(0, HALF_W, 13):
        p.rect(x, 0, 1, HALF_H, "c8742e")
    from tale_photos import framed

    for n, (x, y) in enumerate(((34, 34), (34, 94), (286, 34), (286, 94))):
        framed(p, n, x, y)
    x, y, w, h = 62, 4, PW + 20, PH + 36
    p.rect(x - 5, y - 4, w + 10, h + 6, INK)
    p.rect(x - 4, y - 3, w + 8, h + 4, "9a5a2c")
    p.rect(x - 4, y - 3, w + 8, 2, "ffd070")
    p.rect(x - 1, y, w + 2, h - 2, "3a2f58")
    if t == 0:
        for i in range(0, w - 20, 9):
            p.rect(x + 10 + i, y + h - 20, 4, 2, "4a3f70")
    else:
        polaroid(p, x + 1, y + (56, 14, 1)[t - 1], 4)
    glow(p, 160, 60, 200, 100, "ffb04a", 0.24)
    return twice(p)


WALK = 8


def home(t):
    """Four friends on the old street. It is late, it is cold, and nobody hurries."""
    p = Paint(HALF_W, HALF_H, 21)
    p.bands([(0, "0b0d2c"), (40, "1a1650"), (76, "3a2470"), (100, "6a3a84")])
    for _ in range(70):
        p.dot(p.r.randrange(HALF_W), p.r.randrange(70), p.r.choice(["5a63b0", "8fa0e8", "e8ecff"]))
    p.blob(262, 22, 9, 9, "fff6d8")
    p.blob(259, 20, 3, 2, "e8dcb8")
    # a row of houses that comes round again after one circle of steps
    for k in range(-1, 5):
        x = k * 80 - t * 80 // WALK
        p.rect(x, 50, 79, 56, "40307e")
        p.rect(x, 50, 79, 2, "5a48a0")
        p.poly([(x - 3, 51), (x + 8, 40), (x + 70, 40), (x + 82, 51)], "2a1f5c")
        for dx, lit in ((8, 1), (56, 0)):
            p.rect(x + dx, 60, 15, 17, "1c1444")
            p.rect(x + dx + 1, 61, 13, 15, "ffb84a" if lit else "2c2260")
            p.rect(x + dx + 7, 61, 1, 15, "1c1444")
        p.rect(x + 28, 72, 14, 33, "1c1444")
    for k in range(-1, 5):
        x = k * 80 - t * 80 // WALK
        p.rect(x + 40, 46, 2, 60, "120b2b")
        p.rect(x + 36, 42, 10, 8, "120b2b")
        p.rect(x + 38, 44, 6, 5, "ffe27a")
    p.rect(0, 104, HALF_W, 31, "3a2a6a")
    p.rect(0, 104, HALF_W, 1, "8a6ac0")
    for k in range(-1, 21):
        x = k * 20 - (t * 80 // WALK) % 20
        for row in range(3):
            p.rect(x + row * 7, 109 + row * 8, 11, 1, "54408a")
    for k in range(-1, 5):
        x = k * 80 - t * 80 // WALK + 41
        glow(p, x, 46, 26, 22, "ffd36e", 0.5)
        glow(p, x, 108, 40, 14, "ffb04a", 0.4)
    for i, (name, x) in enumerate((("jarl", 108), ("coach", 146), ("ink", 180), ("spider", 214))):
        cast(p, "heroes", name, "run", t + i * 3, x, 116)
    # somebody could not wait until he was home
    for k, r in enumerate((5, 4, 3)):
        puff(p, 124 - k * 8 - t, 60 - k * 8, r)
    return twice(p)


__all__ = ["recipe", "photo", "wall", "home", "WALK", "math"]
