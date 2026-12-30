"""COACH off the ground and at the edges of it. He had a plan for all of this."""
from coach_moves import FX, FY, PALE, pose
from lay import over


def step():
    """Lays the card flat under his shoes, stands up straight, straightens his lapel."""
    return [
        (pose(dy=6, lean=3, feet=((-7, 0), (8, 0)), near=(-12, -9), far=(15, -5), cards=False, face="calm", nod=(1, 2)), 1),
        (pose(dy=1, lean=0, feet=((-5, 0), (6, 0)), near=(-9, -13), far=(9, -22), cards=False, face="smirk"), 2),
        (pose(dy=0, near=(-8, -13), far=(18, -25), face="smirk"), 1),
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
    return {"free": step(), "hang": hang(), "pull": pull(), "turn": turn(), "stop": stop()}
