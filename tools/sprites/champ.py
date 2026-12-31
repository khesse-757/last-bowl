"""The Champ: a wrestler the size of a garage. A belt, a mask, a cape he takes off once, and eleven years of matches without a shower."""
import math

from px import Px

W, H, FX, FY = 208, 168, 104, 156
DARK = "1c0c20"
SKIN = ["8a3c34", "cf7250", "f5a878", "ffd6a8"]
MASK = ["5a1478", "a02cc8", "e07aff"]
TIGHTS = ["0c4a5c", "14909c", "5be3d8"]
GOLD = ["a8641a", "ffc145", "fff3b0"]
BOOT = ["7a1c38", "e5384f", "ff9a9a"]
WHITE = ["c9b8e0", "fff7e2"]


def star(p, x, y, r, col, edge=DARK):
    p.poly([(x + math.sin(i * math.tau / 10) * (r if i % 2 == 0 else r * 0.45), y - math.cos(i * math.tau / 10) * (r if i % 2 == 0 else r * 0.45)) for i in range(10)], [col], edge=edge)


def fist(p, x, y, open_=False):
    p.ellipse(x, y, 9, 8.5, SKIN[1:], edge=DARK)
    if open_:
        for k in range(4):
            a = -1.9 + k * 0.55
            p.limb((x, y), (x + math.cos(a) * 13, y + math.sin(a) * 13), 3, 2.6, SKIN[1:], edge=DARK)
    p.limb((x - 6, y + 6), (x + 6, y + 6), 2.4, 2.4, WHITE, edge=DARK)


def head(p, x, y, mood, back=False):
    p.ellipse(x, y, 17, 18, MASK, edge=DARK)
    if back:
        # laces, and one eye over the shoulder
        for k in range(4):
            p.limb((x - 4, y - 10 + k * 5), (x + 4, y - 7 + k * 5), 0.9, 0.9, ["fff7e2"])
        p.ellipse(x - 13, y - 1, 4.5, 4, ["fff7e2"], edge=DARK)
        if mood == "wink":
            p.limb((x - 17, y - 1), (x - 10, y - 1), 1.3, 1.3, [DARK])
            star(p, x - 25, y - 8, 5, "ffe27a")
        else:
            p.dots([(x - 14, y - 1), (x - 14, y), (x - 13, y - 1), (x - 13, y)], DARK)
        return
    p.poly([(x - 5, y - 17), (x + 5, y - 17), (x + 2, y - 5), (x - 2, y - 5)], GOLD[1:], edge=DARK)
    for s in (-1, 1):  # eye holes with golden wings
        wing = [(x + s * 2, y - 10), (x + s * 15, y - 3), (x + s * 13, y + 5), (x + s * 4, y + 3)] if mood == "sorry" else [(x + s * 2, y - 4), (x + s * 15, y - 11), (x + s * 13, y + 3), (x + s * 4, y + 3)]
        p.poly(wing, GOLD[1:], edge=DARK)
        if mood == "x":
            p.limb((x + s * 8 - 3, y - 4), (x + s * 8 + 3, y + 1), 1, 1, [DARK])
            p.limb((x + s * 8 + 3, y - 4), (x + s * 8 - 3, y + 1), 1, 1, [DARK])
        elif mood == "happy":
            for k in range(-3, 4):
                p.dots([(x + s * 8 + k, y - 2 - (3 - abs(k)) * 0.7)], DARK)
        elif mood == "sorry":  # he looks at the floor, or at something very small
            p.ellipse(x + s * 8, y, 3.8, 3.4, ["ffffff"])
            p.ellipse(x + s * 8, y + 2, 1.8, 1.6, [DARK])
            p.limb((x + s * 5, y - 4), (x + s * 11, y - 2), 1, 1, [DARK])
        else:
            p.ellipse(x + s * 8, y - 1, 3.8, 3, ["ffffff"])
            p.ellipse(x + s * 8 + 1, y - 1, 1.6, 2, [DARK])
    # jaw, moustache, teeth
    p.ellipse(x, y + 11, 11, 7.5, SKIN[1:], edge=DARK)
    if mood == "sorry":
        p.dots([(x + k, y + 13 + (k * k) // 9) for k in range(-4, 5)], DARK)
    elif mood in ("yell", "x"):
        p.ellipse(x, y + 12, 7, 4.5, ["5a0c1c"], edge=DARK)
        p.poly([(x - 5, y + 9), (x + 5, y + 9), (x + 4, y + 11), (x - 4, y + 11)], ["fff7e2"])
    else:
        p.poly([(x - 7, y + 10), (x + 7, y + 10), (x + 5, y + 14), (x - 5, y + 14)], ["fff7e2"], edge=DARK)
        p.dots([(x - 2, y + 11), (x - 2, y + 12), (x + 2, y + 11), (x + 2, y + 12)], DARK)
    for s in (-1, 1):
        p.limb((x + s * 2, y + 7), (x + s * 12, y + 10), 2.8, 1.6, ["3a1c14", "7a4428"], edge=DARK)


def stink_(p, x, y, t):
    """Lines that say what everybody nearby already knows."""
    for k, (dx, dy) in enumerate(((-44, -84), (38, -92), (-52, -48), (48, -56))):
        q = (t + k) % 4
        for j in range(7):
            p.dots([(x + dx + math.sin(j * 0.9 + t) * 2.4, y + dy - q * 2 - j * 1.6), (x + dx + 1 + math.sin(j * 0.9 + t) * 2.4, y + dy - q * 2 - j * 1.6)], "b7c94a")


def body(t=0, mood="calm", lean=0, squat=0, arms=((-34, 6), (34, 6)), legs=(-17, 17), foot=(0, 0), open_=False, sweat=True, dy=0, elbows=None):
    """Front on, a little turned. `lean` moves his upper half, `arms` are hands seen from his chest."""
    p = Px(W, H)
    x, y = FX, FY + dy
    hip = y - 36 + squat
    chest = hip - 30 + squat * 0.3
    if sweat:
        stink_(p, x + lean * 0.5, y, t)
    for s, lx, up in ((-1, legs[0], foot[0]), (1, legs[1], foot[1])):
        knee = (x + lx * 1.12, (hip + y) / 2 - up * 0.6)
        p.limb((x + s * 10, hip), knee, 12, 10, TIGHTS, edge=DARK)
        p.limb(knee, (x + lx, y - 12 - up), 9.5, 8, BOOT, edge=DARK)
        p.ellipse(x + lx + 3, y - 6 - up, 12, 6.4, BOOT, edge=DARK)
        p.limb((x + lx - 5, y - 17 - up), (x + lx + 6, y - 17 - up), 1.6, 1.6, WHITE)
    # torso: a triangle standing on its tip, with a belly that has given up on that idea
    p.ellipse(x + lean * 0.4, hip - 6, 25, 20, SKIN, edge=DARK)
    p.poly([(x - 22, hip - 4), (x + 22, hip - 4), (x + 18, hip + 9), (x - 18, hip + 9)], TIGHTS, edge=DARK, round_x=0.7)
    p.ellipse(x + lean, chest, 35, 24, SKIN, edge=DARK)
    for s in (-1, 1):
        p.ellipse(x + lean + s * 14, chest + 2, 14, 11, SKIN[1:])
        p.dots([(x + lean + s * 14, chest + 6), (x + lean + s * 14 + 1, chest + 6)], SKIN[0])
    p.limb((x + lean, chest - 5), (x + lean, chest + 13), 0.8, 0.8, [SKIN[0]])
    p.dots([(x + lean + a, chest + 7 + b) for a, b in ((-3, 0), (2, 1), (-1, 3), (4, 4), (-5, 4))], "7a4428")
    # the belt
    p.poly([(x - 24, hip - 8), (x + 24, hip - 8), (x + 23, hip + 1), (x - 23, hip + 1)], ["3a1c14", "7a3a2a"], edge=DARK, round_x=0.7)
    p.ellipse(x, hip - 3, 13, 9, GOLD, edge=DARK)
    star(p, x, hip - 3, 5.4, "e5384f")
    if mood != "back":
        head(p, x + lean * 1.25, chest - 32, mood)
    for i, (s, hand) in enumerate(((-1, arms[0]), (1, arms[1]))):
        sh = (x + lean + s * 32, chest - 7)
        to = (x + lean + hand[0], chest + hand[1])
        el = elbows[i] if elbows else None
        mid = (x + lean + el[0], chest + el[1]) if el else ((sh[0] + to[0]) / 2 + s * 9, (sh[1] + to[1]) / 2 + 5)
        p.ellipse(*sh, 13.5, 13, SKIN, edge=DARK)
        p.limb(sh, mid, 10.5, 9, SKIN, edge=DARK)
        p.limb(mid, to, 9, 7.5, SKIN, edge=DARK)
        fist(p, *to, open_)
    if sweat:  # shiny, and it is not oil
        for k in range(4):
            a = (t * 5 + k * 11) % 40
            p.ellipse(x + lean + (-26, 24, -10, 14)[k], chest - 12 + a, 1.8, 2.6, ["d6f4ff"])
    return p.finish(DARK)


def charging(t):
    """Head down like a bull. Low enough to jump over."""
    p = Px(W, H)
    x, y = FX, FY
    s = (0, 1, 0, -1)[t]
    for a, up in ((-24 + s * 12, 4 * (s > 0)), (-2 - s * 12, 4 * (s < 0))):
        p.limb((x - 12, y - 28), (x + a, y - 13 - up), 11, 9, TIGHTS, edge=DARK)
        p.ellipse(x + a + 3, y - 6 - up, 12, 6.4, BOOT, edge=DARK)
    p.ellipse(x - 10, y - 30, 24, 17, TIGHTS, edge=DARK)
    p.limb((x - 26, y - 33), (x - 16, y - 21), 3, 3, GOLD, edge=DARK)
    p.ellipse(x + 10, y - 30, 29, 18, SKIN, edge=DARK)
    p.limb((x + 4, y - 32), (x - 16, y - 20 + s * 4), 10, 8, SKIN, edge=DARK)
    fist(p, x - 20, y - 17 + s * 4)
    p.ellipse(x + 34, y - 27, 15, 15, MASK, edge=DARK)
    p.poly([(x + 38, y - 41), (x + 45, y - 36), (x + 36, y - 27)], GOLD[1:], edge=DARK)
    p.ellipse(x + 41, y - 26, 4, 3, ["ffffff"], edge=DARK)
    p.dots([(x + 42, y - 26), (x + 43, y - 26)], DARK)
    p.ellipse(x + 42, y - 17, 7, 5, SKIN[1:], edge=DARK)
    p.limb((x + 18, y - 30), (x + 30, y - 12 - s * 3), 9.5, 8, SKIN, edge=DARK)
    fist(p, x + 34, y - 10 - s * 3)
    for k in range(3):  # steam from both ears
        p.ellipse(x + 20 - k * 8 - t * 2, y - 46 - k * 5, 3.4 + k, 3 + k * 0.7, ["c9b8e0", "fff7e2"])
    return p.finish(DARK)


def turned(t, up, wink=False, blow=0):
    """His back to you. He looks over his shoulder, and lifts one leg. The part that matters points left."""
    p = Px(W, H)
    x, y = FX, FY
    hip = y - 36
    chest = hip - 28
    stink_(p, x + 6, y, t)
    lift = up * 24
    p.limb((x + 10, hip), (x + 15, y - 18), 12, 10, TIGHTS, edge=DARK)
    p.ellipse(x + 17, y - 6, 13, 6.4, BOOT, edge=DARK)
    p.limb((x + 15, y - 20), (x + 15, y - 11), 8.5, 8.5, BOOT, edge=DARK)
    p.limb((x - 8, hip + 2), (x - 22 - up * 14, y - 18 - lift * 0.8), 12, 10, TIGHTS, edge=DARK)
    p.limb((x - 22 - up * 14, y - 18 - lift * 0.8), (x - 24 - up * 24, y - 10 - lift), 9, 8, BOOT, edge=DARK)
    p.ellipse(x - 26 - up * 26, y - 6 - lift, 10, 7, BOOT, edge=DARK)
    # the seat of the trousers, with a patch that says it all
    p.ellipse(x - 3, hip - 1, 26, 19, TIGHTS, edge=DARK)
    p.limb((x - 3, hip - 14), (x - 3, hip + 14), 0.9, 0.9, [TIGHTS[0]])
    star(p, x - 14, hip, 7, "ffc145")
    p.poly([(x - 24, hip - 14), (x + 22, hip - 14), (x + 22, hip - 7), (x - 25, hip - 7)], ["3a1c14", "7a3a2a"], edge=DARK, round_x=0.7)
    p.ellipse(x + 6, chest, 35, 23, SKIN, edge=DARK)
    p.limb((x + 6, chest - 14), (x + 5, chest + 17), 1, 1, [SKIN[0]])
    for s in (-1, 1):
        p.ellipse(x + 6 + s * 15, chest - 3, 13, 11, SKIN[1:])
    head(p, x + 4, chest - 30, "wink" if wink else "calm", back=True)
    for s in (-1, 1):  # hands on the hips
        sh = (x + 6 + s * 32, chest - 6)
        el = (x + 6 + s * 45, chest + 13)
        p.ellipse(*sh, 13, 12.5, SKIN, edge=DARK)
        p.limb(sh, el, 10, 8.5, SKIN, edge=DARK)
        p.limb(el, (x + 4 + s * 25, hip - 10), 8, 7, SKIN, edge=DARK)
        p.ellipse(x + 4 + s * 24, hip - 10, 7.5, 7, SKIN[1:], edge=DARK)
    if blow:  # where it comes from
        for k in range(5):
            p.ellipse(x - 34 - k * 9, hip + 4 + math.sin(k * 2 + t) * 5, 6 + k * 1.4, 5 + k * 1.2, ["8fa032", "d9e85c", "fbffc8"])
    return p.finish(DARK)


def down(t):
    """Flat on his back, impressed."""
    p = Px(W, H)
    x, y = FX, FY
    p.limb((x - 30, y - 14), (x - 62, y - 10), 11, 9, TIGHTS, edge=DARK)
    p.ellipse(x - 72, y - 14, 8, 12, BOOT, edge=DARK)
    p.ellipse(x - 20, y - 18, 25, 16, TIGHTS, edge=DARK)
    p.ellipse(x + 12, y - 20 - t % 2, 32, 19 + t % 2, SKIN, edge=DARK)
    p.ellipse(x - 12, y - 24, 10, 11, GOLD, edge=DARK)
    star(p, x - 12, y - 24, 5, "e5384f")
    p.limb((x + 16, y - 12), (x + 4, y - 6), 9, 8, SKIN, edge=DARK)
    fist(p, x - 2, y - 7)
    p.ellipse(x + 50, y - 17, 17, 16, MASK, edge=DARK)
    for q in (46, 58):
        p.limb((x + q - 3, y - 23), (x + q + 3, y - 17), 1, 1, [DARK])
        p.limb((x + q + 3, y - 23), (x + q - 3, y - 17), 1, 1, [DARK])
    p.ellipse(x + 60, y - 9, 6, 4, ["5a0c1c"], edge=DARK)
    for k in range(3):
        a = t * 1.57 + k * 2.09
        star(p, x + 50 + math.cos(a) * 22, y - 44 + math.sin(a) * 6, 5, "ffd34d")
    return p.finish(DARK)


def washing(t):
    """Under the shower, very happy. Behind the curtain nobody saw anything."""
    img = Px(W, H)
    x, y = FX, FY
    hands = ((-22 + (t % 2) * 6, -34), (24 - (t % 2) * 6, -30))
    base = body(t, "happy", arms=hands, sweat=False, open_=True)
    img.c[:], img.a[:] = base[0][..., :3], base[0][..., 3] > 0
    for k in range(9):  # foam
        img.ellipse(x - 30 + k * 7.5, y - 72 + math.sin(k * 2.1 + t) * 9, 7, 6, ["b8e8ff", "ffffff"])
    for k in range(6):
        img.ellipse(x - 15 + k * 6, y - 122 + math.sin(k + t) * 2, 6, 5, ["b8e8ff", "ffffff"])
    for k in range(14):  # water
        a = (t * 13 + k * 17) % 120
        img.limb((x - 40 + (k * 23) % 80, y - 136 + a), (x - 41 + (k * 23) % 80, y - 128 + a), 0.9, 0.9, ["8fd8ff"])
    return img.finish(DARK)


CLIPS = {
    "idle": [(body(t, squat=(0, 1, 2, 1)[t], arms=((-38, 14 - t % 2 * 2), (38, 14 + t % 2 * 2))), 5) for t in range(4)],
    "walk": [(body(t, legs=((-24, 12), (-17, 17), (-12, 24), (-17, 17))[t], foot=((0, 4), (0, 0), (4, 0), (0, 0))[t], arms=((-38, 10), (38, 16)) if t % 2 else ((-38, 16), (38, 10)), lean=(3, 0, -3, 0)[t]), 6) for t in range(4)],
    "warn0": [(body(t, "yell", lean=8, squat=8 + t % 2 * 2, arms=((-30, 24), (30, 24)), foot=(0, (0, 5, 8, 4)[t])), 4) for t in range(4)],
    "act0": [(charging(t), 3) for t in range(4)],
    "warn1": [(body(t, "yell", arms=((-58 - t, -8), (58 + t, -8)), open_=True, squat=t), 5) for t in range(4)],
    "act1": [(body(0, "yell", lean=2, arms=((-4, -2), (6, -2)), squat=5), 8), (body(1, "yell", arms=((-16, 0), (18, 0)), squat=3), 8)],
    "warn2": [(body(t, squat=10 + t, arms=((-40, -26), (40, -26)), open_=True), 5) for t in range(4)],
    "slam": [(body(0, "yell", arms=((-54, -22), (54, -22)), legs=(-28, 28), foot=(14, 14), open_=True, dy=-4), 4), (body(1, "yell", arms=((-56, -16), (56, -16)), legs=(-30, 30), foot=(16, 16), open_=True, dy=-4), 4)],
    "warn3": [(body(t, "happy", arms=((-50 - t * 2, -20 + t % 2 * 3), (50 + t * 2, -20 + t % 2 * 3)), open_=True), 5) for t in range(4)],
    "act3": [(body(t, "happy", arms=((-54, -12 + t % 2 * 4), (56, -12 - t % 2 * 4)), open_=True, legs=((-24, 12), (-17, 17), (-12, 24), (-17, 17))[t], foot=((0, 5), (0, 0), (5, 0), (0, 0))[t]), 5) for t in range(4)],
    "hug": [(body(t, "happy", arms=((14, 10), (-14, 4)), elbows=((-34, 14), (36, 14)), squat=2 + t), 7) for t in range(2)],
    # a floor with four people on it, and he likes them
    "lift": [(body(t, "happy", arms=((-26, -44 - t), (26, -44 - t)), elbows=((-46, -12), (46, -12)), squat=2 - t), 9) for t in range(2)],
    "warn4": [(turned(0, 0), 12), (turned(1, 0, True), 26), (turned(2, 0.5, True), 6), (turned(3, 1), 34)],
    "act4": [(turned(t, 1, blow=1), 4) for t in range(2)],
    "act5": [(body(t, "yell", arms=((-60 + t % 2 * 8, -14), (60 - t % 2 * 8, -14)), squat=6), 5) for t in range(2)],
    "dazed": [(body(t, "x", lean=(-6, 0, 6, 0)[t], squat=6, arms=((-34, 26), (34, 26)), sweat=False), 8) for t in range(4)],
    "down": [(down(t), 12) for t in range(2)],
    "shake": [(body(t, "happy", arms=((-38, 10), (54, 4 - t * 8)), open_=False, sweat=True), 6) for t in range(2)],
    "sorry": [(body(t, "sorry", squat=(8, 9)[t], arms=((-9, 31), (9, 31)), elbows=((-42, 18), (42, 18)), sweat=False), 16) for t in range(2)],
    "wash": [(washing(t), 5) for t in range(4)],
    "clean": [(body(t, "happy", arms=((-38, -14), (40, -40 - t * 3)), open_=True, sweat=False), 8) for t in range(2)],
}
CLIPS["hurt"] = CLIPS["dazed"]
FOOT = (FX, FY)
