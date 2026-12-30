"""Everything somebody can come out of, each one shut, rattling and open. The eyes in the dark are the warning."""
from px import Px

DARK = "1a1026"
WOOD = ["5a3018", "9a5a2c", "d0904a", "f4c47a"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
NIGHT = ["120a24", "241444"]
GLOW = ["eda62c", "ffd34d", "fff3b8"]
STINK = ["5f7426", "8fa032", "b7c94a", "d9e85c"]
W, H, FX, FY = 80, 100, 40, 92


def eyes(p, x, y, on):
    if on:
        for s in (-4, 4):
            p.ellipse(x + s, y, 2.4, 2.6, ["fff8c8"], edge=DARK)
            p.dots([(x + s, y), (x + s, y + 1)], "c2203a")


def rect(p, x0, y0, x1, y1, cols, edge=DARK, light=(0, 0, 1), **k):
    p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cols, light, edge=edge, **k)


def window(s):
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 24, y - 50, x + 24, y, WOOD[1:], light=(0, -0.4, 0.8))
    rect(p, x - 20, y - 46, x + 20, y - 5, ["2c3a7a", "4a62a8"] if s == 0 else NIGHT)
    if s == 0:
        p.ellipse(x + 8, y - 34, 5, 5, ["fff3b8"])
        for k in (-14, -6, 2):
            p.limb((x + k, y - 12), (x + k + 12, y - 40), 0.8, 0.8, ["8aa0e0"])
        p.limb((x, y - 46), (x, y - 5), 1.2, 1.2, WOOD[2:])
        p.limb((x - 20, y - 26), (x + 20, y - 26), 1.2, 1.2, WOOD[2:])
    else:
        for a, b, c in ((-20, -46, 9), (-6, -46, 6), (9, -46, 10), (-20, -14, 8), (13, -10, 7)):
            top = b < -20
            p.poly([(x + a, y + b), (x + a + c, y + b), (x + a + c * 0.4, y + b + (c if top else -c))], ["8aa0e0", "d6f4ff"], (0, 0, 1))
        eyes(p, x, y - 24, s == 1)
        p.poly([(x - 24, y - 50), (x - 10, y - 50), (x - 13, y - 18), (x - 24, y - 12)], ["8f1c34", "e5384f", "ff8a8a"], round_x=0.5, edge=DARK)
    rect(p, x - 27, y - 5, x + 27, y, WOOD[2:], light=(0, -0.6, 0.8))
    return p.finish(DARK)


def hole(s):
    p = Px(W, H)
    x, y = FX, FY
    if s < 0:
        p.dots([(x, y - 14), (x + 2, y - 12), (x + 1, y - 9), (x - 3, y - 12), (x - 5, y - 10), (x + 4, y - 7), (x - 2, y - 7), (x + 7, y - 9)], DARK)
        return p.finish(DARK)
    pts = [(-32, -26), (-20, -31), (-6, -27), (8, -32), (22, -28), (33, -22), (24, -10), (12, -6), (-2, -9), (-16, -4), (-27, -12)]
    p.poly([(x + a, y + b) for a, b in pts], ["2f4a1c", "5f7426"], edge=WOOD[0])
    for k in range(4):
        p.ellipse(x - 16 + k * 11, y - 19 + (k + s) % 2 * 3, 5, 3.4, STINK[1:3])
    for a, b, c, d in ((-31, -20, -20, -12), (22, -24, 14, -10), (-4, -30, -1, -19)):
        p.limb((x + a, y + b), (x + c, y + d), 2, 1.3, WOOD, edge=DARK)
    eyes(p, x, y - 17, s == 1)
    return p.finish(DARK)


def front(s):
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 24, y - 74, x + 24, y, WOOD[:3], light=(0, -0.3, 0.9))
    if s < 2:
        lean = 1 if s else 0
        rect(p, x - 18 + lean, y - 68, x + 18 + lean, y, ["8f1c34", "c9283f", "e5384f"], light=(-0.3, 0, 0.9))
        rect(p, x - 11 + lean, y - 62, x + 11 + lean, y - 36, ["2c3a7a", "4a62a8"] if not s else NIGHT)
        eyes(p, x + lean, y - 50, s)
        p.ellipse(x + 13 + lean, y - 30, 2.4, 2.4, GLOW, edge=DARK)
    else:
        rect(p, x - 18, y - 68, x + 18, y, NIGHT)
        p.poly([(x - 18, y - 68), (x - 27, y - 72), (x - 27, y + 3), (x - 18, y)], ["8f1c34", "e5384f"], edge=DARK)
    return p.finish(DARK)


def vent(s):
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 24, y - 30, x + 24, y - 14, TIN[:3], light=(0, -0.5, 0.8))
    if s < 2:
        rect(p, x - 20, y - 17 + s, x + 20, y - 4 + s * 2, TIN)
        for k in range(4):
            p.limb((x - 17, y - 14 + k * 3 + s * 1.5), (x + 17, y - 14 + k * 3 + s * 1.5), 0.6, 0.6, [DARK])
        if s:
            for k in (-10, 1, 11):
                p.ellipse(x + k, y + 2, 3.4, 2.4, STINK[1:])
    else:
        rect(p, x - 20, y - 17, x + 20, y - 6, NIGHT)
        p.poly([(x + 19, y - 8), (x + 23, y - 8), (x + 28, y + 14), (x + 24, y + 15)], TIN[1:], edge=DARK)
    return p.finish(DARK)


def freezer(s):
    p = Px(W, H)
    x, y = FX, FY
    ice = ["6a90b8", "a8d0e8", "e0f6ff", "ffffff"]
    rect(p, x - 26, y - 84, x + 26, y, ice[:3], light=(-0.3, -0.2, 0.9))
    if s < 2:
        rect(p, x - 22 + s, y - 80, x + 22 + s, y - 4, ice[1:], light=(-0.4, -0.2, 0.9))
        p.limb((x + 15 + s, y - 52), (x + 15 + s, y - 34), 1.7, 1.7, TIN[:3], edge=DARK)
        rect(p, x - 12, y - 72, x + 6, y - 62, ["c9283f"], edge=None)
        if s:
            for k in range(6):
                p.ellipse(x - 26 + k * 10, y - 2 - k % 2 * 2, 5, 3, ["d6f4ff", "ffffff"])
    else:
        rect(p, x - 22, y - 80, x + 22, y - 4, ["1c3050", "2c5a7a"])
        for k in range(5):
            p.limb((x - 18 + k * 9, y - 80), (x - 18 + k * 9, y - 70 + k % 2 * 5), 1.6, 0.5, ice[1:])
        p.poly([(x - 22, y - 80), (x - 33, y - 85), (x - 33, y + 3), (x - 22, y - 4)], ice[1:], edge=DARK)
    return p.finish(DARK)


def hatch(s):
    """The window to the dining room, with a counter and a bell."""
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 30, y - 66, x + 30, y, WOOD[:3], light=(0, -0.3, 0.9))
    rect(p, x - 25, y - 60, x + 25, y - 22, NIGHT if s else ["8a4a1c", "eda62c"])
    if s == 0:
        for k in range(5):
            rect(p, x - 25, y - 60 + k * 7, x + 25, y - 54 + k * 7, TIN[1:], light=(0, -0.6, 0.8))
    elif s == 1:
        rect(p, x - 25, y - 60, x + 25, y - 50, TIN[1:], light=(0, -0.6, 0.8))
        eyes(p, x, y - 36, 1)
    rect(p, x - 34, y - 23, x + 34, y - 17, WOOD[2:], light=(0, -0.6, 0.8))
    for k in range(3):
        p.ellipse(x - 20, y - 26 - k * 3, 8, 2, ["9fb0cc", "ffffff"], edge="3b4260")
    p.ellipse(x + 20, y - 26, 5, 3.4, GLOW, edge=DARK)
    rect(p, x - 22, y - 13, x + 22, y - 3, WOOD[1:3])
    return p.finish(DARK)


def sink(s):
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 32, y - 30, x + 32, y, TIN[:3], light=(0, -0.3, 0.9))
    for k in (-16, 16):
        rect(p, x + k - 13, y - 24, x + k + 13, y - 3, TIN[1:], light=(0, -0.2, 0.9))
        p.dots([(x + k + 9 * (1 if k < 0 else -1), y - 14)] * 1, DARK)
    rect(p, x - 34, y - 36, x + 34, y - 30, TIN[2:], light=(0, -0.7, 0.7))
    p.limb((x + 20, y - 36), (x + 20, y - 58), 2, 2, TIN[1:], edge=DARK)
    p.limb((x + 20, y - 58), (x + 6, y - 56), 2, 2, TIN[1:], edge=DARK)
    foam = STINK[1:] if s else ["8fd0ff", "ffffff"]
    for k in range(7):
        p.ellipse(x - 24 + k * 6, y - 38 - (k * (s + 1)) % 3 * (1 + s), 5 + s, 4 + s, foam)
    if s == 1:
        eyes(p, x - 6, y - 46, 1)
    return p.finish(DARK)


def shelf(s):
    """A row of beans, one of which is not like the others."""
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 30, y, x + 30, y + 5, WOOD[1:], light=(0, -0.6, 0.8))
    for k in (-22, 22):
        p.limb((x + k, y + 5), (x + k, y + 7), 1.6, 1.6, WOOD[:2])
    for i, k in enumerate((-21, -7, 7, 21)):
        mad = i == 0 and s
        if i == 0 and s == 2:
            continue
        dy = 2 if mad else 0
        rect(p, x + k - 6, y - 18 - dy, x + k + 6, y - 1, TIN, light=(-0.4, 0, 0.9), round_x=0.8)
        rect(p, x + k - 6, y - 15 - dy, x + k + 6, y - 4, ["8f1c1c", "e5283c"] if mad else ["a83a14", "e8651c", "ffa03c"], edge=None, round_x=0.8)
        if mad:
            eyes(p, x + k, y - 10, 1)
        else:
            p.ellipse(x + k, y - 9, 2, 1.5, ["6a1c14"])
    return p.finish(DARK)


def flat(s):
    """A flat up the fire escape. Somebody is trying to sleep."""
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 23, y - 50, x + 23, y, ["5a4378", "8a6aa8", "c9a0dc"], light=(0, -0.4, 0.8))
    rect(p, x - 18, y - 45, x + 18, y - 6, NIGHT if s == 0 else GLOW)
    if s == 0:
        p.limb((x, y - 45), (x, y - 6), 1, 1, ["8a6aa8"])
        p.limb((x - 18, y - 27), (x + 18, y - 27), 1, 1, ["8a6aa8"])
    else:
        p.poly([(x - 18, y - 45), (x - 6, y - 45), (x - 11, y - 6), (x - 18, y - 6)], ["8f1c34", "ff5f6b"], edge=DARK)
        p.poly([(x + 18, y - 45), (x + 6, y - 45), (x + 11, y - 6), (x + 18, y - 6)], ["8f1c34", "ff5f6b"], edge=DARK)
        if s == 1:
            p.ellipse(x, y - 24, 6, 8, [NIGHT[0]])
            eyes(p, x, y - 28, 1)
    rect(p, x - 26, y - 6, x + 26, y, ["8a6aa8", "e0c0f0"], light=(0, -0.6, 0.8))
    if s != 2:
        p.ellipse(x - 14, y - 10, 4, 4, ["2f9a4a", "7be06a"], edge=DARK)
        rect(p, x - 17, y - 8, x - 11, y - 3, ["a8502c", "e08a4c"])
    return p.finish(DARK)


def shutter(s):
    """A pair of shutters that opens into your face. Closed, shaking, wide open."""
    p = Px(W, H)
    x, y = FX, FY
    rect(p, x - 20, y - 48, x + 20, y - 2, NIGHT if s < 2 else GLOW)
    if s < 2:
        for k in (-1, 1):
            a = x + k * 10 + (s and k)
            rect(p, a - 10, y - 48 - s, a + 10, y - 2, ["8f1c34", "e5384f", "ff8a8a"], light=(-0.3, -0.2, 0.9))
            for r in range(6):
                p.limb((a - 7, y - 43 + r * 7), (a + 7, y - 43 + r * 7), 0.7, 0.7, ["5a0c1c"])
        if s:
            for k in (-30, 30):
                p.limb((x + k, y - 40), (x + k * 0.86, y - 34), 1, 1, ["ffd34d"])
                p.limb((x + k, y - 10), (x + k * 0.86, y - 16), 1, 1, ["ffd34d"])
    else:
        for k in (-1, 1):
            p.poly([(x + k * 20, y - 48), (x + k * 38, y - 54), (x + k * 38, y + 3), (x + k * 20, y - 2)], ["8f1c34", "e5384f", "ff8a8a"], edge=DARK)
        p.ellipse(x, y - 26, 8, 9, ["e8b088", "ffd8b0"], edge=DARK)
        p.poly([(x - 9, y - 32), (x + 9, y - 32), (x + 3, y - 46)], ["2c5a9a", "66a0f0"], edge=DARK)
        p.ellipse(x, y - 21, 3.4, 3.6, ["5a0c1c"])
        p.dots([(x - 4, y - 28), (x - 3, y - 27), (x + 4, y - 28), (x + 3, y - 27)], DARK)
    return p.finish(DARK)


CLIPS = {}
for name, draw in (("window", window), ("front", front), ("vent", vent), ("freezer", freezer), ("hatch", hatch), ("sink", sink), ("shelf", shelf), ("flat", flat), ("shutter", shutter)):
    CLIPS[f"{name}-shut"] = [(draw(0), 1)]
    CLIPS[f"{name}-peek"] = [(draw(1), 2), (draw(0) if name != "window" else draw(1), 2)]
    CLIPS[f"{name}-open"] = [(draw(2), 1)]
CLIPS |= {"hole-shut": [(hole(0), 2)], "hole-peek": [(hole(1), 2), (hole(0), 2)], "hole-open": [(hole(2), 1)], "hole-whole": [(hole(-1), 1)], "window-broken": [(window(2), 1)]}
SHEETS = {"doors": (CLIPS, (FX, FY))}
