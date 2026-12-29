"""JARL's face, typed pixel by pixel. Shared by both art routes, because faces are always drawn by hand.

Facing right, three quarter view. 20 wide. Row 0 is the hairline.
"""

PAL = {
    "F": "f4b790", "f": "d18a68", "L": "ffdcb6", "r": "ee8270", "R": "d9604f",
    "k": "7a3417", "w": "ffffff", "e": "2f8fff", "E": "12337a", "l": "4a2214",
    "b": "8c3514", "B": "c4551f", "c": "ea8236", "C": "ffab58",
    "s": "a9a7b4", "S": "eeeaf0", "m": "4a0f1c", "t": "e8596a", "T": "fffaf0",
}

TOP = {
    "open": [
        "..fFFFFFFLLLLLFF....",
        ".fFFFFFFFLLLLLLFF...",
        ".fFkkkkFFFLFkkkkF...",
        ".fkFFFFkFFFFFFFFkF..",
        ".fFFlllFFFFFlllFF...",
        ".fFFwEeFFLFFwEeFF...",
        ".fFFwEeFLLFFwEeFf...",
        ".frrrFFFLLLrFFrrF...",
        ".frRrrFfRrRfFrRrf...",
    ],
    "happy": [
        "..fFFFFFFLLLLLFF....",
        ".fFkkkkFFLLLkkkkF...",
        ".fkFFFFkFLFkFFFFkF..",
        ".fFFFFFFFLLFFFFFF...",
        ".fFFlllFFLFFlllFF...",
        ".fFlFFFlFLFlFFFlF...",
        ".fFFFFFFLLLFFFFFf...",
        ".frRrrFFLLLrFrRrF...",
        ".frRrrFfRrRfFrRrf...",
    ],
    "fierce": [
        "..fFFFFFFLLLLLFF....",
        ".fFFFFFFFLLLLLLFF...",
        ".fkkkFFFFFLFFFkkk...",
        ".fFkkkkFFFFFkkkkF...",
        ".fFFllllFFFllllFF...",
        ".fFFwEeFFLFFwEeFF...",
        ".fFFFlFFLLFFFlFFf...",
        ".frrrFFFLLLrFFrrF...",
        ".frRrrFfRrRfFrRrf...",
    ],
}

# The beard hangs from the cheekbones to the chest, silver at the chin.
BEARD = {
    "grin": [
        "bBrrBBcccBcccBBrB...",
        "bBBBcCCccBccCCcBBb..",
        "bBBcCcTTTTTTTcCcBb..",
        "bBBccBmmtttmmBccBb..",
        ".bBBccBmtttmBccBBb..",
        ".bBBcccCSSSCcccBBb..",
        "..bBBccSSSSSccBBb...",
        "..bbBBcsSSSscBBb....",
        "...bbBBsSSSsBBb.....",
        "....bbBBsSsBbb......",
        "......bbsSsb........",
        "........bs..........",
    ],
    "laugh": [
        "bBrrBcccBBBcccBrB...",
        "bBBcCCcBBBBBcCCcBb..",
        "bBBcCTTTTTTTTTcCBb..",
        "bBBccTTTTTTTTTccBb..",
        "bBBccmmmmmmmmmccBb..",
        ".bBBcmmtttttmmcBBb..",
        ".bBBccmtttttmccBb...",
        "..bBBccmmmmmccBBb...",
        "..bbBBcSSSSScBBb....",
        "...bbBcSSSSScBb.....",
        "....bbBsSSSsBb......",
        "......bbsSsb........",
        "........bs..........",
    ],
    "roar": [
        "bBrrBcccBBBcccBrB...",
        "bBBcCcBBBBBBBcCcBb..",
        "bBBccTTTTTTTTTccBb..",
        "bBBccmmmmmmmmmccBb..",
        "bBBcmmmmmmmmmmmcBb..",
        ".bBcmmtttttttmmcBb..",
        ".bBBcmtttttttmcBb...",
        ".bBBccTTTTTTTccBb...",
        "..bBBcCSSSSSCcBb....",
        "..bbBBcSSSSScBBb....",
        "...bbBBsSSSsBBb.....",
        "....bbBBsSsBbb......",
        "......bbsSsb........",
    ],
}

TOP["dizzy"] = [
    "..fFFFFFFLLLLLFF....",
    ".fFFkkkFFFLFkkkFF...",
    ".fFFFFFFFLFFFFFFF...",
    ".fFkFFkFFLFFkFFkF...",
    ".fFFkkFFFLFFFkkFF...",
    ".fFFkkFFFLFFFkkFF...",
    ".fFkFFkFLLLFkFFkF...",
    ".frrrFFFLLLrFFrrF...",
    ".frRrrFfRrRfFrRrf...",
]
TOP["ouch"] = [
    "..fFFFFFFLLLLLFF....",
    ".fFkFFFFFLLFFFFkF...",
    ".fFFkkFFFLLFFkkFF...",
    ".fFFFFkFFLFFkFFFF...",
    ".fFkkkFFFLFFFkkkF...",
    ".fFFFFkFFLFFkFFFF...",
    ".fFFkkFFLLLFFkkFF...",
    ".frRrrFFLLLrFrRrF...",
    ".frRrrFfRrRfFrRrf...",
]

FACES = {
    "dizzy": ("dizzy", "grin"),
    "ouch": ("ouch", "roar"),
    "smile": ("open", "grin"),
    "laugh": ("happy", "laugh"),
    "effort": ("fierce", "grin"),
    "roar": ("fierce", "roar"),
}


def draw_face(px, x, y, name):
    top, beard = FACES[name]
    px.stamp(x, y - 1, TOP[top], PAL)
    px.stamp(x, y + 8, BEARD[beard], PAL)
