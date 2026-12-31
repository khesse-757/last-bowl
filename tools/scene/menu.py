"""The menu: a quiet street at dusk with one warm shop on it. `menu.py <out dir>`"""
import json
import sys
from pathlib import Path

from paint import Paint
from street import CROWNS, fence, lamp, paving, pile, tree

FONT = json.loads((Path(__file__).resolve().parents[2] / "src/ui/font.json").read_text())
INK = "1a1030"
# the middle of the shop. `src/render/menuSet.ts` and the poster in `style.css` stand on the same spot
X, W = 600, 180
RIDGE, EAVE, FOOT = 88, 112, 211


def letters(p, text, cx, y, col, k=2):
    """The game's own lettering."""
    x = round(cx - (sum(len(FONT[c]) + 1 for c in text) - 1) * k / 2)
    for c in text:
        for i, bits in enumerate(FONT[c]):
            for row in range(8):
                if bits >> row & 1:
                    p.rect(x + i * k, y + row * k, k, k, col)
        x += (len(FONT[c]) + 1) * k


def flower(p, x, y):
    for dx, dy in ((0, -7), (5, -5), (7, 0), (5, 5), (-5, 5), (-7, 0), (-5, -5)):
        p.line(x + dx * 0.5, y + dy * 0.5, x + dx, y + dy, "ffe9a0")
        p.rect(x + dx - 0.5, y + dy - 0.5, 2, 2, "fffbe6")
    p.blob(x + 0.5, y + 0.5, 2.6, 2.6, "ff9a3c")


def pane(p, x, y, w, h):
    """A big warm window, brightest where the kitchen is."""
    p.rect(x - 3, y - 3, w + 6, h + 6, INK)
    p.rect(x - 2, y - 2, w + 4, h + 4, "b8703c")
    p.rect(x, y, w, h, "ffb648")
    p.rect(x, y, w, h // 3, "ffd36e")
    p.rect(x, y + h - 9, w, 9, "f0902c")
    p.rect(x - 4, y + h + 2, w + 8, 3, "d89a5c")


def shop(p):
    x0, x1 = X - W // 2, X + W // 2
    # the wall: old red boards, darker under the roof
    p.rect(x0 - 1, EAVE, W + 2, FOOT - EAVE, INK)
    p.rect(x0, EAVE, W, FOOT - EAVE, "a23f48")
    for y in range(EAVE + 6, FOOT, 7):
        p.rect(x0, y, W, 1, "7d2c40")
        for _ in range(7):
            p.rect(p.r.randrange(x0, x1 - 16), y - 3, p.r.randrange(7, 16), 1, "bd5650")
    p.rect(x0, EAVE, W, 6, "6a2338")
    for x in (x0, x1 - 6):
        p.rect(x, EAVE, 6, FOOT - EAVE, "5a2a34")
        p.rect(x, EAVE, 1, FOOT - EAVE, "9a5a4a")
    # chimney, then a low wide roof that lifts at the corners
    p.rect(X + 52, RIDGE - 18, 15, 26, INK)
    p.rect(X + 53, RIDGE - 17, 13, 25, "8a4048")
    p.rect(X + 53, RIDGE - 17, 4, 25, "b0605a")
    p.rect(X + 50, RIDGE - 21, 19, 5, "c89a8a")
    for y in range(RIDGE, EAVE + 5):
        u = (y - RIDGE) / (EAVE + 4 - RIDGE)
        half = 74 + 30 * u**1.6
        p.rect(X - half - 1, y, half * 2 + 2, 1, INK)
        p.rect(X - half, y, half * 2, 1, ("4a3a78", "3a2c62", "3a2c62", "2c2150")[(y - RIDGE) % 4])
        if (y - RIDGE) % 4 == 0:
            for k in range(int(X - half) + ((y - RIDGE) // 4 % 2) * 4, int(X + half), 8):
                p.rect(k, y, 1, 3, "2c2150")
                if p.r.random() < 0.25:
                    p.rect(k + 1, y, 6, 1, "6a56a0")
    p.rect(X - 77, RIDGE - 3, 154, 4, INK)
    p.rect(X - 76, RIDGE - 2, 152, 2, "6a56a0")
    p.rect(X - 105, EAVE + 5, 210, 2, INK)
    for s in (-1, 1):
        p.line(X + s * 103, EAVE + 3, X + s * 108, EAVE - 3, "3a2c62", 3)
    # the sign
    p.rect(X - 71, 119, 142, 24, INK)
    p.rect(X - 69, 121, 138, 20, "8f1c34")
    p.rect(X - 69, 121, 138, 1, "e5384f")
    p.rect(X - 69, 140, 138, 1, "5a1026")
    flower(p, X - 58, 130)
    letters(p, "DANDELION", X + 7, 123, "ffe9a0")
    # the window, with the pot and whoever stirs it
    wx = X - 74
    pane(p, wx, 154, 78, 36)
    p.rect(wx + 5, 163, 24, 2, "a8541c")
    for i in range(4):
        p.rect(wx + 6 + i * 6, 158, 4, 5, ("c2451c", "8a3a16", "d9772a")[i % 3])
    p.blob(wx + 54, 185, 14, 9, "6a2a1a")
    p.rect(wx + 40, 176, 29, 4, "8a3c20")
    p.blob(wx + 34, 166, 5, 5, "7a3018")
    p.rect(wx + 28, 170, 12, 20, "7a3018")
    p.rect(wx + 29, 160, 10, 3, "fff0d0")
    p.rect(wx, 154 + 36 - 1, 78, 1, "c86a1c")
    p.rect(wx + 38, 154, 1, 36, "b8703c")
    # the door: open, warm, with a cloth over it
    dx = X + 26
    p.rect(dx - 3, 151, 46, FOOT - 151, INK)
    p.rect(dx - 2, 152, 44, FOOT - 152, "b8703c")
    p.rect(dx, 154, 40, FOOT - 154, "ffb648")
    p.rect(dx, 190, 40, FOOT - 190, "f0902c")
    for k in range(4):
        p.rect(dx + k * 10, 154, 9, 19 + (k % 2), "2f5aa8" if k % 2 else "3a6ac0")
        p.rect(dx + k * 10, 154, 9, 2, "7aa8f0")
        p.blob(dx + k * 10 + 4.5, 164, 2, 2, "dfe9ff")
    p.rect(dx - 6, FOOT - 1, 52, 4, "c9a08a")
    # a red lantern under each end of the roof
    for x in (X - 97, X + 97):
        p.rect(x, EAVE + 5, 1, 7, INK)
        p.blob(x + 0.5, EAVE + 20, 7, 9, INK)
        p.blob(x + 0.5, EAVE + 20, 6, 8, "e5384f")
        p.blob(x - 0.5, EAVE + 19, 3.6, 6, "ff8a4a")
        p.rect(x - 3, EAVE + 11, 7, 2, "ffc145")
        p.rect(x - 3, EAVE + 27, 7, 2, "ffc145")


def pool(p):
    """What falls out of the door and the window onto the stones, in three hard steps."""
    for half, k in ((112, 0.10), (84, 0.12), (52, 0.12)):
        for y in range(216, 256):
            u = (y - 216) / 40
            reach = half * (0.72 + 0.4 * u) * (1 - max(0, u - 0.7) * 1.6)
            a, b = round(X - reach), round(X + reach)
            row = p.a[y, a:b, :3].astype(float)
            p.a[y, a:b, :3] = row + ([255, 176, 84] - row) * k


def main():
    p = Paint(960, 270, 40)
    fence(p, 0, 486)
    fence(p, 722, 960)
    tree(p, 754, CROWNS[0])
    tree(p, 60, CROWNS[1])
    shop(p)
    paving(p, 960)
    p.rect(X + 20, 206, 52, 9, "c9a08a")
    p.rect(X + 20, 206, 52, 1, "ffd8a0")
    p.rect(X - 90, 203, 104, 4, "5a2a34")
    pool(p)
    for x, w, h in ((754, 56, 12), (60, 50, 11), (340, 26, 5), (446, 30, 6)):
        pile(p, x, w, h)
    lamp(p, 826)
    p.save(Path(sys.argv[1]) / "menu-lane.png")


main()
