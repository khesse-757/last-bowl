"""Contact sheet for looking at frames. Not shipped."""
import sys

import numpy as np
from PIL import Image


def sheet(frames, path, scale=5, cols=4, bg=(60, 42, 92), crop=None):
    ims = []
    for f in frames:
        im = Image.fromarray(f)
        ims.append(im.crop(crop) if crop else im)
    w, h = ims[0].size
    rows = -(-len(ims) // cols)
    out = Image.new("RGB", (w * cols, h * rows), bg)
    for i, im in enumerate(ims):
        out.paste(im, (i % cols * w, i // cols * h), im)
    out.resize((out.width * scale, out.height * scale), Image.NEAREST).save(path)
