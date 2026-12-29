# Offline art tools

`npm run art` rebuilds everything in `src/assets/`. It needs Python 3 with Pillow and numpy, and Blender. Nothing here ships.

- `sprites/px.py`: the pixel kit. Shapes shaded in hard steps, typed pixel stamps, outlines, normal maps.
- `sprites/jarl_face.py`, `sprites/crew_faces.py`: faces, typed by hand.
- `sprites/jarl_b.py`, `sprites/crew_b.py`: Route B, drawn in code.
- `sprites/jarl_b_poses.py`: the choreography, shared by both routes.
- `blender/`: Route A models and render passes. `sprites/jarl_a.py` turns the passes into pixels.
- `scene/`: the fall street, six layers.
