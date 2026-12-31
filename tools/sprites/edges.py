"""Finds drawings that are cut off: anything that touches the edge of its canvas, and anything that ends in a straight line without an outline.

COACH once lost half a card to a slice that was too narrow, and nobody noticed for three gates. So the build stops now.
"""
import numpy as np

# they come from the edge of the screen, or stand next to a copy of themselves
TILES = {"goo", "goofill", "goohang", "stinkarm", "stinkgrip", "moonhand", "moonclose", "horizoneye", "shaftwall", "stinkhang", "slats", "foam", "boards", "noodles", "bolt", "nova", "pillar", "mouth", "ropes", "giantmoon", "canyon", "inktrail", "rind", "moonground", "farhome", "cathedral", "cheeseside", "cheesefloor", "goldlight", "hollow", "pitedge", "pothole"}
# somebody looked at these: they fill their canvas to the last pixel, and nothing is missing
FULL = {("fx", "warn"), ("items", "topping2"), ("missiles", "fork")}
# swings, light and little props have no outline, so a straight end is part of them
LOOSE = {
    "jarl": {"hammer1", "hammer2", "hammer3", "hammerair", "crouchhit", "emote", "eat"},
    "coach": {"jab2", "jab3", "jabair", "shootup"},
    "spider": {"jab2", "jab3", "jabair", "punt", "shoot", "airshoot", "crouchshoot"},
    "ink": {"jab1", "jab2", "jab3", "crouchhit", "dashup"},
    "bubble": {"loop"},
    "jarlsign": {"sign"}, "inksign": {"sign"}, "coachsign": {"sign"},
}
STRAIGHT = 6


def longest(line):
    best = n = 0
    for v in line:
        n = n + 1 if v else 0
        best = max(best, n)
    return best


def room(color):
    """How many empty pixels are left between a drawing and the edge of its canvas."""
    solid = color[..., 3] > 0
    ys, xs = np.where(solid)
    return int(min(ys.min(), xs.min(), solid.shape[0] - 1 - ys.max(), solid.shape[1] - 1 - xs.max())) if len(ys) else 99


def cut(color):
    """The longest straight end without an outline, in pixels."""
    solid = color[..., 3] > 0
    p = np.pad(solid, 1)
    ends = [solid & ~p[1:-1, :-2], solid & ~p[1:-1, 2:], solid & ~p[:-2, 1:-1], solid & ~p[2:, 1:-1]]
    rim = ends[0] | ends[1] | ends[2] | ends[3]
    if not rim.any():
        return 0
    # whatever goes around a good part of it is its outline
    cols, n = np.unique(color[rim][:, :3], axis=0, return_counts=True)
    bare = np.ones(solid.shape, bool)
    for c in cols[n > 0.12 * rim.sum()]:
        bare &= ~(color[..., :3] == c).all(-1)
    sides = [e & bare for e in ends]
    return max([longest(col) for e in sides[:2] for col in e.T] + [longest(row) for e in sides[2:] for row in e])


def check(name, anims, living):
    """What is wrong with a sheet. `living` is a hero or an enemy, and those are looked at for cuts as well."""
    wrong = []
    for clip, items in anims.items():
        for i, (f, _) in enumerate(items):
            if name not in TILES and (name, clip) not in FULL and room(f[0]) < 1:
                wrong.append(f"{name} {clip} {i} touches the edge of its canvas")
            if living and name not in TILES and clip not in LOOSE.get(name, ()) and cut(f[0]) >= STRAIGHT:
                wrong.append(f"{name} {clip} {i} ends in a straight line, as if it was cut off")
    return wrong
