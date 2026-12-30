"""Little Duster: a crop duster the size of a cat. It collects old sneakers, and it does not keep them."""
from px import Px

W, H, FX, FY = 80, 62, 40, 46
RED = ["8f1c34", "c9283f", "ff5f6b", "ffb0a8"]
CREAM = ["c9ad84", "f0dfbd", "fff7e2"]
GLASS = ["2c62a0", "66b8f0", "d6f4ff"]
SHOE = ["a8502c", "f08a30", "ffc870"]
EDGE, DARK = "4a1020", "1a1026"


def copter(spin=0, tilt=0, mood="mad", shoes=2, dy=0):
    """`tilt` drops the nose, in pixels at the front."""
    p = Px(W, H)
    x, y = FX, FY + dy - 11
    t = tilt * 0.5
    # tail boom with a tiny rotor
    p.limb((x - 6, y - 1 - t * 0.6), (x - 23, y - 6 - t * 2), 3, 1.6, RED, edge=EDGE)
    p.poly([(x - 26, y - 13 - t * 2), (x - 21, y - 12 - t * 2), (x - 20, y - 5 - t * 2), (x - 25, y - 4 - t * 2)], CREAM, edge=EDGE)
    r = 5 if spin % 2 else 2
    p.limb((x - 25, y - 7 - t * 2 - r), (x - 25, y - 7 - t * 2 + r), 1, 1, ["d8cdec", "ffffff"])
    # fat body, cream belly, big glass nose that is also his face
    p.ellipse(x + 1, y + t * 0.3, 13, 9.5, RED, edge=EDGE)
    p.ellipse(x + 1, y + 5 + t * 0.3, 10, 4, CREAM)
    p.ellipse(x + 8, y - 1 + t * 0.8, 6.8, 6.4, GLASS, edge=EDGE)
    ex, ey = round(x + 8), round(y - 1 + t * 0.8)
    if mood == "x":
        for s in (-3, 3):
            p.dots([(ex + s - 1, ey - 1), (ex + s + 1, ey - 1), (ex + s, ey), (ex + s - 1, ey + 1), (ex + s + 1, ey + 1)], DARK)
    else:
        for s in (-2, 3):
            p.ellipse(ex + s, ey, 2, 2.4, ["ffffff"])
            p.dots([(ex + s + 1, ey), (ex + s + 1, ey + 1)], DARK)
        p.dots([(ex - 5, ey - 5), (ex - 4, ey - 4), (ex - 3, ey - 4), (ex - 2, ey - 3), (ex + 5, ey - 5), (ex + 4, ey - 4), (ex + 3, ey - 4), (ex + 2, ey - 3)], DARK)
    # skids
    for s in (-6, 6):
        p.limb((x + s, y + 7 + t * 0.2), (x + s + 1, y + 11 + t * 0.4), 1, 0.8, ["66708c", "a9b4d0"])
    p.limb((x - 11, y + 11), (x + 12, y + 11 + t * 0.6), 1.1, 1.1, ["66708c", "a9b4d0", "eef3ff"], edge=DARK)
    for i in range(shoes):
        tx, ty = x - 7 + i * 11, y + 12
        p.dots([(tx, ty), (tx, ty + 1), (tx + 1, ty + 2)], "fff7e2")
        p.poly([(tx - 3, ty + 2), (tx + 1, ty + 2), (tx + 2, ty + 5), (tx + 6, ty + 6), (tx + 6, ty + 8), (tx - 3, ty + 8)], SHOE, edge="4a1c0c")
        p.dots([(tx - 3 + k, ty + 9) for k in range(10)], "fff7e2")
    # mast and blades
    p.limb((x, y - 9), (x, y - 14), 1.6, 1.3, ["3b4260", "a9b4d0"], edge=DARK)
    wide = (24, 15, 6, 15)[spin % 4]
    p.limb((x - wide, y - 15 - t), (x + wide, y - 15 + t), 1.3, 1.3, ["a9b4d0", "ffffff"])
    if wide > 10:
        p.dots([(x + k, y - 15 + round(t * k / wide) - 1) for k in range(-wide, wide, 5)], "ffd34d")
    return p.finish(DARK)


CLIPS = {
    "idle": [(copter(i, 1, dy=(0, 0, 1, 1)[i]), 1) for i in range(4)],
    "warn": [(copter(i, -7 if i % 2 else -5), 1) for i in range(4)],
    "act": [(copter(i, 7, shoes=1), 1) for i in range(4)],
    "hurt": [(copter(1, -9, "x", 1), 1), (copter(2, 8, "x", 0), 1), (copter(3, -4, "x", 0), 1)],
}
FOOT = (FX, FY)
