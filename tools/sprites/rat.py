"""Lid Rat: small rat, large lid. The lid does the talking."""
from px import Px

W, H, FX, FY = 84, 68, 38, 60
FUR = ["5a3a4a", "8a5f6a", "bd8f90", "e6c0b4"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
PINK = ["c2607a", "ff9ab5"]
EDGE, DARK = "3a2030", "1a1026"


def lid(p, x, y, wide=7.5, dent=0):
    """Seen from the side: a ribbed dish with a handle, standing on its rim."""
    p.ellipse(x, y, wide, 17.5, TIN, edge="22263a")
    p.ellipse(x + 0.8, y, wide * 0.68, 13, TIN[1:], edge=TIN[0])
    p.ellipse(x + 1.4, y, wide * 0.36, 7.4, TIN[1:], edge=TIN[0])
    p.limb((x + wide - 1, y - 4), (x + wide - 1, y + 4), 2, 2, TIN[:3], edge="22263a")
    p.dots([(x - wide * 0.4, y - 12), (x - wide * 0.4 + 1, y - 12), (x - wide * 0.5, y - 11)], "ffffff")
    if dent:
        p.dots([(x + 2, y + 8), (x + 3, y + 9), (x + 4, y + 8), (x - 1, y - 8), (x, y - 7)], TIN[0])


def rat(dy=0, lean=0, feet=((-6, 0), (6, 0)), shield=(15, -18), mood="mad", tail=0, wide=7.5, nod=(0, 0)):
    p = Px(W, H)
    x, y = FX, FY + dy
    p.limb((x - 7, y - 6), (x - 16, y - 4 + tail), 1.6, 1.2, PINK, edge=EDGE)
    p.limb((x - 16, y - 4 + tail), (x - 23, y - 12 + tail), 1.2, 0.7, PINK)
    for i, (fx, fy) in enumerate(feet[::-1]):
        p.limb((x + (3 if i == 0 else -3), y - 8), (FX + fx, FY + fy - 2), 2.8, 2, FUR[:3], edge=EDGE)
        p.ellipse(FX + fx + 2, FY + fy - 1.2, 3.8, 1.6, PINK)
    p.ellipse(x + lean * 0.4, y - 13, 7.6, 9, FUR, edge=EDGE)
    # a vest made from a noodle box
    p.poly([(x - 6 + lean * 0.4, y - 18), (x + 6 + lean * 0.4, y - 18), (x + 7, y - 8), (x - 7, y - 8)], ["8f1c34", "c9283f", "ff5f6b"], round_x=0.85)
    p.dots([(x - 4 + i * 3, y - 12) for i in range(4)] + [(x - 3 + i * 3, y - 13) for i in range(4)], "ffe27a")
    hx, hy = round(x + 1 + lean + nod[0]), round(y - 26 + nod[1])
    for s in (-6, 3):
        p.ellipse(hx + s, hy - 6, 4, 4.2, FUR, edge=EDGE)
        p.ellipse(hx + s + 0.4, hy - 5.6, 2.2, 2.4, PINK)
    p.ellipse(hx, hy, 7, 6, FUR, edge=EDGE)
    p.poly([(hx + 3, hy - 3), (hx + 13, hy + 2), (hx + 12, hy + 4), (hx + 2, hy + 5)], FUR[1:], (0.2, -0.5, 0.8), edge=EDGE)
    p.ellipse(hx + 12.5, hy + 2, 1.7, 1.7, PINK)
    p.dots([(hx + 8, hy + 5), (hx + 9, hy + 5), (hx + 8, hy + 6), (hx + 9, hy + 6)], "ffffff")
    if mood == "x":
        p.dots([(hx + 2, hy - 2), (hx + 4, hy - 2), (hx + 3, hy - 1), (hx + 2, hy), (hx + 4, hy)], DARK)
    else:
        p.ellipse(hx + 3, hy - 1, 2.4, 2.4, ["fff8c8"], edge=EDGE)
        p.dots([(hx + 4, hy - 1), (hx + 4, hy)], DARK)
        if mood == "mad":
            p.dots([(hx, hy - 5), (hx + 1, hy - 4), (hx + 2, hy - 4), (hx + 3, hy - 3), (hx + 4, hy - 3)], DARK)
    if shield:
        sx, sy = FX + shield[0], FY + shield[1]
        p.limb((x + 4, y - 17), (sx - 3, sy + 1), 2.3, 2, FUR[:3], edge=EDGE)
        lid(p, sx, sy, wide)
        p.ellipse(sx - wide + 1, sy + 1, 2.2, 2, PINK, edge=EDGE)
    else:
        p.limb((x + 4, y - 17), (x + 12, y - 13), 2.3, 2, FUR[:3], edge=EDGE)
        p.ellipse(x + 13, y - 13, 2.2, 2, PINK, edge=EDGE)
    return p.finish(DARK)


MARCH = (((8, 0), (-7, 0)), ((2, 0), (-3, -4)), ((-7, 0), (8, 0)), ((-3, -4), (2, 0)))


def both(name, frames):
    """Every clip once with the lid and once without it."""
    return {name: [(rat(**k), h) for k, h in frames], f"{name}bare": [(rat(**{**k, "shield": None}), h) for k, h in frames]}


CLIPS = {
    **both("idle", [(dict(), 3), (dict(dy=1, tail=1), 3)]),
    **both("walk", [(dict(dy=-(i % 2), feet=f, tail=(0, 2, 0, -2)[i], lean=1, shield=(15, -18 - i % 2)), 1) for i, f in enumerate(MARCH)]),
    **both("warn", [(dict(lean=-2, shield=(9, -20)), 1), (dict(dy=1, lean=-5, shield=(6, -20), tail=-2, nod=(-1, 0)), 2), (dict(dy=2, lean=-6, shield=(5, -19), tail=-3, nod=(-1, 1)), 1), (dict(dy=1, lean=-5, shield=(6, -20), tail=-2, nod=(-1, 0)), 1)]),
    **both("act", [(dict(lean=7, shield=(23, -18), feet=((-11, -1), (9, 0)), tail=3, wide=8.5), 1), (dict(lean=6, shield=(22, -18), feet=((-9, 0), (11, -1)), tail=2, wide=8.5), 1)]),
    # arms wide, lid behind him, regretting it
    "dazed": [(rat(dy=1, lean=4, shield=(-13, -24), mood="oh", wide=9, nod=(1, 1)), 1), (rat(dy=2, lean=3, shield=(-14, -23), mood="oh", wide=9, nod=(0, 1)), 1)],
    "dazedbare": [(rat(dy=1, lean=4, shield=None, mood="oh", nod=(1, 1)), 1), (rat(dy=2, lean=3, shield=None, mood="oh", nod=(0, 1)), 1)],
    **both("hurt", [(dict(dy=-1, lean=-6, mood="x", shield=(17, -33), feet=((-8, -1), (10, -5)), tail=3), 1), (dict(lean=-4, mood="x", shield=(19, -28), feet=((-7, 0), (8, -3)), tail=2), 1)]),
}
FOOT = (FX, FY)
