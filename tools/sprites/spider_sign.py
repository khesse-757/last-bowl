"""Kickstart: cuffs first. Then the motorbike, then the sky, then the ball."""
import math

import rig
from bigstage import FX, FY, big, check, quarter, shift
from jarl_b_poses import crescent
from spider_rig import BALL_PAL, BALLS, pose

FIRE = ["8f1c34", "ff3b4e", "ff9a4a", "ffe27a", "fffbe6"]


def ball(x, y, turn=0, hot=False):
    def draw(p):
        if hot:
            for r, col in ((9, FIRE[1]), (7, FIRE[2]), (5.6, FIRE[4])):
                p.ellipse(FX + x, FY + y, r, r, [col])
        p.stamp(FX + x - 4, FY + y - 4, BALLS[turn % 4], BALL_PAL)

    return draw


def speed(p):
    for i in range(7):
        x = FX - 26 + i * 9 % 50
        p.limb((x, FY + 6), (x, FY + 24 + i * 5 % 16), 1, 0.7, [FIRE[3 - i % 2]])


def up(done, n, x=0):
    return shift(done, x, -n)


def flat(n, turns=1, **k):
    """On his back in the air: the standing pose, turned a quarter."""
    return up(quarter(pose(**k), turns), n)


def swing(p):
    crescent(p, FX, FY - 26, 70, -28, 48, 22, ["8f1c34", "ff3b4e", "ff9a4a", "fffbe6"])


def sign():
    ride = dict(dy=6, lean=6, feet=((-9, 0), (9, 0)), nod=(1, 2))
    kick = dict(feet=((27, -22, -24), (-2, -4, 20)), near=(-19, -28), far=(-2, -36), kick="near", floor=False)
    out = [
        (pose(near=(5, -20), far=(9, -19), near_front=True, face="calm", nod=(0, 1)), 4),
        (pose(dy=-1, near=(3, -22), far=(11, -21), near_front=True, face="smirk"), 3),
        (pose(dy=0, lean=-2, near=(-11, -17), far=(6, -31), face="shout", nod=(-1, -1)), 5),
        (pose(dy=3, lean=3, feet=((-9, 0), (9, 0)), near=(-15, -18), far=(13, -22), face="smirk", hair=1), 5),
        (pose(dy=6, lean=2, feet=((-9, 0), (9, 0)), near=(-16, -9), far=(15, -14), face="grit", nod=(1, 2), hair=2), 5),
        # the saddle, 14 pixels up
        (up(pose(near=(-18, -24), far=(17, -26), face="shout", hair=-2, **ride), 24), 3),
        (up(pose(near=(-17, -22), far=(18, -24), face="grit", hair=-2, **ride), 23), 4),
        (up(pose(dy=8, lean=-1, feet=((-8, 0), (8, 0)), near=(-17, -10), far=(8, -16), face="grit", nod=(0, 3), hair=2), 24), 2),
        (up(pose(dy=-4, lean=-2, feet=((-4, 0, 60), (4, -2, 60)), near=(-10, -44), far=(12, -46), face="shout", hair=2, fx=speed, floor=False), 48), 3),
        (up(pose(dy=2, lean=-6, feet=((8, -12, -10), (12, -14, -10)), near=(-14, -34), far=(6, -40), face="grit", hair=-2, more=ball(30, -58, 0)), 66), 3),
        (flat(74, dy=3, lean=-4, feet=((10, -13, -20), (3, -10, 10)), near=(-17, -26), far=(2, -35), face="grit", more=ball(44, -30, 1)), 3),
        (flat(78, dy=1, lean=-3, feet=((-10, -8, 50), (12, -12, -10)), near=(-18, -28), far=(0, -36), face="grit", more=ball(36, -27, 2)), 2),
        # contact
        (flat(78, dy=0, lean=-5, face="shout", fx=swing, more=ball(37, -25, 3, True), **kick), 3),
        (flat(78, dy=0, lean=-5, face="shout", fx=swing, **kick), 2),
        (flat(74, dy=0, lean=-4, face="smirk", feet=((25, -26, -34), (-2, -4, 20)), near=(-18, -26), far=(-1, -34), kick="near", floor=False), 3),
        (flat(58, 2, dy=4, lean=0, feet=((6, -13, 0), (9, -12, 0)), near=(-12, -14), far=(12, -18), face="calm"), 2),
        (flat(34, 3, dy=4, lean=2, feet=((-6, -9, 20), (9, -11, 0)), near=(-14, -16), far=(14, -22), face="calm"), 2),
        (pose(dy=9, lean=3, feet=((-12, 0), (11, 0)), near=(-16, -4), far=(16, -10), nod=(1, 4), hair=3, face="grit"), 3),
        (pose(dy=2, lean=1, feet=((-8, 0), (8, 0)), near=(-12, -16), far=(14, -20), hair=-1, face="smirk"), 3),
        (pose(near=(5, -20), far=(9, -19), near_front=True, face="calm", nod=(0, 1)), 4),
        (pose(dy=-1, near=(3, -22), far=(11, -21), near_front=True, face="smirk"), 4),
        (pose(dy=0, near=(-9, -15), far=(18, -27), face="wink", hair=-1), 5),
    ]
    return check(out, 146)


def wait():
    return [(pose(dy=b, feet=((-5, 0), (9, -8)), near=(-9, -14), far=(15, -21), face="smirk", more=ball(12, -4, b, True)), 1) for b in (0, 1)]


def clips():
    with big(rig):
        return {"sign": sign(), "wait": wait()}
