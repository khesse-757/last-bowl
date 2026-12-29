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
- 2026-12-29, Gate 1: Route B, drawn in code, for all heroes and regular enemies. The Blender tools stay for vehicles
  and very large bosses.
- 2026-12-29, Gate 1: JARL's hair is short, curly and close to the head, a light reddish brown that is clearly browner
  than his copper beard. This replaces every earlier hair note. Tall curls looked like a colonial wig, and a long
  viking mane did not look like him.
- 2026-12-29, Gate 1: SPIDER has loose, wavy, tousled hair that falls forward to one side, with the forehead curl. A
  clear short beard and mustache. Skin one step deeper and warm. No stiff pompadour.
- 2026-12-29, Gate 1: INK's cap is clearly backwards: strap and opening on the forehead, brim showing behind the head.
- 2026-12-29, Gate 1: COACH is approved as he is.
- 2026-12-29, Gate 1: gas is round, soft puffs with clear edges and little marbling. Orange must look like glowing smoke.
- 2026-12-29, Gate 1: the lane is one step darker and cooler than before, so red and orange outlines and JARL's boots
  stand out. Full fog stays lighter on the lane than on the background.
- 2026-12-29, Gate 1: PR #1 may merge when CI is green.

## Defaults the owner can still change

- Handles: JARL, SPIDER, INK, COACH
- The shop is called the Dandelion
- The soccer bag twist
- Boss concepts in STAGES.md
- No relay server for online play

## Claude decided

Newest first: date, choice, reason, how to undo it.

- 2026-12-29: Route A's JARL sheets leave the site and the viewer now picks Crew or JARL. The Blender scripts stay in
  `tools/`. `npm run art` no longer needs Blender.
- 2026-12-29: fog is half as strong on the lane as on the houses. Undo in `src/render/shaders/fog.glsl`.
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
