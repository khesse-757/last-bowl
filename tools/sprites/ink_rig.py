"""INK's body: denim, fleece, a cap worn backwards, and one arm covered in flowers."""
import math

import numpy as np
from crew_b import CAP, DARK, DENIM, DIM, FLEECE, TAN, TANBOOT, loose_curls
from crew_faces import INK_FACE, INK_PAL
from crew_kit import JEANS, torso
from jarl_b import CURL
from px import Px, rgb
from rig import FX, FY, KIT_FX, KIT_FY, Rig, edits, turned

VIOLET = "a066ff"
CAP_PAL = {"k": "0d0d18", "c": "2b2b48", "C": "55557e", "v": "a066ff", "V": "e6d4ff", "F": "e2a26c", "L": "f9cc98", "h": "33202e", "H": "523544", "b": "24243c", "B": "4a4a70"}
FACES = edits(INK_FACE, {
    "calm": {},
    "shout": {9: ".bBBbmmmmmmbb..", 10: ".bBcmTTTTTmBb..", 11: "..bBmmmmmmb..."},
    "grit": {2: ".fkFFFFFFFFkF..", 3: ".fFkkkFFkkkFF..", 10: ".bBcBTTTTTTBb..", 11: "..bBBBBBBBb..."},
    "cool": {4: ".fFFFFFLLFFFF..", 5: ".fFkkkFLLkkkF..", 6: ".fFwEEFLLwEEF..", 9: ".bBBbbbTTTbbb..", 10: ".bBcBBBBmBBb..."},
    "happy": {4: ".fFFkFFLLFkFF..", 5: ".fFkFkFLLkFkF..", 6: ".fFFFFFLLFFFF.."},
    "closed": {4: ".fFFFFFLLFFFF..", 5: ".fFFFFFLLFFFF..", 6: ".fFkkkFLLkkkF..", 9: ".bBBbbbbbbbbb..", 10: ".bBcBmmmmBBb..."},
    "dizzy": {4: ".fFkFkFLLkFkF..", 5: ".fFFkFFLLFkFF..", 6: ".fFkFkFLLkFkF..", 9: ".bBBbbmmmmbbb..", 10: ".bBcBBmmBBBb..."},
    "ouch": {4: ".fFkFFFLLFFkF..", 5: ".fFFkkFLLkkFF..", 6: ".fFkFFFLLFFkF..", 9: ".bBBTTTTTTTbb..", 10: ".bBcmmmmmmmBb.."},
})
# Flowers from the elbow to the wrist: rows run down the arm
SLEEVE = ["gGgPPg.g", "GPPyyPGg", "gPPyyPgB", "GgPPgGbB", "ygBBgBbg", "gBByyBgG", "GgBBgPPg", "gPgGPyPG", "gGbgPPGg", "PgBbgGgP"]
INKS = {"p": "e5386f", "P": "ff7ab0", "y": "ffe066", "g": "1f9c7c", "G": "4fe0b0", "b": "7a3cf0", "B": "b98aff"}
FLARE = {"p": "ff9ad0", "P": "ffe0f2", "y": "ffffff", "g": "a066ff", "G": "dcc4ff", "b": "c79bff", "B": "ffffff"}
HOT = ["4a1fb0", "8a4af5", "c79bff", "fbf4ff"]
_lit = [False]


def near_arm(p, sh, el, hand):
    """Rolled denim to the elbow, then the garden."""
    p.limb(el, hand, 3.3, 2.8, TAN, edge="6d3d22")
    p.ellipse(hand[0], hand[1], 3, 3, TAN, edge=TAN[0])
    ex, ey = hand[0] - el[0], hand[1] - el[1]
    ln = math.hypot(ex, ey) or 1
    u = ((p.xx + 0.5 - el[0]) * ex + (p.yy + 0.5 - el[1]) * ey) / ln
    v = ((p.xx + 0.5 - el[0]) * -ey + (p.yy + 0.5 - el[1]) * ex) / ln
    pal = FLARE if _lit[0] else INKS
    for y, x in zip(*np.where((u > -1) & (u < ln - 0.5) & (np.abs(v) < 3.1))):
        p.c[y, x] = rgb(pal[SLEEVE[int(u[y, x] + 1) % 10][int(v[y, x] + 4) % 8].replace(".", "g")])
    cuff = (sh[0] + (el[0] - sh[0]) * 0.86, sh[1] + (el[1] - sh[1]) * 0.86)
    p.limb(sh, cuff, 3.9, 3.8, DENIM, edge="101d44")
    d = math.hypot(cuff[0] - sh[0], cuff[1] - sh[1]) or 1
    nx, ny = -(cuff[1] - sh[1]) / d * 3.6, (cuff[0] - sh[0]) / d * 3.6
    p.limb((cuff[0] + nx, cuff[1] + ny), (cuff[0] - nx, cuff[1] - ny), 1.1, 1.1, [DENIM[3]])


def boot(p, x, y, deg=0):
    t = turned(x, y, deg)
    p.poly(t([(x - 4, y - 7), (x + 3, y - 7), (x + 4, y - 4), (x + 8, y - 2.5), (x + 8, y), (x - 4, y)]), TANBOOT, (-0.1, -0.5, 0.8), edge="3d2310")
    p.poly(t([(x - 4, y - 1.2), (x + 8, y - 1.2), (x + 8, y), (x - 4, y)]), ["3d2310"])
    p.dots(t([(x + 2, y - 5), (x + 3, y - 4)]), "ffe7b8")


def head(p, x, y, face, hair):
    """`hair` lifts the loose curls, `x` and `y` are the neck."""
    dx, dy = x - KIT_FX, y - FY  # the curls are placed from the crew kit's feet
    loose_curls(p, [("a", 5 + dx, FY - 40 + dy), ("a", 7 + dx, FY - 36 + dy - hair), ("c", 6 + dx, FY - 32 + dy - hair)], DIM)
    p.limb((x - 7, y - 27), (x - 1, y - 23), 2.7, 2.2, FLEECE, edge="8a6c48")
    p.limb((x + 10, y - 27), (x + 6, y - 23), 2.5, 2.0, FLEECE, edge="8a6c48")
    p.stamp(x - 7, y - 40, FACES[face], INK_PAL)
    out = abs(hair) // 2
    loose_curls(p, [("a", -13 - out + dx, FY - 32 + dy - hair), ("b", -12 + dx, FY - 41 + dy), ("b", -14 - out + dx, FY - 37 + dy - hair // 2), ("a", -10 + dx, FY - 33 + dy - hair), ("c", -8 + dx, FY - 38 + dy)], DARK)
    p.stamp(x - 15, y - 49, CAP, CAP_PAL)


def back_of_head(p, x, y, face, hair):
    """Mid spin: curls, and the brim pointing at you."""
    for kind, cx, cy, pal in (("b", -9, -38, DIM), ("b", 3, -38, DIM), ("b", -7, -34, DARK), ("b", -1, -34, DARK), ("b", 3, -34, DARK), ("a", -10, -33, DARK), ("a", 6, -32, DARK), ("b", -4, -37, DARK), ("b", 0, -37, DARK),
                              ("a", -5, -31 - hair // 2, DARK), ("a", 1, -31, DARK)):
        p.stamp(x + cx, y + cy, CURL[kind], pal)
    p.ellipse(x, y - 42, 9.5, 7, ["15152a", "24243c", "34345a"], edge="0d0d18")
    p.poly([(x - 9, y - 41), (x + 9, y - 41), (x + 7, y - 37), (x - 7, y - 37)], ["24243c", "4a4a70"], (0, -0.6, 0.8), edge="0d0d18")
    p.dots([(x + k, y - 42) for k in range(-9, 10)], VIOLET)


def neutral(back=False):
    p = Px(80, 72)
    torso(p, 0, 11, DENIM, "101d44", waist=0.9)
    x, y = KIT_FX, KIT_FY
    if back:
        # a small crane sewn on the back
        p.stamp(x - 5, y - 24, ["......VV.", ".V...VV..", "VVV.VVV..", ".VVVVVVV.", "...VVVV.V", "....V.V.."], {"V": "e6d4ff"})
        p.dots([(x - 9 + i, y - 15) for i in range(18)], DENIM[0])
        return p
    p.poly([(x, y - 28), (x + 6, y - 28), (x + 6, y - 13), (x + 1, y - 13)], ["141424", "23233a"], (0, 0, 1))
    p.dots([(x - 1, y - k) for k in range(14, 25)], DENIM[0])
    p.dots([(x - 7 + i, y - 21) for i in range(4)], DENIM[3])
    p.dots([(x - 5, y - 19), (x + 8, y - 18)], "ffd34d")
    return p


ARGS = dict(sleeve=DENIM, sleeve_edge="101d44", skin=TAN, trousers=JEANS, shoe=boot, out=VIOLET, shoulder=(-10, 10), near_arm=near_arm)
RIG = Rig(neutral(), head, **ARGS)
BACK = Rig(neutral(True), back_of_head, **ARGS)


def pose(flare=False, back=False, flip=False, **k):
    """`back` shows him from behind, `flip` mirrors the finished drawing around his feet."""
    _lit[0] = flare
    done = (BACK if back else RIG).pose(**k)
    _lit[0] = False
    if not flip:
        return done
    out = []
    for i, img in enumerate(done):
        m = np.zeros_like(img)
        m[:, : FX * 2] = img[:, 1 : FX * 2 + 1][:, ::-1]
        if i:
            m[..., 0] = np.where(m[..., 3] > 0, 255 - m[..., 0], 0)
        out.append(m)
    return tuple(out)


def orb(p, x, y, r):
    for size, col in ((r, "6f2ff0"), (r - 1.4, "a066ff"), (r - 2.8, "dcc4ff"), (r - 4, "ffffff")):
        if size > 0:
            p.ellipse(x, y, size, size, [col])


PETAL = ["ff7ab0", "ffb3d4", "c79bff"]


def petals(p, spots):
    for i, (x, y) in enumerate(spots):
        c = PETAL[i % 3]
        p.dots([(x, y), (x + 1, y), (x, y + 1)] + ([(x + 1, y + 1), (x + 2, y)] if i % 2 else [(x - 1, y)]), c)


def streak(p, x0, y0, x1, y1, seed=0):
    """A torn violet ribbon with petals in it, fat at the start."""
    ln = math.hypot(x1 - x0, y1 - y0)
    nx, ny = -(y1 - y0) / ln, (x1 - x0) / ln
    for k, (off, w, short) in enumerate(((0, 6, 1.0), (-4, 3, 0.8), (4, 3, 0.7))):
        for col, s in ((HOT[1], 1), (HOT[2], 0.6), (HOT[3], 0.25)):
            a = (x0 + nx * (off + w * s), y0 + ny * (off + w * s))
            b = (x0 + nx * (off - w * s), y0 + ny * (off - w * s))
            p.poly([a, (x0 + (x1 - x0) * short * (0.5 + s / 2) + nx * off, y0 + (y1 - y0) * short * (0.5 + s / 2) + ny * off), b], [col])
    petals(p, [(x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o) for t, o in ((0.35, 9), (0.55, -8), (0.75, 5), (0.95, -3), (0.2, -10))[seed % 2 :]])
