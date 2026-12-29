"""JARL close to the ground: crouching, printing his wall, sitting down, eating, and his tiny brick Viking."""
import math

from jarl_b import FX, FY
from jarl_b_poses import BRICK, BRICKS, SMEAR, body, crescent
from lay import chopsticks, over

WIDE = ((-13, 0, 0), (12, 0, 0))
RESTING = dict(ham=(-17, -9, 176))
LOW = dict(dy=11, belly=3, sag=2, feet=WIDE, nod=(3, 5))


def low(**k):
    return body(**{**LOW, "far": (17, -9), **RESTING, **k})


def crouch():
    return [
        (body(dy=5, belly=2, sag=1, feet=((-10, 0, 0), (10, 0, 0)), nod=(1, 2), far=(17, -13), ham=(-16, -16, -150)), 1),
        (low(dy=12, belly=5, hair=2, face="effort"), 1),
    ]


def hold():
    """One slow breath."""
    return [(low(dy=11 - b * 0.7, belly=3 + b, hair=b * 0.5, nod=(3, 5 - round(b * 0.6))), 3) for b in (0, 1, 1.6, 1)]


def rise():
    return [
        (body(dy=6, belly=1, hair=1, feet=((-11, 0, 0), (11, 0, 0)), nod=(1, 1), far=(17, -14), ham=(-16, -17, -145)), 1),
        (body(dy=-1, belly=-1, hair=-2, feet=((-9, 0, 0), (9, 0, 0)), far=(16, -19)), 1),
    ]


def hit():
    """Sweeps the hammer along the floor."""
    return [
        (low(lean=-3, ham=(-18, -11, 176), far=(6, -13), face="effort"), 1),
        (low(lean=-5, dx=-2, ham=(-20, -12, 168), far=(2, -15), face="effort", belly=4), 1),
        (low(lean=4, dx=4, front=True, two_hands=True, far=None, ham=(18, -13, -2), face="roar", hair=-1,
             fx=lambda p: crescent(p, FX + 4, FY - 12, 176, 4, 47, 17, SMEAR, 0.22)), 1),
        (low(lean=4, dx=4, front=True, two_hands=True, far=None, ham=(18, -14, -10), face="roar", hair=1), 2),
        (low(lean=2, dx=2, front=True, two_hands=True, far=None, ham=(10, -14, -34), face="effort"), 1),
    ]


def shoot():
    return [(low(lean=-kick * 0.7, far=(21 - kick, -13), gun=-kick * 2, face=face, hair=kick * 0.4), n) for kick, n, face in ((4, 1, "roar"), (2, 1, "smile"), (0, 4, "smile"))]


def place():
    """Click, click, click, pat. The wall itself is drawn by the game."""
    out = []
    for i in range(3):
        up = low(lean=2, far=(19, -22), ham=(-17, -9, 176), face="smile", hair=-1)
        out.append((over(up, lambda p, i=i: p.stamp(FX + 17, FY - 28, BRICK, BRICKS[i])), 1))
        out.append((over(low(lean=5, dx=1, far=(25, -8 - i * 4), face="effort", hair=1), lambda p, i=i: p.stamp(FX + 25, FY - 12 - i * 4, BRICK, BRICKS[i])), 1))
    out.append((low(lean=4, far=(25, -21), face="laugh"), 2))
    return out


def sit():
    """At COACH's table, very comfortable."""
    return [(body(dy=12 - b * 0.5, belly=3 + b, face="laugh" if i == 2 else "smile", sag=1, feet=((12, 0, 0), (-9, 0, 0)), far=(14, -12 - b), nod=(1, 2), ham=(-23, -5, 178), near=(-13, -8)), 4)
            for i, b in enumerate((0, 1, 1, 0))]


VIKING = [
    ("yy.yy", "yy.yy"),  # legs
    ("bbbbb", "bwbwb", "bbbbb"),  # body
    (".sss.", ".ooo."),  # face and beard
    ("w.g.w", "wgggw"),  # helmet
]
TINY = {"y": "ffc145", "b": "2c62e0", "w": "fff6e0", "s": "f2b48a", "o": "ff7a2f", "g": "b9c4da"}


def viking(p, x, y, parts, loose=0):
    """The figure stands on (x, y). `loose` holds the last part that many pixels above the rest."""
    for n in range(parts):
        rows = VIKING[n]
        y -= len(rows) * 2
        big = ["".join(c * 2 for c in r) for r in rows for _ in range(2)]
        p.stamp(x - 5, y - (loose if n == parts - 1 else 0), big, TINY)


def emote():
    """Builds a tiny brick Viking, holds it up, and laughs until he has to sit down."""
    out = []
    down = dict(ham=(-23, -4, 178), near=(8, -7))
    for n in range(1, 5):
        out.append((over(low(lean=2, far=(25, -22), face="effort", **down), lambda p, n=n: viking(p, FX + 26, FY - 1, n, 8)), 2))
        out.append((over(low(lean=4, far=(24, -8 - n * 3), face="smile", hair=1, **down), lambda p, n=n: viking(p, FX + 26, FY - 1, n)), 1))
    lift = lambda y: lambda p: viking(p, FX + 25, FY + y, 4)
    out.append((over(low(dy=9, lean=1, far=(23, -15), face="smile", nod=(2, 3), **down), lift(-12)), 2))
    out.append((over(low(dy=7, lean=-1, far=(23, -28), face="smile", nod=(1, 1), **down), lift(-25)), 6))
    for i in range(6):
        b = i % 2
        out.append((over(low(dy=9 + b * 2, lean=-3 + b, far=(22, -24 + b * 2), face="laugh", hair=1 - b * 2, nod=(-1, 2 + b), belly=4 + b, **down), lift(-21 + b * 2)), 1))
    out.append((body(dy=4, belly=2, face="laugh", feet=WIDE, nod=(1, 1), far=(17, -15), ham=(-16, -17, -145)), 1))
    return out


def eat():
    """Reach, lift, slurp, chew. Sits behind the table, so nobody sees his legs."""
    seat = dict(ham=(-24, -4, 178), feet=((12, 0, 0), (-9, 0, 0)), near=(-6, -11), belly=3)
    steps = ((11, (13, -15), 0, "smile", (2, 3), 2), (11, (13, -20), 6, "smile", (2, 3), 1), (10, (13, -27), 9, "roar", (2, 3), 1), (10, (13, -30), 6, "roar", (2, 4), 1),
             (11, (13, -30), 2, "effort", (2, 3), 1), (12, (14, -17), 0, "laugh", (0, 2), 2), (11, (14, -16), 0, "laugh", (0, 1), 1))
    return [(over(body(dy=dy, far=far, face=face, nod=nod, hair=i % 2, **seat), lambda p, far=far, n=n: chopsticks(p, FX + far[0], FY + far[1], n)), h) for i, (dy, far, n, face, nod, h) in enumerate(steps)]


HITS = {"crouchhit": 2}


def clips():
    return {"crouch": crouch(), "crouched": hold(), "rise": rise(), "crouchhit": hit(), "crouchshoot": shoot(), "place": place(), "sit": sit(), "emote": emote(), "eat": eat()}
