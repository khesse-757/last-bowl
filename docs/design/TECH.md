# Tech

## Layers

```
src/sim/      pure rules: world, heroes, enemies, bosses, gas, toppings, events, snapshots, RNG
src/render/   PixiJS scene, sprite atlas, shaders, camera, particles
src/net/      PeerJS rooms, input packets, snapshots, prediction, interpolation
src/audio/    Web Audio, decoded buffers, ducking
src/input/    touch, keyboard, gamepad, all mapped to one 16 bit input state
src/ui/       menus, HUD, code entry, settings
src/game/     app states, saves, codes, wiring
tools/        offline art and sound builds. Never shipped.
```

Input bits: left, right, up, down, smash, jump, support, emote, shoot, special. Six are spare. The Special bit is
reserved and does nothing yet. Snapshots, replays and the network all carry the full 16 bits.

The sim takes four input states and steps forward 1/60 s. Same seed and inputs, same result on one machine. Clients do
not need identical floats: the host's snapshot always wins.

## Drawing

- Render the world at 480 by 270 into a texture, then scale by whole numbers with nearest filtering. Extra width on tall
  phones shows more scenery, never more enemies. Letterbox rather than stretch.
- UI draws at device resolution on the same pixel grid.
- One shared WebGL2 path. Quality tiers: low, medium, high. Start at medium and adjust from measured frame time.

## Phones

- The first tap asks for full screen, then a sideways lock, and starts sound. All three may be refused, and the game goes on.
- `src/input/glass.ts` knows how the game lies on the page. If a phone is upright, `#app` is turned a quarter turn and every touch
  goes through `onGlass`. Never read `clientX`, `100vh` or a media query for size: `fitPage` sets the size from the part of the page
  that can be seen, and the classes `short`, `tiny`, `big` and `upright`.
- Every menu must fit 640 by 290 with nothing cut off, no scrolling and touch targets of at least 44 pixels.
- `public/manifest.webmanifest` and the icons from `tools/ui/icons.py` make it a home screen game.

## Online play

- Room code: four letters from `ROOM_ALPHABET`. Peer id is `lastbowl-v1-` plus the code. Also a link and a QR code.
- Host runs the sim. Clients send inputs 60 times a second, repeating the last eight frames so a lost packet is harmless.
  Use an unreliable channel for inputs and snapshots, and a reliable one for lobby, stage changes and picks.
- Snapshots 20 times a second, binary, under 1.5 KB each. Clients predict their own hero and interpolate the rest 100 ms
  behind. Correct errors smoothly over 100 ms, and snap beyond 48 pixels.
- Version check on join, with a clear "refresh to update" message.
- Joining between sections. A dropped player becomes a statue for 30 seconds and can rejoin with the same code.
- Host leaving ends the run. Save section progress on every device so any of them can host the restart.
- Suggest hosting on a laptop. Handle a hidden tab by pausing for everyone with a message.
- Some networks block direct connections. Detect it, say so plainly, and suggest the same Wi-Fi or another host.
  A relay needs an outside service, so it is an owner decision.
- Same couch: up to four gamepads, or two on one keyboard.
- Test with simulated delay (150 ms), jitter (40 ms) and 5 percent loss.

## Saves

`localStorage` key `lastbowl.save.v1`: unlocked stages, settings, best survival runs. Always in try and catch.

## Budgets

| | Target |
| --- | --- |
| Frame rate | 60 on a mid range phone, never under 45 with four players and a boss |
| First stage playable | 8 MB downloaded or less |
| Each later stage | 5 MB or less, loaded while the last scene plays |
| Draw calls | 120 or fewer on phones |
| Sim step | under 3 ms on a phone |
| Tap to sound | under 30 ms |
