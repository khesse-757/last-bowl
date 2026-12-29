"""COACH, standing."""
from crew_faces import COACH_FACE, COACH_PAL
from crew_kit import FX, FY, H, W, arm, legs, torso
from px import Px

TWEED = ["45475a", "666a80", "8d92a8", "b4b9cb"]
PALE = ["c98d6b", "f2bd96", "ffe0bf"]
BROGUE = ["2b1710", "55301c", "85502d"]


def shoe(p, x, y):
    p.poly([(x - 4, y - 5), (x + 2, y - 5), (x + 8, y - 2), (x + 8, y), (x - 4, y)], BROGUE, (0, -0.5, 0.8), edge="170b08")
    p.poly([(x - 4, y - 1), (x + 8, y - 1), (x + 8, y), (x - 4, y)], ["d8c7a4"])


BEANIE = [
    "......kkkkkk......",
    "....kkccCCcckk....",
    "...kccCCCCccccK...",
    "..kccCCCccccccck..",
    "..kcCCcccccccccck.",
    ".kccCccccccccccck.",
    ".kRrRrRrRrRrRrRrk.",
    ".krRrRrRrRrRrRrRk.",
    ".kkkkkkkkkkkkkkkk.",
]
CARDS = [
    "......WWWWW....",
    ".RRRR.WgWWWGGGG",
    ".RrrRRWWgWWGyGG",
    "RRrRR.WgggWGGyG",
    ".RrrRRWWgWWGyGG",
    ".RRRRRWWWWWGGG.",
    "..RRRRWWWgWGGG.",
    "...RRRWWWWWGG..",
    ".....RRWWWGG...",
]


def tweed(p, m):
    """A faint red check, one pixel wide, over the wool."""
    x, y = p.xx.astype(int), p.yy.astype(int)
    fleck = m & ((x + y * 2) % 5 == 0)
    p.c[fleck] = (p.c[fleck] * 0.86).astype("uint8")
    line = m & ((x % 6 == 2) | (y % 6 == 1)) & ((x + y) % 2 == 0)
    p.c[line] = (p.c[line] * 0.55 + [92, 28, 34]).astype("uint8")


def coach(t=0):
    p = Px(W, H)
    dy = (0, 0, 1, 0)[t]
    before = p.a.copy()
    arm(p, (FX + 10, FY - 24 + dy), (FX + 15, FY - 18 + dy), (FX + 18, FY - 25 + dy), 3.4, TWEED[:3], PALE, "2a2b3a")
    tweed(p, p.a & ~before & (p.xx < FX + 16))
    p.stamp(FX + 11, FY - 36 + dy, CARDS, {"R": "f2a02c", "r": "fff0b8", "W": "fff8e8", "g": "3bd671", "G": "2b4c94", "y": "ffd34d"})
    p.ellipse(FX + 18, FY - 26 + dy, 2.6, 2.2, PALE, edge=PALE[0])
    legs(p, ((-7, 0), (6, 0)), dy, ["12131f", "20222f", "353848"], shoe)
    m = torso(p, dy, 11, TWEED, "2a2b3a", hem=-11, waist=0.95)
    tweed(p, m)
    p.poly([(FX - 2, FY - 28 + dy), (FX + 8, FY - 28 + dy), (FX + 4, FY - 11 + dy), (FX + 2, FY - 11 + dy)], ["0f1018", "1f2130"])
    p.poly([(FX - 3, FY - 28 + dy), (FX - 1, FY - 28 + dy), (FX + 3, FY - 18 + dy), (FX - 2, FY - 22 + dy)], [TWEED[3]])
    p.poly([(FX + 9, FY - 28 + dy), (FX + 7, FY - 28 + dy), (FX + 4, FY - 18 + dy), (FX + 8, FY - 22 + dy)], [TWEED[1]])
    p.dots([(FX - 1, FY - 26 + dy), (FX, FY - 25 + dy), (FX + 1, FY - 24 + dy), (FX + 2, FY - 23 + dy), (FX + 6, FY - 26 + dy), (FX + 5, FY - 25 + dy),
            (FX + 4, FY - 24 + dy)], "3bd671")
    p.stamp(FX + 1, FY - 22 + dy, ["yYYy", "yYky", ".yy."], {"y": "d99a2b", "Y": "ffe27a", "k": "5c3410"})
    before = p.c.copy()
    arm(p, (FX - 10, FY - 24 + dy), (FX - 14, FY - 17 + dy), (FX - 8, FY - 13 + dy), 3.5, TWEED, PALE, "2a2b3a")
    tweed(p, (p.c != before).any(2) & (p.yy < FY - 15 + dy))
    glow = ("3bd671", "8affb0", "3bd671", "8affb0")[t]
    p.stamp(FX - 9, FY - 18 + dy, ["kkkkkkk", "kgGgggk", "kggwgGk", "kgGgggk", "kkkkkkk", ".kykrk.", ".kkkkk."],
            {"k": "14161f", "g": "0f5a34", "G": glow, "w": "eafff0", "y": "ffd34d", "r": "e5384f"})
    p.stamp(FX - 7, FY - 40 + dy, COACH_FACE, COACH_PAL)
    p.stamp(FX - 9, FY - 48 + dy, BEANIE, {"k": "0c0c14", "K": "0c0c14", "c": "232430", "C": "474a5e", "R": "33364a", "r": "191a26"})
    return p.finish("3bd671")
