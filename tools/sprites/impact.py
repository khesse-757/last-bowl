"""What the Sky Hammer does to a floor: a wave of broken ground that runs along it."""
import math

from px import Px

STONE = ["3a2f55", "6d5a80", "a893b8", "d8cdec"]


def wave(t):
    """Three slabs tipped up by whatever is running underneath, hot at the crack, with dust on top."""
    p = Px(48, 44)
    up = (0, 3, 1, -2)[t]
    for i, (x, h, lean) in enumerate(((13, 9, -5), (22, 17, -2), (32, 23, 3))):
        h = h + (up if i % 2 else -up)
        p.poly([(x - 6, 41), (x - 5 + lean, 41 - h * 0.7), (x + lean, 41 - h), (x + 5 + lean * 0.6, 41 - h * 0.5), (x + 6, 41)], STONE, (0.5, -0.4, 0.7), edge="241a3c")
    for i in range(9):  # light out of the crack
        x = 9 + i * 4
        p.limb((x, 41), (x + (i % 3) - 1, 37 - (i * 7 + t * 3) % 5), 1.4, 0.6, ["ff7a2f", "ffc145", "fffbe6"])
    for i in range(5):
        a = (i * 5 + t * 3) % 11
        p.dots([(12 + i * 6 + round(math.sin(i + t)), 20 - a), (13 + i * 6 + round(math.sin(i + t)), 20 - a)], "d8cdec" if i % 2 else "ffc145")
    return p.finish("1a1026")


SHEETS = {"quake": ({"run": [(wave(t), 1) for t in range(4)]}, (24, 41))}
