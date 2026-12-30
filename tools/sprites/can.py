"""Bean Can: a can of beans on two feet, with a lid that will not stay down."""
from px import Px

W, H, FX, FY = 64, 68, 32, 60
TIN = ["4a5272", "8a94b4", "c4cee6", "ffffff"]
LABEL = ["a83a14", "e8651c", "ffa03c", "ffd08a"]
HOT = ["8f1c1c", "e5283c", "ff6a4a", "ffc0a0"]
EDGE, DARK = "2a2844", "1a1026"


def can(dy=0, lean=0, feet=((-4, 0), (4, 0)), pop=0, mood="oh", hot=False, steam=0, fat=0.0):
    p = Px(W, H)
    x, y = FX, FY + dy
    label = HOT if hot else LABEL
    for i, (fx, fy) in enumerate(feet[::-1]):
        p.limb((x + (3 if i == 0 else -3), y - 5), (FX + fx, FY + fy - 2), 1.7, 1.5, ["c9a04a", "f0d080"], edge=EDGE)
        p.poly([(FX + fx - 3, FY + fy - 3), (FX + fx + 4, FY + fy - 3), (FX + fx + 6, FY + fy - 1), (FX + fx + 6, FY + fy), (FX + fx - 3, FY + fy)], ["8f1c34", "ff5f6b"], edge=DARK)
    w = 8.5 + fat
    a, b, top = x, x + lean, y - 25
    p.poly([(a - w, y - 5), (a + w, y - 5), (b + w, top), (b - w, top)], TIN, round_x=0.9, edge=EDGE)
    p.poly([(a - w, y - 8), (a + w, y - 8), (b + w, top + 4), (b - w, top + 4)], label, round_x=0.9)
    for k in (0, 1):
        yy = (y - 6, top + 2)[k]
        p.dots([(x + lean * k + i, yy) for i in range(round(-w), round(w) + 1)], TIN[0])
    # three beans on the label, and the face over them
    for s in (-5, 0, 5):
        p.ellipse(x + s + lean * 0.3, y - 10, 1.9, 1.4, ["6a1c14", "a8402c"])
    fx, fy = round(x + 1 + lean * 0.7), round(y - 17)
    for s in (-4, 4):
        p.ellipse(fx + s, fy, 2.7, 3.1 if mood != "mad" else 2.6, ["ffffff"], edge=label[0])
        p.dots([(fx + s, fy), (fx + s + 1, fy), (fx + s, fy + 1), (fx + s + 1, fy + 1)] if mood != "wild" else [(fx + s, fy)], DARK)
    if mood == "wild":
        p.poly([(fx - 4, fy + 4), (fx + 5, fy + 4), (fx + 4, fy + 8), (fx - 3, fy + 8)], ["3a0c14"], edge=label[0])
        p.dots([(fx - 2, fy + 4), (fx, fy + 4), (fx + 2, fy + 4)], "ffffff")
    else:
        p.dots([(fx - 1, fy + 5), (fx, fy + 5), (fx + 1, fy + 5)], "3a0c14")
    # the open lid on its hinge, beans underneath
    p.ellipse(b, top - 0.5, w, 2.6, ["3a0c14", "6a1c14"], edge=EDGE)
    for s in (-4, 0, 4):
        p.ellipse(b + s, top - 1 - pop * 0.3, 2.2, 1.6, ["8a3020", "c9603c"])
    p.poly([(b - w - 1, top - 1), (b + w - 2, top - 5 - pop), (b + w, top - 3 - pop), (b - w, top + 1)], TIN[1:], (0, -0.8, 0.6), edge=EDGE)
    for i in range(steam):
        for k in range(4):
            sx, sy = b - 5 + i * 5 + (k + i) % 2 * 2, top - 7 - pop - k * 3
            p.dots([(sx, sy), (sx + 1, sy), (sx, sy + 1), (sx + 1, sy + 1)], ("d9e85c", "ffffff")[k % 2])
    return p.finish("ff3b4e" if hot else DARK)


RUN = (((8, 0), (-8, -4)), ((1, 0), (-4, -7)), ((-8, -4), (8, 0)), ((-4, -7), (1, 0)))
CLIPS = {
    "idle": [(can(), 2), (can(dy=1, pop=1), 2)],
    "walk": [(can(dy=-(i % 2) * 2, feet=f, lean=1, pop=i % 2 * 2), 1) for i, f in enumerate(RUN)],
    # it swells, and it goes red
    "warn": [(can(pop=2, steam=1, fat=0.5), 1), (can(dy=1, pop=5, steam=2, hot=True, fat=1.5, mood="wild"), 1), (can(pop=3, steam=2, fat=1), 1), (can(dy=1, pop=7, steam=3, hot=True, fat=2.5, mood="wild"), 1), (can(pop=5, steam=3, hot=True, fat=1.5, mood="wild"), 1), (can(dy=1, pop=8, steam=3, hot=True, fat=3, mood="wild"), 1)],
    "act": [(can(dy=-(i % 2) * 3, feet=f, lean=5, pop=6 + i % 2 * 3, steam=3, hot=i % 2 == 0, fat=1.5, mood="wild"), 1) for i, f in enumerate(RUN)],
    "hurt": [(can(dy=-2, lean=-6, pop=9, steam=3, hot=True, mood="wild", feet=((-7, -4), (8, -6))), 1), (can(dy=-2, lean=5, pop=6, steam=2, mood="wild", feet=((-8, -6), (6, -3))), 1)],
}
FOOT = (FX, FY)
