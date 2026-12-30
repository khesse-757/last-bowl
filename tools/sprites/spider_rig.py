"""SPIDER's body, faces and ball. His standing drawing is the one the owner approved."""
from crew_b import BALL, BROWN, GLOSS, SAGE, WAVES
from crew_faces import SPIDER_FACE, SPIDER_PAL
from crew_kit import JEANS, torso
from px import Px
from rig import FX, FY, KIT_FX, KIT_FY, Rig, edits, turned

RED = "ff3b4e"
BALL_PAL = {"w": "ffffff", "d": "a4aac6", "k": "1b1a2e"}
BALLS = [BALL, [r[::-1] for r in BALL], BALL[::-1], [r[::-1] for r in BALL[::-1]]]
FACES = edits(SPIDER_FACE, {
    "calm": {},
    "shout": {10: ".sSSTTTTTTTsS..", 11: "..sSmmmmmmmSs..", 12: "..ssSmmmmmSss.."},
    "grit": {2: "ffFkkkFFFFkkk..", 3: "ffFFFkkFFkkFF..", 10: ".sSSTTTTTTTsS..", 11: "..sSTTTTTTTSs.."},
    "smirk": {10: ".sSSssssTTTsS..", 11: "..sSSSSSssSSs.."},
    "happy": {4: "fFFFkFFLFFkFF..", 5: "nFFkFkFLLkFkF..", 6: "fFFFFFFLLFFFF.."},
    "wink": {4: "fFFkkkFLFFFFF..", 5: "nFFwEEFLLkkkF..", 6: "fFFwEEFLLFFFF.."},
    "dizzy": {4: "fFFkFkFLFkFkF..", 5: "nFFFkFFLLFkFF..", 6: "fFFkFkFLLkFkF..", 10: ".sSSsmmmmsSsS..", 11: "..sSSSmmSSSSs.."},
    "ouch": {4: "fFFkFFFLFFFkF..", 5: "nFFFkkFLLkkFF..", 6: "fFFkFFFLLFFkF..", 10: ".sSSTTTTTTTsS..", 11: "..sSmmmmmmmSs.."},
})


def shoe(p, x, y, deg=0):
    """White trainer with a red sole."""
    t = turned(x, y, deg)
    p.poly(t([(x - 4, y - 6), (x + 2, y - 6), (x + 8, y - 2.5), (x + 8, y), (x - 4, y)]), ["a9afc6", "e9ecf6", "ffffff"], (0, -0.6, 0.8), edge="5a6080")
    p.poly(t([(x - 4, y - 1.2), (x + 8, y - 1.2), (x + 8, y), (x - 4, y)]), [RED])
    p.dots(t([(x + 1, y - 4), (x + 3, y - 3)]), "7b83a8")


def head(p, x, y, face, hair):
    p.stamp(x - 6, y - 40, FACES[face], SPIDER_PAL)
    p.stamp(x - 9 - (hair > 1) + (hair < -1), y - 48 - (1 if hair < 0 else 0), WAVES, {"k": GLOSS[0], "h": GLOSS[1], "I": GLOSS[2], "i": GLOSS[3]})
    if hair > 0:  # the loose locks fly up on the way down
        p.stamp(x - 11, y - 45 - hair, ["..hI.", ".hIi.", "hhI..", "kh..."], {"k": GLOSS[0], "h": GLOSS[1], "I": GLOSS[2], "i": GLOSS[3]})


def neutral():
    p = Px(80, 72)
    torso(p, 0, 10, SAGE, "33493c", waist=0.76)
    p.dots([(KIT_FX - 7 + i, KIT_FY - 15 - i % 3 // 2) for i in range(6)], SAGE[0])
    p.poly([(KIT_FX - 1, KIT_FY - 29), (KIT_FX + 6, KIT_FY - 29), (KIT_FX + 3, KIT_FY - 25)], BROWN[1:2])
    return p


RIG = Rig(neutral(), head, SAGE, "33493c", BROWN, JEANS, shoe, RED)
pose = RIG.pose


def ball(p, x, y, turn=0):
    """The middle of the ball, from the point between his feet."""
    p.stamp(FX + x - 4, FY + y - 4, BALLS[turn % 4], BALL_PAL)


def with_ball(x, y, turn=0):
    return lambda p: ball(p, x, y, turn)
