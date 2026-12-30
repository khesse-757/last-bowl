"""Small things: hit sparks, dust, shots, bowls, warnings. Each function returns frames for one clip."""
import math

from jarl_b_poses import BRICK, BRICKS
from px import Px

DARK = "1a1026"
CREAM = ["b98a5e", "f0d9b5", "fff6e0"]


def star(p, cx, cy, n, r_out, r_in, col, turn=0.0, squash=1.0):
    pts = []
    for i in range(n * 2):
        a = math.tau * i / (n * 2) + turn
        r = r_out[i // 2 % len(r_out)] if i % 2 == 0 else r_in
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r * squash))
    p.poly(pts, [col])


def bare(p):
    """No outline: light and smoke do not wear one."""
    c, n = p.finish(DARK)
    c[~p.a] = 0
    n[~p.a] = 0
    return c, n


def dust():
    out = []
    for r, y in ((2.5, 0), (4, -1), (4.6, -2), (3.6, -4), (2.2, -5), (1.2, -6)):
        p = Px(24, 24)
        p.ellipse(12, 14 + y, r + 0.6, r, CREAM)
        out.append((bare(p), 1))
    return out


def spark():
    out = []
    for i, k in enumerate((0.6, 1, 0.8, 0.45)):
        p = Px(24, 24)
        star(p, 12, 12, 4, (11 * k, 7 * k), 3 * k, "ffc145", i * 0.2)
        star(p, 12, 12, 4, (8 * k, 5 * k), 2.4 * k, "ffffff", i * 0.2)
        out.append((bare(p), 1))
    return out


def dizzy():
    out = []
    for i in range(4):
        p = Px(24, 24)
        star(p, 12, 12, 5, (4.5,), 2, "ffd34d", -math.pi / 2 + i * 0.3)
        out.append((p.finish(DARK), 1))
    return out


def brick(i):
    p = Px(24, 24)
    p.stamp(9, 10, BRICK, BRICKS[i])
    return [(p.finish(DARK), 1)]


def card():
    """A thrown card turning over in the air."""
    out = []
    for w, back in ((4, 0), (2, 0), (0.8, 1), (2, 1)):
        p = Px(24, 24)
        p.poly([(12 - w, 7), (12 + w, 7), (12 + w, 17), (12 - w, 17)], ["2b4c94" if back else "fff8e8"])
        if w > 1:
            p.poly([(12 - w / 2, 10), (12 + w / 2, 10), (12 + w / 2, 14), (12 - w / 2, 14)], ["ffd34d" if back else "e5384f"])
        out.append((p.finish("3bd671"), 1))
    return out


def ball():
    """A football, turning, with a red rim so everyone knows whose it is."""
    from spider_rig import BALL_PAL, BALLS

    out = []
    for rows in BALLS:
        p = Px(24, 24)
        p.stamp(8, 8, rows, BALL_PAL)
        out.append((p.finish("ff3b4e"), 2))
    return out


def petal():
    out = []
    for rows in (["PP.", "pPP", ".p."], [".P.", "PPp", ".p."], [".PP", "PPp", ".p."], [".P.", "pPp", "..."]):
        p = Px(24, 24)
        p.stamp(11, 11, rows, {"P": "ffb3d4", "p": "ff7ab0"})
        out.append((bare(p), 1))
    return out


def d20(gold):
    p = Px(24, 24)
    rim, face, lit = ("a8641a", "eda62c", "ffe27a") if gold else ("17603c", "2f9a5c", "8affb0")
    hexa = [(12 + math.cos(math.radians(a)) * 9, 12 + math.sin(math.radians(a)) * 9) for a in range(-90, 270, 60)]
    p.poly(hexa, [face])
    p.poly([hexa[0], hexa[1], (12, 7)], [lit])
    p.poly([hexa[0], hexa[5], (12, 7)], [lit])
    p.poly([hexa[2], hexa[3], (16, 16)], [rim])
    p.poly([hexa[4], hexa[3], (8, 16)], [rim])
    return [(p.finish(DARK), 1)]


def warn():
    out = []
    for up in (0, 1):
        p = Px(24, 24)
        p.poly([(6, 2 - up), (18, 2 - up), (18, 15 - up), (14, 15 - up), (12, 19 - up), (10, 15 - up), (6, 15 - up)], ["ffd34d" if up else "fff6d8"])
        p.poly([(11, 4 - up), (13, 4 - up), (13, 10 - up), (11, 10 - up)], ["c2203a"])
        p.poly([(11, 11 - up), (13, 11 - up), (13, 13 - up), (11, 13 - up)], ["c2203a"])
        out.append((p.finish(DARK), 1))
    return out


def mark():
    out = []
    for r in (8, 7):
        p = Px(24, 24)
        for a in range(4):
            c, s = math.cos(math.tau * a / 4 + 0.78), math.sin(math.tau * a / 4 + 0.78)
            p.poly([(12 + c * r - s * 3, 12 + s * r + c * 3), (12 + c * (r - 4), 12 + s * (r - 4)), (12 + c * r + s * 3, 12 + s * r - c * 3)], ["3bd671"])
        out.append((p.finish(DARK), 3))
    return out


def plus():
    p = Px(24, 24)
    p.poly([(11, 8), (13, 8), (13, 15), (11, 15)], ["8affb0"])
    p.poly([(8, 11), (15, 11), (15, 13), (8, 13)], ["8affb0"])
    p.dots([(11, 9), (12, 9), (9, 11)], "eafff0")
    return [(p.finish("17603c"), 1)]


def slow():
    """Two blue arrows pointing down, taking turns: this one is wading through treacle."""
    out = []
    for lit in (0, 1):
        p = Px(24, 24)
        for k in (0, 1):
            y = 7 + k * 5
            p.poly([(7, y), (12, y + 4), (17, y), (17, y + 2), (12, y + 6), (7, y + 2)], ["d8f4ff" if k == lit else "5aa8e8"])
        out.append((p.finish("1f3a78"), 2))
    return out


HA = ["h.h..a..", "h.h.a.a.", "hhh.a.a.", "h.h.aaa.", "h.h.a.a."]


def ha():
    """The laugh itself, in three sizes."""
    out = []
    for k in (1, 2, 3):
        p = Px(40, 24)
        w, h = 7 * k, 5 * k
        for y, row in enumerate(HA):
            for x, ch in enumerate(row):
                if ch != ".":
                    x0, y0 = 20 - w // 2 + x * k, 12 - h // 2 + y * k
                    p.dots([(x0 + i, y0 + j) for i in range(k) for j in range(k)], "fff6d8" if y < 2 else "ffc145")
        out.append((p.finish("c23a1c"), 1))
    return out


def note():
    p = Px(24, 24)
    p.stamp(9, 8, ["..aab", "..a.b", "..a..", "aaa..", "aaa.."], {"a": "3bd671", "b": "8affb0"})
    return [(p.finish(DARK), 1)]


def bubble():
    """The shield: a thin round shell, light on top."""
    out = []
    for i in range(2):
        p = Px(72, 72)
        for y in range(72):
            for x in range(72):
                d = math.hypot(x - 35.5, y - 35.5)
                if 30 <= d < 32 or (26 < d < 28.5 and x < 32 and y < 30 and (x - y) % 9 > 1 + i):
                    p.dots([(x, y)], "fff3b8" if y < 30 else "ffc145")
        out.append((bare(p), 2))
    return out


def bang():
    """A heavy hit: a jagged star that opens in one drawing and burns out in four."""
    out = []
    for i, (k, core) in enumerate(((0.75, 0.9), (1, 0.66), (1.02, 0.4), (0.8, 0), (0.5, 0))):
        p = Px(72, 72)
        long = (33 * k, 22 * k, 28 * k, 19 * k)
        if i < 3:
            star(p, 36, 36, 9, long, 13 * k, "ff7a2f", i * 0.12)
            star(p, 36, 36, 9, tuple(v * 0.8 for v in long), 11 * k, "ffc145", i * 0.12)
            star(p, 36, 36, 9, tuple(v * core for v in long), 9 * k * core, "fffbe6", i * 0.12)
        else:
            for a in range(9):
                c, s = math.cos(math.tau * a / 9 + 0.3), math.sin(math.tau * a / 9 + 0.3)
                d = 26 + (i - 3) * 6
                p.ellipse(36 + c * d, 36 + s * d, 3.6 * k, 3.6 * k, ["ffc145", "fff6e0"])
        out.append((bare(p), 1))
    return out


def poof():
    """A beaten stinker: foul air leaving in a hurry, then clean stars."""
    out = []
    for i in range(6):
        p = Px(72, 72)
        for a in range(8):
            t = math.tau * a / 8 + 0.35 * (a % 2)
            d, r = 6 + i * (4.4 + a % 3), max(9 - i * 1.5 - a % 2, 0)
            if r > 1:
                p.ellipse(36 + math.cos(t) * d, 36 + math.sin(t) * d * 0.9 - i, r, r, ["8fa032", "b7c94a", "e9f59a"])
            if i > 1 and a % 2:
                star(p, 36 + math.cos(t) * min(31, d + 5), 36 + math.sin(t) * min(31, d + 5), 4, (4.2 - i * 0.5,), 1.2, "fffbe6")
        out.append((bare(p), 1))
    return out


def pop():
    """The ring a gas boost leaves for a blink."""
    out = []
    for rx, w in ((14, 5), (24, 4), (32, 2.4), (35, 1.2)):
        p = Px(72, 72)
        ry = rx * 0.42
        d = ((p.xx + 0.5 - 36) / rx) ** 2 + ((p.yy + 0.5 - 36) / ry) ** 2
        m = (d <= 1) & (((p.xx + 0.5 - 36) / (rx - w)) ** 2 + ((p.yy + 0.5 - 36) / max(ry - w * 0.7, 0.5)) ** 2 > 1)
        p.put(m, p.n, ["fff6e0"])
        out.append((bare(p), 1))
    return out


BOWL = {"k": "1a1026", "w": "f7eedd", "W": "ffffff", "s": "cdb7a4", "r": "d8412f"}


def bowl(broth, bits):
    """A ramen bowl seen from just above, with a red rim pattern."""
    p = Px(24, 24)
    p.poly([(3, 11), (21, 11), (18, 18), (15, 20), (9, 20), (6, 18)], ["cdb7a4", "f7eedd", "ffffff"], round_x=0.8)
    p.ellipse(12, 11, 9.4, 4, ["f7eedd"])
    p.ellipse(12, 11, 7.8, 2.9, [broth])
    p.dots([(x, 15) for x in range(6, 19, 2)] + [(x, 16) for x in range(7, 18, 2)], BOWL["r"])
    bits(p)
    return p


def bowls():
    def chili(p):
        p.ellipse(11, 10, 3.6, 2, ["8f1c24", "e5384f", "ff8a5c"])
        p.poly([(13, 9), (20, 3), (21, 5), (15, 11)], ["c2203a", "ff4f3a"])
        p.dots([(20, 2), (21, 2), (21, 3)], "5fae3c")

    def egg(p):
        p.ellipse(9, 9, 4, 3.4, ["e2d3bd", "fffaf0"])
        p.ellipse(9.4, 9, 2.1, 1.8, ["f08a1c", "ffb52c"])
        p.ellipse(15.5, 9.5, 3.4, 2.8, ["e2d3bd", "fffaf0"])
        p.ellipse(15.8, 9.6, 1.7, 1.4, ["f08a1c", "ffb52c"])

    def garlic(p):
        p.poly([(12, 0), (13, 3), (17, 6), (17, 10), (12, 12), (7, 10), (7, 6), (11, 3)], ["b9a8c8", "efe6f4", "ffffff"], round_x=0.8)
        p.dots([(12, y) for y in range(4, 11)] + [(9, 7), (9, 8), (15, 7), (15, 8)], "b9a8c8")

    def broth(p):
        for x in (8, 12, 16):
            p.dots([(x, 6), (x + 1, 5), (x, 4), (x + 1, 3)], "fff6e0")

    def katsu(p):
        for i in range(4):
            p.poly([(5 + i * 3.4, 7), (8 + i * 3.4, 6), (8.6 + i * 3.4, 11), (5.6 + i * 3.4, 12)], ["8a4a1c" if i % 2 else "b96a28"])
            p.dots([(6 + i * 3.4, 8), (7 + i * 3.4, 9)], "f0d9a0")

    return {"chili": ("d8522c", chili), "egg": ("d89a4c", egg), "garlic": ("e6c88a", garlic), "broth": ("d8923c", broth), "katsu": ("d89a4c", katsu)}


def chai():
    """SPIDER's thermos: steel, a red cup for a lid, steam."""
    out = []
    for i in range(4):
        p = Px(24, 24)
        p.poly([(8, 8), (16, 8), (16, 20), (8, 20)], ["5a6080", "a9afc6", "ffffff"], round_x=0.9)
        p.poly([(8, 12), (16, 12), (16, 16), (8, 16)], ["8f1c34", "ff3b4e", "ff9a8a"], round_x=0.9)
        p.poly([(9, 4), (15, 4), (16, 8), (8, 8)], ["8f1c34", "ff3b4e", "ff9a8a"], round_x=0.9)
        p.dots([(11 + (i + k) % 2, 3 - k) for k in range(3)], "fff6e0")
        out.append((p.finish("fff3b8" if i < 2 else "ffc145"), 2))
    return out


def topping(name):
    broth, bits = bowls()[name]
    out = []
    for i in range(8):
        p = bowl(broth, bits)
        c, n = p.finish("fff3b8" if i % 4 < 2 else "ffc145")
        out.append(((c, n), 1))
    return out


def food(name):
    broth, bits = bowls()[name]
    return [(bowl(broth, bits).finish(DARK), 1)]


FX = {"plus": plus(), "slow": slow(), "dust": dust(), "spark": spark(), "dizzy": dizzy(), "card": card(), "d20": d20(False), "gold20": d20(True), "warn": warn(), "ball": ball(), "petal": petal(), "mark": mark(), "note": note(),
      **{f"brick{i}": brick(i) for i in range(4)}}
BURST = {"bang": bang(), "poof": poof(), "pop": pop(), "bubble": bubble()}
ITEMS = {**{f"topping{i}": topping(n) for i, n in enumerate(("chili", "egg", "garlic"))}, **{f"food{i}": food(n) for i, n in enumerate(("broth", "katsu", "egg", "chili"))}, "food4": chai()}
HAS = {"ha": ha()}
SHEETS = {"fx": (FX, (12, 12)), "burst": (BURST, (36, 36)), "items": (ITEMS, (12, 20)), "ha": (HAS, (20, 12))}
