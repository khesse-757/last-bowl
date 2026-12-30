"""SPIDER's red convertible. Nobody is driving. It has never been a problem."""
import math

from px import Px

W, H, FX, FY = 128, 52, 64, 46
RED = ["6e1226", "a81a34", "e02c46", "ff6a6a", "ffc2b0"]
CHROME = ["6b7396", "c3cae0", "ffffff"]
DARK = "1a1026"


def wheel(p, x, t):
    p.ellipse(x, FY - 8, 9, 9, ["0c0a18", "1f1c34", "34304e"], edge="0c0a18")
    p.ellipse(x, FY - 8, 5, 5, CHROME)
    for k in range(5):
        a = math.tau * k / 5 + t * 0.42
        p.dots([(round(x + math.cos(a) * r), round(FY - 8 + math.sin(a) * r)) for r in (2, 3)], "3a3f5e")
    p.dots([(x, FY - 8)], "ff3b4e")


def car(t):
    p = Px(W, H)
    dy = (0, -1, 0, 0)[t % 4]
    y = FY + dy
    # windscreen frame, leaning back
    p.poly([(FX + 19, y - 24), (FX + 22, y - 24), (FX + 14, y - 39), (FX + 11, y - 39)], CHROME, edge="6b7396")
    p.dots([(FX + 14 + k // 2, y - 36 + k) for k in range(0, 11, 2)], "d8f4ff")
    # seat backs and the folded roof
    for x in (-10, -34):
        p.poly([(FX + x - 5, y - 30), (FX + x + 1, y - 31), (FX + x + 4, y - 20), (FX + x - 4, y - 20)], ["8a6c48", "f0dfbd", "fff7e2"], round_x=0.6)
    p.poly([(FX - 53, y - 26), (FX - 41, y - 28), (FX - 38, y - 21), (FX - 53, y - 21)], ["1d1b33", "34304e", "4a4670"], round_x=0.5)
    # the wheel turns itself
    p.limb((FX + 9, y - 22), (FX + 5 + t % 2, y - 28), 1.4, 1.4, ["1d1b33", "4a4670"])
    # body: long nose, low waist, a round tail
    top = [(FX - 57, y - 20), (FX - 50, y - 24), (FX - 38, y - 22), (FX + 18, y - 21), (FX + 24, y - 25), (FX + 48, y - 21), (FX + 58, y - 15), (FX + 60, y - 9)]
    p.poly(top + [(FX + 58, y - 5), (FX - 56, y - 5), (FX - 60, y - 12)], [RED[2]], edge="6e1226")
    # painted in hard bands: sky on top, a bright waist, shade below
    p.poly([(FX - 57, y - 19), (FX - 50, y - 23), (FX - 38, y - 21), (FX + 18, y - 20), (FX + 24, y - 24), (FX + 48, y - 20), (FX + 56, y - 15), (FX + 48, y - 18), (FX + 22, y - 20), (FX - 38, y - 19)], [RED[3]])
    p.poly([(FX - 58, y - 12), (FX + 59, y - 12), (FX + 58, y - 7), (FX - 57, y - 7)], [RED[1]])
    p.dots([(x, y - 13) for x in range(FX - 56, FX + 57) if (x + 2) % 9 > 1], RED[3])
    p.poly([(FX - 56, y - 8), (FX + 58, y - 8), (FX + 57, y - 5), (FX - 55, y - 5)], CHROME[:2])
    # door, handle, lamps, a hard line of light on the nose
    p.dots([(FX - 14, y - k) for k in range(9, 21)] + [(FX + 17, y - k) for k in range(9, 21)], RED[0])
    p.dots([(FX - 10 + k, y - 17) for k in range(5)], "ffffff")
    p.dots([(FX + 28 + k, y - 23 + k // 6) for k in range(17)], RED[4])
    p.ellipse(FX + 56, y - 14, 3, 3.4, ["eda62c", "ffe27a", "fffbe6"], edge="6b7396")
    p.poly([(FX - 60, y - 17), (FX - 56, y - 18), (FX - 56, y - 13), (FX - 60, y - 13)], ["ff9a4a"])
    for x in (-36, 36):
        p.ellipse(FX + x, FY - 8, 11, 10.5, ["0c0a18"])
        wheel(p, FX + x, t)
    return p.finish("ff3b4e")


SHEETS = {"car": ({"loop": [(car(t), 1) for t in range(12)]}, (FX, FY))}
