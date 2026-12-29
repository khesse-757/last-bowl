# Gate 1: The look

Prove the game can look special before building it.

## Build

1. A PixiJS renderer at 480 by 270 with whole number scaling and quality tiers.
2. One screen of the fall street at dusk: six background layers, lamps, warm windows, falling leaves, and a stinky half.
3. The gas cloud, stink fog and pixel lighting shaders. Dragging a finger or the mouse leaves a cloud that clears fog.
4. **The art bake off.** Build JARL two ways, each with idle, run and hammer swing at 12 drawings a second:
   - Route A: Blender in the background, following the art skill's pipeline
   - Route B: drawn in code, pixel by pixel, from hand written sprite scripts
   - Route C, only if `PIXELLAB_API_KEY` is set: PixelLab's side view characters
   If Blender is missing, say so and carry on with the others.
5. A viewer page at `?look` with buttons for route, animation, cloud color, fog amount and quality.
6. Then SPIDER, INK and COACH standing still in the route you think is best.

## Done when

- `npm run check` and `npm run build` pass, and CI is green on the gate's PR
- `?look` holds 60 frames a second in a 4x slowed browser profile, or you report the real number
- Phone size screenshots of every route are in `docs/art/gate-1/`, and you have looked at each one
- The reviewer agent has run once and its blockers and majors are fixed

## The owner decides

Which art route wins, and whether each hero looks like his friend.

## How to finish

Push the branch, open the PR and get CI green. Update `docs/progress.md` and `docs/devlog.md`. Then write one message
headed `DECISION NEEDED` with the PR link, how to open the build on a phone, what to try in five minutes, whether to merge,
and your questions with your picks. Then stop. After a yes, merge and check that the live site loads.

## Goal line

```text
/goal Every item under "Done when" in prompts/gate-1.md is met, and Claude has shown the proof for each one in this conversation (command output, screenshots looked at, PR link), updated docs/progress.md and written a DECISION NEEDED message for the owner. Also stop if a DECISION NEEDED message is waiting on something that blocks all remaining work, or after 80 turns.
```
