"""Small props that go on top of a finished hero drawing: bricks, tea things, chopsticks."""
from px import Px

DARK = "1a1026"
NOODLE = ["e0a83a", "ffe08a", "fff3c4"]


def over(done, draw):
    """Draws on a fresh sheet the same size, gives it a dark edge and lays it in front."""
    color, normal = done
    p = Px(color.shape[1], color.shape[0])
    draw(p)
    c, n = p.finish(DARK)
    show = c[..., 3] > 0
    color[show], normal[show] = c[show], n[show]
    return color, normal


def chopsticks(p, x, y, noodles=0):
    """Held at (x, y), pointing forward, with some noodles on the end if we are lucky."""
    p.limb((x - 2, y + 1), (x + 9, y - 2), 0.8, 0.6, ["c2493a"])
    p.limb((x - 2, y - 1), (x + 9, y - 3), 0.8, 0.6, ["e5604a"])
    for i in range(3 if noodles else 0):
        p.limb((x + 6 + i * 1.6, y - 2), (x + 5.5 + i * 1.6, y - 2 + noodles - i % 2), 0.8, 0.7, [NOODLE[i]])


def steam(p, x, y, t):
    p.dots([(x + (k + t) % 3 - 1, y - k * 2) for k in range(4)], "f7eedd")
