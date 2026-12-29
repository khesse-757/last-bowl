---
name: last-bowl-art
description: "Art direction for Fart Boyz: The Last Bowl. Pixel rules, palettes, shaders, animation and how sprites are made. Load before ANY sprite, background, shader, effect, UI art or lighting work in this repo."
---

# The Last Bowl: art direction

**In one line:** NES attitude, Neo Geo finish. Chunky funny characters in a painted, softly lit, saturated world.

References in this repo: `docs/art/color-script.png` for scenes, `docs/art/crew-lineup.png` for heroes. They are
sketches. Match their color and charm, beat their craft.

## Rules

1. **One pixel grid.** World is 480 by 270. No rotated, scaled or half pixel sprites. Rotate by drawing frames.
2. **Heroes are 48 pixels tall**, JARL about 54 and half again as wide. Animate at 12 drawings a second.
3. **Outline** heroes in their cloud color, one pixel. Enemies get a dark outline. No other hero colored outlines.
4. **The lane is king.** Highest contrast and saturation where people fight. Backgrounds sit two value steps back.
   The ground itself stays darker and cooler than the heroes, so warm outlines and brown boots stand out. Fog is thinner
   on the lane than on the background, even at full strength.
5. **The world is vivid from the first second.** Color is never a reward or a story point. Stink fog tints and hides, it
   does not grey things out.
6. **Six key colors per stage** plus neutrals, with hue shifted shadows. Shadows lean cool, lights lean warm.
7. **Dither with intent**: skies, fog edges and glow falloff. Not on characters.
8. **Gas looks delicious.** Glowing stepped smoke in the hero's color. Never brown, never bodily.
   Round, soft puffs with clear edges, lit from above. Little marbling. Orange must read as smoke, not fire or lava.

## Palettes

| Stage | Key colors |
| --- | --- |
| Spring | `120b2b` `6a2f8a` `ff4f9a` `ffb3d4` `5be3d8` `ffc857` |
| Summer | `3b1d6e` `0f8f9c` `ff5f6b` `ff9a4a` `ffd166` `8fd06a` |
| Fall | `27315f` `5e7f3b` `a63d2f` `ff7a2f` `ffc145` `f0d9b5` |
| Winter | `060c24` `1f4a86` `8fd8ff` `f2f7ff` `ff9a3c` `e5384f` |
| Stink | `5f7426` `8fa032` `b7c94a` `d9e85c` |
| Crew | JARL `ff7a2f` SPIDER `ff3b4e` INK `a066ff` COACH `3bd671` |

The stink greens stay yellow and murky so COACH's clean green never reads as fog. Players also get a number and a shape
over their heads, so color is never the only cue.

## Shaders, in build order

1. **Gas clouds.** Density field at world resolution, drawn as a heap of round balls in hard steps, pale tops. Different colors blend on contact.
2. **Stink fog.** Scrolling noise in three dithered bands, wavy fume lines, a few flies. Reads a clear mask that gas,
   blasts and beaten enemies punch holes into. The holes close slowly.
3. **Pixel lighting.** Point lights in three steps, using normal maps where a sprite has one. Lamps, shots, clouds.
4. **Water.** Row shifted reflections with glints: wet cobbles, sea, moat, river.
5. **Weather.** Petals, spray, leaves, snow. Pushed around by blasts, farts and wind.
6. **Hit feel.** Two frame white flash, 60 to 100 ms freeze, directional shake, squash. Respect the settings.
7. **Grade and glow.** Per stage grade, bloom on lamps, shots and gas only.

On low quality: fewer blobs, still reflections, half the particles, no bloom. Gas and fog always stay.

## Animation

Exaggerate. Three frame wind up, one smear, hold the impact. Everyone has a laugh, a sniff and a fart. Funny comes from
timing, so give the silence before the joke at least half a second.

## How sprites are made

- **All heroes and regular enemies are drawn in code**, in `tools/sprites/`. The owner chose this in Gate 1.
- `px.py` is the pixel kit. Bodies are shaded shapes, faces and hair are typed pixel by pixel.
- Hair traps we fell into: long smooth bands read as a turban, even dots as a leopard, big even curls as a wig. Use short
  uneven locks with loose tips, and check at phone size.
- `npm run art` rebuilds every sprite and needs only Python.

## Blender pipeline

Only for vehicles and very large bosses.


- Scripts in `tools/blender/`, run with `blender -b --python-exit-code 1 --python <script> -- <args>`. On a Mac without
  `blender` on the path, use `/Applications/Blender.app/Contents/MacOS/Blender`.
- Build models in code from the look sheets. Commit scripts, not `.blend` files over 5 MB.
- Low detail meshes, flat toon ramps of three steps, no smooth gradients. Orthographic side camera.
- Render color and normal passes at 4x, then in `tools/sprites/`: downsample by majority color, not averaging, snap to the
  palette, remove stray pixels, add the outline, pack atlases with JSON.
- **Draw every face by hand.** Faces are never rendered.

## Automatic failures

- Looks like a shrunken 3D render: soft edges, tiny noise, no clear shapes
- Mixed pixel sizes, blur, or smoothing anywhere in the world
- A friend would not recognize himself, or would not enjoy it
- A hero lost against the background in a squint test at phone size
- Grey, muddy or washed out scenes
