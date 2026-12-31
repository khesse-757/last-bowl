"""The old street where it ends: the Dandelion with its lights out on the left, the cheese shop on the right, a wall at each end. `finale.py <out dir>`"""
import json
import math
import sys
from pathlib import Path

from paint import Paint

W, FLOOR, ROOF = 960, 234, 122
INK = "1a1030"


def window(p, x, y, w=26, h=30, lit=False):
    p.rect(x - 2, y - 2, w + 4, h + 4, INK)
    p.rect(x, y, w, h, "ffcf6a" if lit else "28306e")
    if not lit:
        p.poly([(x, y + h), (x + w * 0.6, y), (x + w * 0.9, y), (x + w * 0.3, y + h)], "3a4488")
    p.rect(x + w // 2 - 1, y, 2, h, "c89ab8")
    p.rect(x, y + h // 2, w, 2, "c89ab8")
    p.rect(x - 4, y + h + 2, w + 8, 3, "e8a0b8")


FONT = json.loads((Path(__file__).resolve().parents[2] / "src/ui/font.json").read_text())


def letters(p, text, x, y, col, k=1):
    """The game's own lettering. Never the sign of a real place."""
    for c in text:
        for i, bits in enumerate(FONT[c]):
            for row in range(8):
                if bits >> row & 1:
                    p.rect(x + i * k, y + row * k, k, k, col)
        x += (len(FONT[c]) + 1) * k


def front(p, x, w, wall, line, roof, tile):
    p.rect(x, ROOF, w, FLOOR - ROOF, INK)
    p.rect(x + 2, ROOF, w - 4, FLOOR - ROOF, wall)
    for r, y in enumerate(range(ROOF + 14, FLOOR, 7)):
        for k in range(x + 2 + (r % 2) * 8, x + w - 10, 16):
            if p.r.random() < 0.45:
                p.rect(k, y, 11, 1, line)
    # a flat roof with a lip: the top edge is where you stand
    p.rect(x - 2, ROOF, w + 4, 13, INK)
    p.rect(x, ROOF + 1, w, 10, roof)
    p.rect(x, ROOF + 1, w, 2, tile)
    for k in range(x, x + w - 3, 14):
        p.blob(k + 7, ROOF + 12, 6, 4, roof)
        p.rect(k + 3, ROOF + 10, 8, 1, tile)


def dandelion(p, x, y):
    for i in range(12):
        a = i / 12 * math.tau
        p.line(x + math.cos(a) * 3, y + math.sin(a) * 3, x + math.cos(a) * 8, y + math.sin(a) * 8, "ffe9a0")
        p.rect(x + math.cos(a) * 9 - 1, y + math.sin(a) * 9 - 1, 2, 2, "ffffff")
    p.blob(x, y, 2.6, 2.6, "ff9a3c")
    p.line(x, y + 4, x, y + 15, "8fd06a", 2)


def wall(p, x, w):
    p.rect(x, 0, w, FLOOR, INK)
    for r, y in enumerate(range(0, FLOOR, 10)):
        for k in range(x - (r % 2) * 9, x + w, 18):
            a, b = max(x + 2, k), min(x + w - 2, k + 16)
            if b > a:
                p.rect(a, y, b - a, 8, "7a3450")
                p.rect(a, y, b - a, 1, "a8506a")


def step(p, x):
    """A crate stack with a board on top, at the height the scene says."""
    p.rect(x - 28, 180, 56, 8, INK)
    p.rect(x - 27, 181, 54, 5, "a8663a")
    p.rect(x - 27, 181, 54, 1, "f0b070")
    for s in (-20, 14):
        p.rect(x + s, 188, 6, FLOOR - 188, INK)
        p.rect(x + s + 1, 188, 4, FLOOR - 188, "7a4630")


p = Paint(W, 270, 88)
# the backs of the houses behind
for x, top, w, c, l in ((34, 66, 90, "2c2258", "3a2e70"), (118, 44, 104, "322660", "40327c"), (330, 58, 100, "2c2258", "3a2e70"), (426, 40, 92, "322660", "40327c"), (640, 60, 90, "2c2258", "3a2e70")):
    p.rect(x, top, w, FLOOR - top, c)
    p.poly([(x - 6, top + 2), (x + w * 0.5, top - 24), (x + w + 6, top + 2)], "241a48")
    for y in range(top + 12, 116, 24):
        for k in range(x + 12, x + w - 14, 24):
            p.rect(k, y, 9, 13, l if p.r.random() < 0.7 else "c8883a")
# the shop. Dark, for the first time in a hundred years
front(p, 95, 230, "7a3448", "94485a", "a83a58", "e86a80")
p.rect(146, 134, 142, 26, INK)
p.rect(148, 136, 138, 22, "3a1c4a")
p.rect(148, 136, 138, 1, "6a3a72")
dandelion(p, 162, 145)
letters(p, "DANDELION", 177, 140, "ffd98a", 2)
window(p, 116, 168, 34, 34)
window(p, 262, 168, 34, 34)
p.rect(180, 166, 58, FLOOR - 166, INK)
p.rect(183, 169, 52, FLOOR - 169, "4a2440")
for k in range(5):  # the cloth over the door
    p.rect(182 + k * 11, 164, 10, 17, "2f5aa8" if k % 2 else "3a6ac0")
p.rect(207, 181, 2, FLOOR - 181, INK)
for x in (108, 316):
    p.rect(x - 1, 134, 2, 9, INK)
    p.blob(x, 150, 7, 9, INK)
    p.blob(x, 150, 6, 8, "8a3248")
# next door: cheese, since some other owner
front(p, 445, 230, "2f5a72", "42708a", "3a7a6a", "7ac8a8")
p.rect(480, 138, 160, 20, INK)
p.rect(482, 140, 156, 16, "e8b83a")
for k in range(5):
    p.blob(500 + k * 30, 148, 8, 6, "c98a24")
    p.blob(502 + k * 30, 147, 2, 2, "8a5a14")
window(p, 462, 170, 58, 34)
for k in range(3):
    p.poly([(466 + k * 18, 202), (480 + k * 18, 202), (480 + k * 18, 193)], "d8a03a")
window(p, 604, 170, 44, 34)
p.rect(546, 168, 40, FLOOR - 168, INK)
p.rect(549, 171, 34, FLOOR - 171, "3a7a6a")
p.rect(553, 176, 26, 22, "28306e")
p.rect(576, 206, 3, 6, "ffd45a")
for x in (60, 385, 710):
    step(p, x)
wall(p, 0, 30)
wall(p, 730, W - 730)
p.a[FLOOR + 1 :, :] = 0
p.save(Path(sys.argv[1]) / "finale-lane.png")
