"""SPIDER, INK and COACH, standing. Same kit and light as JARL, 48 pixels tall."""
from crew_faces import COACH_FACE, COACH_PAL, INK_FACE, INK_PAL, SPIDER_FACE, SPIDER_PAL
from jarl_b import CURL
from px import Px

W, H, FX, FY = 80, 72, 38, 64
JEANS = ["12182f", "1e2947", "31406a"]


def arm(p, sh, el, hand, r, ramp, skin, edge, fist=2.9):
    p.limb(sh, el, r, r - 0.5, ramp, edge=edge)
    p.limb(el, hand, r - 0.5, r - 0.9, ramp)
    p.ellipse(hand[0], hand[1], fist, fist, skin, edge=skin[0])


def legs(p, feet, dy, ramp, shoe):
    for (x, y), side, r in zip(feet[::-1], (4, -4), (ramp[:2], ramp)):
        hip, foot = (FX + side, FY - 14 + dy), (FX + x, FY + y - 5)
        knee = ((hip[0] + foot[0]) / 2 + 1.2, (hip[1] + foot[1]) / 2)
        p.limb(hip, knee, 4.4, 3.7, r, edge="090c1a")
        p.limb(knee, foot, 3.7, 3.1, r)
        shoe(p, FX + x, FY + y)


def torso(p, dy, half, ramp, edge, top=-28, hem=-13, waist=0.86):
    y0, y1 = FY + top + dy, FY + hem + dy
    m = p.mask_poly([(FX - half + 1.5, y0), (FX + half - 1.5, y0), (FX + half, y0 + 3), (FX + half * waist, y1), (FX - half * waist, y1), (FX - half, y0 + 3)])
    q = Px(p.w, p.h)
    q.ellipse(FX + 0.5, (y0 + y1) / 2, half * 1.35, (y1 - y0) * 0.95, ["000000"])
    p.put(m, q.n, ramp, edge=edge)
    return m


# ---------------------------------------------------------------- SPIDER
SAGE = ["4d6a55", "6f9176", "94b594", "bcd6b4"]
BROWN = ["8a5230", "bb7c4b", "dca06a"]
GLOSS = ["0b0a16", "1d1b33", "3b3f6b", "8791cc"]


def trainer(p, x, y):
    p.poly([(x - 4, y - 5), (x + 2, y - 5), (x + 8, y - 2), (x + 8, y), (x - 4, y)], ["a9afc6", "e9ecf6", "ffffff"], (0, -0.6, 0.8), edge="5a6080")
    p.poly([(x - 4, y - 1), (x + 8, y - 1), (x + 8, y), (x - 4, y)], ["ff3b4e"])
    p.dots([(x + 1, y - 4), (x + 3, y - 3)], "7b83a8")


BALL = ["..wwwd..", ".wwkkwd.", "wwwkkwwd", "wkwwwwkd", "wkkwwkkd", "wwwwwwdd", ".dwkkdd.", "..dddd.."]
QUIFF = [
    "...........hhhhh....",
    "........hhhIIIIhhh..",
    ".....hhhIIiiIIhhhhh.",
    "...hhhIIiiIhhhhIIhhh",
    "..hhIIiIhhhhhIIiIhhh",
    ".hhIiIhhhhhIIiIhhhhk",
    ".hhIIhhhhhIIhhhhhhk.",
    "hhhIhhhhhhhhhhhhkk..",
    "hhhhhhhhkkkkhhhk....",
    "khhhhkk...kkhhk.....",
    "khhkk......khIk.....",
    "khk........khhk.....",
    "kkk.......khk.......",
    "kk.........kk.......",
]


def spider(t=0):
    p = Px(W, H)
    dy = (0, 0, 1, 1)[t]
    arm(p, (FX + 9, FY - 25 + dy), (FX + 14, FY - 19 + dy), (FX + 17, FY - 26 + dy), 3.3, SAGE[:3], BROWN, "33493c")
    p.dots([(FX + 15, FY - 24 + dy), (FX + 16, FY - 23 + dy), (FX + 17, FY - 23 + dy), (FX + 18, FY - 23 + dy)], "10101c")
    p.dots([(FX + 17, FY - 24 + dy)], "8fd8ff")
    p.dots([(FX + 17, FY - 28 + dy)], "ffd34d")
    p.stamp(FX + 9, FY - 8, BALL, {"w": "ffffff", "d": "a4aac6", "k": "1b1a2e"})
    legs(p, ((-5, 0), (9, -8)), dy, JEANS, trainer)
    torso(p, dy, 10, SAGE, "33493c", waist=0.76)
    p.dots([(FX - 7 + i, FY - 15 + dy - i % 3 // 2) for i in range(6)], SAGE[0])
    p.poly([(FX - 1, FY - 29 + dy), (FX + 6, FY - 29 + dy), (FX + 3, FY - 25 + dy)], BROWN[1:2])
    arm(p, (FX - 9, FY - 24 + dy), (FX - 15, FY - 18 + dy), (FX - 8, FY - 14 + dy), 3.4, SAGE, BROWN, "33493c")
    p.stamp(FX - 6, FY - 40 + dy, SPIDER_FACE, SPIDER_PAL)
    p.stamp(FX - 9, FY - 49 + dy, QUIFF, {"k": GLOSS[0], "h": GLOSS[1], "I": GLOSS[2], "i": GLOSS[3]})
    return p.finish("ff3b4e")


# ---------------------------------------------------------------- INK
DENIM = ["1c2f63", "2b4c94", "3f70c4", "77a4e8"]
TAN = ["a5653c", "dd9d68", "f7c791"]
FLEECE = ["c9ad84", "f0dfbd", "fff7e2"]
TANBOOT = ["7a4a22", "b27a3c", "dba75d"]


def tan_boot(p, x, y):
    p.poly([(x - 4, y - 7), (x + 3, y - 7), (x + 3, y), (x - 4, y)], TANBOOT, round_x=0.8, edge="3d2310")
    p.poly([(x, y - 4), (x + 5, y - 4), (x + 8, y - 2), (x + 8, y), (x - 4, y)], TANBOOT[1:], (0, -0.6, 0.7))
    p.poly([(x - 4, y - 1), (x + 8, y - 1), (x + 8, y), (x - 4, y)], ["3d2310"])
    p.dots([(x + 2, y - 5), (x + 3, y - 4)], "ffe7b8")


CAP = [
    "......kkkkkkk......",
    "....kkcccccckk.....",
    "...kccCCCcccckk....",
    "..kccCCcccccccck...",
    "bbkccCcccckkkkcck..",
    "bBBkcccccckhHhhkck.",
    ".bBbkcccccvvvvvvck.",
    "..bbkkkkkkkkkkkkk..",
]
DARK = {"d": "1c0f1c", "h": "33202e", "H": "523544", "i": "80576a"}
DIM = {"d": "150b16", "h": "261724", "H": "3d2734", "i": "5d3f4e"}


def loose_curls(p, spots, pal):
    for kind, x, y in spots:
        p.stamp(FX + x, y, CURL[kind], pal)


def ink(t=0):
    p = Px(W, H)
    dy = (0, 1, 1, 0)[t]
    loose_curls(p, [("a", 5, FY - 40 + dy), ("a", 7, FY - 36 + dy), ("c", 6, FY - 32 + dy)], DIM)
    arm(p, (FX + 10, FY - 24 + dy), (FX + 16, FY - 18 + dy), (FX + 21, FY - 23 + dy), 3.5, DENIM[:3], TAN, "101d44")
    r = (5.2, 5.8, 5.2, 4.8)[t]
    for size, col in ((r, "6f2ff0"), (r - 1.4, "a066ff"), (r - 2.8, "dcc4ff"), (r - 4, "ffffff")):
        p.ellipse(FX + 25, FY - 29 + dy, size, size, [col])
    legs(p, ((-7, 0), (6, 0)), dy, JEANS, tan_boot)
    torso(p, dy, 11, DENIM, "101d44", waist=0.9)
    p.poly([(FX, FY - 28 + dy), (FX + 6, FY - 28 + dy), (FX + 6, FY - 13 + dy), (FX + 1, FY - 13 + dy)], ["141424", "23233a"], (0, 0, 1))
    p.dots([(FX - 1, FY - y + dy) for y in range(14, 25)], DENIM[0])
    p.dots([(FX - 7 + i, FY - 21 + dy) for i in range(4)], DENIM[3])
    p.dots([(FX - 5, FY - 19 + dy), (FX + 8, FY - 18 + dy)], "ffd34d")
    # rolled denim cuff, then the flower sleeve
    sh, el, hand = (FX - 10, FY - 24 + dy), (FX - 15, FY - 20 + dy), (FX - 13, FY - 9 + dy)
    p.limb(el, hand, 3.2, 2.7, TAN, edge="6d3d22")
    p.ellipse(hand[0], hand[1], 3, 3, TAN, edge=TAN[0])
    p.stamp(FX - 18, FY - 20 + dy, ["gGgPPg.", "GPPyyPG", "gPPyyPg", "GgPPgGb", ".gBBgBb", ".BByyBg", ".gBBgPP", "..gGPyP", "..GgPP."],
            {"p": "e5386f", "P": "ff7ab0", "y": "ffe066", "g": "1f9c7c", "G": "4fe0b0", "b": "7a3cf0", "B": "b98aff"})
    p.limb(sh, (el[0] + 1, el[1] - 1), 3.9, 3.7, DENIM, edge="101d44")
    p.poly([(FX - 19, FY - 20 + dy), (FX - 10, FY - 19 + dy), (FX - 10, FY - 17 + dy), (FX - 19, FY - 18 + dy)], [DENIM[3]])
    # fleece collar
    p.limb((FX - 7, FY - 27 + dy), (FX - 1, FY - 23 + dy), 2.7, 2.2, FLEECE, edge="8a6c48")
    p.limb((FX + 10, FY - 27 + dy), (FX + 6, FY - 23 + dy), 2.5, 2.0, FLEECE, edge="8a6c48")
    p.stamp(FX - 7, FY - 40 + dy, INK_FACE, INK_PAL)
    loose_curls(p, [("a", -13, FY - 32 + dy), ("b", -12, FY - 41 + dy), ("b", -14, FY - 37 + dy), ("a", -10, FY - 33 + dy), ("c", -8, FY - 38 + dy)], DARK)
    p.stamp(FX - 11, FY - 48 + dy, CAP, {"k": "0d0d18", "c": "24243c", "C": "4a4a70", "v": "a066ff", "h": "33202e", "H": "523544", "b": "15152a", "B": "33335a"})
    return p.finish("a066ff")


# ---------------------------------------------------------------- COACH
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
    p.stamp(FX + 11, FY - 36 + dy, CARDS, {"R": "e5384f", "r": "ffb0b8", "W": "fff8e8", "g": "3bd671", "G": "2b4c94", "y": "ffd34d"})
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


HEROES = {"spider": spider, "ink": ink, "coach": coach}
