"""Compost Raccoon: bandit mask, striped tail, a banana peel for a hat, and an egg from a week nobody wants to talk about."""
import math

from px import Px

W, H, FX, FY = 80, 68, 40, 60
FUR = ["4a4a66", "74789a", "a4a9c6", "d6daee"]
PALE = ["b9b4c8", "e9e6f2", "ffffff"]
MASK = "241a3c"
PEEL = ["a87a14", "f0c22c", "ffee7a"]
EDGE, DARK = "2a2844", "1a1026"


def egg(p, x, y):
    p.ellipse(x, y, 3.8, 4.8, ["8fa032", "d2dc8a", "f6f8d0"], edge="4a5a1c")
    p.dots([(x - 1, y + 1), (x + 1, y - 2)], "5f7426")


def coon(dy=0, lean=0, feet=((-6, 0), (6, 0)), arm=(10, -14), tail=0, mood="sly", held=True, nod=(0, 0)):
    p = Px(W, H)
    x, y = FX, FY + dy
    pts = [(x - 7, y - 8), (x - 15, y - 9 + tail), (x - 20, y - 16 + tail * 1.5), (x - 20, y - 23 + tail * 2)]
    for i in range(3):
        p.limb(pts[i], pts[i + 1], 4 + i * 0.5, 4.4 + i * 0.3, FUR if i % 2 == 0 else [MASK, "4a4a66"], edge=EDGE if i == 0 else None)
    p.ellipse(*pts[3], 3.6, 3.6, [MASK, "4a4a66"])
    for i, (fx, fy) in enumerate(feet[::-1]):
        p.limb((x + (3 if i == 0 else -3), y - 8), (FX + fx, FY + fy - 2), 3, 2.2, FUR[:3], edge=EDGE)
        p.ellipse(FX + fx + 2, FY + fy - 1.4, 3.6, 1.8, [MASK, "4a4a66"])
    p.ellipse(x + lean * 0.4, y - 13, 8, 8.6, FUR, edge=EDGE)
    p.ellipse(x + 2 + lean * 0.4, y - 11, 4.6, 6, PALE)
    p.limb((x - 5 + lean * 0.5, y - 17), (x - 9, y - 9), 2.4, 2, FUR[:3], edge=EDGE)
    hx, hy = round(x + 2 + lean + nod[0]), round(y - 26 + nod[1])
    for s in (-6, 5):
        p.poly([(hx + s - 3, hy - 4), (hx + s, hy - 11), (hx + s + 3, hy - 4)], FUR, edge=EDGE)
        p.dots([(hx + s, hy - 7), (hx + s, hy - 6)], "ff9ab5")
    p.ellipse(hx, hy, 9, 7, FUR, edge=EDGE)
    p.ellipse(hx + 4, hy + 3, 5.4, 3.4, PALE)
    p.poly([(hx - 7, hy - 2), (hx + 9, hy - 2), (hx + 8, hy + 2), (hx - 6, hy + 2)], [MASK])
    for s in (-2, 5):
        if mood == "x":
            p.dots([(hx + s - 1, hy - 1), (hx + s + 1, hy - 1), (hx + s, hy), (hx + s - 1, hy + 1), (hx + s + 1, hy + 1)], "fff8c8")
        else:
            p.ellipse(hx + s + 0.5, hy + 0.5, 1.8, 1.8, ["fff8c8"])
            p.dots([(hx + s + 1, hy)], DARK)
    p.dots([(hx + 9, hy + 2), (hx + 8, hy + 2), (hx + 8, hy + 3)], DARK)
    p.dots([(hx + 3 + i, hy + 5 + (i == 0)) for i in range(4)], "6a3a50" if mood != "x" else "c2305a")
    # the peel
    p.poly([(hx - 2, hy - 13), (hx + 2, hy - 13), (hx + 3, hy - 7), (hx - 4, hy - 7)], PEEL, edge="6a4a0c")
    for s in (-1, 0, 1):
        p.limb((hx + s * 2, hy - 8), (hx + s * 7, hy - 4 - (s == 0) * 1), 2, 1.1, PEEL, edge="6a4a0c")
    ax, ay = FX + arm[0], FY + arm[1]
    p.limb((x + 5 + lean * 0.5, y - 17), (ax, ay), 2.6, 2.2, FUR, edge=EDGE)
    if held:
        egg(p, ax + 1, ay - 4)
    p.ellipse(ax, ay, 2.4, 2.2, [MASK, "4a4a66"])
    return p.finish(DARK)


RUN = (((9, 0), (-9, -2)), ((3, 0), (-5, -6)), ((-9, -2), (9, 0)), ((-5, -6), (3, 0)))
CLIPS = {
    "idle": [(coon(), 2), (coon(dy=1, tail=1), 2), (coon(tail=2, nod=(1, 0)), 2), (coon(dy=1, tail=1), 2)],
    "walk": [(coon(dy=-(i % 2) * 2, lean=3, feet=f, tail=(0, 3, 0, -2)[i], arm=(11 + round(math.sin(i)), -14)), 1) for i, f in enumerate(RUN)],
    "warn": [(coon(lean=-2, arm=(-9, -30), tail=-1), 1), (coon(dy=1, lean=-4, arm=(-14, -33), tail=-2, nod=(-1, 0)), 2), (coon(dy=1, lean=-5, arm=(-15, -32), tail=-3, nod=(-1, 0)), 1), (coon(dy=1, lean=-4, arm=(-14, -34), tail=-2, nod=(-1, 0)), 1)],
    "act": [(coon(lean=6, arm=(17, -30), held=False, feet=((-9, -1), (10, 0)), tail=3), 1), (coon(lean=3, arm=(15, -16), held=False, feet=((-8, 0), (9, 0)), tail=1), 2)],
    "hurt": [(coon(dy=-1, lean=-6, arm=(8, -34), held=False, mood="x", feet=((-8, -1), (10, -5)), tail=4), 1), (coon(lean=-4, arm=(12, -30), held=False, mood="x", feet=((-8, 0), (9, -3)), tail=2), 1)],
}
FOOT = (FX, FY)
