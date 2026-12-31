"""INK in motion: a dancer's balance in walking boots. Kicks turn into the next kick."""
import math

from crew_b import ink
from ink_rig import HOT, TAN, orb, petals, pose, streak
from jarl_b_poses import crescent
from rig import FX, FY, lift

AIR = ((-9, -6, 20), (8, -10, 5))


def idle():
    return lift([ink(t) for t in range(4)], crop=74)


STEPS = [((14, -1, -16), (-14, -5, 38)), ((8, 0), (-13, -10, 55)), ((-2, 0), (-4, -11, 25)), ((-11, -2, 28), (10, -8, -8))]


def run():
    """A roomy, rolling run. The cap never moves."""
    out = []
    for i in range(8):
        a, b = STEPS[i % 4]
        if i >= 4:
            a, b = b, a
        dy = [1, 2, 0, -3][i % 4]
        c = math.cos(i / 8 * math.tau)
        out.append((pose(dy=dy, dx=1, lean=4, feet=(a, b), near=(round(-9 - c * 9), round(-16 - abs(c) * 3 + dy)), far=(round(11 + c * 9), round(-19 - c * 3 + dy)), bend=4,
                         nod=(1, 0), hair=(0, 1, 2, 1)[i % 4]), 1))
    return out


def ring(p, a0, a1, y=22, r=36, thick=10):
    crescent(p, FX, FY - y, a0, a1, r, thick, HOT, 0.36)


def spin(part):
    """One turn, two kicks. The back shows for one drawing, so the eye believes the rest."""
    first = [
        (pose(dy=2, lean=-3, feet=((-7, 0), (6, 0, 0)), near=(9, -20), far=(17, -26), face="grit", hair=-1, near_front=True), 1),
        (pose(dy=-1, lean=-5, feet=((27, -22, -6), (0, 0)), near=(-20, -27), far=(5, -33), face="shout", kick="near", hair=2, fx=lambda p: ring(p, 175, 12)), 1),
        (pose(dy=-1, lean=-5, feet=((24, -20, -2), (0, 0)), near=(-19, -25), far=(6, -31), face="cool", kick="near", hair=1), 1),
        (pose(dy=1, lean=0, feet=((-7, 0), (7, 0)), near=(-13, -13), far=(16, -21), face="cool"), 1),
    ]
    second = [
        (pose(back=True, dy=1, lean=0, feet=((-5, 0), (5, 0)), near=(-15, -21), far=(15, -21), hair=2), 1),
        (pose(back=True, dy=-1, lean=-6, feet=((26, -28, -18), (-1, 0)), near=(-19, -29), far=(3, -34), kick="near", hair=3, fx=lambda p: ring(p, -175, -8, 30, 36, 10)), 1),
        (pose(dy=-1, lean=-4, feet=((18, -22, -10), (-1, 0)), near=(-18, -24), far=(7, -30), face="cool", kick="near", hair=1), 1),
        (pose(dy=1, lean=1, feet=((-6, 0), (8, 0)), near=(-12, -15), far=(16, -21), face="cool"), 1),
    ]
    third = [
        (pose(dy=5, lean=2, feet=((-8, 0), (9, 0)), near=(8, -10), far=(15, -14), face="grit", nod=(1, 1), near_front=True), 1),
        (pose(back=True, dy=-4, lean=1, feet=((-6, -6, 40), (5, -9, 20)), near=(-18, -27), far=(18, -27), hair=3), 1),
        (pose(dy=-6, lean=-4, feet=((28, -21, -4), (-6, -10, 40)), near=(-22, -31), far=(9, -38), face="shout", kick="near", hair=3, floor=False,
              fx=lambda p: (ring(p, 190, -160, 22, 40, 12), petals(p, [(FX - 34, FY - 30), (FX + 36, FY - 36), (FX - 22, FY - 10), (FX + 24, FY - 8)]))), 2),
        (pose(dy=-3, lean=-2, feet=((22, -16, 0), (-6, -6, 30)), near=(-20, -27), far=(12, -33), face="happy", kick="near", hair=2), 1),
        (pose(dy=3, lean=0, feet=((-10, 0), (10, 0)), near=(-16, -13), far=(17, -18), face="cool", nod=(0, 1)), 1),
    ]
    return (first, second, third)[part]


def air_spin():
    return [
        (pose(back=True, dy=-1, feet=((-5, -8, 20), (5, -9, 20)), near=(-14, -22), far=(14, -22), hair=2), 1),
        (pose(dy=0, lean=-4, feet=((25, -8, 14), (-6, -11, 45)), near=(-20, -29), far=(6, -35), face="shout", kick="near", hair=3, floor=False, fx=lambda p: ring(p, 200, -150, 12, 34, 10)), 1),
        (pose(dy=0, lean=-3, feet=((21, -7, 12), (-6, -10, 40)), near=(-18, -27), far=(8, -33), face="cool", kick="near", hair=2), 1),
        (pose(dy=-1, feet=AIR, near=(-14, -19), far=(15, -25)), 1),
    ]


def blast(up=False, air=False, low=False):
    """Palm out. The tattooed arm goes last and does the work."""
    y = 8 if low else -1 if air else 0
    feet = ((-8, -6, 25), (8, -9, 10)) if air else ((-11, 0), (10, 0)) if low else ((-8, 0), (8, 0))
    hand = (15, -44 + y) if up else (26, -20 + y)
    base = dict(feet=feet, nod=(1, 4) if low else (0, 0), near_front=True)
    spot = (FX + 17, FY - 49 + y) if up else (FX + 31, FY - 20 + y)
    return [
        (pose(dy=y, lean=-3, near=hand, far=(-1, -22 + y), face="shout", hair=2, flare=True, fx=lambda p: orb(p, *spot, 7), **base), 1),
        (pose(dy=y, lean=-2, near=(hand[0] - 2, hand[1] + 1), far=(1, -21 + y), face="grit", hair=1, **base), 1),
        (pose(dy=y, lean=0, near=(-12, -13 + y), far=(17, -20 + y), feet=feet, nod=base["nod"]), 4),
    ]


def charged(air=False, low=False):
    """Both hands around it while it grows. The light itself is drawn by the game."""
    y = 8 if low else -1 if air else 1
    feet = ((-8, -6, 25), (8, -9, 10)) if air else ((-11, 0), (11, 0)) if low else ((-10, 0), (9, 0))
    return [(pose(dy=y + d, lean=2, feet=feet, near=(13, -15 + y + d), far=(17, -27 + y + d), near_front=True, face="grit", nod=(1, 4) if low else (0, 0), hair=h, flare=d == 1), 2) for d, h in ((0, 1), (1, 2), (0, 3), (1, 2))]


def run_shoot():
    out = []
    for i in range(8):
        a, b = STEPS[i % 4]
        if i >= 4:
            a, b = b, a
        dy = [1, 2, 0, -3][i % 4]
        out.append((pose(dy=dy, dx=1, lean=3, feet=(a, b), near=(16, -16 + dy), far=(18, -26 + dy), near_front=True, bend=3, nod=(1, 0), hair=(1, 2, 3, 2)[i % 4], face="grit"), 1))
    return out


def jump():
    return [
        (pose(dy=-1, lean=2, feet=((-7, -1, 45), (8, -12, 0)), near=(-14, -13), far=(14, -35)), 1),
        (pose(dy=-1, lean=1, feet=((-10, -7, 40), (9, -11, 0)), near=(-18, -22), far=(18, -27), hair=1), 1),
        (pose(dy=-1, lean=-1, feet=((-8, -3, 15), (9, -6, -8)), near=(-18, -30), far=(18, -32), hair=4), 1),
    ]


def boost():
    return [
        (pose(dy=5, feet=((-7, -6, 15), (7, -7, 5)), near=(-13, -8), far=(12, -11), face="closed", nod=(0, 1)), 1),
        (pose(dy=-5, lean=1, feet=((-5, 0, 60), (4, -1, 60)), near=(-15, -10), far=(11, -45), face="shout", nod=(0, -1), hair=-2), 2),
        (pose(dy=-3, lean=1, feet=((-9, -4, 50), (7, -10, 5)), near=(-18, -20), far=(17, -37), face="happy", hair=-1), 2),
        (pose(dy=-1, lean=1, feet=AIR, near=(-17, -20), far=(18, -29), face="cool", hair=1), 1),
    ]


def land():
    """One hand down, then up through the knees."""
    return [
        (pose(dy=8, lean=3, feet=((-12, 0), (12, 0)), near=(-15, -3), far=(16, -10), nod=(1, 2), hair=4, face="cool"), 1),
        (pose(dy=4, lean=2, feet=((-10, 0), (10, 0)), near=(-15, -10), far=(16, -16), nod=(0, 1), hair=1), 1),
        (pose(dy=1, lean=1, near=(-13, -13), far=(16, -20)), 1),
    ]


def turn():
    """He never just turns around. He pivots."""
    return [
        (pose(dy=2, lean=-2, feet=((-4, 0), (6, -2, 20)), near=(-15, -16), far=(14, -22), hair=1), 1),
        (pose(back=True, dy=1, feet=((-4, 0), (4, 0)), near=(-16, -18), far=(15, -18), hair=2), 1),
        (pose(dy=1, lean=2, feet=((-8, 0), (8, 0)), near=(-15, -18), far=(17, -22), hair=2, face="cool"), 1),
    ]


def stop():
    """Skids on both heels with a hand on his cap."""
    return [
        (pose(dy=3, lean=-6, feet=((10, 0, -14), (-7, 0)), near=(-20, -20), far=(-2, -42), face="grit", hair=-2, kick="near"), 1),
        (pose(dy=2, lean=-3, feet=((9, 0, -6), (-7, 0)), near=(-17, -16), far=(2, -43), face="cool", hair=2), 1),
        (pose(dy=0, near=(-13, -11), far=(9, -41), face="cool"), 1),
    ]


def dash(dx, dy):
    """Eight ways, five drawings: the arm goes first, the petals say where he was."""
    x, y = FX, FY - 20
    trail = lambda s: (lambda p: streak(p, x - dx * 8, y - dy * 8, x - dx * (46 if s == 0 else 34) + (3 if not dx else 0), y - dy * ((44 if dx or dy > 0 else 36) if s == 0 else 32), s))
    if dx and not dy:
        body = dict(dy=2, lean=9, feet=((-24, -10, 74), (-15, -5, 60)), near=(30, -25), far=(-6, -31), nod=(2, 1), near_front=True)
    elif dx and dy < 0:
        body = dict(dy=-1, lean=7, feet=((-20, -1, 70), (-11, -3, 60)), near=(25, -42), far=(-9, -26), nod=(1, -1), near_front=True)
    elif dx:
        body = dict(dy=1, lean=5, feet=((21, 1, 32), (-9, -13, 40)), near=(-20, -31), far=(-2, -36), kick="near")
    elif dy > 0:
        body = dict(dy=0, lean=0, feet=((-2, 5, 40), (3, -10, 20)), near=(-14, -35), far=(14, -36), kick="near")
    else:
        body = dict(dy=-3, lean=1, feet=((-4, 1, 70), (3, -2, 70)), near=(8, -47), far=(-6, -16), nod=(0, -1), near_front=True)
    return [(pose(face="shout", hair=3 if dy >= 0 else -2, flare=True, floor=False, fx=trail(0), **body), 2), (pose(face="cool", hair=2 if dy >= 0 else -1, flare=True, floor=False, fx=trail(1), **body), 1),
            (pose(dy=-1, lean=2 if dx else 0, feet=AIR, near=(-16, -22), far=(17, -28), face="cool", hair=2), 1)]


def wake():
    """Holds the arm out, breathes in, and lets the garden go."""
    return [
        (pose(dy=1, lean=1, near=(12, -20), far=(-2, -20), near_front=True, face="closed"), 1),
        (pose(dy=2, lean=2, near=(14, -21), far=(4, -21), near_front=True, face="closed", flare=True, hair=1), 2),
        (pose(dy=-2, lean=-2, feet=((-9, 0), (9, 0)), near=(24, -36), far=(-8, -14), near_front=True, face="shout", flare=True, hair=3,
              fx=lambda p: petals(p, [(FX + a, FY - b) for a, b in ((31, 47), (37, 39), (29, 31), (42, 49), (35, 27), (45, 33), (24, 50), (40, 21), (33, 55))])), 2),
        (pose(dy=0, near=(17, -31), far=(-3, -14), near_front=True, face="happy", hair=1), 1),
    ]


def hurt():
    return [
        (pose(dy=0, dx=-2, lean=-6, feet=((-9, 0), (12, -6, -22)), near=(-21, -28), far=(10, -36), face="ouch", nod=(-2, -1), hair=-2), 1),
        (pose(dy=1, dx=-1, lean=-4, feet=((-9, 0), (10, -3, -10)), near=(-18, -23), far=(14, -30), face="ouch", nod=(-1, 0), hair=-1), 2),
    ]


def dazed():
    out = []
    for i in range(8):
        a = i / 8 * math.tau
        out.append((pose(dy=11, dx=-6, lean=round(math.cos(a)), feet=((13, 0, -8), (19, 0, -8)), near=(-16, -3), far=(10, -4), face="dizzy", nod=(round(math.cos(a) * 1.6), round(abs(math.sin(a))))), 2))
    return out


def revive():
    return [
        (pose(dy=8, lean=2, feet=((-10, 0), (9, 0)), near=(-11, -5), far=(14, -8), face="closed"), 1),
        (pose(back=True, dy=0, feet=((-5, -1, 20), (5, -1, 20)), near=(-17, -29), far=(17, -29), hair=2), 1),
        (pose(dy=-2, feet=((-8, 0), (8, 0)), near=(-20, -32), far=(18, -34), face="shout", hair=2), 2),
        (pose(dy=0, near=(-13, -11), far=(16, -21), face="cool"), 1),
    ]


def cough():
    return [
        (pose(dy=2, lean=3, near=(-13, -11), far=(9, -27), face="ouch", nod=(1, 1)), 1),
        (pose(dy=0, lean=1, near=(-13, -11), far=(9, -28), face="closed"), 1),
    ]


HITS = {"jab1": 1, "jab2": 1, "jab3": 2, "jabair": 1, "crouchhit": 1}


def clips():
    return {
        "idle": idle(), "run": run(), "jab1": spin(0), "jab2": spin(1), "jab3": spin(2), "jabair": air_spin(), "jump": jump(), "boost": boost(), "land": land(), "turn": turn(), "stop": stop(),
        "dash": dash(1, 0), "dashrise": dash(0.75, -0.75), "dashdive": dash(0.75, 0.75), "dashdown": dash(0, 1), "dashup": dash(0, -1),
        "shoot": blast(), "shootup": blast(up=True), "airshoot": blast(air=True), "airshootup": blast(up=True, air=True), "runshoot": run_shoot(),
        "hold": charged(), "airhold": charged(air=True), "crouchhold": charged(low=True), "support": wake(), "hurt": hurt(), "dazed": dazed(), "revive": revive(), "cough": cough(),
    }
