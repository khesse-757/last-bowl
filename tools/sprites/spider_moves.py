"""SPIDER in motion: long light strides, everything done with the feet, and time to look good."""
import math

from crew_b import spider
from jarl_b_poses import crescent
from rig import FX, FY, lift
from spider_rig import pose

HOT = ["8f1c34", "ff3b4e", "ff9a8a", "fff6e0"]
AIR = ((-9, -7, 20), (8, -10, 10))


def idle():
    return lift([spider(t, ball=False) for t in range(4)])


def waiting():
    """The ball is out there. Hand over his eyes, one toe tapping: come on, come home."""
    look = dict(near=(-8, -14), far=(10, -37), hair=0)
    return [
        (pose(dy=0, lean=2, feet=((-6, 0), (8, 0)), face="calm", nod=(1, 0), **look), 2),
        (pose(dy=0, lean=2, feet=((-6, 0), (8, -1, -20)), face="calm", nod=(1, 0), **look), 1),
        (pose(dy=1, lean=3, feet=((-6, 0), (8, 0)), face="grit", nod=(2, 0), **look), 2),
        (pose(dy=0, lean=2, feet=((-6, 0), (8, -1, -20)), face="calm", nod=(1, 0), **look), 1),
    ]


# contact, down, pass, up: a winger's stride, longer than anyone's
STEPS = [((16, -1, -14), (-16, -6, 40)), ((9, 0), (-15, -11, 60)), ((-2, 0), (-5, -12, 30)), ((-12, -2, 30), (12, -10, -8))]


def run():
    out = []
    for i in range(8):
        a, b = STEPS[i % 4]
        if i >= 4:
            a, b = b, a
        dy = [1, 2, -1, -4][i % 4]
        c = math.cos(i / 8 * math.tau)
        out.append((pose(dy=dy, dx=1, lean=6, feet=(a, b), near=(round(-6 - c * 10), round(-19 + abs(c) * 2 + dy)), far=(round(9 + c * 9), round(-21 - c * 3 + dy)), bend=4,
                         nod=(1, 0), hair=(0, 1, 0, -1)[i % 4], face="calm"), 1))
    return out


def tackle():
    """Drops into a slide, one leg out, and enjoys the ride."""
    slide = dict(dy=9, lean=-8, near=(-17, -4), far=(4, -26), nod=(-1, 1))
    return [
        (pose(dy=3, lean=4, feet=((-12, 0, 20), (8, -3)), near=(-14, -20), far=(12, -20), face="grit"), 1),
        (pose(dx=2, feet=((24, -3, -12), (3, -2, 5)), face="grit", hair=2, kick="near",
              fx=lambda p: crescent(p, FX - 2, FY - 5, 178, 10, 34, 9, HOT, 0.22), **slide), 1),
        (pose(dx=2, feet=((23, -2, -8), (3, -2, 5)), face="smirk", hair=1, kick="near", **slide), 1),
        (pose(dy=5, lean=-2, feet=((14, 0), (-4, 0)), near=(-13, -8), far=(10, -24), face="smirk"), 1),
    ]


def flick():
    """The toe goes under and up."""
    return [
        (pose(dy=3, lean=2, feet=((4, 0, 10), (-6, 0)), near=(-14, -18), far=(12, -22), face="grit"), 1),
        (pose(dy=-1, lean=-4, feet=((19, -19, -48), (-3, 0)), near=(-16, -26), far=(9, -31), face="shout", hair=-1, kick="near",
              fx=lambda p: crescent(p, FX + 2, FY - 12, 60, -50, 30, 11, HOT)), 1),
        (pose(dy=-1, lean=-4, feet=((17, -21, -55), (-3, 0)), near=(-16, -24), far=(9, -29), face="smirk", kick="near"), 1),
        (pose(lean=-1, feet=((9, -6, -10), (-4, 0)), near=(-11, -17), far=(12, -20), face="smirk"), 1),
    ]


def volley():
    """Lets it drop, swings the whole leg, holds the follow through for the photographers."""
    return [
        (pose(dy=1, lean=4, feet=((-19, -8, 62), (2, 0)), near=(-16, -29), far=(17, -26), face="grit", hair=1), 1),
        (pose(dy=0, lean=5, feet=((-21, -13, 78), (2, 0)), near=(-15, -33), far=(19, -24), face="grit", hair=1), 1),
        (pose(dy=-2, dx=2, lean=-6, feet=((27, -24, -22), (0, 0, 8)), near=(-19, -28), far=(-1, -34), face="shout", hair=-2, kick="near",
              fx=lambda p: crescent(p, FX + 1, FY - 17, 150, -14, 37, 17, HOT)), 2),
        (pose(dy=-2, dx=1, lean=-6, feet=((25, -29, -42), (0, 0, 8)), near=(-18, -25), far=(0, -32), face="smirk", kick="near"), 1),
        (pose(dy=1, lean=-1, feet=((11, -4, -5), (-5, 0)), near=(-12, -16), far=(12, -22), face="smirk"), 1),
    ]


def heel():
    """In the air: the heel comes up past his ear and straight back down."""
    return [
        (pose(dy=-2, lean=-3, feet=((16, -32, -70), (-4, -8, 25)), near=(-15, -29), far=(4, -34), face="grit", kick="near", hair=1), 1),
        (pose(dy=0, dx=1, lean=4, feet=((22, 1, 30), (-9, -11, 40)), near=(-16, -28), far=(15, -30), face="shout", kick="near", hair=-2, floor=False,
              fx=lambda p: crescent(p, FX + 2, FY - 16, -80, 42, 33, 13, HOT)), 1),
        (pose(dy=0, dx=1, lean=4, feet=((19, 3, 34), (-9, -10, 40)), near=(-15, -26), far=(15, -28), face="smirk", kick="near"), 1),
        (pose(dy=-1, lean=1, feet=AIR, near=(-13, -20), far=(15, -25)), 1),
    ]


def strike(feet=((0, 0, 8), (-5, 0)), up=False, air=False, low=False):
    """Every shot is a kick: back, through, admire."""
    base = dict(dy=8, nod=(1, 4)) if low else dict(dy=-1 if air else 0)
    stand = (-6, -8, 25) if air else (-5, 0)
    hit = (16, -32, -78) if up else (23, -9, -16) if low else (24, -15, -24)
    after = (14, -34, -85) if up else (20, -8, -10) if low else (22, -18, -34)
    lean = -5 if up else -3
    glow = (-60, -118, 30) if up else (70, 8, 30)
    return [
        (pose(lean=lean, feet=(hit, stand), near=(-17, -24 + base["dy"]), far=(8, -30 + base["dy"]), face="shout", hair=-1, kick="near", floor=not air,
              fx=lambda p: crescent(p, FX, FY - 14 + base["dy"] * 0.6, *glow, 9, HOT), **base), 1),
        (pose(lean=lean, feet=(after, stand), near=(-16, -22 + base["dy"]), far=(9, -28 + base["dy"]), face="smirk", kick="near", **base), 1),
        (pose(lean=0, feet=((-7, -7, 30), (8, -10, 10)) if air else ((-8, 0), (9, 0)) if low else ((-5, 0), (7, 0)), near=(-12, -17 + base["dy"]), far=(13, -21 + base["dy"]), **base), 4),
    ]


def juggle():
    """Knee, step, other knee, step: it never touches the ground, and he never looks worried."""
    return [
        (pose(dy=0, lean=-2, feet=((7, -15, 12), (-4, 0)), near=(-16, -24), far=(14, -28), face="smirk", kick="near", hair=1), 1),
        (pose(dy=1, lean=0, feet=((-6, 0), (7, 0)), near=(-16, -21), far=(15, -25), face="calm", nod=(0, -1)), 1),
        (pose(dy=0, lean=-2, feet=((-5, 0), (8, -15, 12)), near=(-17, -25), far=(13, -27), face="grit", hair=-1), 1),
        (pose(dy=1, lean=0, feet=((7, 0), (-6, 0)), near=(-15, -21), far=(15, -24), face="smirk", nod=(0, -1)), 1),
    ]


def punt():
    """The whole leg, from behind his ear to over his head. Then he stands there and listens to it whistle."""
    return [
        (pose(dy=1, dx=2, lean=-8, feet=((27, -27, -30), (-2, 0, 8)), near=(-20, -30), far=(-3, -36), face="shout", hair=-2, kick="near",
              fx=lambda p: crescent(p, FX + 1, FY - 17, 24, -40, 37, 15, HOT)), 1),
        (pose(dy=-3, dx=2, lean=-9, feet=((22, -38, -60), (-2, -2, 14)), near=(-20, -27), far=(-4, -37), face="shout", hair=-2, kick="near",
              fx=lambda p: crescent(p, FX + 1, FY - 19, -4, -64, 37, 9, HOT)), 1),
        (pose(dy=-2, dx=1, lean=-7, feet=((17, -35, -70), (-2, 0, 8)), near=(-18, -25), far=(0, -33), face="grit", hair=1, kick="near"), 2),
        (pose(dy=1, lean=0, feet=((9, -5, -10), (-5, 0)), near=(-12, -17), far=(11, -36), face="smirk"), 3),
    ]


def run_shoot():
    """Dribbles through it: the ball leaves on the long stride."""
    out = []
    for i in range(8):
        a, b = STEPS[i % 4]
        if i >= 4:
            a, b = b, a
        if i in (0, 4):
            a, b = [(21, -8, -24) if f[0] == 16 else f for f in (a, b)]
        dy = [1, 2, -1, -4][i % 4]
        out.append((pose(dy=dy, dx=1, lean=4, feet=(a, b), near=(-15, -24 + dy), far=(12, -29 + dy), bend=4, nod=(1, 0), hair=(0, 1, 0, -1)[i % 4], face="grit"), 1))
    return out


def jump():
    return [
        (pose(dy=-1, lean=3, feet=((-8, -1, 45), (8, -13, 0)), near=(-14, -15), far=(13, -36), hair=0, face="calm"), 1),
        (pose(dy=-1, lean=1, feet=((-11, -8, 50), (9, -12, 0)), near=(-17, -23), far=(17, -28)), 1),
        (pose(dy=-1, lean=-1, feet=((-9, -3, 20), (9, -7, -8)), near=(-17, -31), far=(17, -33), hair=2), 1),
    ]


def boost():
    """Surprised for one drawing. Then it was the plan all along."""
    return [
        (pose(dy=5, feet=((-6, -6, 15), (7, -7, 5)), near=(-10, -9), far=(12, -12), face="ouch", nod=(0, 1), hair=1), 1),
        (pose(dy=-5, lean=1, feet=((-5, 0, 60), (3, -1, 60)), near=(-14, -12), far=(9, -45), face="shout", nod=(0, -1), hair=-2), 2),
        (pose(dy=-3, lean=2, feet=((-10, -4, 50), (6, -11, 5)), near=(-17, -22), far=(16, -38), face="wink", hair=-1), 2),
        (pose(dy=-1, lean=1, feet=AIR, near=(-16, -22), far=(17, -30), face="happy"), 1),
    ]


def land():
    """Soft knees, straight into the next step."""
    return [
        (pose(dy=6, lean=3, feet=((-11, 0), (10, 0)), near=(-16, -16), far=(16, -14), nod=(1, 1), hair=2), 1),
        (pose(dy=1, lean=2, feet=((-7, 0), (8, 0)), near=(-12, -17), far=(14, -20)), 1),
    ]


def turn():
    """A step over: the foot circles the ball."""
    return [
        (pose(dy=2, lean=-5, feet=((14, -5, -20), (-4, 0)), near=(-15, -25), far=(12, -27), face="smirk", kick="near", hair=2), 1),
        (pose(dy=1, lean=3, feet=((9, 0), (-9, 0, 15)), near=(-15, -20), far=(15, -22), face="smirk", hair=-1), 1),
    ]


def stop():
    """Traps the ball under his sole and stands there as if nothing happened."""
    return [
        (pose(dy=2, lean=-5, feet=((-6, 0), (13, -2, -24)), near=(-15, -22), far=(12, -28), hair=-2), 1),
        (pose(dy=1, lean=-2, feet=((-6, 0), (9, -8, -4)), near=(-14, -18), far=(14, -23), face="smirk", hair=1), 2),
        (pose(dy=0, feet=((-5, 0), (9, -8)), near=(-8, -14), far=(15, -20), face="wink"), 1),
    ]


def flick_jump():
    """Rolls the ball up off his shin, stamps on it, and leaves."""
    return [
        (pose(dy=2, lean=2, feet=((4, -3, 12), (-6, -13, 30)), near=(-16, -22), far=(15, -26), face="grit", hair=1, kick="near"), 1),
        (pose(dy=-3, lean=1, feet=((3, 1, 40), (-5, -15, 40)), near=(-17, -32), far=(16, -36), face="happy", hair=-2, kick="near"), 1),
        (pose(dy=-4, lean=2, feet=((-4, -4, 50), (7, -15, 5)), near=(-17, -28), far=(16, -38), face="wink", hair=-1), 1),
        (pose(dy=-2, lean=1, feet=((-10, -7, 50), (9, -13, 0)), near=(-17, -24), far=(17, -30), face="calm"), 1),
    ]


def wall_kick():
    """Both soles on the wall behind him, then long and flat away from it."""
    return [
        (pose(dy=1, dx=2, lean=7, feet=((-14, -15, 82), (-13, -7, 84)), near=(-3, -17), far=(17, -22), face="grit", hair=1), 1),
        (pose(dy=-1, dx=3, lean=9, feet=((-19, -8, 70), (-10, -12, 60)), near=(-8, -26), far=(24, -31), face="shout", hair=2,
              fx=lambda p: crescent(p, FX - 8, FY - 14, 200, 150, 20, 7, HOT)), 1),
        (pose(dy=-1, dx=1, lean=4, feet=((-13, -8, 60), (8, -12, 0)), near=(-16, -24), far=(19, -30), face="happy", hair=1), 1),
    ]


def whistle():
    """Two fingers in his mouth, then he points at where the car is about to be."""
    return [
        (pose(dy=1, lean=-2, near=(-10, -15), far=(7, -30), face="grit"), 1),
        (pose(dy=0, lean=-3, near=(-12, -17), far=(6, -31), face="shout", nod=(-1, -1), hair=-1), 2),
        (pose(dy=0, lean=3, feet=((-9, 0), (9, 0)), near=(-10, -15), far=(24, -29), face="wink", hair=1), 3),
    ]


def hurt():
    return [
        (pose(dy=0, dx=-2, lean=-7, feet=((-9, 0), (13, -7, -25)), near=(-19, -29), far=(9, -37), face="ouch", nod=(-2, -1), hair=-2), 1),
        (pose(dy=1, dx=-1, lean=-4, feet=((-9, 0), (10, -3, -12)), near=(-17, -24), far=(13, -31), face="ouch", nod=(-1, 0), hair=-1), 2),
    ]


def dazed():
    out = []
    for i in range(8):
        a = i / 8 * math.tau
        out.append((pose(dy=11, dx=-6, lean=round(math.cos(a)), feet=((13, 0, -8), (19, 0, -8)), near=(-15, -3), far=(9, -4), face="dizzy",
                         nod=(round(math.cos(a) * 1.6), round(abs(math.sin(a))))), 2))
    return out


def revive():
    return [
        (pose(dy=7, lean=3, feet=((-10, 0), (9, 0)), near=(-9, -7), far=(14, -8), face="grit", hair=1), 1),
        (pose(dy=-3, feet=((-7, -3, 35), (5, -4, 20)), near=(-13, -28), far=(12, -43), face="shout", hair=-2), 2),
        (pose(dy=0, near=(-8, -14), far=(6, -26), face="wink"), 2),
    ]


def cough():
    return [
        (pose(dy=2, lean=4, near=(-10, -15), far=(9, -27), face="ouch", nod=(1, 1)), 1),
        (pose(dy=0, lean=1, near=(-10, -15), far=(9, -28), face="grit"), 1),
    ]


HITS = {"jab1": 1, "jab2": 1, "jab3": 2, "jabair": 1, "crouchhit": 1}


def clips():
    return {
        "idle": idle(), "waiting": waiting(), "run": run(), "jab1": tackle(), "jab2": flick(), "jab3": volley(), "jabair": heel(), "jump": jump(), "boost": boost(), "land": land(),
        "turn": turn(), "stop": stop(), "free": flick_jump(), "wallkick": wall_kick(), "shoot": strike(), "shootup": strike(up=True), "airshoot": strike(air=True),
        "airshootup": strike(up=True, air=True), "runshoot": run_shoot(), "juggle": juggle(), "punt": punt(), "support": whistle(), "hurt": hurt(), "dazed": dazed(), "revive": revive(), "cough": cough(),
    }
