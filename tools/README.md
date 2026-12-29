# Offline art tools

`npm run art` rebuilds everything in `src/assets/`. It needs Python 3 with Pillow and numpy. Nothing here ships.

- `sprites/px.py`: the pixel kit. Shapes shaded in hard steps, typed pixel stamps, outlines, normal maps.
- `sprites/jarl_face.py`, `sprites/crew_faces.py`: faces, typed by hand.
- `sprites/jarl_b.py`, `sprites/crew_b.py`: the heroes, drawn in code.
- `sprites/jarl_b_poses.py`, `sprites/jarl_moves.py`: JARL's body and all his moves. `sprites/coach_moves.py`: COACH's.
- `sprites/jarl_low.py`, `sprites/coach_low.py`: crouching, sitting, emotes and eating. `lay.py` puts props in front.
- `sprites/sock.py`, `cologne.py`, `cheese.py`, `dummy.py`: foes. `props.py`, `things.py`: camp, wall, scent, food, sparks.
- `sprites/pack.py`: packs every sheet and writes `book.json`.
- `ui/font.py`: turns `src/ui/font.json` into the web font.
- `blender/`: kept for vehicles and very large bosses. `sprites/jarl_a.py` shows how to turn render passes into pixels.
- `scene/`: the fall street, the back room and the rooftop.
- `playtest.mjs`: `npm run playtest -- [runs] [first seed]`. Robots play, a table comes out.
