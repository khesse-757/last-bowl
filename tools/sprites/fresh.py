"""Clear the Air: crates and tanks of fresh air under balloons, and three medals nobody will wear at work."""
import math

from convoy import WOOD, box
from px import Px

DARK = "120b2b"
AIR = ["2a7fb8", "5be3d8", "c8fff4"]
CLOUD = ["a8d8ec", "ffffff"]
W, H, CX, FOOT = 52, 82, 26, 76


def balloon(p, x, y, r, ramp, to):
    p.limb((x, y + r), to, 0.7, 0.7, ["f7eedd"])
    p.ellipse(x, y, r, r * 1.16, ramp, edge=DARK)
    p.poly([(x - 2.4, y + r * 1.1 + 3), (x + 2.4, y + r * 1.1 + 3), (x, y + r * 1.1 - 1)], ramp[:2], edge=DARK)
    p.ellipse(x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.32, ["ffffff"])


def cloud(p, x, y, k=1.0, ramp=CLOUD):
    for dx, dy, r in ((-5, 1.5, 3.6), (0, -1.5, 4.6), (5, 1.5, 3.6), (0, 2.4, 3.6)):
        p.ellipse(x + dx * k, y + dy * k, r * k, r * k, ramp)


def crate(t):
    p = Px(W, H)
    s = math.sin(t * math.pi / 2) * 1.6
    balloon(p, CX - 10 + s, 18, 10, ["b8326a", "ff4f9a", "ffb3d4"], (CX - 8, 50))
    balloon(p, CX + 10 + s * 0.6, 22, 10, ["0f8f9c", "5be3d8", "c8fff4"], (CX + 8, 50))
    x, y = CX + s * 0.4, FOOT - 26
    box(p, x - 14, y, 28, 26, WOOD)
    for k in (0, 1):  # boards across and one nailed over them
        box(p, x - 14, y + k * 20, 28, 6, WOOD[-2:])
    p.limb((x - 9, y + 19), (x + 9, y + 7), 2.4, 2.4, WOOD[-2:], edge=DARK)
    return p.finish(DARK)


def tank(t):
    p = Px(W, H)
    s = math.sin(t * math.pi / 2) * 1.6
    balloon(p, CX + s, 19, 13, ["c8782a", "ffc857", "fff0b0"], (CX, 46))
    x, y = CX + s * 0.4, FOOT - 15
    p.limb((x - 9, y), (x + 9, y), 13, 13, AIR, edge=DARK)
    p.ellipse(x, y - 14, 4, 3, ["8a8ab0", "e4ecfa"], edge=DARK)
    for d in (-1, 1):
        p.limb((x + d * 13, y - 10), (x + d * 13, y + 10), 1.4, 1.4, ["fff7e2"])
    cloud(p, x, y, 1.15, ["ffffff"])
    return p.finish(DARK)


METAL = {"bronze": ["8a4426", "d07a3c", "ffc08a"], "silver": ["6a7294", "b0bede", "ffffff"], "gold": ["c8782a", "ffc857", "fff6c0"]}


def medal(kind, t):
    p = Px(64, 84)
    for d, c in ((-1, ["b8264a", "ff5f6b"]), (1, ["2a5fb0", "5fa8ff"])):
        p.poly([(32 + d * 4, 44), (32 + d * 22, 6), (32 + d * 10, 6), (32 - d * 6, 38)], c, edge=DARK)
    m = METAL[kind]
    p.ellipse(32, 54, 24, 24, m[:2], edge=DARK)
    p.ellipse(32, 54, 19, 19, m[1:], edge=m[0])
    cloud(p, 32, 54, 1.9, [m[0]])
    cloud(p, 31, 53, 1.7, [m[2]])
    # a glint that walks round the edge
    a = t * math.pi / 2 - 2.2
    gx, gy = 32 + math.cos(a) * 21, 54 + math.sin(a) * 21
    p.dots([(gx + dx, gy + dy) for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2))], "ffffff")
    return p.finish(DARK)


SHEETS = {
    "aircrate": ({"loop": [(crate(t), 9) for t in range(4)]}, (CX, FOOT)),
    "airtank": ({"loop": [(tank(t), 9) for t in range(4)]}, (CX, FOOT)),
    "medal": ({k: [(medal(k, t), 7) for t in range(4)] for k in METAL}, (32, 80)),
}
