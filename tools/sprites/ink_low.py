"""INK close to the ground, at the edge of things, at the table, and dancing."""
from ink_moves import blast, ring
from ink_rig import TAN, pose
from lay import chopsticks, over
from rig import FX, FY


def low(**k):
    return pose(**{**dict(dy=9, feet=((-10, 0), (11, 0)), near=(-15, -5), far=(15, -11), nod=(2, 5)), **k})


def crouch():
    return [(pose(dy=4, feet=((-8, 0), (9, 0)), near=(-14, -9), far=(16, -16), nod=(1, 2)), 1), (low(dy=10, hair=2), 1)]


def hold():
    return [(low(dy=9 - b, far=(15, -11 - b)), 3) for b in (0, 1, 1, 0)]


def rise():
    return [(pose(dy=5, feet=((-9, 0), (9, 0)), near=(-14, -9), far=(16, -17), nod=(1, 1)), 1), (pose(dy=-1, near=(-13, -12), far=(16, -22), hair=-1), 1)]


def sweep():
    """One hand on the ground, one leg all the way round."""
    return [
        (low(lean=2, near=(-12, -2), face="grit"), 1),
        (low(lean=-5, dx=0, feet=((27, -3, -5), (-3, 0)), near=(-17, -2), far=(4, -23), face="shout", kick="near", hair=2, fx=lambda p: ring(p, 185, -150, 5, 36, 9)), 1),
        (low(lean=-4, feet=((23, -2, -4), (-3, 0)), near=(-16, -2), far=(6, -21), face="cool", kick="near", hair=1), 1),
        (low(lean=0), 1),
    ]


def grip(p):
    p.ellipse(FX + 14, FY - 42, 2.8, 2.6, TAN, edge=TAN[0])


def hang():
    """Swings on one arm as if there were music."""
    out = []
    for s in (0, 2, 0, -2):
        out.append((over(pose(dy=-1, lean=1, feet=((-6 + s * 2, 3, 30), (4 + s * 2, 1, 30)), near=(-15 + s, -14), far=(14, -41), face="cool", nod=(-1, 1), hair=abs(s)), grip), 3))
    return out


def pull():
    return [
        (pose(dy=0, dx=1, lean=4, feet=((-9, -3, 45), (6, -11, 10)), near=(-15, -18), far=(16, -24), face="grit"), 1),
        (pose(dy=1, dx=2, lean=6, feet=((-13, -8, 70), (9, -10, 5)), near=(9, -10), far=(17, -11), face="grit", nod=(1, 1), hair=1), 1),
        (pose(dy=4, lean=2, feet=((-9, 0), (9, 0)), near=(-14, -10), far=(16, -17), face="cool", nod=(0, 1)), 1),
    ]


def sit():
    """Cross legged, elbows on his knees, nodding along."""
    return [(pose(dy=11, feet=((10, 0, -5), (-5, 0)), near=(2, -6), far=(15, -8), nod=(0, 3 + b), face="closed" if b else "cool", near_front=True), 4) for b in (0, 1, 0, 1)]


def emote():
    """Two step: side, together, side, together, spin, point."""
    side = lambda s, arms: pose(dy=2 if s else 0, dx=s * 3, lean=s * 3, feet=((-10 + s * 3, 0), (8 + s * 5, -3 if s > 0 else 0, -8 if s > 0 else 0)), near=arms[0], far=arms[1], near_front=arms[2], face="cool" if s else "closed", nod=(s, 1 if s else 0), hair=abs(s) * 2)
    up, down = ((-18, -29), (14, -14), False), ((4, -20), (19, -31), True)
    rest = ((-13, -16), (16, -20), False)
    beat = [(side(1, down), 2), (side(0, rest), 2), (side(-1, up), 2), (side(0, rest), 2)]
    return [
        *beat, *beat,
        (pose(dy=3, lean=-1, near=(6, -16), far=(14, -18), near_front=True, face="grit", feet=((-6, 0), (6, 0))), 2),
        (pose(back=True, dy=0, feet=((-4, 0), (4, 0)), near=(-16, -24), far=(16, -24), hair=3), 1),
        (pose(dy=0, flip=True, feet=((-5, 0), (5, 0)), near=(-16, -22), far=(16, -24), hair=3, face="cool"), 1),
        (pose(back=True, dy=0, feet=((-4, 0), (4, 0)), near=(-16, -22), far=(16, -22), hair=3), 1),
        (pose(dy=2, lean=-3, feet=((-9, 0), (12, 0)), near=(24, -38), far=(-2, -16), near_front=True, face="happy", hair=2, flare=True), 5),
    ]


def ride():
    """On the bike: low over the tank, one leg out for whoever is in the way, and a wave for the others."""
    seat = dict(dy=8, lean=7, near=(17, -17), far=(20, -18), nod=(2, 1))
    legs = ((9, -2, -8), (3, 0))
    return {
        "bike": [(pose(feet=legs, face="cool", hair=h, **seat), 3) for h in (1, 2)],
        "bikekick": [(pose(feet=((25, -9, -20), (3, 0)), face="shout", hair=2, kick="near", **seat), 3)],
        "bikewave": [(pose(feet=legs, dy=7, lean=2, near=(-13, -33 - b), far=(19, -17), face="cool", hair=1), 6) for b in (0, 4)],
    }


def eat():
    seat = dict(feet=((12, 0), (-6, 0)), near=(-6, -7))
    steps = ((10, (14, -15), 0, "cool", (1, 3), 2), (10, (14, -20), 6, "cool", (1, 3), 1), (9, (12, -25), 8, "shout", (2, 4), 1), (9, (12, -26), 5, "shout", (2, 4), 1),
             (10, (12, -26), 2, "closed", (1, 3), 1), (10, (15, -16), 0, "happy", (0, 2), 3))
    return [(over(pose(dy=dy, far=far, face=face, nod=nod, **seat), lambda p, far=far, n=n: chopsticks(p, FX + far[0], FY + far[1], n)), h) for dy, far, n, face, nod, h in steps]


def clips():
    return {"crouch": crouch(), "crouched": hold(), "rise": rise(), "crouchhit": sweep(), "crouchshoot": blast(low=True), "hang": hang(), "pull": pull(), "sit": sit(), "emote": emote(), "eat": eat(), **ride()}
