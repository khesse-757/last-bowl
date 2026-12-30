"""The Dishwasher: stainless steel, ate too much, sorry about nothing."""
import math

from px import Px

W, H, FX, FY = 136, 128, 62, 116
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
HOT = ["8f1c1c", "e5283c", "ff8a6a", "ffd0b8"]
MOUTH = ["1a0c1c", "3a1230", "6a1c44"]
CHINA = ["9fb0cc", "ffffff"]
EDGE, DARK = "22263a", "1a1026"


def plate(p, x, y, w=7):
    p.ellipse(x, y, w, 2.4, CHINA, edge="3b4260")
    p.dots([(x + i, y) for i in range(-2, 3)], "5d93ff")


def box(dy=0, lean=0, feet=(0, 0), door=0.0, eyes="mean", hot=False, stuck=0, slot=None, steam=0, fat=0, foam=0, forks=0):
    """`door` opens the mouth, 0 to 1. `slot` lights the top or the bottom plate slot."""
    p = Px(W, H)
    x, y = FX, FY + dy
    tin = HOT if hot else TIN
    for s, up in zip((-20, 20), feet):
        p.limb((x + s, y - 8), (x + s, FY - 3 - up), 3, 3, TIN[:3], edge=EDGE)
        p.poly([(x + s - 6, FY - 4 - up), (x + s + 7, FY - 4 - up), (x + s + 8, FY - up), (x + s - 7, FY - up)], ["5a2438", "8f1c34", "c9283f"], edge=DARK)
    a, b, top = x, x + lean, y - 78
    w = 30 + fat
    p.poly([(a - w, y - 7), (a + w, y - 7), (b + w - 1, top), (b - w + 1, top)], tin, round_x=0.35, edge=EDGE)
    # hood on top with a chimney, and what is left of a warranty sticker
    p.poly([(b - w - 3, top + 3), (b + w + 3, top + 3), (b + w - 4, top - 7), (b - w + 4, top - 7)], tin[1:] if not hot else tin, (0, -0.6, 0.8), edge=EDGE)
    p.poly([(b - 17, top - 7), (b - 8, top - 7), (b - 8, top - 15), (b - 17, top - 15)], TIN[:3], round_x=0.9, edge=EDGE)
    for i in range(steam):
        p.ellipse(b - 13 + (i % 2) * 5 - i * 2, top - 19 - i * 5, 5 - i * 0.6, 4 - i * 0.5, ["d8cdec", "ffffff"])
    # a fan of cutlery out of the hood, and every bit of it points at you
    for i in range(forks):
        a = -1.35 + i * 0.27
        fx, fy = b + 2, top - 2
        ux, uy = math.cos(a), math.sin(a)
        p.limb((fx + ux * 6, fy + uy * 6), (fx + ux * 20, fy + uy * 20), 1.1, 1.1, TIN[1:], edge=EDGE)
        for q in (-2.4, 0, 2.4):
            p.limb((fx + ux * 20 - uy * q, fy + uy * 20 + ux * q), (fx + ux * 26 - uy * q, fy + uy * 26 + ux * q), 0.8, 0.6, TIN[2:])
    # eyes: two dials that know what they want
    ey = top + 13
    for s in (-11, 13):
        p.ellipse(b + s, ey, 7.4, 7.4, ["fff8c8"] if eyes != "x" else ["ffb0a8"], edge=EDGE)
        if eyes == "x":
            for k in range(-3, 4):
                p.dots([(b + s + k, ey + k), (b + s + k, ey - k)], DARK)
        else:
            look = 3 if eyes == "mean" else 0
            p.ellipse(b + s + look, ey + (1 if eyes == "mean" else -1), 2.7, 3, [DARK])
            p.dots([(b + s + look - 1, ey - 1)], "ffffff")
    if eyes == "mean":
        p.poly([(b - 20, ey - 10), (b - 2, ey - 5), (b - 2, ey - 2), (b - 20, ey - 7)], ["3b4260", "66708c"], edge=EDGE)
        p.poly([(b + 22, ey - 10), (b + 4, ey - 5), (b + 4, ey - 2), (b + 22, ey - 7)], ["3b4260", "66708c"], edge=EDGE)
    # mouth: a door, hinged at the bottom
    mx, my = x + lean * 0.4 + 2, y - 36
    high = 8 + door * 24
    p.poly([(mx - 23, my - 9), (mx + 24, my - 9), (mx + 23, my - 9 + high), (mx - 22, my - 9 + high)], MOUTH, (0, 0.4, 0.8), edge=DARK)
    if door > 0.25:
        for k in range(6):  # forks for teeth
            tx = mx - 19 + k * 8
            p.limb((tx, my - 8), (tx, my - 3), 1.2, 0.8, ["eef3ff"])
        for k in range(5):
            tx = mx - 16 + k * 8
            p.limb((tx, my - 10 + high), (tx, my - 14 + high), 1.2, 0.8, ["eef3ff"])
        if door > 0.6 and eyes != "x":
            p.ellipse(mx + 2, my + high - 15, 13, 5, ["c2305a", "ff8fb8"], edge="5a0c1c")
    for k in range(stuck):
        plate(p, mx - 12 + k * 8, my - 4 + (k % 2) * 6 + door * 4, 8)
    if door < 0.5:
        p.poly([(mx - 24, my - 9 + high), (mx + 25, my - 9 + high), (mx + 23, y - 9), (mx - 22, y - 9)], tin, (0, -0.2, 1), edge=EDGE)
        p.limb((mx - 14, my - 3 + high), (mx + 15, my - 3 + high), 1.6, 1.6, tin[1:], edge=EDGE)
    # the two slots at the front
    for name, sy in (("high", y - 38), ("low", y - 11)):
        lit = slot == name
        p.poly([(x + w - 3, sy - 4), (x + w + 6, sy - 4), (x + w + 6, sy + 4), (x + w - 3, sy + 4)], ["c2203a", "ff5a2a", "ffe27a"] if lit else TIN[:3], edge=EDGE)
        if lit:
            plate(p, x + w + 8, sy, 6)
    for i in range(foam):
        p.ellipse(x + 6 + i * 6, FY - 4 - (i % 3) * 3, 5.5, 4.6, ["bfe6ff", "ffffff"], edge="5d93ff" if i % 2 else None)
    return p.finish("ff3b4e" if hot else DARK)


CLIPS = {
    "idle": [(box(), 3), (box(dy=1, steam=1), 3), (box(steam=2), 3), (box(dy=1, steam=3), 3)],
    "walk": [(box(dy=-2, lean=2, feet=(5, 0)), 2), (box(dy=0), 1), (box(dy=-2, lean=-2, feet=(0, 5)), 2), (box(dy=0), 1)],
    # what is coming is on its face before it comes
    "warn0": [(box(lean=-2, door=0.2, steam=2), 1), (box(lean=2, door=0.3, slot="high", steam=3), 1), (box(lean=-2, door=0.2, slot="low", steam=2), 1), (box(lean=2, door=0.3, slot="high", steam=3), 1)],
    "warn1": [(box(fat=2, foam=2, steam=3, lean=-1), 1), (box(dy=1, fat=4, foam=4, steam=3, lean=1), 1), (box(fat=5, foam=6, steam=3, hot=True, lean=-1), 1), (box(dy=1, fat=6, foam=7, steam=3, lean=1), 1)],
    "warn2": [(box(lean=-3, door=0.5), 1), (box(lean=-5, door=0.85), 1), (box(lean=-6, door=1), 1), (box(lean=-5, door=0.95), 1)],
    "warn3": [(box(forks=2, lean=1), 1), (box(forks=4, lean=-1, dy=1), 1), (box(forks=5, lean=2), 1), (box(forks=5, lean=-1, dy=1), 1)],
    "warn4": [(box(hot=True, lean=-4, steam=3, eyes="wide", fat=2), 1), (box(lean=4, steam=3, eyes="wide", dy=1, fat=4), 1), (box(hot=True, lean=-6, steam=3, eyes="wide", fat=2), 1), (box(lean=6, steam=3, eyes="wide", dy=1, fat=4), 1)],
    "forks": [(box(forks=5, lean=5, eyes="wide"), 1), (box(forks=3, lean=-2), 1)],
    "spin": [(box(hot=True, lean=-12, steam=2, eyes="wide", feet=(8, 0), door=0.4), 1), (box(lean=0, steam=3, eyes="wide", feet=(4, 4), fat=5), 1), (box(hot=True, lean=12, steam=2, eyes="wide", feet=(0, 8), door=0.4), 1), (box(lean=0, steam=3, eyes="wide", feet=(4, 4), fat=-6), 1)],
    "high": [(box(slot="high", door=0.3, lean=-2), 1), (box(slot="high", door=0.3, lean=2), 1)],
    "low": [(box(slot="low", door=0.3, dy=1, lean=-1), 1), (box(slot="low", door=0.3, dy=2, lean=2), 1)],
    "slam": [(box(foam=8, steam=3, eyes="wide", dy=1), 1), (box(foam=9, steam=3, eyes="wide", dy=2, lean=2), 1)],
    "suck": [(box(lean=5, door=1, eyes="wide"), 1), (box(lean=7, door=1, eyes="wide", dy=1), 1)],
    "snap": [(box(lean=9, door=0, dy=2), 3)],
    "dazed": [(box(lean=-3, door=1, eyes="x", stuck=4, steam=3, hot=False), 2), (box(lean=3, door=0.9, eyes="x", stuck=4, steam=2, dy=1), 2)],
    "hurt": [(box(lean=-6, door=1, eyes="x", hot=True, steam=3, feet=(4, 0)), 1), (box(lean=6, door=0.8, eyes="x", steam=3, feet=(0, 4), dy=1), 1)],
}
FOOT = (FX, FY)


def strip(t, kind):
    """Hot foam in three pieces, to be laid end to end."""
    p = Px(32, 32)
    for i in range(7):
        x = i * 5.4
        if kind == "warn":
            p.ellipse(x, 27, 2 + (i + t) % 2, 1.6, ["ffb0b8", "ff5f6b"])
        else:
            h = 4 + ((i * 3 + t * 2) % 4)
            p.ellipse(x, 27 - h * 0.45, 5, h, ["8fd0ff", "d6f4ff", "ffffff"], edge="ff5f6b" if (i + t) % 3 == 0 else "5d93ff")
    return p.finish(DARK) if kind != "warn" else p.finish("8f1c34")


SHEETS = {"foam": ({"warn": [(strip(t, "warn"), 1) for t in range(2)], "loop": [(strip(t, "loop"), 1) for t in range(4)]}, (16, 28))}
