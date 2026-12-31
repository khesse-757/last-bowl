"""SPIDER close to the ground, at the edge of things, at the table, and showing off."""
from jarl_b_poses import crescent
from lay import chopsticks, over
from px import Px
from rig import FX, FY
from spider_moves import HOT, strike
from spider_rig import BROWN, pose

WIDE = ((-10, 0), (11, 0))


def low(**k):
    return pose(**{**dict(dy=9, feet=WIDE, near=(-14, -6), far=(14, -12), nod=(2, 5)), **k})


def crouch():
    return [(pose(dy=4, feet=((-8, 0), (9, 0)), near=(-11, -11), far=(14, -16), nod=(1, 2)), 1), (low(dy=10, face="grit", hair=1), 1)]


def hold():
    return [(low(dy=9 - b, far=(14, -12 - b)), 3) for b in (0, 1, 1, 0)]


def rise():
    return [(pose(dy=5, feet=((-9, 0), (9, 0)), near=(-11, -10), far=(14, -17), nod=(1, 1)), 1), (pose(dy=-1, near=(-9, -15), far=(14, -21), hair=-1), 1)]


def hit():
    """A toe poke round the ankles."""
    return [
        (low(lean=-1, feet=((-3, -1, 15), (6, 0)), face="grit"), 1),
        (low(lean=-5, dx=1, feet=((25, -3, -8), (-3, 0)), near=(-17, -5), far=(5, -19), face="shout", kick="near", hair=-1,
             fx=lambda p: crescent(p, FX, FY - 6, 170, 8, 33, 9, HOT, 0.25)), 1),
        (low(lean=-4, dx=1, feet=((22, -2, -5), (-3, 0)), near=(-16, -5), far=(6, -18), face="smirk", kick="near"), 1),
        (low(lean=-1, feet=((8, 0), (-6, 0))), 1),
    ]


def grip(p):
    p.ellipse(FX + 14, FY - 42, 2.8, 2.6, BROWN, edge=BROWN[0])


def hang():
    out = []
    for i, s in enumerate((0, 1, 0, -1)):
        done = pose(dy=-1, lean=1, feet=((-8 + s * 4, 3, 35), (2 - s * 4, 2, 30)), near=(-14, -13 - s), far=(14, -41), face="calm" if i % 2 else "smirk", nod=(-1, 1), hair=s)
        out.append((over(done, grip), 3))
    return out


def pull():
    return [
        (pose(dy=0, dx=1, lean=4, feet=((-9, -3, 45), (6, -11, 10)), near=(-13, -20), far=(16, -24), face="grit"), 1),
        (pose(dy=1, dx=2, lean=6, feet=((-13, -8, 70), (9, -10, 5)), near=(9, -10), far=(17, -11), face="grit", nod=(1, 1), hair=1), 1),
        (pose(dy=4, lean=2, feet=((-9, 0), (9, 0)), near=(-12, -12), far=(15, -18), face="smirk", nod=(0, 1)), 1),
    ]


def sit():
    """One knee up, very relaxed. Also how he rides in the convertible."""
    return [(pose(dy=11 - b, feet=((13, 0, -5), (4, 0)), near=(-13, -5), far=(13, -14 - b), nod=(0, 3), face="happy" if i == 2 else "calm"), 4) for i, b in enumerate((0, 1, 1, 0))]


def emote():
    """Foot, knee, head, foot, trap. Then the cuffs, which matter more."""
    out = []
    juggle = (
        dict(dy=1, feet=((8, -5, -14), (-4, 0)), near=(-15, -22), far=(13, -25), face="calm"),
        dict(dy=0, feet=((-5, 0), (6, 0)), near=(-15, -21), far=(14, -24), face="calm"),
        dict(dy=0, feet=((4, -13, 10), (-4, 0)), near=(-15, -23), far=(13, -26), face="calm"),
        dict(dy=0, feet=((-5, 0), (6, 0)), near=(-14, -20), far=(14, -23), face="happy", nod=(0, 1)),
        dict(dy=2, feet=((-6, 0), (6, 0)), near=(-15, -19), far=(14, -21), face="happy", nod=(1, 1), hair=1),
        dict(dy=-1, feet=((-6, 0), (6, 0)), near=(-16, -25), far=(15, -28), face="shout", nod=(0, -1), hair=-1),
        dict(dy=1, feet=((-6, 0), (6, 0)), near=(-15, -22), far=(14, -25), face="calm"),
        dict(dy=1, feet=((8, -5, -14), (-4, 0)), near=(-15, -22), far=(13, -25), face="calm"),
        dict(dy=0, feet=((-5, 0), (6, 0)), near=(-15, -21), far=(14, -24), face="smirk"),
    )
    for body in juggle:
        out.append((pose(**body), 2))
    trapped = dict(feet=((-5, 0), (9, -8)))
    out.append((pose(dy=0, near=(-9, -15), far=(14, -20), face="smirk", **trapped), 2))
    # chin up, tug one cuff, tug the other, done
    out += [(pose(dy=0, near=(5, -20), far=(9, -19), near_front=True, face="calm", nod=(0, 1), **trapped), 3), (pose(dy=-1, near=(3, -22), far=(11, -21), near_front=True, face="smirk", **trapped), 2)]
    out += [(pose(dy=0, near=(7, -19), far=(4, -22), near_front=True, face="calm", nod=(0, 1), **trapped), 3), (pose(dy=-1, near=(-9, -15), far=(17, -26), face="wink", hair=-1, **trapped), 4)]
    return out


def ride():
    """On the bike: low over the tank, one leg out for whoever is in the way, and a wave for the others."""
    seat = dict(dy=8, lean=7, near=(17, -17), far=(20, -18), nod=(2, 1))
    legs = ((9, -2, -8), (3, 0))
    return {
        "bike": [(pose(feet=legs, face="happy", hair=h, **seat), 3) for h in (1, 2)],
        "bikekick": [(pose(feet=((25, -9, -20), (3, 0)), face="shout", hair=2, kick="near", **seat), 3)],
        "bikewave": [(pose(feet=legs, dy=7, lean=2, near=(-13, -33 - b), far=(19, -17), face="happy", hair=1), 6) for b in (0, 4)],
    }


def eat():
    seat = dict(feet=((12, 0), (-6, 0)), near=(-6, -9))
    steps = ((10, (13, -15), 0, "calm", (1, 3), 2), (10, (13, -20), 6, "calm", (1, 3), 1), (9, (11, -25), 8, "shout", (2, 4), 1), (9, (11, -26), 5, "shout", (2, 4), 1),
             (10, (11, -26), 2, "grit", (1, 3), 1), (10, (14, -16), 0, "happy", (0, 2), 3))
    return [(over(pose(dy=dy, far=far, face=face, nod=nod, **seat), lambda p, far=far, n=n: chopsticks(p, FX + far[0], FY + far[1], n)), h) for dy, far, n, face, nod, h in steps]


def clips():
    return {"crouch": crouch(), "crouched": hold(), "rise": rise(), "crouchhit": hit(), "crouchshoot": strike(low=True), "hang": hang(), "pull": pull(), "sit": sit(),
            "emote": emote(), "eat": eat(), **ride()}
