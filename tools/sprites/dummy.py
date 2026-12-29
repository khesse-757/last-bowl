"""The practice dummy: a stuffed laundry bag on a spring with a face somebody drew on in marker."""
from px import Px

BAG = ["8a6f8e", "c9b3a8", "efe0c4", "fff6e0"]
W, H, FX, FY = 64, 64, 32, 58


def dummy(lean=0.0, squash=0.0, eyes="o"):
    p = Px(W, H)
    p.poly([(FX - 10, FY - 3), (FX + 10, FY - 3), (FX + 12, FY), (FX - 12, FY)], ["3a2a4a", "5e4a72"], (0, -0.6, 0.7))
    for i in range(3):
        p.ellipse(FX + lean * 0.12 * i, FY - 5 - i * 2.4, 5, 1.6, ["5d6484", "b9c4da"], edge="2a3050")
    x, y = FX + lean * 0.7, FY - 26 + squash
    p.ellipse(x, y, 12 + squash * 0.6, 15 - squash, BAG, edge="4a3550")
    p.poly([(x - 4 + lean * 0.3, y - 14 + squash), (x + 4 + lean * 0.3, y - 14 + squash), (x + 7 + lean * 0.5, y - 20 + squash), (x - 7 + lean * 0.5, y - 20 + squash)], BAG[1:], (0, -0.5, 0.8), edge="4a3550")
    p.poly([(x - 5 + lean * 0.3, y - 15 + squash), (x + 5 + lean * 0.3, y - 15 + squash), (x + 5 + lean * 0.3, y - 13 + squash), (x - 5 + lean * 0.3, y - 13 + squash)], ["c23a2c"])
    ink = "2b1a3a"
    for s in (-4, 5):
        ex, ey = round(x + s), round(y - 3)
        if eyes == "x":
            p.dots([(ex - 1, ey - 1), (ex + 1, ey - 1), (ex, ey), (ex - 1, ey + 1), (ex + 1, ey + 1)], ink)
        else:
            p.dots([(ex, ey - 1), (ex, ey), (ex + 1, ey - 1), (ex + 1, ey)], ink)
    mx, my = round(x), round(y + 4)
    p.dots([(mx - 3, my - 1), (mx - 2, my), (mx - 1, my), (mx, my), (mx + 1, my), (mx + 2, my), (mx + 3, my), (mx + 4, my - 1)] if eyes != "x" else [(mx + i, my + abs(i) % 2) for i in range(-3, 5)], ink)
    p.stamp(x + 3, y + 6, ["r.r", "rrr", ".r."], {"r": "e5384f"})
    return p.finish("2b1a3a")


CLIPS = {
    "idle": [(dummy(), 6), (dummy(squash=0.8), 3)],
    "hurt": [(dummy(15, 2, "x"), 1), (dummy(11, 0, "x"), 1), (dummy(-9, 0, "x"), 1), (dummy(-5, 0, "x"), 1), (dummy(5), 1), (dummy(2), 1)],
}
