"""Where SPIDER's ball is in every drawing he has: x ahead of the point between his feet, y above the ground as a minus, and how far it has turned.

The drawings themselves have no ball. The game draws the one real ball at these spots, so it can never vanish and never be there twice.
"""
STAND, FLOOR = 13, -4


def rest(n, x=STAND, y=FLOOR):
    return [(x, y, 0)] * n


def roll(*xs):
    return [(x, FLOOR, i) for i, x in enumerate(xs)]


DRIBBLE = roll(23, 26, 27, 25, 23, 26, 27, 25)

SPOTS = {
    # under his sole, with a small roll now and then
    "idle": [(13, -4, 0), (13, -4, 0), (14, -4, 1), (13, -4, 0)],
    "run": DRIBBLE, "runshoot": DRIBBLE,
    "turn": roll(10, 14), "stop": [(17, -9, 1), (12, -4, 2), (12, -4, 3)],
    # part of the kick, never thrown: pushed ahead of the sole, up off the toe, balanced on the boot
    "jab1": roll(14, 36, 35, 20),
    "jab2": [(12, -4, 0), (25, -33, 1), (23, -42, 2), (17, -20, 3)],
    "jab3": [(16, -27, 0), (17, -14, 1), (36, -32, 2), (33, -39, 3), (19, -14, 0)],
    # between his feet
    "jabair": [(-5, -4, 0), (-9, -6, 1), (-9, -6, 1), (0, -5, 2)],
    "jump": [(1, -4, 0), (0, -5, 0), (0, -2, 0)],
    "boost": [(0, -4, 0), (0, 3, 1), (-1, -4, 2), (0, -5, 3)],
    "land": roll(1, 9),
    "free": [(6, 1, 0), (6, 8, 1), (4, 3, 2), (0, -5, 3)],
    "wallkick": [(-4, -5, 0), (-5, -5, 1), (-2, -6, 2)],
    "airshoot": rest(3, 0, -5), "airshootup": rest(3, 0, -5),
    "hang": [(-2, 5, 0), (-1, 5, 0), (-2, 5, 0), (-3, 5, 0)], "pull": [(-1, -4, 0), (-2, -5, 1), (1, -4, 2)],
    "crouch": roll(8, 1), "crouched": rest(4, 1), "rise": roll(6, 13), "crouchhit": rest(4, 1), "crouchshoot": rest(3, 1),
    # the game itself lets it rise and fall between his knees
    "juggle": [(14, -26, 0), (14, -34, 1), (14, -26, 2), (14, -34, 3)], "punt": rest(4),
    "shoot": rest(3), "shootup": rest(3),
    "support": roll(17, 17, 19), "cough": rest(2, 17),
    # loose beside him, until he is up
    "hurt": roll(19, 23), "dazed": [(27 + (i // 2) % 2, -4, i // 2) for i in range(8)], "revive": roll(24, 20, 16),
    # on his lap, and under the table
    "sit": rest(4, 8, -15), "eat": rest(6, 3), "bike": rest(2, -20, -14), "bikekick": rest(1, -20, -14), "bikewave": rest(2, -20, -14),
    "emote": [(x, y, i) for i, (x, y) in enumerate(((13, -11), (13, -25), (12, -23), (6, -46), (4, -52), (5, -62), (13, -38), (13, -11), (13, -20)))] + rest(5, 12),
    # it is somewhere else, and he is looking at it
    "waiting": rest(4),
}

SIGN = {
    "sign": [*rest(3, 17), *rest(2, 19), (1, -29, 0), (1, -28, 0), (1, -29, 0), (1, -44, 1), (30, -124, 2), (-8, -140, 3), (-5, -136, 0), (-3, -137, 1),
             *rest(9, 17)],
    "wait": rest(2, 12),
}
