# Decisions

## The owner decided

- One lane with platforms, brawling up close. Not a walkable floor.
- Mostly silly, a little sincere. Everything smells bad and the crew fights stink with stink.
- Places are backdrops. Color coming back is not part of the story.
- Heroes are about likeness, not names. Handles only in public.
- Toppings: SPIDER broth, INK katsu chicken, COACH seasoned egg, JARL hot chili paste.
- Codes open any stage, and survival can be played straight away.
- Claude works alone and asks only at decision points.
- 2026-12-29: the color script is labelled Spring, Summer, Fall and Winter. No place names in public images. The old
  image can stay in git history.
- 2026-12-29: skip PixelLab. Gate 1 compares Route A (Blender) and Route B (drawn in code) only.
- 2026-12-29: ElevenLabs budget for Gate 4 is 5,000 credits at most. Music loops first, then key effects, everything
  else made in code. None of it is spent in Gate 1.
- 2026-12-29: JARL's hair is short, thick, curly and light red, close to the head. Tall light brown curls looked like a
  colonial wig, and a long viking mane did not look like him. This replaces the older hair line in CREW.md.

## Defaults the owner can still change

- Handles: JARL, SPIDER, INK, COACH
- The shop is called the Dandelion
- The soccer bag twist
- Boss concepts in STAGES.md
- No relay server for online play

## Claude decided

Newest first: date, choice, reason, how to undo it.

- 2026-12-29: when whole number scaling would waste over a tenth of the screen, the canvas is drawn larger and the browser
  shrinks it. Keeps low density screens full. Undo in `src/render/view.ts`.
- 2026-12-29: world width runs from 480 to 640. Wider screens get side bars. Undo in `src/render/view.ts`.
- 2026-12-29: gas puffs and fog holes live in `src/sim/`, because fog will slow gas refill later. Hard to undo later.
- 2026-12-29: all effects run in one shader pass at world size. Cheap, and every effect lands on the pixel grid.
- 2026-12-29: art scripts use Python with Pillow and numpy. Offline only. The built PNG files are committed.
- 2026-12-29: both JARL routes share poses, palette and face, so the bake off compares only the drawing.
- 2026-12-29: SPIDER, INK and COACH are drawn in Route B, with a small breathing loop so they do not look frozen.
- 2026-12-29: far layers carry a light violet tint in the renderer, so the lane keeps the strongest color.
- 2026-12-29: `?look` ships in the live build, because the gate asks for it on a phone. Remove it when Gate 2 has a game.
