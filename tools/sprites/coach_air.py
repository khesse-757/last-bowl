"""COACH off the ground and at the edges of it. He had a plan for all of this."""
import math

from coach_moves import FX, FY, PALE, pose
from lay import over


def step():
    """Lays the card flat under his shoes, stands up straight, straightens his lapel."""
    return [
        (pose(dy=6, lean=3, feet=((-7, 0), (8, 0)), near=(-12, -9), far=(15, -5), cards=False, face="calm", nod=(1, 2)), 1),
        (pose(dy=1, lean=0, feet=((-5, 0), (6, 0)), near=(-9, -13), far=(9, -22), cards=False, face="smirk"), 2),
        (pose(dy=0, near=(-8, -13), far=(18, -25), face="smirk"), 1),
    ]


def disc(k):
    """Cards going round under his shoes, seen from the side: near ones bright, far ones green."""

    def draw(p):
        p.ellipse(FX, FY + 3, 15, 2.6, ["1f8f4a", "3bd671"])
        for i in range(6):
            a = (i / 6 + k / 24) * math.tau
            x, y = FX + math.cos(a) * 14, FY + 3 + math.sin(a) * 2.4
            near = math.sin(a) > 0
            p.poly([(x - 4, y - 1), (x + 4, y - 1.6), (x + 4, y + 1), (x - 4, y + 1.6)], ["fff8e8" if near else "8affb0"])

    return draw


def fly():
    """Stands on it, hands behind his back, as if this were a bus."""
    out = []
    for k in range(4):
        done = pose(dy=(0, 1, 0, -1)[k], lean=2, feet=((-4, 0), (5, 0)), near=(-11, -15), far=None, cards=False, tool=False, face="calm")
        out.append((over(done, disc(k)), 1))
    return out


def fly_shoot():
    """One hand out, dealing downward."""
    out = []
    for k, (hand, hold) in enumerate((((17, -14), 1), ((20, -19), 1), ((17, -22), 2))):
        done = pose(dy=1, lean=4, feet=((-4, 0), (5, 0)), near=(-11, -15), far=hand, tool=False, face="smirk", nod=(1, 1))
        out.append((over(done, disc(k)), hold))
    return out


def dive():
    """Fist first, coat behind, sunglasses on."""
    return [
        (pose(dy=-2, lean=-2, feet=((-9, -6), (3, -9)), near=(-13, -24), far=(9, -30), cards=False, face="calm"), 1),
        (pose(dy=0, dx=2, lean=8, feet=((-15, -11), (-10, -5)), near=(21, -13), far=None, cards=False, face="shout", nod=(3, 3), near_front=True, zap=6), 2),
        (pose(dy=0, dx=2, lean=8, feet=((-16, -10), (-9, -6)), near=(21, -12), far=None, cards=False, face="shout", nod=(3, 3), near_front=True, zap=4), 2),
    ]


def grip(p):
    for x in (9, 15):
        p.ellipse(FX + x, FY - 42, 2.8, 2.6, PALE, edge=PALE[0])


def hang():
    out = []
    for i, s in enumerate((0, 1, 0, -1)):
        done = pose(dy=-1, lean=1, feet=((-7 + s * 2, 4), (2 - s * 2, 3 - abs(s))), near=(9, -41), far=(15, -41), cards=False, tool=False, face="calm" if i % 2 else "grit", nod=(-1, 1))
        out.append((over(done, grip), 3))
    return out


def pull():
    return [
        (pose(dy=0, dx=1, lean=4, feet=((-8, -4), (5, -9)), near=(9, -24), far=(16, -25), cards=False, tool=False, face="grit"), 1),
        (pose(dy=2, dx=2, lean=5, feet=((-10, -3), (9, -8)), near=(9, -11), far=(16, -12), cards=False, tool=False, face="grit", nod=(1, 1)), 1),
        (pose(dy=4, lean=1, feet=((-8, 0), (8, 0)), near=(-9, -10), far=(16, -20), face="smirk", nod=(0, 1)), 1),
    ]


def turn():
    """One neat pivot. No fuss."""
    return [(pose(dy=1, lean=-2, feet=((-3, 0), (4, 0)), near=(-7, -14), far=(12, -24), nod=(-1, 0)), 1), (pose(dy=0, lean=2, feet=((-6, 0), (6, 0)), near=(-9, -13), far=(17, -24)), 1)]


def stop():
    return [(pose(dy=1, lean=-3, feet=((-5, 0), (9, -1)), near=(-6, -15), far=(17, -23), nod=(-1, 0)), 1), (pose(dy=0, lean=0, feet=((-6, 0), (6, 0)), near=(-8, -13), far=(18, -25)), 1)]


def clips():
    return {"free": step(), "fly": fly(), "flyshoot": fly_shoot(), "dive": dive(), "hang": hang(), "pull": pull(), "turn": turn(), "stop": stop()}
