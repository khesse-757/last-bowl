"""Too Much Cologne: all chest, no legs, a shirt two sizes too small and hair that has not moved since breakfast."""
import math

from px import Px

W, H, FX, FY = 104, 80, 48, 72
SHIRT = ["6d1f5c", "a82f7e", "dc4f9c", "ff8cc4"]
PANTS = ["e2dccf", "f7f2e6", "ffffff"]
SKIN = ["b8734c", "e0a070", "f7c896"]
HAIR = ["8a5a1c", "d99a2b", "ffd66a", "fff0b0"]
SHOE = ["2a1230", "5a2a5c"]
EDGE = "2a1230"
DARK = "1a1026"

HEAD = [
    "....hhhhhhhh....",
    "..hhHHHHHHHHhh..",
    ".hHHiiiiiHHHHHh.",
    "hHHiiHHHHHHHHHHh",
    "hHhhHHHHHHhhHHHh",
    "hhfhhhhhhhfFhHh.",
    "hfFFFFFFLLFFFh..",
    ".fkkkkFFFkkkkF..",
    ".fFFFFFLLFFFFF..",
    ".fFwkFFLLFwkFF..",
    ".fFFFFFLLFFFFF..",
    ".fFFFFnLLnFFFF..",
    ".ffFFFFFFFFFFF..",
    "..fFmTTTTTmFF...",
    "..ffFmmmmmFF....",
    "...ffFFFFFF.....",
]
PAL = {"h": HAIR[0], "H": HAIR[1], "i": HAIR[3], "f": SKIN[0], "F": SKIN[1], "L": SKIN[2], "k": "3a1a20", "w": "ffffff", "m": "7a2030", "T": "ffffff", "n": SKIN[0]}


def face(mood):
    rows = list(HEAD)
    if mood == "puff":  # one long breath in
        rows[13], rows[14] = "..fFFmmmmFFFF...", "..ffFFmmFFFF...."
    elif mood == "ouch":
        rows[9], rows[13], rows[14] = ".fFkwFFLLFkwFF..", "..fFmmmmmmmFF...", "..ffmTTTTTmF...."
    return rows


def bottle(p, x, y, deg=0, glow=False):
    """A square glass bottle with a gold cap. Big on purpose: it is the warning."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))

    def box(a, b, lo, hi, col, **k):
        p.poly([(x + c * u - s * v, y + s * u + c * v) for u, v in ((a, lo), (b, lo), (b, hi), (a, hi))], [col], **k)

    box(-5, 5, -9, 3, "c060ff" if not glow else "ffb0f0", edge="4a1a6a")
    box(-3, 0, -7, 1, "f0c0ff")
    box(-3, 3, -13, -9, "eda62c", edge="8a5a1c")
    box(3, 7, -13, -11, "ffe27a")


def guy(dy=0, lean=0, feet=((-6, 0), (6, 0)), near=(-15, -22), far=(15, -22), mood="smug", hold=(0, 0), glow=False, chest=0, nod=(0, 0)):
    p = Px(W, H)
    x, y = FX, FY + dy
    top = x + lean
    hx, hy = FX + far[0], FY + far[1]
    p.limb((top + 11, y - 31), ((top + 11 + hx) / 2 + 3, (y - 31 + hy) / 2 + 3), 4.6, 4.2, SKIN, edge=EDGE)
    p.limb(((top + 11 + hx) / 2 + 3, (y - 31 + hy) / 2 + 3), (hx, hy), 4.2, 2.8, SKIN)
    bottle(p, hx + 1, hy - 3, hold[0], glow)
    p.ellipse(hx, hy, 3, 2.8, SKIN, edge=EDGE)
    for i, (fx, fy) in enumerate(feet[::-1]):
        r = PANTS[:2] if i == 0 else PANTS
        hip = (x + (3 if i == 0 else -3), y - 14)
        p.limb(hip, (FX + fx, FY + fy - 4), 3.8, 2.4, r, edge="8a7f98")
        p.poly([(FX + fx - 3, FY + fy - 4), (FX + fx + 3, FY + fy - 4), (FX + fx + 7, FY + fy - 1), (FX + fx + 7, FY + fy), (FX + fx - 3, FY + fy)], SHOE, (0, -0.6, 0.8), edge=DARK)
    c = chest
    p.poly([(x - 6, y - 12), (x + 6, y - 12), (top + 14 + c, y - 27), (top + 12 + c, y - 35), (top - 12 - c, y - 35), (top - 14 - c, y - 27)], SHIRT, round_x=0.9, edge=EDGE)
    p.poly([(x - 6, y - 14), (x + 6, y - 14), (x + 6, y - 11), (x - 6, y - 11)], ["3a1a20", "eda62c"])
    p.poly([(top + 1, y - 36), (top + 9, y - 36), (top + 5, y - 26)], SKIN[1:], edge=SHIRT[0])
    p.dots([(top + 1, y - 33), (top + 2, y - 31), (top + 3, y - 30), (top + 4, y - 29), (top + 5, y - 29), (top + 6, y - 30), (top + 7, y - 31), (top + 8, y - 33)], "ffe27a")
    # stretched seams across the chest
    p.dots([(top - 9 + i, y - 25 - i // 3) for i in range(0, 8)] + [(top - 6 + i, y - 20 - i // 4) for i in range(0, 6)], SHIRT[0])
    nx, ny = FX + near[0], FY + near[1]
    mid = ((top - 12 + nx) / 2 - 3, (y - 31 + ny) / 2 + 2)
    p.limb((top - 12, y - 31), mid, 5.2, 4.6, SKIN, edge=EDGE)
    p.ellipse(top - 12, y - 32, 5.6, 4.6, SHIRT, edge=EDGE)
    p.limb(mid, (nx, ny), 4.4, 2.8, SKIN)
    p.ellipse(nx, ny, 3, 2.8, SKIN, edge=EDGE)
    p.stamp(top - 6 + nod[0], y - 51 + nod[1], face(mood), PAL)
    return p.finish(DARK)


def walk():
    out = []
    for i, (a, b) in enumerate((((9, 0), (-9, -2)), ((3, 0), (-6, -6)), ((-4, 0), (3, -5)), ((-9, -2), (9, 0)), ((-6, -6), (3, 0)), ((3, -5), (-4, 0)))):
        s = math.sin(i / 6 * math.tau)
        out.append((guy(dy=-(i % 3 == 2), lean=-1, feet=(a, b), near=(-16 - s * 3, -20), far=(16 - s * 3, -21), chest=1), 1))
    return out


UP = dict(far=(18, -46), hold=(0, 0))
CLIPS = {
    "idle": [(guy(), 3), (guy(chest=1, nod=(0, -1)), 3), (guy(chest=1, near=(-13, -18), nod=(0, -1)), 2)],
    "walk": walk(),
    # the bottle goes up over his head and glows, with a chest full of air
    "warn": [(guy(dy=1, far=(16, -34), chest=1, mood="puff"), 1), (guy(lean=-2, chest=2, mood="puff", **UP), 1), (guy(lean=-3, chest=3, mood="puff", glow=True, **UP), 1), (guy(lean=-3, chest=3, mood="puff", **UP), 1),
             (guy(lean=-4, chest=4, mood="puff", glow=True, **UP), 1), (guy(lean=-4, chest=4, mood="puff", **UP), 1), (guy(lean=-4, chest=4, mood="puff", glow=True, **UP), 1)],
    "spray": [(guy(lean=4, feet=((-9, 0), (10, 0)), far=(25, -28), hold=(25, 0), glow=True, near=(-17, -27)), 1), (guy(lean=4, feet=((-9, 0), (10, 0)), far=(25, -27), hold=(30, 0), near=(-17, -27)), 2), (guy(lean=1, far=(18, -24)), 1)],
    "hurt": [(guy(lean=-6, dy=1, feet=((-7, 0), (10, -5)), near=(-22, -33), far=(14, -40), mood="ouch", nod=(-2, -1)), 1), (guy(lean=-4, dy=1, feet=((-7, 0), (8, -2)), near=(-20, -28), far=(16, -36), mood="ouch", nod=(-1, 0)), 2)],
}
FOOT = (FX, FY)
