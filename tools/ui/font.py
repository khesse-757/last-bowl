"""Turns the game's 5 by 7 letters, with tails one pixel below the line, into a web font, so menus and the HUD share one pixel face. `font.py <json> <out.woff>`"""
import json
import sys

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

PX = 100


def glyph(cols):
    pen = TTGlyphPen(None)
    for x, bits in enumerate(cols):
        y = 0
        while y < 8:
            if bits >> y & 1:
                end = y
                while end < 8 and bits >> end & 1:
                    end += 1
                x0, x1, top, low = x * PX, (x + 1) * PX, (7 - y) * PX, (7 - end) * PX
                pen.moveTo((x0, low))
                for pt in ((x0, top), (x1, top), (x1, low)):
                    pen.lineTo(pt)
                pen.closePath()
                y = end
            y += 1
    return pen.glyph()


def main():
    letters = json.load(open(sys.argv[1]))
    names = {ch: f"u{ord(ch):04X}" for ch in letters}
    order = [".notdef", "space", *names.values()]
    glyphs = {".notdef": glyph([127, 65, 127]), "space": glyph([])}
    widths = {".notdef": (400, 0), "space": (300, 0)}
    for ch, cols in letters.items():
        glyphs[names[ch]] = glyph(cols)
        widths[names[ch]] = ((len(cols) + 1) * PX, 0)
    fb = FontBuilder(900, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({32: "space", **{ord(ch): n for ch, n in names.items()}})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(widths)
    fb.setupHorizontalHeader(ascent=800, descent=-100)
    fb.setupNameTable({"familyName": "Last Bowl", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-100, usWinAscent=800, usWinDescent=100)
    fb.setupPost()
    fb.font["head"].created = fb.font["head"].modified = 0
    fb.font.recalcTimestamp = False
    fb.font.flavor = "woff"
    fb.save(sys.argv[2])


main()
