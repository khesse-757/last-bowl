"""The block at night: three houses with the front taken off, alleys, and the gym at the end. As wide as the scene. `block.py <out dir>`"""
import sys
from pathlib import Path

from paint import Paint

W, FLOOR = 2112, 234
INK, WARM = "1a1030", "ffcf6a"
# wall, stripe, wood: quiet enough to stand behind a fight, and every floor another color
ROOMS = [("4a2a5e", "553070", "7a3c5c"), ("23486a", "28537a", "4a3a78"), ("6a2f4c", "783656", "8a4a4a"), ("2a5a58", "306864", "3c4a7a"), ("5a3a2e", "684436", "7a3c5c")]


def sofa(p, x, y, c="8a3a5a", l="a84c6c"):
    p.rect(x, y - 24, 62, 24, INK)
    p.rect(x + 2, y - 22, 58, 12, c)
    p.rect(x + 2, y - 22, 58, 2, l)
    p.rect(x + 8, y - 12, 46, 8, l)
    for q in (0, 52):
        p.rect(x + q, y - 17, 10, 17, INK)
        p.rect(x + q + 1, y - 16, 8, 13, c)


def shelf(p, x, y):
    p.rect(x, y - 42, 40, 42, INK)
    p.rect(x + 2, y - 40, 36, 38, "5a3450")
    for r in range(3):
        q = x + 4
        while q < x + 32:
            w, h = p.r.choice((2, 3, 4)), p.r.randrange(6, 10)
            p.rect(q, y - 29 + r * 13 - h, w, h, p.r.choice(("b84a5c", "3f8a94", "c08a3a", "7a58b0")))
            q += w + 1
        p.rect(x + 2, y - 29 + r * 13, 36, 2, INK)


def telly(p, x, y):
    p.rect(x + 4, y - 10, 32, 10, "5a3450")
    p.rect(x, y - 34, 40, 25, INK)
    p.rect(x + 3, y - 31, 34, 19, "3a7a9a")
    p.poly([(x + 3, y - 12), (x + 20, y - 31), (x + 30, y - 31), (x + 13, y - 12)], "58a0b8")


def plant(p, x, y):
    p.rect(x + 5, y - 10, 12, 10, "a85a3c")
    p.rect(x + 4, y - 12, 14, 3, "c87048")
    for dx, dy, r in ((4, 20, 6), (17, 21, 6), (11, 28, 8), (8, 18, 5)):
        p.blob(x + dx, y - dy, r, r, "2a6a50")
        p.blob(x + dx - 1, y - dy - 2, r - 3, r - 3, "3f8a5c")


def bed(p, x, y):
    p.rect(x, y - 30, 5, 30, INK)
    p.rect(x, y - 16, 74, 12, INK)
    p.rect(x + 5, y - 20, 68, 10, "4a6ab0")
    p.rect(x + 5, y - 20, 68, 3, "6a8ad0")
    p.rect(x + 7, y - 25, 18, 7, "d8c8e8")
    p.rect(x + 70, y - 14, 4, 14, INK)


def counter(p, x, y):
    p.rect(x, y - 26, 84, 26, INK)
    for k in range(3):
        p.rect(x + 2 + k * 27, y - 21, 25, 19, "3a5a80")
        p.rect(x + 13 + k * 27, y - 18, 4, 2, "c0a060")
    p.rect(x - 2, y - 27, 88, 5, "a8b0d0")
    p.rect(x + 10, y - 38, 16, 11, "b85a4a")
    p.rect(x + 6, y - 36, 24, 2, "d87a5a")


def window(p, x, y):
    p.rect(x - 2, y - 2, 30, 34, INK)
    p.rect(x, y, 26, 30, "1c2a6a")
    p.rect(x, y + 18, 26, 12, "4a2a78")
    p.blob(x + 18, y + 8, 4, 4, "ffe9b8")
    p.rect(x + 12, y, 2, 30, "c8b0e0")
    p.rect(x, y + 14, 26, 2, "c8b0e0")
    p.poly([(x - 5, y - 3), (x + 6, y - 3), (x, y + 30), (x - 5, y + 30)], "a03a58")
    p.poly([(x + 20, y - 3), (x + 31, y - 3), (x + 31, y + 30), (x + 26, y + 30)], "a03a58")


def picture(p, x, y):
    p.rect(x, y, 20, 15, "b88a3a")
    p.rect(x + 2, y + 2, 16, 11, "2a4a7a")
    p.blob(x + 10, y + 9, 5, 3, "d8a050")  # a bowl, of course
    p.rect(x + 5, y + 5, 11, 3, "e8c070")


FURNITURE = (sofa, shelf, telly, plant, bed, counter)


def bulb(p, x, y):
    p.rect(x, y, 1, 9, INK)
    p.poly([(x - 7, y + 14), (x + 8, y + 14), (x + 4, y + 8), (x - 3, y + 8)], "c08a3a")
    p.rect(x - 3, y + 14, 7, 2, WARM)


def house(p, x, w, floors, brick, lit):
    """`floors` are the floors from the top down. The last one is the street."""
    top = floors[0] - 56
    p.rect(x - 8, top, w + 16, FLOOR - top, INK)
    for y in range(max(0, top), FLOOR, 6):  # what is left of the front, on both sides
        for s in (x - 7, x + w + 1):
            p.rect(s, y, 7, 5, brick)
            p.rect(s, y, 7, 1, lit)
    above = top
    for n, y in enumerate(floors):
        wall, stripe, wood = ROOMS[(n + w) % len(ROOMS)]
        p.rect(x, above, w, y - above, wall)
        for k in range(x + 6, x + w, 14):
            p.rect(k, above, 5, y - above - 8, stripe)
        p.rect(x, y - 8, w, 8, wood)
        p.rect(x, y - 8, w, 1, "c08a90")
        p.rect(x, above, w, 5, INK)
        things = list(FURNITURE)
        p.r.shuffle(things)
        room = w // max(1, w // 120)
        for k, qx in enumerate(range(x, x + w - 60, room)):
            if y - above > 46:
                window(p, qx + 74, max(above + 9, y - 46))
                if k % 2:
                    picture(p, qx + 46, max(above + 10, y - 44))
            things[k % len(things)](p, qx + 14, y - 1)
            bulb(p, qx + 60, above + 4)
        above = y
    for y in floors[:-1]:  # torn off boards at the edges
        p.rect(x, y, w, 8, INK)
        p.rect(x, y + 1, w, 5, "6a3c58")
    if top > 0:  # a roof, sawn off like the rest
        p.rect(x - 14, top - 10, w + 28, 12, INK)
        for k in range(x - 12, x + w + 10, 12):
            p.rect(k, top - 8, 10, 8, "a83a4c")
            p.rect(k, top - 8, 10, 2, "d8586a")


def alley(p, x, w):
    """Between the houses: a fence, bins, and somebody's laundry."""
    for k in range(x, x + w, 9):
        h = 44 + (k * 7) % 5
        p.rect(k, FLOOR - h, 8, h, INK)
        p.rect(k + 1, FLOOR - h + 1, 6, h, "4a3068")
        p.rect(k + 1, FLOOR - h + 1, 1, h, "6a4488")
    p.rect(x, FLOOR - 34, w, 4, "35224e")
    for k in range(w):
        p.dot(x + k, 92 + 16 * (4 * (k / w) * (1 - k / w)), "2a1c40")
    for i, k in enumerate(range(14, w - 18, 24)):
        y = 93 + 16 * (4 * (k / w) * (1 - k / w))
        c = ("c84a68", "e8d8c0", "3f8a94", "d89a3a")[i % 4]
        p.rect(x + k - 1, y, 16, 20, INK)
        p.rect(x + k, y + 1, 14, 18, c)
        p.rect(x + k + 5, y + 15, 4, 5, INK)


def gym(p, x):
    """Tiles, lockers, a crowd, and pictures of somebody very big."""
    w = W - x
    p.rect(x, 0, w, FLOOR, "2a2a5c")
    for y in range(0, FLOOR, 12):
        for k in range(x + (y // 12 % 2) * 9, W, 18):
            p.rect(k, y, 17, 11, "30326a" if (k + y) % 5 else "383c7a")
    p.rect(x, 128, w, 5, "c89a3a")
    p.rect(x, 0, 14, FLOOR, INK)
    for i, k in enumerate(range(x + 26, W - 30, 34)):  # lockers
        c, l = (("5a3a8a", "7450a8"), ("2f6a8a", "4488a8"))[i % 2]
        p.rect(k, 74, 32, 54, INK)
        p.rect(k + 2, 76, 28, 52, c)
        p.rect(k + 2, 76, 28, 2, l)
        for r in range(3):
            p.rect(k + 8, 82 + r * 4, 16, 1, INK)
        p.rect(k + 25, 100, 3, 7, "d8c070")
        if i % 4 == 1:  # one does not shut
            p.rect(k + 8, 104, 12, 24, "e8d8c0")
            p.rect(k + 10, 108, 8, 2, "8fa032")
    for k in range(x + 90, W - 80, 170):  # posters
        p.rect(k, 14, 46, 54, INK)
        p.rect(k + 2, 16, 42, 50, "c83a58")
        p.rect(k + 2, 16, 42, 8, "ffc145")
        p.blob(k + 23, 38, 8, 9, "a02cc8")
        p.rect(k + 17, 35, 5, 3, "ffe8c0")
        p.rect(k + 25, 35, 5, 3, "ffe8c0")
        p.blob(k + 23, 62, 18, 14, "e89a70")
        p.rect(k + 2, 60, 42, 6, "f5a878")
    # the whole neighborhood came to see it
    for row, (y, c, l) in enumerate(((158, "3a2468", "54368c"), (178, "2e1c56", "46307c"), (200, "231446", "38246a"))):
        p.rect(x + 14, y + 10, w, 40, INK if row == 2 else c)
        for k in range(x + 24 + row * 9, W, 21):
            r = 7 + p.r.randrange(3)
            q = y + p.r.randrange(-3, 4)
            p.blob(k, q + 3, r, r, l)
            p.blob(k + 1, q + 5, r - 1, r - 1, c)
            p.rect(k - r, q + 8, r * 2, 14, c)
            kind = p.r.randrange(4)
            if kind == 0:  # ears
                p.poly([(k - r, q - 1), (k - r + 5, q - 1), (k - r, q - 9)], c)
                p.poly([(k + r, q - 1), (k + r - 5, q - 1), (k + r, q - 9)], c)
            elif kind == 1:  # a big foam finger
                p.rect(k + r - 2, q - 14, 6, 16, "a07a30" if row else "c8983a")
            p.rect(k - 3, q + 2, 2, 2, "d8c070")
            p.rect(k + 2, q + 2, 2, 2, "d8c070")
    p.rect(x + 14, 222, w, 12, "4a2a5e")
    p.rect(x + 14, 222, w, 2, "8a5aa0")


p = Paint(W, 270, 71)
alley(p, -4, 74)
alley(p, 428, 114)
alley(p, 876, 116)
alley(p, 1426, 70)
house(p, 70, 350, (72, 126, 180, FLOOR), "8a3a50", "b05068")
house(p, 550, 320, (126, 180, FLOOR), "35608a", "4a80a8")
house(p, 1000, 420, (72, 126, 180, FLOOR), "8a5a34", "b07a44")
gym(p, 1492)
p.a[FLOOR + 1 :, :] = 0
p.save(Path(sys.argv[1]) / "block-lane.png")
