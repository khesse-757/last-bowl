"""The Crop Duster: rust, tape, and a very proud raccoon."""
from px import Px
from raccoon import EDGE as FUR_EDGE, FUR, MASK, PALE

W, H, FX, FY = 176, 112, 92, 88
RUST = ["6a2a14", "b8501c", "f08a30", "ffc870"]
PATCH = ["2c5a7a", "4f9ab8", "a0e0e8"]
CREAM = ["c9ad84", "f0dfbd", "fff7e2"]
GLASS = ["2c62a0", "66b8f0", "d6f4ff"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
EDGE, DARK = "3a140c", "1a1026"


def pilot(p, x, y, mood):
    for s in (-6, 5):
        p.poly([(x + s - 3, y - 4), (x + s, y - 10), (x + s + 3, y - 4)], FUR, edge=FUR_EDGE)
    p.ellipse(x, y, 8.6, 7, FUR, edge=FUR_EDGE)
    p.ellipse(x + 4, y + 3, 5, 3.2, PALE)
    p.poly([(x - 7, y - 3), (x + 9, y - 3), (x + 8, y + 1), (x - 6, y + 1)], [MASK])
    # flying goggles, pushed up when things go well
    gy = y - 6 if mood == "smug" else y - 1
    for s in (-2, 5):
        p.ellipse(x + s, gy, 3, 2.8, ["a8641a", "ffd34d"], edge="5a300c")
        p.ellipse(x + s, gy, 1.7, 1.6, ["d6f4ff"] if mood != "x" else ["ff5f6b"])
    if mood == "smug":
        p.dots([(x - 2, y - 1), (x + 5, y - 1), (x - 1, y - 1), (x + 6, y - 1)], "fff8c8")
        p.dots([(x + 2, y + 4), (x + 3, y + 5), (x + 4, y + 5), (x + 5, y + 4), (x + 6, y + 3)], "6a3a50")
    else:
        p.ellipse(x + 4, y + 5, 2.6, 2, ["5a0c1c"])
    # a scarf, always flying behind him
    p.limb((x - 5, y + 6), (x + 6, y + 7), 2, 2, ["8f1c34", "ff5f6b"], edge=DARK)


def heli(spin=0, tilt=0, dy=0, mood="smug", open_=False, trees=3, smoke=0):
    p = Px(W, H)
    t = tilt * 0.5
    x, y = FX, FY + dy - 27
    # tail
    p.limb((x - 26, y - 4 - t * 0.6), (x - 68, y - 14 - t * 2.4), 7.5, 3, RUST, edge=EDGE)
    p.poly([(x - 60, y - 13 - t * 2), (x - 48, y - 11 - t * 1.6), (x - 49, y - 5 - t * 1.6), (x - 60, y - 8 - t * 2)], PATCH, edge=EDGE)
    p.poly([(x - 76, y - 28 - t * 2.4), (x - 66, y - 27 - t * 2.4), (x - 64, y - 11 - t * 2.4), (x - 73, y - 9 - t * 2.4)], CREAM, edge=EDGE)
    r = (11, 7, 3, 7)[spin % 4]
    p.limb((x - 74, y - 16 - t * 2.4 - r), (x - 74, y - 16 - t * 2.4 + r), 1.5, 1.5, ["d8cdec", "ffffff"])
    # the scarf end
    p.limb((x - 2, y - 14 + t * 0.4), (x - 16, y - 18 - (spin % 2) * 3), 2.4, 1.2, ["8f1c34", "ff5f6b"], edge=DARK)
    # body: fat, patched, taped
    p.ellipse(x, y + t * 0.3, 34, 20, RUST, edge=EDGE)
    p.ellipse(x - 2, y + 11 + t * 0.3, 27, 8.5, CREAM)
    p.poly([(x - 24, y - 6), (x - 12, y - 8), (x - 11, y + 2), (x - 23, y + 4)], PATCH, edge=EDGE)
    for a, b in ((-22, -4), (-13, -6), (-13, 1), (-21, 2)):
        p.dots([(x + a, y + b)], "fff7e2")
    p.dots([(x - 8 + i, y + 12 + i % 2) for i in range(16)], RUST[0])
    # open cockpit with the raccoon in it
    p.ellipse(x + 19, y - 5 + t * 0.8, 14.5, 12.5, GLASS, edge=EDGE)
    pilot(p, round(x + 18), round(y - 6 + t * 0.8), mood)
    p.dots([(x + 28, y - 11 + t), (x + 29, y - 10 + t), (x + 29, y - 9 + t)], "ffffff")
    # engine hatch, right behind him: gold inside when it is open
    if open_:
        p.poly([(x - 14, y - 22), (x + 3, y - 22), (x + 3, y - 10), (x - 14, y - 10)], ["ff7a2f", "ffd34d", "fff3b8"], edge="8f1c1c")
        for k in range(3):
            p.limb((x - 11 + k * 5, y - 20), (x - 11 + k * 5, y - 12), 1, 1, ["c2203a"])
        p.poly([(x - 16, y - 23), (x - 14, y - 22), (x - 21, y - 36), (x - 24, y - 35)], RUST[1:], edge=EDGE)
    else:
        p.poly([(x - 15, y - 21), (x + 2, y - 21), (x + 3, y - 13), (x - 16, y - 13)], RUST[:3], edge=EDGE)
        p.dots([(x - 12 + k * 4, y - 17) for k in range(4)], EDGE)
    # skids, with grips, because someone is going to grab them
    for s in (-17, 15):
        p.limb((x + s, y + 15 + t * 0.2), (x + s + 2, y + 25 + t * 0.4), 1.8, 1.5, TIN[:3], edge=DARK)
    p.limb((x - 31, y + 26 - t * 0.2), (x + 33, y + 26 + t * 0.6), 1.9, 1.9, TIN, edge=DARK)
    p.limb((x + 33, y + 26 + t * 0.6), (x + 38, y + 21 + t * 0.6), 1.9, 1.5, TIN, edge=DARK)
    for k in (-22, -8, 6, 20):
        p.dots([(x + k, y + 25), (x + k + 1, y + 25), (x + k, y + 26), (x + k + 1, y + 26)], "ffd34d")
    for i in range(trees):
        p.ellipse(x - 14 + i * 12, y + 20, 4.4, 4.6, ["1c5a34", "2f9a4a", "7be06a"], edge="0c2c18")
    # mast and blades
    p.limb((x - 5, y - 20), (x - 5, y - 30), 3, 2.4, TIN[:3], edge=DARK)
    wide = (66, 44, 16, 44)[spin % 4]
    by = y - 31
    p.limb((x - 5 - wide, by - t * 1.2), (x - 5 + wide, by + t * 1.2), 2, 2, TIN[1:], edge=DARK)
    if wide > 20:
        for s in (-1, 1):
            p.dots([(x - 5 + s * (wide - k), by + round(s * t * 1.2) - 1) for k in range(1, 6)], "ffd34d")
    for i in range(smoke):
        p.ellipse(x - 22 - i * 7, y - 28 - i * 6 - spin % 2 * 2, 6 - i, 5 - i * 0.8, ["3a3048", "66708c"])
    return p.finish(DARK)


CLIPS = {
    "idle": [(heli(i, 1, dy=(0, 0, 1, 1)[i]), 1) for i in range(4)],
    "warn0": [(heli(i, -11 if i % 2 else -8, mood="go"), 1) for i in range(4)],
    "act0": [(heli(i, 11, mood="go", trees=2), 1) for i in range(4)],
    "warn1": [(heli(i, 13 + i % 2 * 3, mood="go", smoke=1), 1) for i in range(4)],
    "slam": [(heli(i, 20, mood="go", smoke=2), 1) for i in range(4)],
    "warn2": [(heli(i, -14 + i % 2 * 3, mood="go"), 1) for i in range(4)],
    "act2": [(heli(i, -16 + i % 2 * 3, mood="go", trees=2), 1) for i in range(4)],
    "dazed": [(heli(i // 2 + 1, -3 + i % 2, mood="x", open_=True, smoke=2 + i % 2, trees=1), 2) for i in range(4)],
    "carry": [(heli(i, -9 + i * 2, mood="x", smoke=1), 1) for i in range(4)],
    "hurt": [(heli(i, (-14, 9, 16, -6)[i], mood="x", open_=True, smoke=4, trees=0), 1) for i in range(4)],
}
FOOT = (FX, FY)
