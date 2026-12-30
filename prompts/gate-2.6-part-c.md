# Gate 2.6, Part C: the getaway, the Champ and the Blue Moon

The owner played Part B and approves it, with the notes below. This file replaces Part C of `gate-2.6-finish.md` and wins over anything older. Rules from Parts A and B stay: health bars, lives, red for
danger, gold for "hit it now", two seconds to understand, small enemies stay weak and dangerous in groups.

**The owner's answers:** Part B is approved. Merge after Part C, and only after his yes. The fire escape stays as it is on Spicy, with a gentler Mild. A full crew gets a harder game.

**A lesson from this gate.** On the truck, nobody the scooters throw ever lands on the deck when you play alone. A simulation of the whole ride with one hero: 24 thrown, 0 aboard. They reach x 240 at most and
the deck starts at 262. Every robot still "finished the scene", so every check was green. From now on, test that the thing the scene is about **really happens**, not only that the scene can end.

---

## C0. Fix these first

- **COACH's jump. Three presses, three jumps:** Jump, Jump again for a normal double jump, Jump again for the gas jump. **Floating is a long press on any of them.** If Jump is still held as he reaches the
  top of a jump, the cards slide in under him and stay. He can let go and keep floating with both thumbs free. Holding Jump while he falls brings the cards at once. A tap while he floats uses the next jump he has
  left, and another long press floats again. Smash or double Down dives. Landing or an empty tank ends it. A quick tap never floats by accident. He keeps all of this with no gas except the gas jump itself.
  Update Meet the Crew, How to Play and the hints. Test each path, and play it with keys and with touches.
- **COACH's third card is cut in half** on the main screen, in the gallery, on the results and in the game. The drawing itself is cut: `idle()` in `coach_moves.py` copies
  only the first 62 columns of the standing pose (`src[:, :62]`), and the fan of cards is wider than that. Copy the whole pose, show all three cards with their outline, and add a check that fails when any drawing
  is cut off or touches the edge of its canvas. Run it on every hero and enemy.
- **Broken floors must look open.** After a floor breaks: a real hole with splintered ends on both sides, the railing gone, moonlight falling through, dust, a bright arrow up, and fish cakes leading through it.
  The part that is still solid looks clearly different. Anybody should see the way from the far side of the screen.

## C1. One story from the first sniff to the last bite

He said the ending makes little sense: we set out to save the last bowl, a creepy thing chased us up the building, and then we fight a cheese. **There is one villain, the Stink with the face, and one prize, the last bowl. Both
are on screen all the way.**

| Scene | What we see of the Stink and the bowl |
| --- | --- |
| Booth and kitchen | It takes the bowl, which glows warm gold, and drags it out through the kitchen |
| Fire escape | It climbs after us, with the bowl shining inside it. On the roof it sweeps past us and away |
| Rooftops | It is ahead of us, over the rooftops. The bells hurt its ears, so it drops onto the noodle truck |
| Truck | It drives. The bowl slides around on the dashboard. We almost have it when the bridge comes |
| Machines | It hides behind three machines that pump out its smoke, and behind the Champ |
| Stoop | A quiet minute. The ember is almost out. One of us says why it matters |
| The Big Cheese | It is cornered in the old street, small and tired. Then it finds an old wheel of cheese behind a shop, and pours itself in |

So the Old Cheese **is** the Stink, with its eyes, its teeth and its voice, and the bowl glowing in its belly. Each phase it grows into something worse, and we see it happen.

**The payoff:** the bowl is saved. One spoon of hundred year old broth is left in it. The cook pours it back in the pot. The ember catches, the window glows, the pot is warm again. Four friends share one bowl. Then the tease: the
broth, the katsu, the egg and the chili paste are still out there, and a light turns in the lighthouse of the old fort. **TO BE CONTINUED.** Update STORY.md. Never hint at the ending written there.

## C2. How scenes and phases connect

Every change follows the same five beats, and never a cut: **the last hit lands, everything stops for a moment, something visibly changes, the camera travels, the next thing arrives.** Heroes stay on screen and players keep
moving wherever possible. Four to six seconds, a tap skips it after the first time. The music changes on the beat. No enemy, floor or backdrop ever just appears or vanishes.

## C3. The truck, the best ride in the game

A centerpiece. Two and a half minutes, always moving, dodging and fighting at once. Night city, tunnel, then a bridge over the water with the lighthouse far away, so the place changes under you.

- **They get aboard, always.** Socks fly in from a catapult car, climb the sides, drop from bridges. At least nine in ten land where somebody has to deal with them, alone and with four. Little Dusters keep
  pace overhead, Raccoons lob from a bus roof, Stink Bugs shoot from a car alongside, Lid Rats push from the front, Bean Cans roll down the deck.
- **They come in groups while you jump and duck.** By the last minute you never do only one thing at a time.
- **A convoy, not one truck.** The noodle truck, a flatbed of crates, a bus. They pull close and drift apart, and the crew jumps between them. The one you stand on breaks, burns or turns off, so you have to go. Falling costs a life.
- **Danger you can read.** Every obstacle is announced 1.5 seconds ahead with a big **JUMP** or **DUCK** arrow at the right edge, at the height it will come, plus a horn.
- **Obstacles look like they weigh a ton:** concrete, brick arches, iron girders, dark outlines, hazard paint, sparks and dust. They flatten enemies too.
- **Aim Help for the whole game.** Shots bend toward the nearest target in a wide cone ahead, up or down, with a small mark on it. JARL's bricks and INK's blasts need it most. On or off in Settings.
- **Real art.** The truck is a character: a glowing noodle sign, steam, swinging lanterns, bouncing springs. The road has depth, speed and lights going by.
- SPIDER's motorbike stays. The boss is **The Road Hog**, a boar on a chopper who rams, jousts with a plunger, and throws what he runs over.

## C4. The three machines, then the Champ

The machines are easier to spot now, but what guards them is too simple.

- Each machine asks something different, and looks it. **The Pump** sits behind Lid Rats and a Stink Bug nest. **The Lung** breathes in and out, and its breath throws Bean Cans at you. **The Runner** flees through the floors and drops
  Fruit Fly Clouds behind it.
- Mixed groups from above, below and both sides, never single socks. Add Porta Potty, whose door opens before it fires, and Wet Dog, who joins you if you crouch beside him.
- As each one dies, the smoke thins, the street behind it lights up, and the others get angrier.

**The boss is required.** When the third one breaks, the scene must not end. The lights go out, the floor shakes, a locker room door opens. **The Champ**, a wrestler the size of a garage who has never once showered after a match. Proud,
funny, very good at his job.

- **A close fight.** Shots slide off the sweat and do little. Smashes, grabs, tackles and dives fill a stagger bar. When he staggers, everybody piles on.
- He charges, claps a shockwave, leaps off the ropes, and tries to hug you. At half health he tears down the ropes and gets faster.
- **Then he turns around, winks, and lifts one leg.** One second to get out of the way of a wall of gas that fills half the room. Fart back at the right moment and the clouds meet: he is blown over his own ropes.
- He ends as a friend: he shakes hands, takes a shower at last, and comes back in the finale.

## C5. The Big Cheese, one creature in five shapes

1. **It becomes.** The Stink pours into the old wheel. Eyes open, teeth push through, the bowl glows in its belly. First fight on flat ground between two walls, quick and tricky. Red when it is dangerous, gold and panting when it is open.
2. **It splits.** It hits the wall, a crack runs through its grin, it looks down, and two halves blame each other. Short turns when you are alone.
3. **It melts.** Both halves chase the crew and crash into the giant street pot. Silence. One bubble. The ground gets warm, and the fondue rises.
4. **It is over.** The pot sinks. Quiet. Somebody cheers. A gold glow shows in the pot, one of the crew reaches for the bowl, and then everything on the street starts to float. The moon goes out.
5. **Blue Moon.** The real ending.

## C6. Blue Moon

The best three minutes in the game, with everything the player has learned at once. A **giant, moldy, floating moon of cheese** with the Stink's face hangs over the old street, the bowl glowing deep inside.

1. **It owns the sky.** It throws spinning wheels that bounce along the street, drops onto the roofs and leaves craters. Enemies climb out of its holes in groups that ask two questions. Roofs, lamp posts and the van are the way up.
   Ring a dinner bell and the noise shakes it lower.
2. **It comes down.** It bounces like a wrecking ball, jumps over the crew, throws graters in arcs, and sends rings of cheese to jump over. Friends arrive one by one, to a cheer: the cook on the noodle truck, the Champ, the Wet
   Dog. Each helps once, in a big way.
3. **It breathes in.** The street comes apart. Van, roofs, bells and truck float up toward its mouth, and the crew climbs the pieces while the Stink rises below, as on the fire escape. At the top is its rind, cracked and glowing. Every Special
   fills. **One last fart, all four together,** and alone, faint versions of the crew stand beside you.

It bursts into a rain of fondue and a clear sky, and the bowl falls, slowly, into eight hands. Then the payoff from C1, then the results. Checkpoint at every step. Three minutes of clever play, not a long health bar.

## C7. The rooftops

**Ring the four dinner bells.** Huge, golden, counted on screen, on a high road and a low road, and alone you never cover the same ground twice. When all four ring, a billboard falls and becomes the bridge. Then **Big Coo**, a
pigeon the size of a car who is furious about the noise.

## C8. Clear the Air

A short bonus room with no attacks, only farts. Crates to pop, tanks of fresh air to burst, boost to boost without landing for a bigger chain. Forty five seconds and a medal. Build this last.

## C9. A full crew

Robot crews of four lose almost no lives. For three and four players: bigger groups from more sides at once, bosses with an extra attack, and moments that need two places at the same time. Never more health.

## Done when

- `npm run check` and the build pass, and CI is green on PR #5
- Tests that the point of each scene really happens: at least 90 percent of truck boarders land aboard, alone and with four. The Champ always comes after the third machine. The bowl is on screen or in the villain in every scene.
  Every phase of the ending is reached. No drawing touches the edge of its canvas. Each of COACH's jump paths works
- Robots alone lose six to eleven lives over the whole stage on Spicy with every hero, a crew of four at least six, and the stage runs twelve to sixteen minutes
- Real key press play from the main screen to TO BE CONTINUED with each hero. Say what killed you and what was dull
- A strip of ten frames for **every** transition and every transformation, looked at one by one, with nothing popping in or out
- A second model that has not seen the project looks at one picture per scene and tells the story back. It has to get: who the villain is, what was stolen, what each scene wants from the player. Fix what it gets wrong. Show its answers
- One reviewer run, blockers and majors fixed

Then `DECISION NEEDED`: play steps, an honest rating of each scene, what still feels dull, and a clear answer to one question: is this ready to merge as 0.4.0? Do not merge.
