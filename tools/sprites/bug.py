"""Stink Bug: a beetle on two legs in a dented little helmet, with a pea shooter he takes very seriously."""
from px import Px

W, H, FX, FY = 88, 64, 36, 56
SHELL = ["2f5a2a", "4f8f34", "8fc23f", "d0ec6a"]
BELLY = ["8a6a2a", "c9a04a", "f0d080"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
WOOD = ["6a3a1c", "a8642c", "dc9a4c"]
EDGE, DARK = "1c3318", "1a1026"


def bug(dy=0, lean=0, feet=((-6, 0), (6, 0)), aim=None, tilt=0, mood="mad", kneel=False, legs=0):
    p = Px(W, H)
    x, y = FX, FY + dy
    for i, (fx, fy) in enumerate(feet[::-1]):
        p.limb((x + (2 if i == 0 else -3), y - 9), (FX + fx, FY + fy - 2), 2.2, 1.6, ["23431f", "3f7030"], edge=DARK)
        p.poly([(FX + fx - 3, FY + fy - 3), (FX + fx + 5, FY + fy - 2), (FX + fx + 5, FY + fy), (FX + fx - 3, FY + fy)], ["3a2438", "6d4a60"])
    # the shell on his back, then the striped belly
    p.ellipse(x - 3 + lean * 0.4, y - 15, 10.5, 9.5, SHELL, edge=EDGE)
    p.limb((x - 9 + lean * 0.4, y - 21), (x - 5, y - 7), 0.7, 0.7, [EDGE])
    p.ellipse(x + 3 + lean * 0.6, y - 13, 6.6, 7.6, BELLY, edge="5a3a1c")
    for k in (-16, -12, -8):
        p.dots([(x + 0 + i + lean * 0.5, y + k) for i in range(8)], BELLY[0])
    hx, hy = x + 3 + lean, y - 25 + (2 if kneel else 0)
    p.ellipse(hx, hy, 7, 5.8, SHELL[1:], edge=EDGE)
    # eyes on the front, brows down
    for s in (0, 5):
        p.ellipse(hx + s, hy + 1, 2.4, 2.6, ["fff8c8"], edge=EDGE)
        if mood == "x":
            p.dots([(hx + s - 1, hy), (hx + s + 1, hy), (hx + s, hy + 1), (hx + s - 1, hy + 2), (hx + s + 1, hy + 2)], DARK)
        else:
            p.dots([(hx + s + 1, hy + 1), (hx + s + 1, hy + 2)] if mood == "mad" else [(hx + s, hy + 1), (hx + s + 1, hy + 1)], DARK)
    # helmet with a strap and a dent, a size too small
    top = hy - 4 - (3 if mood == "x" else 0)
    p.poly([(hx - 7 + tilt, top + 2), (hx - 6 + tilt, top - 4), (hx + tilt, top - 7), (hx + 6 + tilt, top - 4), (hx + 8 + tilt, top + 2)], TIN, round_x=0.85, edge="22263a")
    p.poly([(hx - 9 + tilt, top + 1), (hx + 11 + tilt, top + 1), (hx + 11 + tilt, top + 3), (hx - 9 + tilt, top + 3)], TIN[1:3], edge="22263a")
    p.dots([(hx - 2 + tilt, top - 3), (hx - 1 + tilt, top - 2), (hx + tilt, top - 3)], TIN[0])
    p.limb((hx - 3, hy - 5), (hx - 7, hy - 14), 0.8, 0.6, [EDGE])
    p.dots([(hx - 8, hy - 15), (hx - 7, hy - 15)], "d0ec6a")
    if aim is not None:  # shooter on the shoulder, level, with an eye down the barrel
        gy = FY - 36
        p.limb((x + 2, y - 20), (x + 11 + aim, gy + 4), 2, 1.8, SHELL[:3], edge=EDGE)
        p.limb((x - 6 + aim, gy + 1), (x + 24 + aim, gy + 1), 2.1, 1.7, WOOD, edge="3a1c0c")
        p.poly([(x + 22 + aim, gy - 2), (x + 26 + aim, gy - 2), (x + 26 + aim, gy + 4), (x + 22 + aim, gy + 4)], ["c9283f", "ff5f6b"], edge="3a1c0c")
    else:
        p.limb((x + 5, y - 17), (x + 11, y - 12), 2, 1.8, SHELL[:3], edge=EDGE)
        p.limb((x - 2, y - 7), (x + 17, y - 20), 1.9, 1.6, WOOD, edge="3a1c0c")
        p.dots([(x + 17, y - 21), (x + 18, y - 21), (x + 17, y - 20)], "ff5f6b")
    return p.finish(DARK)


def ball(shake=0):
    """Under the shell with everything but the helmet."""
    p = Px(W, H)
    x = FX + shake
    p.ellipse(x, FY - 9, 13.5, 10.5, SHELL, edge=EDGE)
    p.limb((x, FY - 19), (x + 1, FY - 1), 0.8, 0.8, [EDGE])
    for a, b in ((-7, -12), (6, -13), (-5, -5), (8, -6)):
        p.ellipse(x + a, FY + b, 1.6, 1.4, [SHELL[0]])
    p.poly([(x - 8, FY - 17), (x - 6, FY - 23), (x + 5, FY - 23), (x + 8, FY - 17)], TIN, round_x=0.85, edge="22263a")
    p.poly([(x - 10, FY - 18), (x + 10, FY - 18), (x + 10, FY - 16), (x - 10, FY - 16)], TIN[1:3], edge="22263a")
    p.dots([(x + 5, FY - 13), (x + 9, FY - 12)], "fff8c8")
    return p.finish(DARK)


KNEEL = dict(dy=2, feet=((-10, 0), (8, 0)), kneel=True)
CLIPS = {
    "idle": [(bug(), 3), (bug(dy=1), 3)],
    "walk": [(bug(dy=-i % 2, feet=f, lean=1), 1) for i, f in enumerate((((8, 0), (-8, -1)), ((1, 0), (-3, -4)), ((-8, -1), (8, 0)), ((-3, -4), (1, 0))))],
    "warn": [(bug(aim=-6, **KNEEL), 1), (bug(aim=-1, lean=1, **KNEEL), 2), (bug(aim=0, lean=1, **KNEEL), 1), (bug(aim=-1, lean=1, **KNEEL), 1)],
    "act": [(bug(aim=-4, lean=-1, tilt=-1, **KNEEL), 1), (bug(aim=-1, lean=1, **KNEEL), 1)],
    "hide": [(ball(), 3), (ball(1), 1), (ball(-1), 1), (ball(), 4)],
    "hurt": [(bug(dy=-1, lean=-5, tilt=-3, mood="x", feet=((-8, -2), (9, -5))), 1), (bug(lean=-4, tilt=-4, mood="x", feet=((-7, 0), (8, -3))), 1)],
}
FOOT = (FX, FY)
