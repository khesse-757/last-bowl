"""Silent But Deadly: he adjusts his glasses. That is the warning."""
import coach_moves
from bigstage import FX, FY, big, check
from coach_moves import pose
from lay import over


def glint(p):
    """Light runs over the lenses."""
    for x in (1, 8):
        p.poly([(FX + x - 3, FY - 38), (FX + x + 3, FY - 38), (FX + x + 2, FY - 33), (FX + x - 3, FY - 33)], ["ffffff"])
    for d in range(1, 8):
        p.dots([(FX + 12 + d, FY - 36), (FX + 12 - d, FY - 36), (FX + 12, FY - 36 - d), (FX + 12, FY - 36 + d)], "ffffff" if d < 5 else "8affb0")


X = FX + 6


def lit(k):
    """Light from below, in hard steps."""

    def draw(p):
        for i, (w, h, col) in enumerate(((30, 74, "17603c"), (22, 88, "3bd671"), (13, 100, "ffe27a"), (6, 108, "fffbe6"))):
            h -= k * 22
            w -= k * 3
            if w > 0 and h > 0:
                p.poly([(X - w, FY + 1), (X + w, FY + 1), (X + w * 0.7, FY - h), (X - w * 0.7, FY - h)], [col])

    return draw


def sign():
    calm = dict(cards=False, tool=False)
    low = dict(dy=11, feet=((-10, 0), (11, 0)), cards=False, tool=False)
    tap = dict(lean=5, near=(-9, -8), far=(21, -1), nod=(2, 4), **low)
    out = [
        (pose(dy=0, near=(-8, -13), far=(14, -20), face="calm", **calm), 4),
        (pose(dy=0, near=(-8, -13), far=(14, -35), face="calm", nod=(0, 1), **calm), 5),
        (over(pose(dy=-1, near=(-8, -13), far=(14, -37), face="smirk", **calm), glint), 4),
        (pose(dy=0, near=(-8, -13), far=(13, -36), face="smirk", **calm), 2),
        # arms out, the deck does the rest
        (pose(dy=1, lean=1, near=(-16, -24), far=(19, -27), face="calm", **calm), 4),
        *[(pose(dy=-i % 2, lean=0, near=(-19, -29 - i % 2 * 2), far=(20, -31 - i % 2 * 2), face="calm", **calm), 3) for i in range(4)],
        (pose(dy=6, lean=3, feet=((-9, 0), (10, 0)), near=(-13, -14), far=(18, -20), face="calm", nod=(1, 2), **calm), 2),
        (pose(face="calm", **tap), 15),
        *[(pose(face="smirk", fx=lit(k), **tap), h) for k, h in ((0, 3), (1, 3), (2, 2))],
        (pose(face="smirk", **tap), 3),
        (pose(dy=2, near=(-9, -13), far=(9, -22), face="smirk", **calm), 4),
        (pose(dy=0, near=(-8, -13), far=(18, -25), face="calm"), 5),
    ]
    # the hold on the tap runs from step 66 to 96
    assert sum(h for _, h in out[:10]) * 2 == 66, sum(h for _, h in out[:10]) * 2
    return check(out, 136)


def wait():
    return [(pose(dy=b, near=(-19, -29 - b), far=(20, -31 - b), face="smirk", cards=False, tool=False), 1) for b in (0, 1)]


def clips():
    with big(coach_moves):
        return {"sign": sign(), "wait": wait()}
