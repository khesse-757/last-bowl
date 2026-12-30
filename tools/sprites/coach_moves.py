"""COACH in motion. Neat, quick and a little smug. His standing drawing is the one the owner approved."""
import math

import numpy as np
from coach_b import BEANIE, CARDS, PALE, TWEED, coach, shoe, tweed
from crew_faces import COACH_FACE, COACH_PAL
from crew_kit import torso
from jarl_b_poses import crescent
from px import Px

W, H, FX, FY = 112, 88, 50, 78
KIT_FX, KIT_FY = 38, 64  # where the shared crew kit puts its feet
TROUSERS = ["12131f", "20222f", "353848"]
EDGE = "2a2b3a"
OUT = "3bd671"
PAL = {**COACH_PAL, "w": "fffaf0", "x": "24110f"}
CARD_PAL = {"R": "f2a02c", "r": "fff0b8", "W": "fff8e8", "g": "3bd671", "G": "2b4c94", "y": "ffd34d"}
HAT = {"k": "0c0c14", "K": "0c0c14", "c": "232430", "C": "474a5e", "R": "33364a", "r": "191a26"}
ZAP = ["3bd671", "8affb0", "eafff0"]


def edit(rows):
    out = list(COACH_FACE)
    for i, row in rows.items():
        out[i] = row
    return out


FACES = {
    "calm": COACH_FACE,
    "shout": edit({9: ".bBBcxxxxxxBb..", 10: ".bBcBxxxxxxBb..", 11: "..bBcBxxxcBb..."}),
    "grit": edit({9: ".bBBbxxxxxxBb..", 10: ".bBcBwwwwwwBb.."}),
    "smirk": edit({9: ".bBBbcccccmBb..", 10: ".bBcBmmmmmcBb.."}),
    "dizzy": edit({
        1: ".fFkFkFFFkFkF..", 2: ".fFFkFFFFFkFF..", 3: ".fFkFkFLFkFkF..", 4: ".ffTooTffTooTf.", 5: "TTThDDDTThDDDT.", 6: ".fTDDDdTTDDDdT.",
        7: ".bFTttTLLTttTb.", 10: ".bBcBmxxxmmBb..",
    }),
}


def neutral():
    """Blazer, thermal, collar and whistle, standing straight, on the crew kit's canvas."""
    p = Px(80, 72)
    fx, fy = KIT_FX, KIT_FY
    m = torso(p, 0, 11, TWEED, EDGE, hem=-11, waist=0.95)
    tweed(p, m)
    p.poly([(fx - 2, fy - 28), (fx + 8, fy - 28), (fx + 4, fy - 11), (fx + 2, fy - 11)], ["0f1018", "1f2130"])
    p.poly([(fx - 3, fy - 28), (fx - 1, fy - 28), (fx + 3, fy - 18), (fx - 2, fy - 22)], [TWEED[3]])
    p.poly([(fx + 9, fy - 28), (fx + 7, fy - 28), (fx + 4, fy - 18), (fx + 8, fy - 22)], [TWEED[1]])
    p.dots([(fx - 1, fy - 26), (fx, fy - 25), (fx + 1, fy - 24), (fx + 2, fy - 23), (fx + 6, fy - 26), (fx + 5, fy - 25), (fx + 4, fy - 24)], OUT)
    p.stamp(fx + 1, fy - 22, ["yYYy", "yYky", ".yy."], {"y": "d99a2b", "Y": "ffe27a", "k": "5c3410"})
    return p


TORSO = neutral()


def upper(p, dx, dy, lean):
    """Lays the blazer down row by row, each row pushed a whole pixel or not at all."""
    for y in range(80 - 8):
        if not TORSO.a[y].any():
            continue
        shift = round(dx + lean * max(0, KIT_FY - 11 - y) / 17)
        ty = y - KIT_FY + FY + dy
        cols = np.where(TORSO.a[y])[0]
        for x in cols:
            tx = x - KIT_FX + FX + shift
            if 0 <= ty < H and 0 <= tx < W:
                p.c[ty, tx], p.a[ty, tx], p.n[ty, tx] = TORSO.c[y, x], True, TORSO.n[y, x]


def sleeve(p, sh, hand, bend, far=False):
    mx, my = (sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2
    dx, dy = hand[0] - sh[0], hand[1] - sh[1]
    ln = math.hypot(dx, dy) or 1
    el = (mx - dy / ln * bend, my + dx / ln * bend)
    before = p.c.copy()
    ramp = TWEED[:3] if far else TWEED
    p.limb(sh, el, 3.5, 3.0, ramp, edge=EDGE)
    p.limb(el, hand, 3.0, 2.6, ramp)
    tweed(p, (p.c != before).any(2))
    p.ellipse(hand[0], hand[1], 2.8, 2.6, PALE, edge=PALE[0])


def leg(p, hip, foot, dark):
    r = TROUSERS[:2] if dark else TROUSERS
    knee = ((hip[0] + foot[0]) / 2 + 2, (hip[1] + foot[1] - 5) / 2 - 0.5)
    p.limb(hip, knee, 4.4, 3.7, r, edge="090c1a")
    p.limb(knee, (foot[0], foot[1] - 5), 3.7, 3.1, r)
    shoe(p, *foot)


def gadget(p, x, y, glow):
    p.stamp(x - 1, y - 5, ["kkkkkkk", "kgGgggk", "kggwgGk", "kgGgggk", "kkkkkkk", ".kykrk.", ".kkkkk."],
            {"k": "14161f", "g": "0f5a34", "G": glow, "w": "eafff0", "y": "ffd34d", "r": "e5384f"})


def pose(dy=0, dx=0, lean=0, feet=((-7, 0), (6, 0)), near=(-8, -13), far=(18, -25), face="calm", nod=(0, 0), cards=True, zap=0, glow=OUT, near_front=False, fx=None, tool=True):
    """One drawing. Offsets are from the point between his feet, up is negative."""
    p = Px(W, H)
    hy = FY - 14 + dy
    top = dx + lean
    if far:
        hand = (FX + far[0], FY + far[1])
        sleeve(p, (FX + 10 + top, FY - 24 + dy), hand, 3, far=True)
        if cards:
            p.stamp(hand[0] - 7, hand[1] - 11, CARDS, CARD_PAL)
            p.ellipse(hand[0], hand[1] - 1, 2.6, 2.2, PALE, edge=PALE[0])
    leg(p, (FX + dx + 4, hy), (FX + feet[1][0], FY + feet[1][1]), True)
    leg(p, (FX + dx - 4, hy), (FX + feet[0][0], FY + feet[0][1]), False)
    upper(p, dx, dy, lean)

    def near_arm():
        hand = (FX + near[0], FY + near[1])
        sleeve(p, (FX - 10 + top, FY - 24 + dy), hand, 3)
        if tool:
            gadget(p, *hand, glow)

    if not near_front:
        near_arm()
    hx, hy2 = round(FX + top + nod[0]), round(FY + dy + nod[1])
    p.stamp(hx - 7, hy2 - 40, FACES[face], PAL)
    p.stamp(hx - 9, hy2 - 48, BEANIE, HAT)
    if near_front:
        near_arm()
    if zap:
        spark(p, FX + near[0] + 7, FY + near[1] - 3, zap)
    done = p.finish(OUT)
    return under(done, fx) if fx else done


def under(done, fx):
    q = Px(W, H)
    fx(q)
    color, normal = done
    show = (color[..., 3] == 0) & q.a
    color[show, :3], normal[show, :3] = q.c[show], (128, 128, 255)
    color[show, 3] = normal[show, 3] = 255
    return color, normal


def spark(p, x, y, size):
    """A crackle off the gadget: a jagged little star."""
    for col, k in zip(ZAP, (1.0, 0.7, 0.4)):
        pts = []
        for i in range(10):
            a, r = math.tau * i / 10 - 0.2, (size if i % 2 == 0 else size * 0.4) * k * (1.2 if i == 0 else 1)
            pts.append((x + math.cos(a) * r, y + math.sin(a) * r))
        p.poly(pts, [col])


def idle():
    out = []
    for t in range(4):
        color, normal = coach(t)
        big = [np.zeros((H, W, 4), np.uint8) for _ in range(2)]
        oy, ox = FY - KIT_FY, FX - KIT_FX
        for to, src in zip(big, (color, normal)):
            to[oy : oy + src.shape[0], ox : ox + src.shape[1]] = src
        out.append((tuple(big), 3))
    return out


STEPS = [((12, 0), (-13, -5)), ((6, 0), (-14, -10)), ((-2, 0), (-5, -11)), ((-9, -2), (9, -9))]


def run(shooting=False):
    out = []
    for i in range(8):
        a, b = STEPS[i % 4]
        if i >= 4:
            a, b = b, a
        dy = [1, 2, 0, -2][i % 4]
        c = math.cos(i / 8 * math.tau)
        far = (23, -26 + dy) if shooting else (round(13 + c * 6), round(-20 - c * 3 + dy))
        out.append((pose(dy=dy, dx=1, lean=4, feet=(a, b), near=(round(-7 - c * 7), round(-15 + c * 2 + dy)), far=far, nod=(1, 0)), 1))
    return out


def jab1():
    return [
        (pose(dy=1, lean=-2, near=(-13, -20), far=(12, -22), face="grit"), 1),
        (pose(dy=1, dx=3, lean=4, near=(22, -25), far=(8, -19), cards=False, face="grit", feet=((-11, 0), (12, 0)), zap=8, glow="8affb0", near_front=True), 1),
        (pose(dy=1, dx=2, lean=3, near=(18, -24), far=(8, -19), cards=False, feet=((-10, 0), (11, 0)), near_front=True), 1),
        (pose(lean=1, near=(4, -20), far=(12, -21)), 1),
    ]


def jab2():
    """The off hand: a slap with a fan of cards."""
    return [
        (pose(dy=1, lean=1, near=(2, -21), far=(4, -24), face="grit", cards=False), 1),
        (pose(dy=0, dx=3, lean=5, near=(-10, -15), far=(26, -26), face="shout", feet=((-11, 0), (12, 0)),
              fx=lambda p: crescent(p, FX + 8, FY - 24, -80, 30, 28, 9, ["2f9a5c", "3bd671", "eafff0"])), 1),
        (pose(dy=0, dx=2, lean=4, near=(-10, -15), far=(25, -22), feet=((-10, 0), (11, 0))), 1),
        (pose(lean=1, near=(-8, -14), far=(19, -24)), 1),
    ]


def jab3():
    """Winds down low, then comes up with everything the battery has."""
    return [
        (pose(dy=3, dx=-1, lean=-3, near=(-14, -11), far=(13, -24), face="grit", feet=((-10, 0), (9, 0)), zap=4, glow="8affb0"), 1),
        (pose(dy=4, lean=-1, near=(-13, -8), far=(14, -26), face="grit", feet=((-11, 0), (10, 0)), zap=6, glow="eafff0"), 1),
        (pose(dy=-2, dx=4, lean=4, near=(23, -35), far=(4, -17), cards=False, face="shout", feet=((-12, 0), (12, -2)), zap=13, glow="eafff0", near_front=True,
              fx=lambda p: crescent(p, FX + 4, FY - 24, 80, -40, 34, 13, ["17603c", "3bd671", "eafff0"])), 2),
        (pose(dy=-1, dx=3, lean=2, near=(20, -37), far=(5, -17), cards=False, face="smirk", feet=((-11, 0), (11, 0)), zap=5, near_front=True), 1),
        (pose(lean=0, near=(6, -22), far=(14, -21), face="smirk"), 1),
    ]


def air_jab():
    """A stab straight down at whoever thought the air was safe."""
    tuck = ((-8, -7), (7, -10))
    return [
        (pose(dy=-2, lean=-2, near=(-13, -30), far=(13, -30), face="grit", feet=tuck), 1),
        (pose(dy=0, dx=2, lean=4, near=(20, -11), far=(2, -31), cards=False, face="shout", feet=((-12, -8), (4, -8)), zap=11, glow="eafff0", near_front=True,
              fx=lambda p: crescent(p, FX + 2, FY - 24, -70, 46, 30, 11, ["17603c", "3bd671", "eafff0"])), 1),
        (pose(dy=0, dx=2, lean=3, near=(18, -11), far=(3, -29), cards=False, face="smirk", feet=((-11, -7), (5, -8)), zap=5, near_front=True), 1),
        (pose(dy=-1, lean=1, near=(5, -19), far=(14, -26), feet=tuck), 1),
    ]


AIR = ((-8, -6), (8, -9))


def throw(feet=((-9, 0), (9, 0)), up=False):
    """Flick, follow, ready."""
    if up:
        hands = ((9, -42), (12, -40), (14, -33))
    else:
        hands = ((26, -27), (24, -25), (19, -25))
    lean = 0 if up else 3
    return [
        (pose(lean=lean + 1, far=hands[0], cards=False, feet=feet, nod=(0, -1 if up else 0), face="shout",
              fx=lambda p: crescent(p, FX + 6, FY - 26, *((-10, -95) if up else (-120, -4)), 25, 7, ["2f9a5c", "8affb0"])), 1),
        (pose(lean=lean - 1, far=hands[1], cards=False, feet=feet), 1),
        (pose(lean=1, far=hands[2], feet=feet), 4),
    ]


def jump():
    return [
        (pose(dy=-1, lean=2, feet=((-7, -3), (5, -9)), near=(-13, -13), far=(14, -31)), 1),
        (pose(dy=-1, lean=1, feet=((-7, -7), (7, -9)), near=(-14, -17), far=(17, -27)), 1),
        (pose(dy=-1, lean=-1, feet=((-8, -3), (8, -6)), near=(-16, -27), far=(17, -33)), 1),
    ]


def boost():
    """He would rather you did not mention it."""
    return [
        (pose(dy=6, feet=((-5, -5), (6, -6)), near=(-10, -9), far=(13, -14), face="grit", nod=(0, 1), cards=False), 1),
        (pose(dy=-5, lean=1, feet=((-4, -1), (3, -2)), near=(-9, -13), far=(10, -43), face="shout", nod=(0, -1)), 2),
        (pose(dy=-3, lean=1, feet=((-7, -4), (5, -8)), near=(-14, -20), far=(15, -37), face="smirk"), 2),
        (pose(dy=-1, lean=1, feet=((-7, -6), (7, -9)), near=(-14, -19), far=(17, -30), face="smirk"), 1),
    ]


def land():
    return [
        (pose(dy=6, feet=((-9, 0), (9, 0)), near=(-13, -8), far=(16, -14), nod=(0, 1), face="grit"), 1),
        (pose(dy=2, feet=((-8, 0), (7, 0)), near=(-9, -12), far=(17, -22)), 1),
    ]


def camp():
    """Kneels and sets the lantern down with great care."""
    return [
        (pose(dy=3, lean=2, feet=((-9, 0), (9, 0)), near=(4, -14), far=(14, -16), cards=False), 1),
        (pose(dy=8, lean=4, feet=((-12, 0), (9, 0)), near=(12, -6), far=(17, -7), cards=False, nod=(1, 1)), 2),
        (pose(dy=2, lean=0, feet=((-8, 0), (7, 0)), near=(-9, -14), far=(15, -36), cards=False, face="smirk"), 2),
    ]


def charge():
    return [(pose(dy=4 - i, feet=((-9, 0), (9, 0)), near=(-11 + i, -11), far=(12 - i, -12), cards=False, face="grit", nod=(i, 1)), 1) for i in range(2)]


def hurt():
    return [
        (pose(dy=0, dx=-2, lean=-5, feet=((-8, 0), (11, -5)), near=(-18, -27), far=(12, -35), cards=False, face="grit", nod=(-2, -1)), 1),
        (pose(dy=1, dx=-1, lean=-3, feet=((-8, 0), (9, -2)), near=(-16, -22), far=(14, -30), cards=False, face="grit", nod=(-1, 0)), 2),
    ]


def dazed():
    out = []
    for i in range(8):
        a = i / 8 * math.tau
        out.append((pose(dy=11, dx=-6, lean=round(math.cos(a)), feet=((11, 0), (17, 0)), near=(-15, -3), far=(10, -4), cards=False, face="dizzy",
                         nod=(round(math.cos(a) * 1.6), round(abs(math.sin(a))))), 2))
    return out


def revive():
    return [
        (pose(dy=7, lean=2, feet=((-10, 0), (8, 0)), near=(-9, -7), far=(13, -8), cards=False, face="grit"), 1),
        (pose(dy=-2, feet=((-6, -3), (5, -3)), near=(-13, -26), far=(12, -40), face="shout"), 2),
        (pose(dy=1, near=(-9, -13), far=(18, -27), face="smirk"), 2),
    ]


def cough():
    return [
        (pose(dy=2, lean=4, near=(-7, -13), far=(9, -27), cards=False, face="shout", nod=(1, 1)), 1),
        (pose(dy=0, lean=1, near=(-8, -13), far=(9, -28), cards=False, face="grit"), 1),
    ]


HITS = {"jabair": 1, "jab1": 1, "jab2": 1, "jab3": 2}


def clips():
    return {
        "idle": idle(), "run": run(), "jab1": jab1(), "jab2": jab2(), "jab3": jab3(), "jabair": air_jab(), "jump": jump(), "boost": boost(), "land": land(), "shoot": throw(),
        "shootup": throw(up=True), "airshoot": throw(AIR), "airshootup": throw(AIR, True), "runshoot": run(True), "support": camp(), "charge": charge(),
        "hurt": hurt(), "dazed": dazed(), "revive": revive(), "cough": cough(),
    }
