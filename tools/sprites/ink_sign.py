"""Full Send: head down, one arm back, the painted one out in front. Then he stops, and it does not."""
import math

import rig
from bigstage import FX, FY, big, check
from ink_moves import STEPS
from ink_rig import HOT, orb, petals, pose, streak
from jarl_b_poses import crescent


def sprint(i):
    a, b = STEPS[i % 4]
    if i % 8 >= 4:
        a, b = b, a
    a, b = [(f[0] * 1.35, *f[1:]) for f in (a, b)]
    dy = [6, 7, 5, 3][i % 4]

    def wake(p):
        streak(p, FX - 2, FY - 14, FX - 58 - i % 2 * 8, FY - 16, i)
        streak(p, FX + 24, FY - 14, FX - 20 - i % 2 * 9, FY - 6, i + 1)

    return pose(dy=dy, dx=2, lean=12, feet=(a, b), near=(33, -13 + dy // 3), far=(-22, -27 + dy // 2), near_front=True, bend=2, nod=(2, 3), hair=(3, 4, 5, 4)[i % 4], face="grit", flare=True, fx=wake)


def ring(k):
    """Petals and light being pulled in."""

    def draw(p):
        r = 62 - k * 15
        for j in range(3):
            crescent(p, FX, FY - 24, k * 50 + j * 120, k * 50 + j * 120 + 70, r, 4, [HOT[1], HOT[2]], 0.8)
        petals(p, [(FX + math.cos(i * 0.9 + k) * (r + 6), FY - 24 + math.sin(i * 0.9 + k) * (r + 2) * 0.8) for i in range(9)])

    return draw


def release(k):
    def draw(p):
        for i in range(8):
            a = math.tau * i / 8 + k * 0.4
            p.limb((FX + 34, FY - 22), (FX + 34 + math.cos(a) * (46 + k * 5), FY - 22 + math.sin(a) * (46 + k * 5)), 2.4 - k * 0.6, 0.5, [HOT[2]])
        for col, r in zip(HOT, (40, 32, 23, 13)):
            r += (3, 0, -5)[k]
            p.ellipse(FX + 34, FY - 22, r * 0.72, r, [col])

    return draw


def sign():
    out = [(sprint(i), 2) for i in range(9)]
    out.append((pose(dy=5, lean=-6, feet=((-14, 0), (15, 0, -10)), near=(-20, -18), far=(9, -33), face="grit", hair=-4, nod=(0, 1), fx=lambda p: petals(p, [(FX + 18 + i * 5, FY - 3 - i * 4 % 11) for i in range(5)])), 2))
    base = dict(feet=((-13, 0), (13, 0)))
    for k in range(4):
        out.append((pose(dy=5 + k % 2, lean=-2, near=(-13 + k * 2, -14 - k), far=(12 - k, -15 - k), near_front=True, face="closed" if k < 3 else "grit", hair=1 + k, nod=(0, 1), flare=k % 2 == 0 or k == 3, fx=ring(k), **base), 3))
    out.append((pose(dy=6, lean=-6, near=(-20, -24), far=(-10, -22), face="grit", hair=3, flare=True, nod=(-1, 1), fx=lambda p: orb(p, FX - 18, FY - 25, 12), **base), 1))
    # both hands, everything he has
    out += [(pose(dy=2, lean=5, near=(26, -20), far=(25, -27), near_front=True, face="shout", hair=-5 + k, flare=True, nod=(1, 0), feet=((-17, 0), (12, 0)), fx=release(k)), h) for k, h in ((0, 3), (1, 3), (2, 3))]
    out += [(pose(dy=2 + k, lean=4, near=(25, -20), far=(24, -27), near_front=True, face="shout", hair=-4 + k * 2, flare=True, nod=(1, 0), feet=((-17, 0), (12, 0))), 3) for k in (0, 1, 0)]
    out.append((pose(dy=4, lean=1, near=(4, -10), far=(12, -11), near_front=True, face="closed", nod=(1, 2), **base), 3))
    out.append((pose(dy=0, lean=-1, near=(-13, -11), far=(9, -41), face="cool"), 5))
    return check(out, 118)


def wait():
    return [(pose(dy=4 - b, lean=0, near=(-12, -12), far=(14, -13), face="closed", hair=1 + b * 2, flare=b == 1, feet=((-12, 0), (12, 0)), fx=ring(2 + b)), 1) for b in (0, 1)]


def clips():
    with big(rig):
        return {"sign": sign(), "wait": wait()}
