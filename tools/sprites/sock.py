"""Gym Sock: a grey tube sock with two stripes, stink lines and a mouth where the hole wore through."""
from px import Px

W, H, FX, FY = 64, 64, 32, 56
WOOL = ["7f86a6", "b9bfd6", "e6e9f5", "ffffff"]
EDGE = "3a3f5c"
DARK = "1a1026"


def eyes(p, x, y, mood):
    if mood == "x":
        for s in (-3, 3):
            p.dots([(x + s - 1, y - 1), (x + s + 1, y - 1), (x + s, y), (x + s - 1, y + 1), (x + s + 1, y + 1)], DARK)
        return
    for s in (-3, 3):
        p.ellipse(x + s, y, 2.6, 2.8, ["fff8c8"], edge=EDGE)
        p.dots([(x + s + 1, y), (x + s, y), (x + s + 1, y + 1)], DARK)
    if mood == "mad":
        p.dots([(x - 6, y - 4), (x - 5, y - 3), (x - 4, y - 3), (x - 3, y - 2), (x + 6, y - 4), (x + 5, y - 3), (x + 4, y - 3), (x + 3, y - 2)], DARK)


def sock(squash=0.0, lean=0.0, mood="mad", mouth=1, lift=0, toe=0.0):
    """The heel is on the ground, the toe points at trouble. `squash` above 0 crouches, below 0 stretches."""
    p = Px(W, H)
    y0 = FY - lift
    top = y0 - 25 + squash
    wide = 7.4 + squash * 0.4
    hx, tx = FX - 1, FX + lean
    # the foot
    p.limb((hx - 1, y0 - 6), (hx + 9, y0 - 5 - toe), 6 + squash * 0.1, 5, WOOL, edge=EDGE)
    p.poly([(hx + 8, y0 - 10 - toe), (hx + 15, y0 - 7 - toe), (hx + 14, y0 - toe * 0.8), (hx + 8, y0 - toe * 0.6)], ["b8b23a", "d9e85c"], round_x=0.6)
    p.ellipse(hx - 4, y0 - 5, 3.6, 4.4, ["8fa032", "c9d45a"])
    # the leg, then the ribbed cuff with two stripes
    p.poly([(hx - wide, y0 - 6), (hx + wide, y0 - 8), (tx + wide, top + 4), (tx - wide, top + 4)], WOOL, round_x=0.85, edge=EDGE)
    p.poly([(tx - wide - 1, top), (tx + wide + 1, top), (tx + wide + 1, top + 5), (tx - wide - 1, top + 5)], WOOL[1:], round_x=0.8, edge=EDGE)
    for x in range(round(tx - wide), round(tx + wide), 3):
        p.dots([(x, top + 1), (x, top + 2), (x, top + 3)], WOOL[0])
    for k, col in ((6, "e5384f"), (9, "2c62e0")):
        t = k / max(y0 - 6 - top, 1)
        cx = tx + (hx - tx) * t
        p.poly([(cx - wide, top + k), (cx + wide, top + k), (cx + wide, top + k + 2), (cx - wide, top + k + 2)], [col])
    mx, my = round(hx + 1 + lean * 0.4), round(y0 - 12 + squash * 0.35)
    eyes(p, mx + 1, my, mood)
    if mouth:
        p.poly([(mx - 4, my + 4), (mx + 7, my + 4), (mx + 6, my + 5 + mouth), (mx - 3, my + 5 + mouth)], ["4a0f1c"])
        p.dots([(mx - 2, my + 4), (mx + 1, my + 4), (mx + 4, my + 4)], "ffffff")
    return p.finish(DARK)


CLIPS = {
    "idle": [(sock(), 2), (sock(1, 0.5), 2), (sock(1.6, 1), 1), (sock(1, 0.5), 2)],
    "hop": [(sock(-3, 2, toe=1), 1), (sock(-1, -2, toe=-1), 1)],
    # sinks down and shakes, so the big hop never comes as a surprise
    "warn": [(sock(5, -2, mouth=0), 1), (sock(9, -4, mouth=0), 1), (sock(10, -5, mouth=2), 1), (sock(10, -3, mouth=2), 1), (sock(10, -5, mouth=2), 1), (sock(11, -3, mouth=2), 1)],
    "leap": [(sock(-7, 6, mouth=4, toe=3), 1), (sock(-5, 8, mouth=5, toe=4), 1), (sock(-4, 8, mouth=5, toe=4), 6)],
    "cling": [(sock(2, 5, mouth=4, toe=2), 1), (sock(4, 4, mouth=1, toe=2), 1)],
    "hurt": [(sock(3, -7, "x", 3), 1), (sock(0, -9, "x", 3, toe=3), 1), (sock(2, -6, "x", 3, toe=1), 1)],
}
FOOT = (FX, FY)
