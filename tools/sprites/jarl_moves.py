"""The rest of JARL's moves: quick swings, jumps, the boost, the blaster, the laugh and the bad days."""
import math

from jarl_b import FX, FY
from jarl_b_poses import SMEAR, body, crescent, idle, run, swing

WIDE = ((-11, 0, 0), (10, 0, 0))
LUNGE = ((-15, 0, 0), (13, 0, 0))
SHOULDER = dict(ham=(-14, -23, -112))


def swing1():
    """Low and flat, from behind him to in front."""
    return [
        (body(dy=2, lean=-3, ham=(-16, -20, 172), far=(6, -18), face="effort", feet=WIDE, hair=1), 1),
        (body(dy=2, dx=-2, lean=-5, belly=1, ham=(-19, -19, 160), far=(2, -22), face="effort", feet=WIDE, sag=1), 1),
        (body(dy=2, dx=5, lean=5, front=True, two_hands=True, far=None, ham=(19, -20, -4), face="roar", feet=LUNGE, hair=-1, nod=(1, 0),
              fx=lambda p: crescent(p, FX + 4, FY - 19, 176, 4, 47, 20, SMEAR, 0.36)), 1),
        (body(dy=2, dx=5, lean=6, belly=1, front=True, two_hands=True, far=None, ham=(18, -21, -18), face="roar", feet=LUNGE, hair=1, nod=(1, 1)), 2),
        (body(dy=1, dx=3, lean=3, front=True, two_hands=True, far=None, ham=(12, -20, -44), face="effort", feet=WIDE), 1),
    ]


def swing2():
    """Straight back up from where the first one stopped. Lifts whoever is there."""
    return [
        (body(dy=4, dx=3, lean=5, front=True, two_hands=True, far=None, ham=(13, -14, 14), face="effort", feet=LUNGE, hair=1, nod=(1, 1)), 1),
        (body(dy=5, dx=2, lean=4, front=True, two_hands=True, far=None, ham=(9, -12, 8), face="effort", feet=LUNGE, sag=1, nod=(0, 1)), 1),
        (body(dy=-2, dx=3, lean=1, belly=1, front=True, two_hands=True, far=None, ham=(16, -34, -62), face="roar", feet=((-12, 0, 0), (12, -2, 2)), hair=-1,
              fx=lambda p: crescent(p, FX + 6, FY - 26, 26, -70, 46, 20, SMEAR)), 1),
        (body(dy=-2, dx=2, lean=-2, belly=1, ham=(8, -38, -96), far=(10, -36), face="roar", feet=((-11, 0, 0), (12, -3, 2)), hair=1, nod=(-1, 0)), 2),
        (body(dy=0, lean=-1, ham=(-4, -32, -104), far=(14, -20), face="effort", feet=WIDE), 1),
    ]


def air_swing():
    """Both hands, straight down, gravity does the rest."""
    tuck = ((-9, -6, -3), (9, -9, 2))
    return [
        (body(dy=-1, dx=-1, lean=-3, ham=(-15, -34, -122), far=(0, -34), face="effort", feet=tuck, hair=1), 1),
        (body(dy=-2, dx=-2, lean=-4, belly=1, ham=(-13, -39, -104), far=(-1, -37), face="roar", feet=tuck, hair=1, nod=(-1, 0)), 1),
        (body(dy=0, dx=3, lean=5, front=True, two_hands=True, far=None, ham=(18, -16, 24), face="roar", feet=((-13, -8, -5), (9, -5, 3)), hair=-2, nod=(1, 1),
              fx=lambda p: crescent(p, FX + 4, FY - 24, -140, 44, 46, 22, SMEAR)), 1),
        (body(dy=0, dx=3, lean=5, belly=2, front=True, two_hands=True, far=None, ham=(15, -18, 30), face="roar", feet=((-13, -8, -5), (9, -5, 3)), hair=-1, nod=(1, 2)), 2),
        (body(dy=0, dx=1, lean=2, front=True, two_hands=True, far=None, ham=(12, -18, -20), face="effort", feet=tuck), 1),
    ]


def jump():
    """Up, hang, down. The game picks one by speed."""
    return [
        (body(dy=-1, lean=2, hair=-1, face="effort", feet=((-9, -3, -5), (7, -9, 2)), ham=(-15, -19, -148), far=(15, -33)), 1),
        (body(dy=0, lean=1, belly=1, hair=0, face="smile", feet=((-9, -6, -3), (9, -9, 2)), ham=(-16, -24, -128), far=(18, -26)), 1),
        (body(dy=0, lean=-1, hair=2, sag=-1, face="smile", feet=((-10, -3, 3), (11, -5, 4)), ham=(-16, -33, -98), far=(19, -34)), 1),
    ]


def boost():
    """Clench, launch, delight."""
    return [
        (body(dy=5, belly=4, lean=1, face="effort", hair=2, sag=2, feet=((-7, -7, 2), (9, -8, 3)), ham=(-17, -13, 176), far=(17, -13), nod=(0, 2)), 1),
        (body(dy=-5, belly=-2, lean=2, face="ouch", hair=-2, sag=-1, feet=((-7, 0, -7), (4, -1, -7)), ham=(-14, -22, 128), far=(13, -42), nod=(1, -2)), 2),
        (body(dy=-3, belly=1, lean=2, face="laugh", hair=-1, feet=((-10, -2, -5), (6, -7, 1)), ham=(-16, -20, 146), far=(18, -36), nod=(1, -1)), 2),
        (body(dy=-1, belly=2, lean=1, face="laugh", hair=1, feet=((-10, -5, -3), (9, -8, 3)), ham=(-16, -22, 168), far=(19, -31)), 1),
    ]


def land():
    return [
        (body(dy=7, belly=4, face="effort", hair=2, sag=3, feet=((-12, 0, 0), (12, 0, 0)), ham=(-18, -15, -128), far=(19, -12), nod=(0, 1)), 1),
        (body(dy=3, belly=2, face="smile", hair=1, sag=1, feet=((-10, 0, 0), (10, 0, 0)), ham=(-16, -20, -118), far=(17, -15)), 1),
    ]


def shoot(feet=WIDE, up=False, dy=0):
    """Kick, settle, ready."""
    out = []
    for kick, hold, face in ((4, 1, "roar"), (2, 1, "smile"), (0, 4, "smile")):
        far, gun = ((13, -34 + kick), -72) if up else ((20 - kick, -21), -kick * 3)
        out.append((body(dy=dy + kick * 0.4, lean=-kick * 0.8, belly=kick * 0.4, hair=kick * 0.4, face=face, feet=feet, far=far, gun=gun, **SHOULDER), hold))
    return out


AIR = ((-9, -4, -3), (9, -8, 2))


def run_shoot():
    out = []
    feet = [((14, 0, 3), (-14, -4, -4)), ((8, 0, 0), (-15, -8, -5)), ((-1, 0, 0), (-6, -9, -2)), ((-9, -1, -2), (8, -8, 1))]
    for i in range(8):
        a, b = feet[i % 4]
        if i >= 4:
            a, b = b, a
        dy = [1, 3, 0, -3][i % 4]
        out.append((body(dy=dy, lean=3, hair=-dy * 0.7, sag=dy * 0.6, feet=(a, b), nod=(1, 0), ham=(-14, -24 + dy, -124), far=(21, -21 + dy * 0.6), gun=0), 1))
    return out


def belly_laugh():
    """A long breath in, then three rounds of the real thing."""
    out = [
        (body(dy=1, lean=-2, belly=3, face="smile", ham=(-16, -21, -120), far=(8, -15), feet=WIDE), 1),
        (body(dy=-2, lean=-5, belly=6, face="effort", hair=1, sag=-1, ham=(-18, -24, -130), far=(6, -17), feet=WIDE, nod=(-2, -1)), 2),
    ]
    for k in range(3):
        out.append((body(dy=4 + k * 0.5, lean=4, belly=5, face="laugh", hair=2, sag=2, ham=(-17, -16, -140), far=(13, -13), feet=WIDE, nod=(2, 2)), 1))
        out.append((body(dy=-1 - k, lean=-3 - k, belly=3, face="laugh", hair=-2, ham=(-18, -26 - k, -122), far=(15, -30 - k * 2), feet=WIDE, nod=(-2, -1)), 2))
    return out


def charge():
    return [(body(dy=6 - i, belly=4 + i, face="effort" if i else "ouch", hair=2 - i * 2, sag=2, feet=((-13, 0, 0), (13, 0, 0)), ham=(-18 + i, -17, -140), far=(17 - i, -14), nod=(i, 1)), 1)
            for i in range(2)]


def hurt():
    return [
        (body(dy=1, dx=-2, lean=-7, face="ouch", hair=2, feet=((-9, 0, 0), (12, -5, 5)), ham=(-20, -20, -150), far=(16, -35), nod=(-3, -1)), 1),
        (body(dy=2, dx=-1, lean=-4, face="ouch", hair=1, feet=((-10, 0, 0), (10, -2, 3)), ham=(-18, -20, -140), far=(17, -28), nod=(-1, 0)), 2),
    ]


def dazed():
    """Sits down hard, legs out, hammer on the floor. His head goes round."""
    out = []
    for i in range(8):
        a = i / 8 * math.tau
        sway = math.cos(a) * 2
        out.append((body(dy=11, dx=-9, lean=sway * 0.5, belly=2, face="dizzy", hair=math.sin(a), sag=1, feet=((15, 0, 1), (23, 0, 1)), ham=(-22, -4, 178), far=(14, -7),
                         near=(-19, -5), nod=(sway, abs(math.sin(a)))), 2))
    return out


def revive():
    return [
        (body(dy=8, lean=3, face="effort", hair=1, feet=WIDE, ham=(-17, -13, -150), far=(12, -8), nod=(1, 2)), 1),
        (body(dy=-3, belly=-1, lean=0, face="roar", hair=-2, feet=((-9, -3, -4), (9, -3, -4)), ham=(-12, -37, -96), far=(16, -41), nod=(0, -1)), 2),
        (body(dy=2, belly=2, lean=-1, face="laugh", hair=1, feet=WIDE, ham=(-13, -34, -98), far=(17, -34)), 2),
    ]


def cough():
    return [
        (body(dy=2, lean=4, face="ouch", hair=1, far=(10, -24), nod=(2, 2), **SHOULDER), 1),
        (body(dy=0, lean=0, face="effort", far=(8, -26), nod=(-1, 0), **SHOULDER), 1),
    ]


# The drawing where each swing connects. The game stretches the drawings before and after it to fit the tuning.
HITS = {"hammerair": 2, "hammer1": 2, "hammer2": 2, "hammer3": 4}


def clips():
    return {
        "idle": idle(), "run": run(), "hammer1": swing1(), "hammer2": swing2(), "hammer3": swing(), "jump": jump(), "boost": boost(), "land": land(),
        "shoot": shoot(), "shootup": shoot(up=True), "airshoot": shoot(AIR), "airshootup": shoot(AIR, True), "runshoot": run_shoot(),
        "hammerair": air_swing(), "support": belly_laugh(), "charge": charge(), "hurt": hurt(), "dazed": dazed(), "revive": revive(), "cough": cough(),
    }
