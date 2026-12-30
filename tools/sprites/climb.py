"""Up the side of the building: a sign that swings, a cradle with a window washer, and what is left of a helicopter."""
import math

from px import Px

DARK = "1a1026"
WOOD = ["5a3018", "9a5a2c", "d0904a", "f4c47a"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]


def rect(p, x0, y0, x1, y1, cols, edge=DARK, light=(0, -0.3, 0.9), **k):
    p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cols, light, edge=edge, **k)


def sign(t):
    p = Px(96, 128)
    x, y = 48, 88
    for s in (-1, 1):
        for k in range(12):
            p.dots([(x + s * (33 - k), y - 3 - k * 6), (x + s * (33 - k), y - 4 - k * 6), (x + s * (33 - k), y - 5 - k * 6)], TIN[2])
    rect(p, x - 39, y, x + 39, y + 22, ["3a0c24", "6a1840"])
    rect(p, x - 39, y, x + 39, y + 3, ["ffd34d", "fff3b8"])
    glow = "ff5f6b" if t else "ffb0b8"
    p.poly([(x - 12, y + 10), (x + 12, y + 10), (x + 7, y + 18), (x - 7, y + 18)], [glow])
    p.dots([(x - 6, y + 7), (x - 5, y + 6), (x, y + 7), (x + 1, y + 6), (x + 6, y + 7), (x + 7, y + 6)], "8affb0" if t else "eafff0")
    for s in (-1, 1):
        for k in range(3):
            p.ellipse(x + s * 32, y + 7 + k * 5, 1.5, 1.5, ["ffe27a"] if (k + t) % 2 else ["a8641a"])
    return p.finish(DARK)


def washers(t):
    p = Px(128, 136)
    x, y = 64, 92
    for s in (-1, 1):
        p.limb((x + s * 42, y), (x + s * 42, y - 88), 0.8, 0.8, TIN[1:3])
    rect(p, x - 46, y, x + 46, y + 8, WOOD, light=(0, -0.6, 0.8))
    rect(p, x - 46, y, x + 46, y + 3, ["f4c47a", "fff0c8"])
    # a bucket, a sponge, and somebody who is only here for the view
    rect(p, x - 40, y - 10, x - 29, y, ["2c62e0", "66a0f0"], round_x=0.7)
    for k in range(3):
        p.ellipse(x - 38 + k * 4, y - 11 - (k + t) % 2, 2.6, 2.2, ["d6f4ff", "ffffff"])
    for s in (-1, 1):
        p.limb((x + s * 42, y), (x + s * 42, y - 16), 1.6, 1.6, TIN[:3], edge=DARK)
    rect(p, x - 30, y + 8, x + 30, y + 12, ["8f1c34", "e5384f"])
    return p.finish(DARK)


def wreck(t, smoke=True):
    p = Px(128, 96)
    x, y = 64, 88
    rust = ["6a2a14", "b8501c", "f08a30", "ffc870"]
    p.limb((x + 18, y - 18), (x + 48, y - 52), 7, 3, rust, edge="3a140c")
    p.poly([(x + 42, y - 62), (x + 54, y - 58), (x + 52, y - 42), (x + 42, y - 46)], ["c9ad84", "f0dfbd"], edge=DARK)
    p.ellipse(x - 2, y - 16, 32, 18, rust, edge="3a140c")
    p.ellipse(x - 22, y - 16, 12, 11, ["2c62a0", "66b8f0", "d6f4ff"], edge="3a140c")
    p.dots([(x - 26 + i, y - 22 + i) for i in range(9)] + [(x - 18 - i, y - 21 + i) for i in range(7)], DARK)
    p.limb((x - 38, y - 38), (x + 16, y - 45), 1.8, 1.8, TIN[1:], edge=DARK)
    p.limb((x - 4, y - 32), (x - 8, y - 42), 2.4, 2, TIN[:3], edge=DARK)
    for k in range(4 if smoke else 0):
        q = (k * 9 + t * 5) % 32
        p.ellipse(x + 2 + k * 5 + math.sin(t + k) * 2, y - 36 - q, 6 - q * 0.1, 5 - q * 0.1, ["3a3048", "66708c"])
    # he is fine
    p.ellipse(x - 21, y - 34 - t % 2, 7, 6, ["4a4a66", "74789a", "a4a9c6"], edge=DARK)
    p.poly([(x - 28, y - 36 - t % 2), (x - 14, y - 36 - t % 2), (x - 15, y - 32 - t % 2), (x - 27, y - 32 - t % 2)], ["241a3c"])
    p.dots([(x - 24, y - 34 - t % 2), (x - 18, y - 34 - t % 2)], "fff8c8")
    p.limb((x - 15, y - 30), (x - 6, y - 44 - t % 2 * 2), 2, 1.6, ["4a4a66", "a4a9c6"], edge=DARK)
    return p.finish(DARK)


SHEETS = {
    "sign": ({"loop": [(sign(t), 9) for t in range(2)]}, (48, 88)),
    "washers": ({"loop": [(washers(t), 6) for t in range(2)]}, (64, 92)),
    "wreck": ({"loop": [(wreck(t), 3) for t in range(4)], "clear": [(wreck(t, False), 5) for t in range(2)]}, (64, 88)),
}
