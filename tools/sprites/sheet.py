"""Side by side sheet of both JARL routes, cut from the packed art. `sheet.py <out.png>`"""
import json
import sys

from PIL import Image, ImageDraw

BOOK = json.load(open("src/assets/heroes/heroes.json"))
PICK = [("idle", 0), ("idle", 9), ("run", 0), ("run", 2), ("swing", 2), ("swing", 3), ("swing", 4), ("swing", 5)]
K = 3
cells = []
for name in ("jarl-a", "jarl-b"):
    s = BOOK[name]
    sheet = Image.open(f"src/assets/heroes/{name}.png")
    for clip, i in PICK:
        n = s["clips"][clip]["start"] + i
        x, y = n % s["cols"] * s["w"], n // s["cols"] * s["h"]
        # same foot position in every cell
        cell = Image.new("RGBA", (136, 86), (0, 0, 0, 0))
        cell.alpha_composite(sheet.crop((x, y, x + s["w"], y + s["h"])), (max(56 - s["footX"], 0), max(80 - s["footY"], 0)))
        cells.append(cell)
cols, w, h, bar = 4, 136, 86, 10
out = Image.new("RGB", (w * cols, (h * 2 + bar) * 2), (61, 43, 92))
draw = ImageDraw.Draw(out)
for r in range(2):
    top = r * (h * 2 + bar)
    draw.rectangle((0, top, out.width, top + bar - 1), fill=(18, 16, 38))
    for i in range(8):
        cell = cells[r * 8 + i]
        out.paste(cell, (i % cols * w, top + bar + i // cols * h), cell)
out = out.resize((out.width * K, out.height * K), Image.NEAREST)
draw = ImageDraw.Draw(out)
for r, text in enumerate(("ROUTE A: BLENDER", "ROUTE B: DRAWN IN CODE")):
    draw.text((12, r * (h * 2 + bar) * K + 5), text, fill=(255, 193, 69), font_size=20)
out.save(sys.argv[1], optimize=True)
