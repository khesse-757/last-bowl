"""COACH close to the ground: crouching, sitting at his own table, eating, and pouring tea properly."""
from coach_moves import FX, FY, crescent, pose
from lay import chopsticks, over, steam

WIDE = ((-10, 0), (10, 0))


def low(**k):
    return pose(**{**dict(dy=9, feet=WIDE, near=(-12, -7), far=(17, -15), nod=(2, 5)), **k})


def crouch():
    return [(pose(dy=4, feet=((-8, 0), (8, 0)), near=(-10, -10), far=(18, -20), nod=(1, 2)), 1), (low(dy=10, face="grit"), 1)]


def hold():
    return [(low(dy=9 - b, nod=(2, 5), far=(17, -15 - b)), 3) for b in (0, 1, 1, 0)]


def rise():
    return [(pose(dy=5, feet=((-9, 0), (9, 0)), near=(-10, -10), far=(18, -20), nod=(1, 1)), 1), (pose(dy=-1, near=(-9, -15), far=(18, -26)), 1)]


def hit():
    """A quick zap at ankle height."""
    return [
        (low(lean=-2, near=(-14, -10), far=(12, -14), face="grit", zap=3), 1),
        (low(dx=3, lean=4, near=(24, -11), far=(6, -13), cards=False, face="grit", zap=9, glow="8affb0", near_front=True,
             fx=lambda p: crescent(p, FX + 2, FY - 10, 150, 12, 30, 9, ["17603c", "3bd671", "eafff0"], 0.3)), 1),
        (low(dx=2, lean=3, near=(21, -11), far=(6, -13), cards=False, zap=3, near_front=True), 1),
        (low(near=(2, -9), far=(14, -14)), 1),
    ]


def shoot():
    return [(low(lean=3, far=(25, -13), cards=False, face="smirk"), 1), (low(lean=2, far=(23, -12), cards=False), 1), (low(lean=1, far=(18, -14)), 4)]


def sit():
    """Host duties: one hand on the cards, one on his knee."""
    return [(pose(dy=11 - b, feet=((11, 0), (-7, 0)), near=(-9, -7), far=(17, -13 - b), nod=(1, 3), face="smirk" if i > 1 else "calm"), 4) for i, b in enumerate((0, 1, 1, 0))]


POT = [".....kk.....", "...GGGGG....", "g.GgggggG.kk", "gGggggggGk.k", ".GgggggggkkK", "..ggggggg...", "...ggggg...."]
POT_PAL = {"g": "2f7a6a", "G": "5fc0a8", "k": "3a2230", "K": "3a2230"}


def table(p, fill, t):
    """A tray sized table with one cup on it."""
    x, y = FX + 14, FY
    p.poly([(x, y - 9), (x + 28, y - 9), (x + 28, y - 6), (x, y - 6)], ["7c4a22", "a86d36"], (0, -0.7, 0.7))
    for lx in (x + 2, x + 23):
        p.poly([(lx, y - 6), (lx + 3, y - 6), (lx + 3, y), (lx, y)], ["4a2814"])
    p.poly([(x + 15, y - 14), (x + 23, y - 14), (x + 21, y - 9), (x + 17, y - 9)], ["c9d6e6", "ffffff"], (0, -0.5, 0.8))
    if fill:
        p.dots([(x + 16 + i, y - 14) for i in range(6)], "8fd06a")
    if fill > 1:
        steam(p, x + 19, y - 17, t)


def pouring(high, t):
    def draw(p):
        table(p, 1 if high else 0, t)
        x, y = FX + 20, FY - 27 - high
        p.stamp(x, y, [r[::-1] for r in POT], POT_PAL)
        if high:
            p.limb((FX + 32, y + 4), (FX + 33, FY - 14), 0.9, 0.7, ["bfe89a", "e8ffd0"])

    return draw


def emote():
    """Kneels, pours from a silly height without spilling, and has a sip."""
    kneel = dict(dy=10, feet=((-10, 0), (6, 0)), near=(-8, -8), cards=False, nod=(2, 3), tool=False)
    out = [(over(pose(face="calm", far=(17, -10), **kneel), lambda p: table(p, 0, 0)), 2), (over(pose(face="calm", far=(24, -24), **kneel), pouring(0, 0)), 2)]
    for t, high in enumerate((4, 8, 12, 14, 14, 10, 4)):
        out.append((over(pose(face="smirk" if high > 10 else "calm", lean=1, far=(24, -24 - high), **kneel), pouring(high, t)), 1))
    out.append((over(pose(face="calm", far=(24, -14), **kneel), lambda p: table(p, 2, 0)), 2))
    cup = ["wwwwwwww", ".wWWWWw.", "..wwww.."]

    def sip(y, t):
        def draw(p):
            table(p, 0, t)
            p.poly([(FX + 28, FY - 15), (FX + 38, FY - 15), (FX + 38, FY - 9), (FX + 28, FY - 9)], ["7c4a22"])
            p.a[FY - 15 : FY - 9, FX + 28 : FX + 39] = False
            p.stamp(FX + 11, FY + y, cup, {"w": "ffffff", "W": "c9d6e6"})
            steam(p, FX + 16, FY + y - 3, t)

        return draw

    out += [(over(pose(face="calm", far=(17, -19), **kneel), sip(-22, 0)), 2), (over(pose(face="smirk", far=(15, -24), **kneel), sip(-27, 1)), 4)]
    out += [(over(pose(face="smirk", far=(17, -18), **{**kneel, "nod": (1, 2)}), sip(-21, t)), 2) for t in (2, 3, 4)]
    out.append((pose(dy=5, feet=((-9, 0), (9, 0)), near=(-10, -10), far=(18, -20), nod=(1, 1), face="smirk"), 1))
    return out


def shrug():
    """Both hands up. What do you want him to say."""
    seat = dict(feet=((11, 0), (-7, 0)), cards=False, tool=False)
    return [(pose(dy=11, near=(-9, -9), far=(14, -13), nod=(0, 2), face="calm", **seat), 1), (pose(dy=9, near=(-18, -19), far=(20, -19), nod=(0, 1), face="smirk", **seat), 12)]


def eat():
    seat = dict(feet=((11, 0), (-7, 0)), near=(-5, -9), cards=False, tool=False)
    steps = ((10, (14, -15), 0, "calm", (1, 3), 2), (10, (13, -20), 6, "calm", (1, 3), 1), (9, (11, -25), 8, "shout", (2, 4), 1), (9, (11, -26), 5, "shout", (2, 4), 1),
             (10, (11, -26), 2, "grit", (1, 3), 1), (10, (14, -16), 0, "smirk", (0, 2), 3))
    return [(over(pose(dy=dy, far=far, face=face, nod=nod, **seat), lambda p, far=far, n=n: chopsticks(p, FX + far[0], FY + far[1], n)), h) for dy, far, n, face, nod, h in steps]


HITS = {"crouchhit": 1}


def clips():
    return {"crouch": crouch(), "crouched": hold(), "rise": rise(), "crouchhit": hit(), "crouchshoot": shoot(), "sit": sit(), "emote": emote(), "eat": eat(), "shrug": shrug()}
