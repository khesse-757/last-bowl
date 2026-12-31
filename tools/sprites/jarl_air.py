"""JARL off the ground and at the edges of it: the Hammer Vault, ledges, turning and skidding to a stop."""
from jarl_b import FX, FY, fist
from jarl_b_poses import SMEAR, body, crescent
from lay import over

DIG = ((-16, 0, 0), (9, 0, 4))
SKID = ((-3, 0, 3), (16, 0, 5))


def blow(k):
    """The air hits back: stacked rings under the hammer, wide at first and then gone."""

    def draw(p):
        for i, (rx, y) in enumerate(((22, 2), (15, 9), (8, 15))):
            rx = rx * (1.05 + k * 0.32)
            yy = FY + y + k * 2
            for col, w in (("ff7a2f", 0), ("ffc145", 1.5), ("fffbe6", 3)):
                if rx - w * (1 + k) > 1 and k < 3:
                    p.ellipse(FX + 9, yy, rx - w * (1 + k * 0.6), 3.4 - w * 0.7 - k * 0.5, [col])

    return draw


def vault():
    """Both hands, straight down between his feet. The shock does the rest, and he enjoys it."""
    down = dict(front=True, two_hands=True, far=None)
    return [
        (body(dy=-1, dx=0, lean=4, belly=2, ham=(10, -14, 84), reach=22, face="roar", hair=-2, feet=((-13, -9, -4), (3, -14, 3)), nod=(2, 2), fx=blow(0), **down), 1),
        (body(dy=-4, dx=0, lean=3, belly=1, ham=(10, -17, 86), reach=22, face="roar", hair=-2, feet=((-13, -12, -5), (4, -16, 2)), nod=(2, 1), fx=blow(1), **down), 1),
        (body(dy=-5, dx=0, lean=1, belly=-1, ham=(9, -19, 96), reach=22, face="laugh", hair=-1, feet=((-12, -11, -6), (6, -15, 0)), nod=(1, -1), fx=blow(2), **down), 2),
        (body(dy=-3, lean=0, ham=(-15, -20, 150), far=(17, -32), face="laugh", hair=1, feet=((-10, -7, -5), (8, -11, 1))), 2),
    ]


def sky_stuck():
    """The hammer is in the floor. He is proud of the hole, and then he has to get it out again."""
    low = dict(front=True, two_hands=True, far=None)
    wide = ((-14, 0, 0), (9, 0, 2))
    return [
        (body(dy=9, dx=1, lean=7, belly=5, ham=(18, -17, 78), reach=20, face="roar", hair=3, sag=3, feet=wide, nod=(3, 3), **low), 1),
        (body(dy=8, dx=1, lean=6, belly=3, ham=(18, -17, 80), reach=20, face="laugh", hair=2, sag=2, feet=wide, nod=(2, 2), **low), 1),
        (body(dy=7, dx=-1, lean=2, belly=2, ham=(17, -17, 74), reach=20, face="effort", hair=0, feet=wide, nod=(0, 1), **low), 1),
        (body(dy=3, dx=0, lean=0, belly=1, ham=(14, -16, 30), reach=20, face="smile", hair=0, feet=((-10, 0, 0), (9, 0, 0)), **low), 1),
    ]


def hang():
    """One fist on the edge is plenty. The other one keeps the hammer."""
    out = []
    for i, s in enumerate((0, 1, 0, -1)):
        done = body(dy=0, dx=-1, lean=2, belly=1, face="smile" if i % 2 else "laugh", hair=1, sag=1, feet=((-8 + s * 3, 1, -5), (5 - s * 2, 1, -5)),
                    ham=(-16 - s, -19, 150 + s * 5), far=(13, -46), nod=(-2, 1))
        out.append((over(done, lambda p: fist(p, FX + 13, FY - 47)), 3))
    return out


def pull():
    return [
        (body(dy=0, dx=2, lean=5, belly=1, face="roar", hair=2, sag=2, feet=((-10, -4, -4), (6, -9, 2)), ham=(-16, -20, 160), far=(18, -24), near=(12, -14), nod=(-1, 0)), 1),
        (body(dy=2, dx=3, lean=6, belly=2, face="effort", hair=1, sag=1, feet=((-12, -2, -5), (12, -9, 4)), ham=(-17, -18, -170), far=(18, -14), near=(11, -13), nod=(2, 2)), 1),
        (body(dy=5, dx=1, lean=3, belly=2, face="smile", hair=1, feet=((-10, 0, 0), (10, 0, 0)), ham=(-16, -17, -140), far=(17, -13), nod=(1, 1)), 1),
    ]


def turn():
    """Plants the back boot and drags the whole landslide round."""
    return [
        (body(dy=5, dx=-3, lean=-6, belly=3, face="effort", hair=2, sag=2, feet=DIG, ham=(-19, -20, 168), far=(9, -26), nod=(-2, 1)), 1),
        (body(dy=3, dx=0, lean=1, belly=2, face="roar", hair=0, sag=1, feet=((-14, 0, -2), (10, 0, 0)), ham=(-17, -24, -158), far=(15, -22)), 1),
    ]


def stop():
    """Skids on his heels with his belly arriving last."""
    return [
        (body(dy=4, dx=-4, lean=-7, belly=1, face="effort", hair=-1, sag=1, feet=SKID, ham=(-20, -19, 172), far=(15, -32), nod=(-2, 0)), 2),
        (body(dy=4, dx=-1, lean=-2, belly=5, face="smile", hair=2, sag=2, feet=((-6, 0, 0), (13, 0, 1)), ham=(-17, -20, -150), far=(18, -19), nod=(0, 2)), 1),
        (body(dy=1, belly=2, face="smile", hair=1, feet=((-8, 0, 0), (10, 0, 0)), ham=(-15, -22, -118), far=(16, -17)), 1),
    ]


def clips():
    return {"free": vault(), "skystuck": sky_stuck(), "hang": hang(), "pull": pull(), "turn": turn(), "stop": stop()}
