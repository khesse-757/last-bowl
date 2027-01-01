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

Input bits: left, right, up, down, smash, jump, support, emote, shoot, special. Six are spare. Snapshots, replays and the
network all carry the full 16 bits.

- `air.ts` holds the free air moves and `ledge.ts` the grab. `airUsed` on a hero is a few bits: free move, boost, wall kicks.
- `special.ts` holds the meter, the links and The Big One. `signatures.ts` holds the four timelines. Everything a signature shows is
  drawn from the hero's act, his clock and the link in `run`, so a snapshot is enough to draw it.
- `run.linkMask` and `run.linkT` say who is in the current link and how long ago the last one joined.

The sim takes four input states and steps forward 1/60 s. Same seed and inputs, same result on one machine. Clients do
not need identical floats: the host's snapshot always wins.

## Scenes

- A scene is a room with a script: `src/sim/scenes/`. Each file builds its room, steps its own rules and says when it is done. Everything
  it remembers lives in `run` (`part`, `partT`, `a` to `d`), so a snapshot can restore any moment of it.
- `outro.ts` ends every scene the same way: quiet, pose, one line, a fart, and out through the door. `CHAPTERS` in `scenes/rooms.ts` says where a results
  screen comes. `src/game/tally.ts` counts for it from the events and never changes the game. Best waves are in `src/game/waves.ts`.
- Things people can hit (levers, vents, pots, strings) are foes with a kind of `FOE.lever` or higher, so every attack works on them.
  Things people stand on, ride or get hurt by are zones. Both are plain numbers like everything else.
- `spawnIn` is the only way a scene makes an enemy. It keeps the limit in view and needs a place to come from.
- `floorAt` gives the height of the ground, so a street can be a hill.
- New things are drawn as flat shapes in `src/render/blocks/` until Gate 2.7.
- `?scenes` opens any scene. `ui/rating.ts` asks how fun it was and keeps the answers on the device.
- `src/bot/pilot.ts` walks a robot through a scene from the hints the scene gives. It proves a scene can be finished, nothing more.

## Drawing

- Render the world at 480 by 270 into a texture, then scale by whole numbers with nearest filtering. Extra width on tall
  phones shows more scenery, never more enemies. Letterbox rather than stretch.
- UI draws at device resolution on the same pixel grid.
- One full screen effect at a time. `render/signs.ts` picks it: The Big One first, then your own signature, then the latest.
- `?crowd` opens a room with four heroes, 12 enemies and a boss. `?wide` draws the world one whole step smaller, so more fits.
- One shared WebGL2 path. Quality tiers: low, medium, high. Start at medium and adjust from measured frame time.

## Phones

- The first tap asks for full screen, then a sideways lock, and starts sound. All three may be refused, and the game goes on.
- `src/input/glass.ts` knows how the game lies on the page. If a phone is upright, `#app` is turned a quarter turn and every touch
  goes through `onGlass`. Never read `clientX`, `100vh` or a media query for size: `fitPage` sets the size from the part of the page
  that can be seen, and the classes `short`, `tiny`, `big` and `upright`.
- The Special sits above Smash and Shoot. The bottom row keeps its four buttons.
- Every menu must fit 640 by 290 with nothing cut off, no scrolling and touch targets of at least 44 pixels.
- `public/manifest.webmanifest` and the icons from `tools/ui/icons.py` make it a home screen game.

## Online play

The brief is `prompts/gate-3-online.md`. Playing alone connects to nothing and loads none of this.

**Who decides.** The host runs the sim, everybody else sends inputs. The host's picture always wins. Two browsers never have to calculate the same.

**Files.** `src/net/`: `peer.ts` (PeerJS, both channels), `hostRoom.ts` and `guestRoom.ts` (who sits where, what is played), `host.ts` and `guest.ts`
(the game itself), `delta.ts`, `frame.ts` and `shape.ts` (snapshots), `talk.ts` (every message of the sure channel, checked), `checkup.ts` (Test my
connection), `weather.ts` and `fakeNet.ts` (bad networks). `src/game/evening.ts` ties them to the screens. It loads with the first tap on Play Together.

**Rooms.** Four letters from `ROOM_ALPHABET`, a link with the code behind a `#`, and a QR code. The code stays for the evening. Each code has three
doors, peer ids `lastbowl-v1-CODE`, `-2` and `-3`: a new host opens the next one, and everybody rings at all three at once.

**Two channels.**

- One that may lose things: inputs 60 times a second, each with the last eight repeated, snapshots 20 times a second, and events, numbered and
  repeated until the other side has them. A data channel without order and without second tries, next to the one PeerJS makes.
- One that may not: the lobby, level changes, results. The host sends the whole state of the evening again whenever something changes.

**Snapshots** fit into one packet: 1,080 bytes at most. Heroes are in 1/128 of a pixel, the rest in 1/8. Both sides work out where everything should
be by now, and only what is different is sent. What does not fit waits for the next one. Gas and fog grow on each device by themselves.

**What a guest sees.** He runs the same game a little ahead of the host, by about one way through the network, so his buttons arrive in time. With
every snapshot he goes back to what the host said and plays his own buttons again up to now. A step costs 20 to 90 microseconds, so this is cheap.
Everything that can hit him is shown in the time in which his buttons count. That is why gold rings and warnings are right without any special rule.
Friends are shown about 100 ms late and smooth. Corrections of his own hero spread over 100 ms. Damage, deaths and pickups come from the host. A hit
he lands plays its sound and spark at once.

**Fair warnings.** A warning that somebody else set off arrives late. So with friends far away every boss warning takes 20 steps longer
(`src/sim/fair.ts`), and nobody gets less of it than somebody who plays alone. `APART` in `run.robots` says that friends are on other devices.

**Coming and going.** A robot takes over after 2.5 seconds, and the hero goes back to whoever returns. The host hiding the page pauses everybody
for six seconds (half a minute in the booth, where he may be sending the code). After that, or after four silent seconds, he counts as gone. Everybody
rings at his doors once more, in case only his own line broke. Then the first in `heirs()` opens the next door and plays on from his own copy of the
game, which is the last frame he got. If he does not, the next one does after nine seconds. Without internet he plays on with robots and keeps looking.
A host who comes back finds the new table and gets his hero back. `node tools/dies.mjs` tries all of it in real browsers. A different version says so and refreshes with one tap.

**Who is who.** A device is a few random letters in `sessionStorage`. Friends only see a scrambled form, so nobody can take a seat that is not his.
No names, nothing stored about anybody.

**Cameras.** One for each device. `World.mine` says whose picture this is. The leash is only for two people on one screen, at most two pairs.

**Connecting.** Direct first, with `iceServers` of our own choice, never the library's public relay. A relay is optional: `relay/` holds a small
Worker that the owner can switch on. The game reads one public address from `src/net/config.ts` and works without it.

**Proof.** `?net=150,40,5` makes this device's network that bad and shows how it is doing. `tests/net/` uses a fake network. With real browsers and a
meeting server of their own, each needs `npm run dev`: `tools/duo.mjs`, `tools/chapter.mjs` (lobby to results with four), `tools/moon.mjs` (siege to
last fart with four), `tools/leave.mjs` (everything that can go wrong), `tools/feel.mjs` (frames and corrections). `tools/party.mjs all 300` has four
simulated players in every place, `tools/quiet.mjs` proves that playing alone asks nobody for anything.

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
