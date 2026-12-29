"""The lane itself: the brightest, clearest layer, because people fight on it."""
import math

from paint import Paint

# one step darker and cooler than the houses' brick, so warm outlines and brown boots stand out on it
PAVE = [
    [("93506a", "ad6a7c", "6c3a56"), ("884864", "a26076", "6c3a56"), ("9e5a72", "b87686", "6c3a56")],
    [("7d4260", "95566e", "5a304e"), ("733b5a", "8b4e68", "5a304e"), ("884b68", "a06076", "5a304e")],
    [("643552", "7a4662", "482844"), ("5c304e", "72405c", "482844"), ("6d3c5a", "834e68", "482844")],
]
LEAF = ["ff7a2f", "ffc145", "e5512c", "ffd97a", "c23a2c"]
CROWNS = [["8c2f2c", "c24a28", "f07a2c", "ffa83c", "ffd070"], ["93401f", "d8702a", "ffa234", "ffc856", "ffe894"], ["7a2338", "ab3032", "dc4a30", "ff7a3c", "ffa860"]]


def lamp(p, x):
    dark, mid, lit = "1c1a34", "3b3a63", "6f74a8"
    p.rect(x - 5, 202, 11, 6, dark)
    p.rect(x - 4, 202, 9, 1, lit)
    p.rect(x - 3, 196, 7, 6, mid)
    p.rect(x - 1, 122, 3, 76, dark)
    p.rect(x - 1, 122, 1, 76, lit)
    p.rect(x - 3, 158, 7, 2, mid)
    p.rect(x - 8, 124, 17, 2, dark)
    p.rect(x - 4, 120, 9, 3, mid)
    p.poly([(x - 6, 104), (x + 7, 104), (x + 5, 121), (x - 4, 121)], dark)
    p.poly([(x - 4.5, 105), (x + 5.5, 105), (x + 4, 120), (x - 3, 120)], "ffc145")
    p.rect(x - 2, 107, 5, 11, "ffe48a")
    p.rect(x - 1, 109, 3, 7, "fffbe6")
    p.poly([(x - 8, 104), (x + 0.5, 96), (x + 9, 104)], dark)
    p.rect(x - 7, 103, 15, 1, lit)
    p.rect(x, 92, 1, 5, dark)
    return {"x": x, "y": 112}


def tree(p, x, ramp, r=31):
    trunk, lit = "2b1a2e", "5a3a44"
    p.poly([(x - 5, 206), (x - 3, 150), (x + 3, 150), (x + 6, 206)], trunk)
    p.poly([(x - 9, 207), (x - 3, 194), (x + 5, 194), (x + 11, 207)], trunk)
    p.line(x - 3, 152, x - 4, 203, lit, 1)
    p.line(x - 1, 160, x - 1, 196, "3f2838", 1)
    for a in (-2.3, -1.9, -1.2, -0.8):
        p.branch(x, 158, a, 22, 3, trunk, 2)
    p.crown(x, 126, r * 1.28, r, ramp, 22, 0.3, 9)
    for _ in range(150):  # single leaves break up the big lit shapes
        a, d = p.r.uniform(0, math.tau), math.sqrt(p.r.random())
        k = min(max(int(2.4 - math.sin(a) * d * 1.9 - math.cos(a) * d * 0.8 + p.r.uniform(-0.9, 0.9)), 0), 4)
        p.leaf(x + math.cos(a) * d * r * 1.1, 126 + math.sin(a) * d * r * 0.9, ramp[k])
    for _ in range(26):
        a = p.r.uniform(0, math.tau)
        p.leaf(x + math.cos(a) * r * 1.36, 126 + math.sin(a) * r * 1.06, p.r.choice(ramp[1:4]))


def fence(p, x0, x1):
    for x in range(x0, x1, 7):
        p.rect(x, 190, 4, 17, "f7e6cb")
        p.rect(x + 3, 190, 1, 17, "b79a9a")
        p.rect(x + 1, 188, 2, 2, "f7e6cb")
    for y in (194, 201):
        p.rect(x0 - 2, y, x1 - x0 + 2, 2, "dcc3ae")
        p.rect(x0 - 2, y + 2, x1 - x0 + 2, 1, "927a86")


def pile(p, x, w, h):
    for i in range(int(w * h / 3.2)):
        u = p.r.uniform(-1, 1)
        y = 211 - p.r.random() * h * (1 - u * u)
        shade = LEAF if y < 211 - h * 0.35 * (1 - u * u) else ["a63d2f", "c9553a", "8c2f2c"]
        p.leaf(x + u * w / 2, y, p.r.choice(shade))


def mailbox(p, x):
    p.rect(x, 190, 3, 18, "5a3a34")
    p.rect(x, 190, 1, 18, "8a5e4a")
    p.rect(x - 5, 181, 14, 9, "2c62a8")
    p.rect(x - 5, 181, 14, 2, "6aa4e6")
    p.rect(x - 5, 188, 14, 2, "1c3f78")
    p.rect(x + 6, 177, 1, 6, "e5384f")
    p.rect(x + 6, 177, 3, 2, "e5384f")


def paving(p, w):
    p.rect(0, 206, w, 64, "482844")
    # grass verge with a lit top edge, then a stone curb
    for x in range(w):
        h = 2 + (x * 7919 % 7) // 3
        p.rect(x, 206 - h, 1, h + 4, "5e7f3b")
        if x % 3 == 0:
            p.dot(x, 206 - h, "9fbf52")
    p.rect(0, 209, w, 2, "47602f")
    p.rect(0, 211, w, 4, "e2cdb0")
    p.rect(0, 211, w, 1, "fff0d4")
    p.rect(0, 214, w, 2, "8d6a72")
    for x in range(0, w, 26):
        p.rect(x, 211, 1, 4, "a88a86")
    # flat pavers seen at a low angle: rows get deeper toward us, joints stay quiet, light pools near the houses
    y, h, r = 216, 3, 0
    while y < 270:
        bw = 11 + r * 2
        fade = min(r // 3, 2)
        for x in range(-(r % 2) * bw // 2, w, bw):
            base, top, joint = PAVE[fade][p.r.choice((0, 0, 1, 1, 2))]
            p.rect(x, y, bw, h, joint)
            p.rect(x, y, bw - 1, h - 1, base)
            if p.r.random() < 0.5:
                p.rect(x + 1, y, bw - 3, 1, top)
        y, h, r = y + h, h + (r % 2), r + 1
    for _ in range(150):
        yy = 217 + p.r.random() ** 0.8 * 52
        x = p.r.randrange(w)
        p.leaf(x + 1, yy + 1, "42223c")
        p.leaf(x, yy, p.r.choice(LEAF))


def lane(w):
    p = Paint(w, 270, 21)
    lamps = []
    for x0, x1 in ((0, 62), (150, 268), (376, 470), (560, 652), (742, 850), (920, 960)):
        fence(p, x0, x1)
    for x, k in ((108, 0), (398, 1), (596, 2), (884, 0)):
        tree(p, x, CROWNS[k])
    paving(p, w)
    mailbox(p, 300)
    mailbox(p, 700)
    for x, ww, h in ((116, 58, 12), (402, 66, 14), (604, 50, 11), (890, 60, 13), (250, 26, 6), (520, 30, 7), (760, 28, 6)):
        pile(p, x, ww, h)
    for x in (24, 212, 486, 676, 936):
        lamps.append(lamp(p, x))
    return p, lamps


def deep(w, height=64):
    """More of the lane, below the normal picture. Phones show it under the thumbs."""
    p = Paint(w, height, 22)
    y, h, r = 216, 3, 0
    while y + h <= 270:
        y, h, r = y + h, h + (r % 2), r + 1
    top_y = y
    while y - top_y < height:
        bw = 11 + r * 2
        for x in range(-(r % 2) * bw // 2, w, bw):
            base, top, joint = PAVE[2][p.r.choice((0, 0, 1, 1, 2))]
            p.rect(x, y - top_y, bw, h, joint)
            p.rect(x, y - top_y, bw - 1, h - 1, base)
            if p.r.random() < 0.5:
                p.rect(x + 1, y - top_y, bw - 3, 1, top)
        y, h, r = y + h, h + (r % 2), r + 1
    for _ in range(90):
        x, yy = p.r.randrange(w), p.r.random() * height
        p.leaf(x + 1, yy + 1, "42223c")
        p.leaf(x, yy, p.r.choice(LEAF))
    return p, top_y
