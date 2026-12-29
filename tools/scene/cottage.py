"""One steep roofed cottage, brick by brick."""

GLOW = ["ff9a3c", "ffc145", "ffe48a"]
TIMBER = "2a1a30"


def window(p, x, y, w, h, frame="f0d9b5"):
    p.rect(x - 2, y - 2, w + 4, h + 4, TIMBER)
    p.rect(x - 1, y - 1, w + 2, h + 2, frame)
    p.rect(x, y, w, h, GLOW[1])
    p.rect(x, y, w, max(h // 3, 1), GLOW[0])
    p.rect(x + 1, y + h // 2, w - 2, h // 3, GLOW[2])
    p.rect(x + w // 2, y, 1, h, "7a4a2a")
    p.rect(x, y + h // 2 - 1, w, 1, "7a4a2a")
    p.rect(x - 3, y + h + 2, w + 6, 2, frame)
    # a box of late flowers under the sill
    for i in range(0, w + 4, 2):
        p.dot(x - 2 + i, y + h + 4, p.r.choice(["ff7a2f", "e5384f", "5e7f3b", "ffc145"]))
        p.dot(x - 2 + i, y + h + 5, "2f4a34")


def bricks(p, x0, y0, x1, y1, wall):
    base, dark, light = wall
    p.rect(x0, y0, x1 - x0, y1 - y0, base)
    for r, y in enumerate(range(y0, y1, 4)):
        p.rect(x0, y + 3, x1 - x0, 1, dark)
        for x in range(x0 + (r % 2) * 4, x1, 8):
            p.rect(x, y, 1, 3, dark)
            if p.r.random() < 0.16:
                p.rect(x + 1, y, min(7, x1 - x - 1), 3, light)
            elif p.r.random() < 0.08:
                p.rect(x + 1, y, min(7, x1 - x - 1), 3, dark)


def roof_rows(p, edge, y0, y1, roof):
    """Shingles inside a slanted shape. `edge(y)` gives the left and right end of a row."""
    base, dark, light = roof
    for r, y in enumerate(range(y0, y1, 4)):
        for k in range(4):
            if y + k < y1:
                a, b = edge(y + k)
                p.rect(a, y + k, b - a, 1, dark if k == 3 else base)
        a, b = edge(y)
        for x in range(int(a) + (r % 2) * 3, int(b) - 2, 6):
            p.rect(x, y, 1, 3, dark)
            if p.r.random() < 0.2:
                p.rect(x + 1, y, 5, 2, light)
        p.rect(a, y, 2, 3, light)


def cottage(p, x, ground, w, wall, roof, door, flip=False):
    """Returns the lights it holds, for the lighting shader."""
    h_wall, top = 40, 58
    eave, peak = ground - h_wall, ground - h_wall - top
    lights = []
    bricks(p, x + 6, eave, x + w - 6, ground, wall)
    p.rect(x + 6, eave, w - 12, 5, wall[1])  # shade under the eave
    cx = x + (w - 40 if flip else 40)
    # chimney behind the roof
    ch = x + (22 if flip else w - 34)
    bricks(p, ch, peak - 6, ch + 12, eave - 10, ("a63d2f", "7a2a2c", "c9553a"))
    p.rect(ch - 1, peak - 9, 14, 4, "5a2430")
    p.rect(ch - 1, peak - 9, 14, 1, "d0704a")
    # main roof, a long slope
    slope = 30
    roof_rows(p, lambda y: (x + slope * (eave + 4 - y) / (top - 2), x + w - slope * (eave + 4 - y) / (top - 2)), peak + 8, eave + 4, roof)
    p.rect(x + slope - 2, peak + 6, w - slope * 2 + 4, 2, roof[2])
    p.rect(x - 1, eave + 4, w + 2, 2, TIMBER)
    # steep front gable
    gw, gp = 33, peak - 2
    for y in range(gp, ground):
        half = min((y - gp) * gw / (eave + 8 - gp), gw - 4)
        p.rect(cx - half, y, half * 2, 1, wall[0])
    for y in range(gp + 12, ground, 4):
        half = min((y - gp) * gw / (eave + 8 - gp), gw - 4) - 1
        p.rect(cx - half, y + 3, half * 2, 1, wall[1])
        for bx in range(int(cx - half) + (y // 4 % 2) * 4, int(cx + half) - 1, 8):
            p.rect(bx, y, 1, 3, wall[1])
            if p.r.random() < 0.18:
                p.rect(bx + 1, y, min(7, int(cx + half) - bx - 1), 3, wall[2])
    for s in (-1, 1):  # bargeboards: a dark line, a lit line, and shingle ends
        ex, ey = cx + s * (gw + 3), eave + 12
        p.line(cx - 2, gp - 5, ex - 2, ey - 3, roof[1], 5)
        p.line(cx - 1, gp - 2, ex - 1, ey, TIMBER, 3)
        p.line(cx - 1, gp - 5, ex - 1, ey - 3, roof[2] if s < 0 else roof[0], 2)
    window(p, round(cx) - 5, gp + 26, 10, 15)
    lights.append({"kind": "window", "x": round(cx), "y": gp + 33})
    # door with a small hood and its own lamp
    dx = round(cx) - 7
    p.rect(dx - 2, ground - 29, 18, 29, "f0d9b5")
    p.rect(dx, ground - 27, 14, 27, door)
    p.rect(dx + 2, ground - 24, 10, 8, GLOW[1])
    p.rect(dx + 6, ground - 24, 1, 8, "7a4a2a")
    p.rect(dx, ground - 27, 14, 1, TIMBER)
    p.rect(dx + 11, ground - 13, 2, 2, "ffe48a")
    p.poly([(dx - 6, ground - 28), (dx + 7, ground - 37), (dx + 20, ground - 28)], roof[0])
    p.line(dx - 6, ground - 29, dx + 7, ground - 38, roof[2], 1)
    p.rect(dx - 4, ground - 2, 22, 2, "c9b49a")
    p.rect(dx - 6, ground, 26, 3, "a08a80")
    p.rect(dx + 17, ground - 22, 3, 5, GLOW[2])
    p.rect(dx + 17, ground - 23, 3, 1, TIMBER)
    lights.append({"kind": "door", "x": dx + 8, "y": ground - 20})
    # side window
    sx = x + (18 if flip else w - 46)
    window(p, sx, ground - 29, 22, 14)
    lights.append({"kind": "window", "x": sx + 11, "y": ground - 22})
    # ivy climbing one corner
    vx = x + (w - 8 if not flip else 6)
    for i in range(34):
        p.leaf(vx + p.r.uniform(-4, 4) * (1 - i / 60), ground - 4 - i * 1.2, p.r.choice(["7a2a2c", "a63d2f", "d0602f", "5e7f3b"]))
    return lights
