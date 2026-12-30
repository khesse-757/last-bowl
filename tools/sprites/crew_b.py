"""SPIDER and INK, standing, and the list of everyone but JARL."""
from coach_b import coach
from crew_faces import INK_FACE, INK_PAL, SPIDER_FACE, SPIDER_PAL
from crew_kit import FX, FY, H, JEANS, W, arm, legs, torso
from jarl_b import CURL
from px import Px

# ---------------------------------------------------------------- SPIDER
SAGE = ["4d6a55", "6f9176", "94b594", "bcd6b4"]
BROWN = ["7a4826", "ae6f41", "d1965f"]
GLOSS = ["0b0a16", "1d1b33", "3b3f6b", "8791cc"]


def trainer(p, x, y):
    p.poly([(x - 4, y - 5), (x + 2, y - 5), (x + 8, y - 2), (x + 8, y), (x - 4, y)], ["a9afc6", "e9ecf6", "ffffff"], (0, -0.6, 0.8), edge="5a6080")
    p.poly([(x - 4, y - 1), (x + 8, y - 1), (x + 8, y), (x - 4, y)], ["ff3b4e"])
    p.dots([(x + 1, y - 4), (x + 3, y - 3)], "7b83a8")


BALL = ["..wwwd..", ".wwkkwd.", "wwwkkwwd", "wkwwwwkd", "wkkwwkkd", "wwwwwwdd", ".dwkkdd.", "..dddd.."]
# Loose waves, pushed forward and over to one side. Each clump is its own bump, so the outline never goes stiff.
# Long smooth bands across the head read as a turban: keep the locks short, with gaps and loose tips.
WAVES = [
    ".......hh..hhh.......",
    ".....hhIIhhiIIhh.hh..",
    "...hhIihhkhhhIIhhIIh.",
    "..h.hhhhkhIIhhhIihhIh",
    "..hhIIhkhIihhkhhIIhhh",
    ".hIihhkhIIhhkhhhhIihk",
    "hhhhkhhIhhhkhIIhhhIhh",
    "..hhhhhhhkkhhhIihkhIh",
    ".hhhkhhkk.khkhhIhhkhh",
    "hhhkhhk.....hhkIih.hh",
    ".hhkhk.......hkhIh..h",
    "..hkk.........hhIh...",
    "..k............hIh...",
    "..............hih....",
    "..............hh.....",
]


def spider(t=0, ball=True):
    p = Px(W, H)
    dy = (0, 0, 1, 1)[t]
    arm(p, (FX + 9, FY - 25 + dy), (FX + 14, FY - 19 + dy), (FX + 17, FY - 26 + dy), 3.3, SAGE[:3], BROWN, "33493c")
    p.dots([(FX + 15, FY - 24 + dy), (FX + 16, FY - 23 + dy), (FX + 17, FY - 23 + dy), (FX + 18, FY - 23 + dy)], "10101c")
    p.dots([(FX + 17, FY - 24 + dy)], "8fd8ff")
    p.dots([(FX + 17, FY - 28 + dy)], "ffd34d")
    if ball:
        p.stamp(FX + 9, FY - 8, BALL, {"w": "ffffff", "d": "a4aac6", "k": "1b1a2e"})
    legs(p, ((-5, 0), (9, -8)), dy, JEANS, trainer)
    torso(p, dy, 10, SAGE, "33493c", waist=0.76)
    p.dots([(FX - 7 + i, FY - 15 + dy - i % 3 // 2) for i in range(6)], SAGE[0])
    p.poly([(FX - 1, FY - 29 + dy), (FX + 6, FY - 29 + dy), (FX + 3, FY - 25 + dy)], BROWN[1:2])
    arm(p, (FX - 9, FY - 24 + dy), (FX - 15, FY - 18 + dy), (FX - 8, FY - 14 + dy), 3.4, SAGE, BROWN, "33493c")
    p.stamp(FX - 6, FY - 40 + dy, SPIDER_FACE, SPIDER_PAL)
    p.stamp(FX - 9, FY - 48 + dy, WAVES, {"k": GLOSS[0], "h": GLOSS[1], "I": GLOSS[2], "i": GLOSS[3]})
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


# Worn backwards: the opening and its strap sit on the forehead, the brim sticks out behind.
CAP = [
    "..........kkkkkkk.......",
    "........kkcccccckk......",
    ".......kccCCcccccck.....",
    "......kccCCcccccccck....",
    "......kcCcccckkkkkcck...",
    ".kkkkkkccccckhHhHhkck...",
    "kBBBBBkccccckHhHFLkck...",
    "kbBBBBBkccckhHFLLFkck...",
    ".kbbbBBkcccvvvvvvvvvk...",
    "..kkkbbkkkkvVvvvvVvvk...",
    ".....kkk...kkkkkkkkk....",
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
    p.stamp(FX - 15, FY - 49 + dy, CAP, {"k": "0d0d18", "c": "2b2b48", "C": "55557e", "v": "a066ff", "V": "e6d4ff", "F": "e2a26c", "L": "f9cc98", "h": "33202e", "H": "523544", "b": "24243c", "B": "4a4a70"})
    return p.finish("a066ff")


HEROES = {"spider": spider, "ink": ink, "coach": coach}
