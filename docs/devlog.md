# Devlog

Newest last. Plain and honest. Becomes a blog post.

## 2026-12-29. Gate 1, the look

**Goal:** prove the game can look special before building it. One street, two ways of making JARL, one gas cloud.

**The street** is painted by a Python script. Every brick, shingle and leaf cluster is placed on whole pixels, in about half
a second. Six layers slide at different speeds. All layers together weigh under 90 KB.

**One shader pass does the magic.** The world is drawn at 270 pixels tall, then lamps, gas glow, stink fog and gas are all
worked out in one pass at that small size, then scaled up by a whole number. The heavy math runs on about 170,000
pixels instead of several million. That is why it holds 60 on a slowed browser.

**Dead end: gas that looked like fire.** The first cloud was brightest where it was thickest. Orange plus a white core
is an explosion. The fix was to light the shape of the smoke, like a hill, and let thickness only decide how solid it is.

The independent reviewer then said orange still looked like lava, and was right: its shadows were pure red. Warm smoke now
gets mauve shadows.

**Dead end: grey fog.** Yellow green over a blue sky averages to grey. The shader now finds the dull pixels and pushes
their color back out.

**The bake off.** Both routes share one set of poses, one palette and the same hand typed face, so only the drawing
differs. Route A builds JARL from balls and tubes in Blender and turns 4x renders into pixels by majority vote. Route B
places shaded shapes and typed pixels straight on the grid. They came out much closer than expected.

**JARL's hair took five tries.** Big round curls: a turban. Smaller curls with dark centers: leopard print. Calmer curls:
the owner said colonial wig. A long viking mane: not him. Short curls close to the head: a person. Lesson: at 54 pixels,
the outline of the hair decides who it is.

**Numbers:** JARL is 29 drawings per route. A full art rebuild takes about 20 seconds, most of it Blender and packing.

![Both routes](art/gate-1/jarl-side-by-side.png)
![The crew](art/gate-1/crew.png)

### Gate 1, after the owner played it

The owner picked Route B and sent seven notes. Before and after: `docs/art/gate-1/crew-before-after.png`.

- **JARL** lost about 4 pixels of hair and went from light red to reddish brown. The beard now carries the copper alone.
- **SPIDER** took four tries. Diagonal waves looked like a helmet, long sweeping bands looked like a turban, and short
  separate locks with loose tips finally looked like hair.
- **INK**'s cap got a brim behind his head and a violet strap over the opening.
- **Gas** was rebuilt. Lighting a noise pattern gave marble, then crystal. Now the smoke is a heap of round balls, and a
  ball only exists where there is gas under its middle, so every edge is round.
- **The lane** went from orange brick to plum. Boots and warm outlines stand out without touching the heroes.
