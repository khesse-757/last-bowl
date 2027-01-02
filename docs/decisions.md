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
- 2026-12-29, Gate 2: JARL and COACH crouch, with low hits and shots of their own. Down on a platform still drops through,
  after a short press. JARL's wall now comes from crouching for half a second. Any hero who crouches in the camp sits down.
- 2026-12-29, Gate 2: every hero gets an emote, and the whole crew emoting together gets a table of ramen. Cosmetic only.
- 2026-12-29: SPIDER and INK get their crouch and emotes in Gate 3. SPIDER juggles a ball and fixes his cuffs, INK does a two
  step.
- 2026-12-29: crouch, emote, wall and camp get cards in Meet the Crew and lines in the Back Room checklist.
- 2026-12-29, Gate 2: the feel pass. The full brief is `prompts/gate-2-feel.md`. In short:
  - Smash and Shoot are separate buttons. The game never picks for the player.
  - Two keyboard layouts, arrows with A S D first. F or semicolon is kept for the Special in the next gate.
  - The third button is called Support. It used to be called Big, and Special before that.
  - Role ratings for all four heroes, see CREW.md.
  - The hammer rules up close, cards rule from afar, bricks are a third of what they were. JARL's health is not a
    balance knob.
  - JARL is mighty and unstoppable. No text calls him slow, heavy or huge.
  - Walls crack, camps show a ring and plus signs, moves have names, and Meet the Crew shows them all.
  - Waves 1 to 4 a little harder.
- 2026-12-29: Gate 2 is approved. PR #2 may merge when CI is green, with `VERSION` 0.2.0.
- 2026-12-29: socks may leap over JARL's wall.
- 2026-12-29: the Big One stays on held Support until the Special meter replaces it in Gate 2.5.
- 2026-12-29: the new roadmap is 2.5 The full crew, 2.6 A reason to fight, 3 Online, 4 Spring, 4.5 Arcade, then 5 and 6. SPIDER and
  INK move from Gate 3 to Gate 2.5, with their crouch and emotes. The three new briefs win over anything older. The table is
  in `docs/progress.md`.
- 2026-12-29: the thirteen open questions about the new briefs are settled and written into the briefs. Robot friends count for links
  and The Big One, and without any friend there is no Big One. INK's signature sprint has his plain arm back and his tattooed
  arm leading and glowing.
- 2026-12-29: the game opens with Tap to Start. That tap fills the screen, locks it sideways and starts sound. An upright phone
  gets the whole game drawn sideways, never a message to turn it. Every menu fits a short screen without scrolling.
- 2026-12-29: Meet the Crew shows whole cards only, a page at a time. No scrolling.
- 2026-12-29, Gate 2.5: approved, merged as 0.3.0. Today's camera stays for three and four players.
- 2026-12-29, Gate 2.5: uneven pairs (JARL with COACH too easy, SPIDER with INK too hard) are fixed in Gate 2.6, with its new enemies.

- 2026-12-29, Gate 2.6: the new brief replaces the old Gate 2.6 completely. The game is a journey made of short scenes. The street of waves
  stays only as Late Night, later.
- 2026-12-29, Gate 2.6: rough first, fun first. Flat shapes for anything new, no new backgrounds, polish or shaders. The owner rates every
  scene from 1 to 5. Scenes with 4 or 5 get real art in Gate 2.7, the rest are changed or thrown away.
- 2026-12-29, Gate 2.6: COACH flies instead of standing on a card. JARL gets a real shotgun and becomes a thunder god. SPIDER has one ball.
  INK's taps get weaker.
- 2026-12-29, Gate 2.6: ramen bowls are shared lives, and swirls make new ones.
- 2026-12-29: the roadmap is 2.6 The journey, 2.7 Last Call, 3 Online, 4 Spring and then 5, 4.5 Arcade, 6 Release.

- 2026-12-30, Gate 2.6 second pass: the brief is `prompts/gate-2.6-refine.md` and wins over anything older. Part A first, then stop so
  the owner can play. In short:
  - The first rough was too easy and too safe, and every fight was the same two enemies. Danger comes from combinations, never from thicker enemies.
  - Liked and kept: the ramen table, the sock, throwing things at the plates, the fire escape, splitting up, dodging on the truck, the fondue, the
    old street, the training room.
  - Health bars stay, with the same health per hero. No single hit takes a healthy hero down, and none takes more than half of COACH.
  - Support moves no longer make anybody untouchable. A shield stops one hit. Food is rare.
  - Bowls are lives: three, plus one for each friend. At zero there is a real game over, with Try again from the last checkpoint.
  - Only a fall and the rising Stink cost a bowl at once.
  - Forty swirls fill a bowl you can watch, in five steps.
  - Red glow means do not touch. Gold stars and a panting tongue mean hit me now. Everywhere.
  - Spice level: Mild, Spicy, Ring of Fire. Spicy is the default.
  - The rating card belongs only to `?scenes`. In the real game scenes flow into each other.
  - Six new enemies with real art, JARL's Sky Hammer, and exactly one ball for SPIDER at every moment.
  - Nothing important is a flat rectangle any more.
- 2026-12-30, Gate 2.6 last pass: the brief is `prompts/gate-2.6-finish.md` and wins over anything older. Part B makes the game easy to
  understand, then the owner plays. Part C is the rest of the stage and the big ending. In short:
  - The test for everything: somebody who has never seen the game gets it in two seconds, without reading a sentence. Change the drawing
    before adding words.
  - Lives are one big ramen bowl and a number. The white and pink slices are called fish cakes everywhere, forty make a life.
  - Every pickup says what it gave you in one or two big words. One drawing, one meaning.
  - New screens: How to Play, and Meet the Stink with a page for every enemy and boss.
  - The Back Room sends the enemies you picked for as long as you like, from both sides, one to three at a time.
  - COACH floats without holding Jump. Flames on a body mean only one thing: that body is burning.
  - Helicopters drop old sneakers and garbage bags, not trees.
  - Things to break are one family of drawings, things to press are another. One line at the top says the job.
  - The Dishwasher leaves nobody safe in one place for more than three seconds.
  - The last bowl is always shared. That is the rule of this world. The pot has simmered for a hundred years and must never go cold.
  - Every scene ends on purpose. Three chapters: Dinner Time, The Getaway, The Big Cheese. Each ends with a results screen.
  - Sock Storm is a bonus round after a chapter. Late Night keeps best waves overall, for each hero alone and for crews of two, three and four.

- 2026-12-30, Gate 2.6 last pass: he played Part B and approves it. Part C is `prompts/gate-2.6-part-c.md` and wins over anything older. In short:
  - The merge comes after Part C, and only after his yes. The fire escape stays as it is on Spicy, with a gentler Mild.
  - A full crew gets a harder game: bigger groups from more sides, bosses with an extra attack, moments that need two places at once. Never more health.
  - COACH's jump is three presses for three jumps, and floating is a long press on any of them.
  - There is one villain, the Stink with the face, and one prize, the last bowl. Both are on screen all the way. The Old Cheese is the Stink, poured into an old wheel of cheese.
  - The bowl is saved at the end, with one spoon of the old broth in it. Then a tease of the four toppings and TO BE CONTINUED. Never hint at the ending in STORY.md.
  - No cuts. A last hit, a stop, something visibly changes, the camera travels, the next thing arrives.
  - The truck and Blue Moon are the two centerpieces.
  - Aim Help for the whole game, on or off in Settings.
  - Tests prove that the thing a scene is about really happens, not only that the scene can end.
- 2026-12-30, Gate 2.7: the brief is `prompts/gate-2.7.md` and wins over anything older. All rules of 2.6 stay. In short:
  - The old Blue Moon fight is thrown away. The drawing style, the five shapes that lead to it and the climb stay. It becomes the final boss of the first chapter:
    five to six minutes, four parts, and the boss is the place. You win by turning its own weapons around.
  - Why the bowl was stolen: the Stink is years of noodle night farts, it listened at the window, and it only wanted to be invited. Shown, not told.
  - The line is "Noodle Boyz for life.", used as it is. On the stoop COACH says it, and it comes back at the table.
  - Big Coo, the Road Hog and the Champ are regulars of the Dandelion. The Stink told each of them that the boyz ate the last bowl. They come back in the finale.
  - The chapter ends with a fifth chair for the little Stink. The secret at the very end of the story now belongs to a bigger, older one in the fort. Never hint at it.
  - SPIDER and INK ride motorbikes in the truck scene, called by a gold horn. Whoever is missing comes as a guest.
  - Nothing important is ever hidden behind the lives, the health bars or a line of text.
  - Meet the Stink gets its six missing pages. A boss page opens after you have met him.
  - The three small things left open from the 2.6 review are fixed with the first fixes: Settings scrolls on phones, the six missing pages, and the attack buttons in Clear the Air.
- 2026-12-31, Gate 2.7: approved by the owner, PR 6 merges as 0.5.0. The length of Blue Moon is fine as long as it stays under eight minutes. A crew
  of four stays as hard as it is for now.
- 2026-12-31, for the next brief, Gate 2.8: a second SPIDER or INK gets a ride too, and SPIDER's new move fixes his fight against the Champ.

- 2026-12-31, Gate 2.8: the brief is `prompts/gate-2.8.md` and wins over anything older. This is the polish gate. In short:
  - The shop is called **Tanpopo**. This replaces the Dandelion everywhere. The flower stays, the lettering is our own.
  - Changed again by the owner on 2026-12-31, and this is the last word: the shop is just **Dandelion**, on every sign. Tanpopo is gone from the game.
  - In the final scene the bowl never covers the boyz' faces. The picture of everybody is a polaroid with **Noodle Boyz** written on the bottom.
  - The Stink wants the secret recipe: if it smelled like that broth, somebody would let it in. The regulars took jobs from its flyers
    and were each promised something. This replaces the lie that the boyz ate the last bowl.
  - The three machines are its kitchen, where it tries to cook the broth.
  - The recipe has three lines: never let it go cold, share the last bowl, open a window. A picture of everybody goes into the empty frame,
    and then onto the main screen.
  - COACH's dive gets weaker with every repeat until he lands. Nobody may do more than one and a half times his normal damage by repeating one thing.
  - INK's full charge gets a sound worth waiting for. SPIDER gets the Punt. A second SPIDER or INK gets a bike too.
  - The eyes are the heart of the Blue Moon fight. Every hero has his own way to send a beam back. The first slam gives three and a half seconds.
  - Mold is mold: no body, no health, only gas clears it.
  - Blue Moon never cuts, and no hero is ever put somewhere else in one step.
  - The last stand is earned: the free Special at the last string is gone. Alone, yours opens the door for the other three.
  - Kept: the motorcycles, the wreckage, the craters, the flight with the bird, the shower, the photos, the regulars crashing in.
  - No new systems that are not in the brief.

## Defaults the owner can still change

- Handles: JARL, SPIDER, INK, COACH
- The soccer bag twist
- Boss concepts in STAGES.md
- No relay server for online play

## Claude decided

- 2026-12-29: turning the phone no longer pauses, because the picture stays the right way up. Losing full screen in the middle of
  play does pause, so Resume can bring it back.
- 2026-12-29: only touch devices go full screen or get turned. A tall window on a computer stays as it is, and any key starts.
- 2026-12-29: the first screen shows a team poster on an upright phone, because the street is too wide for it.
- 2026-12-29, Gate 2: Jump and Support pressed in the middle of a swing wait for the hit to land. They used to get lost.
- 2026-12-29, Gate 2: too much cologne has to push through a wall. Socks may still leap over it, that is what they do.
- 2026-12-29, Gate 2: enemies arrive faster and socks hop faster. More enemies alone never touched COACH.
- 2026-12-29, Gate 2: Try it in the middle of a run asks once before it ends the run.
- 2026-12-29, Gate 2: the up key keeps the job it started with. A jump stays a jump, an aim stays an aim, until you let go.
  To aim up in the air, hold Shoot first.
- 2026-12-29, Gate 2: socks that hop into a wall chip it, and a half cheese cracks it. Before, only the whole cheese and
  perfume hurt walls, so cracks would hardly ever have shown.
- 2026-12-29, Gate 2: JARL shrugs off hits of up to 16 damage in the middle of a swing: socks and perfume, but not cheese.
  His third swing cannot be interrupted at all, as before.
- 2026-12-29, Gate 2: smashing in the air has its own drawing and reaches below the hero.
- 2026-12-29, Gate 2: the Big One stays on Support, held with a full meter, until the Special gets its own rules.
- 2026-12-29, Gate 2: pictures that fail to load are tried four more times. One lost request used to stop the game.
- 2026-12-29, Gate 2: perfume hangs at head height with a gap under it, so ducking is fair and easy to see.
- 2026-12-29, Gate 2: the ramen table needs room for every seat, so a full crew cannot sit on a small platform.
- 2026-12-29, Gate 2: robots duck, lay walls and join emotes. Balance was measured again after that.
- 2026-12-29, Gate 2: the cheese only attacks from close by and trundles into view first. Anything warning off screen gets
  a sign at the edge. See `sight` in the tuning file.
- 2026-12-29, Gate 2: heroes cannot fly above the picture. See `ceiling`.
- 2026-12-29, Gate 2: friends who are down get up when the topping bowls appear, so everyone picks.
- 2026-12-29, Gate 2: one attack button. Melee when a foe is close, shots when not. Fewer buttons for thumbs. Ranges are `closeRange` in the tuning file.
- 2026-12-29, Gate 2: gas trickles in slowly, four times faster in practice rooms. The design only fills it from hits and food. An empty meter in a practice room is no fun. Set `gas.trickle` to 0 to undo.
- 2026-12-29, Gate 2: a full shotgun blast pays about as much gas as one card. Paying per brick filled JARL's meter in seconds. See `gas.perBrick`.
- 2026-12-29, Gate 2: Special can be held from before the meter is full. Otherwise a press in the middle of a swing was lost and holding did nothing. In `specials.ts`.
- 2026-12-29, Gate 2: cologne always leaves a gap between sprays. The wall used to outlast the wait, and COACH's cards never got through. See `cologne.restMs`.
- 2026-12-29, Gate 2: toppings are picked by jumping into a floating bowl. No menu, and every player picks at once.
- 2026-12-29, Gate 2: hits hurt more and bosses last longer with friends. Friends can revive each other, so groups were too safe. See `hurtPerFriend` and `bossPerFriend`.
- 2026-12-29, Gate 2: the picture moves up on phones. Thumbs sit under the lane and never cover it. See `TOUCH_RAISE` in `app.ts`.
- 2026-12-29, Gate 2: the camera belongs to your own hero. It leans toward the crew, but you never leave your own screen. Friends off screen show at the edge.
- 2026-12-29, Gate 2: a robot friend can take the second seat. It is the playtest robot. Remove the choice in `menus.ts` to undo.
- 2026-12-29, Gate 2: no music yet. Gate 4 has the budget for loops. Sound effects are all made in code.
- 2026-12-29, Gate 2: the `?look` viewer is gone. The real game shows the same things now. It is in git history.
- 2026-12-29, Gate 2: a landing press never spends gas. A jump pressed just before landing jumps again instead of boosting.
- 2026-12-29, Gate 2.5: one free move and one gas boost per time in the air. SPIDER also gets up to three wall kicks, because a wall
  is a place you have to go to. See `air` in `tuning.ts`.
- 2026-12-29, Gate 2.5: INK's dash starts with Jump only. The stick or the up key steers it, so pointing up never dashes by accident.
- 2026-12-29, Gate 2.5: COACH's own card does not give him his air moves back, or he could climb forever. A friend's card does.
- 2026-12-29, Gate 2.5: SPIDER's car is drawn in code like everyone else. It is 120 pixels long, too small for Blender to help.
- 2026-12-29, Gate 2.5: nobody drives the car. It keeps every seat free for friends.
- 2026-12-29, Gate 2.5: INK holds Shoot to charge and lets go to fire, so he does not fire again and again like the others.
- 2026-12-29, Gate 2.5: INK's kicks go round without end. Pressing in rhythm makes them hit up to 40 percent harder.
- 2026-12-29, Gate 2.5: SPIDER's ball would rather fly on than back, so one kick reaches a whole row.
- 2026-12-29, Gate 2.5: each signature hits everyone in its reach once, for a set amount. Every friend in the link adds a quarter.
- 2026-12-29, Gate 2.5: nothing can interrupt a signature. Started in the air, the hero drops to the ground first.
- 2026-12-29, Gate 2.5: The Big One goes off two and a half seconds after the last friend joined, once every show is over.
- 2026-12-29, Gate 2.5: the Special meter survives a restarted section, and practice rooms fill it four times as fast.
- 2026-12-29, Gate 2.5: today's camera stays for four players. One whole step wider leaves people too small on phones, and at
  640 by 290 it halves them. `?wide` still shows it.
- 2026-12-29, Gate 2.5: friends stand a few pixels further back and a shade darker. Their shots, gas and signatures are fainter.
- 2026-12-29, Gate 2.5: three enemies attack at once, plus one per friend. They arrive from the left and the right in turn.
- 2026-12-29, Gate 2.5: people who share a screen stay within 400 pixels of each other. Robots may wander off.
- 2026-12-29, Gate 2.5: a lost gamepad pauses the game when two or more people are playing, and the pause screen says whose it was.
  Gamepads are dealt out once per run. A new one goes to whoever lost theirs, or else to the first person.
- 2026-12-29, Gate 2.5: a Special pressed below 100 is forgotten. It used to wait for the meter during a long combo.
- 2026-12-29, Gate 2.5: the car always drives on solid ground, and drops its riders before it leaves a friend on the same screen.
- 2026-12-29, Gate 2.5: only the people at this screen can pull the camera down by jumping. A robot in the air used to do it too.
- 2026-12-29, Gate 2.5: JARL's health is back at 155 after I had wrongly tuned it down to 130. Enemies hit 19 percent harder and the
  others have more health instead, so fights play the same. A test holds the 155.
- 2026-12-29, Gate 2.5: balance is done with enemy damage, the other three's health and signature damage. COACH keeps the best damage from afar, a test holds that.
- 2026-12-29, Gate 2.5: on very short screens the lane sits 20 pixels higher, so the Special button is not on top of a fight.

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
- 2026-12-29: a second jump press held in the air starts COACH's flight. Shoot keeps him up too, so one thumb can do both.
- 2026-12-29: "goes through two enemies" means a shot hurts two and stops. True for INK's full charge and COACH's cards.
- 2026-12-29: friends' hits are a small spark, and their shots, clouds and signs are faint. You always see yourself.
- 2026-12-29: `tools/shares.mjs` measures damage shares, with the fights spread over several processes. Same seeds, same numbers.
- 2026-12-29, Gate 2.6: the screen shows your own hero first. Friends further away leave their number at the edge, as in the old street.
- 2026-12-29, Gate 2.6: on the fire escape a fallen friend costs a bowl after three seconds, not ten. Nobody can climb back down into the Stink.
- 2026-12-29, Gate 2.6: the Old Cheese has his own armor. Hits on the hill count less until he cracks on the wall, and in the pot the strings
  do the work. Only a Special or a link finishes him, and one that misses fills up again.
- 2026-12-29, Gate 2.6: the half and half fight needs two cracks alone, three as a pair and four with more. Alone the first half stays
  hurt for 12 seconds, with friends for 5 and a half.
- 2026-12-29, Gate 2.6: more friends mean more socks in total and tougher vents, but never more than eight enemies at once.
- 2026-12-29, Gate 2.6: with three or four players a trapdoor opens at the far end of the truck, so the crew has two places to be.
- 2026-12-29, Gate 2.6: the truck, the block, the stoop and the cheese all stand in front of the old street picture. The brief wants no new
  backgrounds yet. Gate 2.7 has to give each its own.
- 2026-12-29, Gate 2.6: a robot friend counts as half a person when the health of vents and the cheese is worked out. Robots may cut cheese strings.
- 2026-12-29, Gate 2.6: with no bowls left and only robots standing, the scene starts again instead of leaving you on the ground.
- 2026-12-29, Gate 2.6: a bowl on the fire escape puts you on the first landing well above the Stink.
- 2026-12-30, Gate 2.6 second pass: no single hit takes more than 50 health points, whatever multiplies it. A test holds that for every number in the tuning.
- 2026-12-30, Gate 2.6 second pass: robot friends never cost a bowl. Nobody should lose a life because a computer fell off a ladder.
- 2026-12-30, Gate 2.6 second pass: when the Stink catches somebody it burps and sinks back a little, so one mistake costs one bowl and not three.
- 2026-12-30, Gate 2.6 second pass: helping and riding along no longer protect you, but hits do not interrupt them either.
- 2026-12-30, Gate 2.6 second pass: spice changes how hard and how fast they are and how much food there is. It never changes their health.
- 2026-12-30, Gate 2.6 second pass: when SPIDER starts Kickstart while his ball is away, it is under his foot at once. Two balls would be worse than a small lie.
- 2026-12-30, Gate 2.6 second pass: a Lid Rat whose shove hits nobody stands wide open for a moment. That is a fifth way to beat him, and it teaches the gold stars.
- 2026-12-30, Gate 2.6 second pass: a Bean Can has no health. Any hit sends it flying with the fuse burning.
- 2026-12-30, Gate 2.6 second pass: shots pop eggs, bottles and bombs in the air. Only swings, the dive and the Sky Hammer send them back.
- 2026-12-30, Gate 2.6 second pass: Late Night runs on twelve titled waves and then loops meaner. Wave 3 is the Crop Duster, wave 9 the Dishwasher, 6 and 12 the Old Cheese. Toppings come after two waves out of three.
- 2026-12-30, Gate 2.6 second pass: the two small bosses are ordinary enemies with their own brains, so the street, the training room and the scenes share them.
- 2026-12-30, Gate 2.6 second pass: every door on the street rattles for half a second before somebody comes out.
- 2026-12-30, Gate 2.6 second pass: the fridge door you pushed against the plates is gone. Plates that can be hit back do the same job and are more fun.
- 2026-12-30, Gate 2.6 second pass: the flipped table is cover for you only. Their shots break on it, yours fly over it.
- 2026-12-30, Gate 2.6 second pass: only what is in Part A has new drawings. The truck, the block, the stoop and the last fight keep flat shapes until Part B rebuilds them.
- 2026-12-30, Gate 2.6 second pass: the Stink on the fire escape speeds up when you get far ahead, so it stays in the picture, and slows a little when it is right under you.
- 2026-12-30, Gate 2.6 second pass: brick floors are solid. Ducking on the roof no longer drops you through it.
- 2026-12-30, Gate 2.6 second pass: your own swing or dive cannot carry you off the roof. Walking off, or being knocked off, still can.
- 2026-12-30, Gate 2.6 second pass: fruit flies only bite during their dart. Drifting into them is free, because nothing may hurt without a warning.
- 2026-12-30, Gate 2.6 second pass, asked for by the owner: the punching bag stays in the Back Room, whoever you call in and after Clear.
- 2026-12-30, Gate 2.6 second pass: on the street every enemy drops a swirl worth two, so bowls can fill in Late Night too.
- 2026-12-30, Gate 2.6 second pass: two people at one screen can climb about three floors apart. Then the lower one gets the bubble, for free.
- 2026-12-30, Gate 2.6 second pass: Jump pulls COACH out of a dive, and on the fire escape a dive ends by itself after about two floors. Before, one Smash in the climb was a bowl.
- 2026-12-30, Gate 2.6 last pass: any button during the opening goes straight to the first fight, and losing scene 1 starts at the fight too. Nobody sits through dinner twice.
- 2026-12-30, Gate 2.6 last pass: the opening starts before every scene 1, also from the scene list.
- 2026-12-30, Gate 2.6 last pass: shelves in the Dishwasher's room glow and drop in turns, and forks go to whoever stays in one place. Shots do six percent while its door is shut.
- 2026-12-30, Gate 2.6 last pass: scenes run into each other through a door and a round black hole that closes and opens. While a scene ends the crew walks by itself, and any button skips ahead.
- 2026-12-30, Gate 2.6 last pass: the last hit runs at a third of the speed for a bit over a second. It is always the real last hit, not the moment the scene counts as done.
- 2026-12-30, Gate 2.6 last pass: damage in the results is health that was really taken. Pots, lanterns and the punching bag do not count, and a hit counts for no more than what was left.
- 2026-12-30, Gate 2.6 last pass: prizes in the results are matched by who stands out most. Nobody gets the same one twice, and none of them is an insult.
- 2026-12-30, Gate 2.6 last pass: Play again on a results screen starts the chapter over with fresh lives. Next keeps lives, fish cakes and toppings.
- 2026-12-30, Gate 2.6 last pass: Sock Storm carries lives and fish cakes over, so it is a real reward: a good one fills the lives. Nine is still the most.
- 2026-12-30, Gate 2.6 last pass: NEW BEST shows once in a run, at the first wave that beats the old record, and only when there was a record to beat.
- 2026-12-30, Gate 2.6 last pass: a crew record counts everybody on the street, robots too. One person with three robots plays for the record of four.
- 2026-12-30, Gate 2.6 last pass: How to Play is one page of twelve moving pictures made with the real game, so they can never show something that is not true.
- 2026-12-30, Gate 2.6 last pass: the main screen has two big buttons to play and a small row for everything to look at.
- 2026-12-30, Gate 2.6 last pass: results stay up for somebody who is still smashing. A press only counts after a short pause, and the ending can be skipped once the line and the fart are over.
- 2026-12-30, Gate 2.6 last pass: the job line says what the Dishwasher does at that moment, and a small gold arrow hops over everything the job line means.
- 2026-12-30, Gate 2.6 last pass: game over in Late Night shows your best and, if it is another one, the best ever on this device.
- 2026-12-30, Gate 2.6 last pass: a lost life on the fire escape puts a good stretch of air between you and the Stink.
- 2026-12-30, Part C: broken floors on the fire escape are real holes. You can fall back through the middle, and grab the splintered edge.
- 2026-12-30, Part C: the floors that are nailed shut have their own look, dark riveted steel, so the wooden boards stand out.
- 2026-12-30, Part C: on Mild the Stink rises at 0.7 of its speed, sinks back further after a catch, and its arm rests longer. Spicy is untouched.
- 2026-12-30, Part C: with no jumps left, holding Jump lifts COACH a little while he floats, up to the height of his jump.
- 2026-12-30, Part C: the art build stops when a drawing touches the edge of its canvas or ends in a bare straight line. Tiles, light and
  swing arcs are on a short list of exceptions in `tools/sprites/edges.py`.
- 2026-12-30, Part C: the commit hook runs types and tests at the same time. The same checks, less waiting.
- 2026-12-30, Part C: scenes are joined by a passage of 2.2 seconds. The old picture slides off, the next slides in, a piece of town lies between,
  and the crew runs in front of both. The world waits meanwhile, so robots, replays and tests do not know about it. The curtain is only for menus.
- 2026-12-30, Part C: the Stink is one drawing with the bowl in its belly. `src/sim/scenes/chase.ts` says where it is in every scene.
- 2026-12-30, Part C: Aim Help looks 40 degrees to each side of where you aim, 300 pixels far, 135 for JARL's bricks. It is off while crouching, because low shots are low on purpose. Robots always have it.
- 2026-12-30, Part C: the convoy is a bus, then a flatbed, then the noodle truck. The bus burns, the flatbed smokes, and each falls behind five and a half seconds after it starts to give up. City, tunnel and bridge go with them, joined by a brick gate that drives past.
- 2026-12-30, Part C: roofs of vehicles are solid from above and have edges to hang on to. A hit never carries anybody over an edge. The road costs a life.
- 2026-12-30, Part C: the Stink rides on the roof of the cab instead of behind the wheel, because the bowl in its belly has to be seen.
- 2026-12-30, Part C: the Road Hog rides beside the truck, so every hero can always hit him, and only his attacks hurt. Lance high: duck. Lance low: jump. If the lance finds nobody it gets stuck and he is open. Three of his own things thrown back open him too.
- 2026-12-30, Part C: enemies on scooters are out. A catapult car, a van, the sides and footbridges bring them now, and where they land is worked out before they are thrown.
- 2026-12-30, Part C: the block starts at its left end, not in the middle. The Lung used to pull at the crew before they had looked around.
- 2026-12-30, Part C: the Pump stands behind two Lid Rats with a Stink Bug one floor down, the Lung can only be hurt while it breathes in, the Runner gets tired when it is cornered. Every broken machine sends the next groups sooner.
- 2026-12-30, Part C: the Champ can lose at most a quarter of his health in one dizzy spell, and nothing can finish him before he has turned round and winked. The best joke of the scene is not skipped by a good player.
- 2026-12-30, Part C: shots do almost nothing to the Champ until he is dizzy. Smashes, tackles and dives fill the bar under his health. A hug that finds nobody, because everybody ducked, fills half of it.
- 2026-12-30, Part C: with three and four players he claps twice and claps again after a charge. The bar grows by a third for each extra player.
- 2026-12-30, Part C: the finale is one scene with fourteen steps in `src/sim/scenes/finale.ts`. Six are fights and checkpoints, the others are changes to look at. They can be tapped through once the ending has been seen.
- 2026-12-30, Part C: the finale has its own street, with the Dandelion on the left, dark, and a wall at each end. The street of Gate 1 stays for waves.
- 2026-12-30, Part C: Blue Moon does not move on before the cook, the Champ and the dog have all been there. A quick crew waits for its friends.
- 2026-12-30, Part C: on the climb the floor is gone and the Stink is what takes a life. Only a Special ends the last step, and everybody has a full one.
- 2026-12-30, Part C: the bar of the last boss sits at the bottom of the picture, because its face is at the top.
- 2026-12-30, Part C: after the last bowl come four drawn pictures (spoon, window, table, fort) in the same frame as the opening. One tap ends them.
- 2026-12-30, Part C: the rooftops have four bells in a row, high, low, high, low. Each one opens the way to the next. The two foot plates and the rolling door are gone.
- 2026-12-30, Part C: the billboard is a neon sign as tall as a house, seen from the side. It stands in the way, falls over and is the bridge.
- 2026-12-30, Part C: Big Coo wears a night cap. A bell rung close to her makes her dizzy, she is never beaten, only tired, and she falls asleep on the bell. Her bar is at the bottom too.
- 2026-12-30, Part C: with three or more, the fourth bell sits in a cage that somebody has to hold open from the high road. A robot friend holds it, so the person rings.
- 2026-12-30, Part C: a full crew gets bigger groups (two more for three people, three more for four, on top of before), up to twice as many attackers, and hits that hurt more. No enemy has more health.
- 2026-12-30, Part C: with three or four people a friend has five seconds to help you up before it costs a bowl, not ten. Alone and in pairs nothing changes.
- 2026-12-30, Part C: Spicy is a little hotter in the journey than on the old street. The old street keeps all its numbers.
- 2026-12-30, Part C: in the journey socks hurry at whoever shoots from far away and jump up at whoever floats. The Big Cheese and the moon drop a crumb on fliers. COACH was almost never touched before.
- 2026-12-30, Part C: hero health is not a balance knob for anybody, as the owner said. I had tried other numbers for SPIDER, INK and COACH and put them all back before anything was committed.
- 2026-12-30, Part C: the Champ always gets to tear down the ropes and to wink, even if his bar is full. Four people hit so fast that he never did, and then nothing could finish him.
- 2026-12-30, Part C: Clear the Air is on every results screen next to Sock Storm. Attack buttons do nothing in there. Every pop gives the next fart back, touching the ground ends the chain, and with friends the chain lives while anybody is in the air.
- 2026-12-30, Part C: bronze is a chain of 5, silver 10, gold 16. A robot manages gold on a good run, so a person can too.
- 2026-12-30, Part C: COACH's camp heals friends as before and COACH only a fifth of it. Alone it gave a third of the health back every time. SPIDER's chai comes every 9 seconds and heals 18.
- 2026-12-30, Part C: the booth and the kitchen end with raccoons and rats, because nothing in there could reach somebody who stays far away. The first two scenes are a little longer now.
- 2026-12-30, Part C: during the fight in the booth the Stink looks in through the ceiling every eight seconds, with the bowl glowing in its belly. Before, the bowl glowed behind a door that was often off screen.
- 2026-12-30, Part C: nobody gets up from dinner before the table goes over. The shared ramen used to end by itself after six seconds, so the table was gone before the bowl was taken.
- 2026-12-30, Part C: the big face leaves through the roof with the bowl in its mouth, and the Stink comes down through the same hole with the bowl in its belly.
- 2026-12-30, Part C: a count at the top only counts what is really done. Alone, the stoop has no count. The truck scene says DO NOT FALL OFF, because the first thing you stand on is a bus.
- 2026-12-30, Part C: Big Coo has a little less health and the Dishwasher hits a little softer. With real keys those two took more lives than most.
- 2026-12-30, Part C: only the three machines have a gold edge, and an arrow that has no room above a thing comes from its side. The stoop says three small jobs in a row: pick a topping, sit down, go on.
- 2026-12-30, Part C, after the review: a won boss fight stands everybody up and nobody can be hurt after it (`peace.ts`), so winning never ends in OUT OF RAMEN.
- 2026-12-30, Part C, after the review: the last Special hits the moon wherever you look. It fills the whole sky, so there is no wrong way to turn.
- 2026-12-30, Part C, after the review: the finale has no cuts. The pot drops in from the sky and floats away again, the bell comes down on its post, the roofs hold until the moon breaks them, and after the last fart everybody falls home next to the roof.
- 2026-12-30, Part C, after the review: only somebody who has seen the ending may skip its changes. Getting to the last scene is not enough.
- 2026-12-30, Part C: Meet the Stink still has eleven pages. The six new ones (Porta Potty, Wet Dog, Road Hog, Champ, Big Coo, Blue Moon) are for Gate 2.7, with the real Stink Report.
- 2026-12-30, Part C: crumbs fall a little more often on whoever floats over a cheese, and socks run a little faster at far shooters. With that all four heroes lose 7 to 10 lives on average with robots, over 16 runs each.
- 2026-12-30, Gate 2.6: approved by the owner, PR 5 merges as 0.4.0. Known and left open: SPIDER's full run took 17.5 minutes with real keys, over the 16 we wanted, and three small things from the review (Settings scrolls on phones, six enemies missing from Meet the Stink, attack buttons look active in Clear the Air).
- 2026-12-30, Gate 2.7: everything placed or dropped rides on the floor it stands on, and falls when that floor is gone. INK's tiger stays on
  the deck. SPIDER's car comes up onto the truck, because it is that kind of car.
- 2026-12-30, Gate 2.7: nobody can duck through the last raft into nothing. JARL lost bowls in the fondue just by laying a wall.
- 2026-12-30, Gate 2.7: one rule in `src/ui/clear.ts` knows what matters on the screen. During a boss the lives are one small line, and any piece
  of the HUD with something important behind it turns into a shadow of itself. Words look for a free line.
- 2026-12-30, Gate 2.7: the opening is 17 seconds instead of 13, because of the seasons in the window. One tap still skips all of it.
- 2026-12-30, Gate 2.7: boss stories are pictures in bubbles. All three regulars hear the same lie in the same picture.
- 2026-12-30, Gate 2.7: a fifth photo frame on the wall of the shop is empty. Nobody ever took a picture of the Stink.
- 2026-12-30, Gate 2.7: Big Coo flies the crew off her roof herself and drops them on the bus, so two scenes became one trip.
- 2026-12-30, Gate 2.7: The Road Hog comes at 1900 steps instead of 700, so the bikers have the bridge for themselves for twenty seconds.
- 2026-12-30, Gate 2.7: Nobody has to hit the horn: after six seconds a girder does it. The best toy of the stage should not be something you can miss.
- 2026-12-30, Gate 2.7: On a bike nothing hurts you. It is a reward, not a test.
- 2026-12-30, Gate 2.7: On the truck nobody's own Special or car carries him over the edge any more.
- 2026-12-30, Gate 2.7: Blue Moon has no health bar. Four gun icons, then four string icons, break under the street.
- 2026-12-30, Gate 2.7: The moon talks on the empty strip under the street, so its words never cover a health bar or a warning.
- 2026-12-30, Gate 2.7: The Champ holds his platform level while the room tips.
- 2026-12-30, Gate 2.7: The song of the moon starts as a heartbeat and gains a voice with each of the eight blows.
- 2026-12-30, Gate 2.7: A wok that caught a beam is red hot for four seconds. The next beam belongs to the bell, so the siege has somewhere to run to.
- 2026-12-30, Gate 2.7: Every broken gun and string heals everybody a little: the street cheers.
- 2026-12-30, Gate 2.7: Planks that turn over hold about half a second longer for each friend, and the Stink waits for the last one.
- 2026-12-30, Gate 2.7: The moon has 27 lines, not 25. Forty were written, the other thirteen are in the devlog.
- 2026-12-30, Gate 2.7: After the last scene there is no pose, no line and no fart. The pictures start at once.
- 2026-12-30, Gate 2.7: No cards and no lives on the screen while the bowl comes down.
- 2026-12-30, Gate 2.7: The ending has two lines before the title: one from the crew, and "Something bigger smells dinner." The line about the noodles is gone.
- 2026-12-30, Gate 2.7: Boss pages are dark shadows until you have stood in front of the boss. Whoever has been further in an old save has met him.
- 2026-12-30, Gate 2.7: Try it on a boss page starts the real scene at his fight. The Porta Potty and the Wet Dog come to the Back Room, on the keys [ and ].
- 2026-12-30, Gate 2.7: Two broken guns are a checkpoint. The siege alone was longer than the minute and a half that losing may cost.
- 2026-12-30, Gate 2.7: Everything a hero spends gas on clears mold: a cloud, JARL's laugh, SPIDER's car, COACH's camp. One press is enough for the big one.
- 2026-12-30, Gate 2.7: The Stink on the climb rests while the lowest hero is still blinking after losing a bowl.
- 2026-12-30, Gate 2.7: The Stink moves into a small moon over the shops before the big one rises. Two fresh viewers could not tell where Blue Moon came from.
- 2026-12-30, Gate 2.7: A tap only skips the pictures after 0.7 seconds of quiet, so nobody hammers himself past the ending.
- 2026-12-30, Gate 2.7: The craters on the moon come by the way you have run, not by the clock.
- 2026-12-30, Gate 2.7: The ground guns on the moon roll along until they have fired.
- 2026-12-30, Gate 2.7: With people in the crew only a person can start the last fart. After twenty seconds it goes by itself.
- 2026-12-30, Gate 2.7: On phones the moon speaks between the thumbs, in two lines if it has to.
- 2026-12-30, Gate 2.7: There are two bikes, one for SPIDER and one for INK. A second SPIDER in the crew gets no third one.
- 2026-12-30, Gate 2.7: Nothing lies around to be picked up during the last fart. A garlic was hanging in the white light.
- 2026-12-30, Gate 2.7: The last clamp takes half as much as the middle ones, because you only reach it while the Champ lifts.
- 2026-12-30, Gate 2.7: The Champ waves while his platform is down, and lifts with both hands.
- 2026-12-30, Gate 2.7: In the siege a crew of four gets the same pauses as one hero. Three things at once are enough.
- 2026-12-30, Gate 2.7: Robots get twelve minutes for scene 8 before they count as stuck, not eight. It was set before Blue Moon had four parts. Two slow runs were followed to the end: both finished, after 8 and 9.4 minutes.
- 2026-12-30, Gate 2.7: The job text for the guns is SMASH WOK OR BELL: BEAM GOES BACK. A viewer did not know what "it" was.
- 2026-12-31, Gate 2.8: SPIDER's tap leaves when he lets go of Shoot, like INK's. A fresh press right when the ball comes back still strikes at once.
- 2026-12-31, Gate 2.8: the Punt is a hit of its own (`punt`): it splits lids like the Sky Hammer, and the Champ feels it. It can ring a bell from very far away, because that is funny.
- 2026-12-31, Gate 2.8: a fair fight, for the loop search, is the better of a held combo and his usual shot. The crop and the washer are measured wide open, or it only measures their shells.
- 2026-12-31, Gate 2.8: right in somebody's face SPIDER's ball needs a moment longer to come back. Tapping Shoot there was worth 1.6 fair fights.
- 2026-12-31, Gate 2.8: COACH's cards wear the Champ down more, so losing the endless dive does not make him slower than before.
- 2026-12-31, Gate 2.8: every SPIDER and every INK gets a bike of his own.
- 2026-12-31, Gate 2.8: in Blue Moon the lives, the job line and the moon's words all sit under the street. The sky belongs to the eye, the guns and the beams.
- 2026-12-31, Gate 2.8: any beam that goes back makes the eye dizzy, so every way of turning one ends in the same reward.
- 2026-12-31, Gate 2.8: a hit on the soft side goes to the gun that has the least left, not to a bar of its own.
- 2026-12-31, Gate 2.8: a hero turns toward a beam when he turns it, and the beam ends in front of his hands. Before, the light covered him in his best moment.
- 2026-12-31, Gate 2.8: the third dive in a row does not bounce any more, it goes through to the ground. A robot COACH stayed over a gun for twelve minutes on half bounces.
- 2026-12-31, Gate 2.8: the test that fists alone are slow now means only hitting the guns. The eye, the soft side and a hero's own way to turn a beam are answers, too.
- 2026-12-31, Gate 2.8: the last stand is one fixed picture, as wide as the smallest screen. Nothing can hurt you from outside of it.
- 2026-12-31, Gate 2.8: one language for "do not stand there": the floor turns red with teeth, for the clap and for the sweeping beam.
- 2026-12-31, Gate 2.8: nobody brings more than a quarter of a Special into the last stand. A blister, a sock, a curd or a beam sent back fills it.
- 2026-12-31, Gate 2.8: with two or three players everybody lands his own first, and then the missing boyz come in for the rest of the mask.
- 2026-12-31, Gate 2.8: when a person lands his Special, robot friends are full at once, so they can follow. They never open the ring themselves.
- 2026-12-31, Gate 2.8: under the blue mask is the Stink, green and crying. Every Special shows a quarter more of it.
- 2026-12-31, Gate 2.8: pressing up to a sixth of a second before the gold counts as gold.
- 2026-12-31, Gate 2.8: no part of Blue Moon puts a hero anywhere. What you stand on takes you to the next part: a float, a piece of street, a jump, a fall.
- 2026-12-31, Gate 2.8: on the jump to the moon only the world turns over. The heroes stay upright, or nobody knows who they are.
- 2026-12-31, Gate 2.8: the moon's ground lies 1700 px above the street, in the same world. That is what lets the camera follow every change.
- 2026-12-31, Gate 2.8: the fall through the cheese has no danger in it, only fish cakes and a wall to steer away from. It is a reward for the run.
- 2026-12-31, Gate 2.8: whoever flies on his cards on the moon or inside it gets a curd of his own, half as often with friends. COACH lost 0.3 lives there before, the others 2 to 3.
- 2026-12-31, Gate 2.8: a crater takes along whoever is in it. Its far wall used to lift him 56 px in one step.
- 2026-12-31, Gate 2.8: the flyer fills the whole thought and can be read. The job and the promise are pictures only. The promise comes from the Stink itself.
- 2026-12-31, Gate 2.8: after a fight every regular sees what the promise was worth, then the ember in our tin, and says one line. About five seconds.
- 2026-12-31, Gate 2.8: the machines keep their boxes. A pot with a ladle and an upside down cookbook next to them make it a kitchen. A broken one spills socks.
- 2026-12-31, Gate 2.8: the old pot shows for two seconds after scenes 1 to 7, and a press skips it. It has seven levels, the last is one spark.
- 2026-12-31, Gate 2.8: the opening may take 14 seconds instead of 12, because of the sniff. Any button still skips it.
- 2026-12-31, Gate 2.8: two lanterns left the noodle truck, so its name can be read.
- 2026-12-31, Gate 2.8, owner's note: on a phone the boss health sits at the top with the other words, never under the buttons. In Blue Moon the guns or strings that are left and the lives are the top row. Only the job line stays between the stick and the buttons, because at the top it would cover the eye.
- 2026-12-31, Gate 2.8: on a phone the picture is raised less in Blue Moon, or half of the eye is cut off.
- 2026-12-31, Gate 2.8: a life won or lost in Blue Moon is said next to the counter. The big bowl in the middle hid the eye.
- 2026-12-31, Gate 2.8: a small moon stands beside everything the moon says, and it stops talking when the floor turns red.
- 2026-12-31, Gate 2.8, owner's note: on phones the heroes floated above the street. The code that turns the world over for the moon set the raised backdrop back to zero. It is one tested function now (`src/render/spin.ts`).
- 2026-12-31, Gate 2.8: the ring of the last stand is blue until it is gold. A fresh viewer would have pressed too early.
- 2026-12-31, Gate 2.8: whoever stands in mold on the street is told to clear it with gas.
- 2026-12-31, Gate 2.8, owner: the Noodle Boyz polaroid belongs to the ending only, at the table and on the wall. It is not on the main menu. This replaces the line in the brief.
- 2026-12-31, Gate 2.8, owner: INK gets a second Special. On the ground it is Full Send, in the air it is a motorbike, in honor of the real one.
- 2026-12-31, Gate 2.8: it is called Open Road and hits as hard as Full Send. In the sim INK stays where he landed and only the drawing rides, so he can never ride into a hole or off a roof.
- 2026-12-31, Gate 2.8, review: the last stand could wait forever, in two ways. A robot who was down when the people landed theirs never got a ring, and The Big One cut the fourth Special short, so its piece never came off. Both are tested, and 240 games end.
- 2026-12-31, Gate 2.8, review: while a regular tells a story, the picture on a phone comes down to its normal height and the cards go away, so the whole bubble is seen. A line with no room up there stands between the thumbs.
- 2026-12-31, Gate 2.8, review: your own health never fades below three quarters. Only the cards of friends do.
- 2026-12-31, Gate 2.8, owner: the shop is just Dandelion, on every sign, the truck and the results. The signs grew, the letters did not shrink.
- 2026-12-31, Gate 2.8: with friends on a phone, the lives and the guns that are left stand in a column at the left edge. In the top row they covered an eye or a gun.
- 2026-12-31, Gate 2.8: the moon stops talking when somebody stands in mold, so the job line can say what to do.
- 2026-12-31, Gate 2.8: `npm run art` packs the heroes before it draws the ending. Both at once could stop the build.
- 2026-12-31, Gate 2.8, owner: no picture of the pot between the scenes. The crew runs straight from one place into the next. The ember beside the lives still gets dimmer. This replaces the line in the brief.
- 2026-12-31, Gate 2.8, owner: a Level Select on the title. All levels are open from the start, and Blue Moon has four ways in: the street, the moon, inside, the last stand.
- 2026-12-31, Gate 2.8, owner: SPIDER's ball comes home faster. It follows him now instead of flying to where he was. A Punt is back in 1.2 seconds, 2.7 before, and at worst in 1.7, 4.2 before.
- 2026-12-31, Gate 2.8: approved by the owner, PR 7 merges as 0.6.0. Big Coo for SPIDER and the long part inside the moon stay as they are for now.
- 2026-12-31, owner: on the first screen of an upright phone all four stand side by side on the street. Two of them used to hang in front of the house, behind the others. Merged without a gate, no new version.
- 2026-12-31, owner: the menu gets a better street. No houses on the road and no van. The crew eats and shows off much more often, on phones and computers.
- 2026-12-31: the menu has a street of its own (`tools/scene/menu.py`), with Dandelion on it. The porches, the van and the pole stay on the street of Late Night, where they are platforms.
- 2026-12-31: on a sideways phone and on a computer everything to press is on the left and the crew is on the right. They are at the table about half of the time. The Stink comes up behind the roof for the smell, and four farts send it away.
- 2026-12-31: How to Play has two rows of eight. The third row pushed Back off the top of a sideways phone.
- 2026-12-31, Gate 2.9, owner: six finished songs and where they play. The old loops made of beeps are gone.
- 2026-12-31, Gate 2.9, owner: mashing must not skip the moon. The changes in the finale have a Skip button now, for whoever has seen the ending. Enter and the View button of a gamepad do the same.
- 2026-12-31, Gate 2.9: the theft is the moment the bowl is taken, not when the lights go. The warm song plays on while the wall breaks, and stops with the bowl.
- 2026-12-31, Gate 2.9: when a boss is beaten the song of the place comes back. Coming back within a minute it goes on where it was.
- 2026-12-31, Gate 2.9: silence while everybody thinks the Old Cheese was the end, so the first note belongs to the moon.
- 2026-12-31, Gate 2.9: around the last bowl only layer 1 of the moon plays, until somebody breathes in. Then nothing, until everybody has landed on the street.
- 2026-12-31, Gate 2.9: the Rooftop practice room gets stink-street, like the rooftops.
- 2026-12-31, Gate 2.9: after game over the tape goes on where it sagged, however long somebody looked at the screen.
- 2026-12-31, Gate 2.9: at most three songs stay unpacked in memory: this one, the last one and the next one. The moon alone is about 65 MB.
- 2026-12-31, Gate 2.9: the loudest hits went over the top of what a speaker can do. A soft ceiling rounds them off, without any delay.
- 2026-12-31, Gate 2.9, owner: the same for every cutscene. Only Skip skips: the pictures, dinner and the theft, the poses after a boss, the walk to the next scene and the finale. This replaces "any button skips" from Gates 2.6 to 2.8.
- 2026-12-31, Gate 2.9: the walk between scenes and the changes of the finale still show Skip only to somebody who has seen them once, as STAGES.md says.
- 2026-12-31, Gate 2.9: Escape and Start do nothing during the drawn pictures. Skip first, then Pause works as always. Skip sits halfway up the right edge, clear of the counters and the thumb.
- 2026-12-31, Gate 2.9, owner: the music fades out in cutscenes. That is the drawn pictures, dinner and the theft, the poses after a boss, the first half of the walk, and the changes of the finale.
- 2026-12-31, Gate 2.9: two moments keep their music, because the owner's plan names them: the moon arriving, and the last dinner. To change it, see `isTold` in `score.ts`.
- 2026-12-31, Gate 2.9, owner: the first little loops are back as a choice. Settings, Music, New or Original. This replaces "the old loops made of beeps are gone".
- 2026-12-31, Gate 2.9: the title, the Back Room and Late Night never had a loop. With Original they borrow the ones from dinner, the rooftops and the match.
- 2026-12-31, Gate 2.9: approved by the owner, PR 10 merges as 0.7.0. Claude's picks stay until the owner says otherwise: New is the default, and the moon and the last dinner keep their music.
- 2026-12-31, 0.7.1, owner: the last fart fills every Special bar in one gulp, and only a fresh press of Special lets go. After twenty seconds it goes by itself. This replaces "nobody gets a free Special" for this one moment.
- 2026-12-31, 0.7.1: one person is enough, as before. Around the last bowl nothing else does anything, also not walking, so everybody stands where he should.
- 2026-12-31, 0.7.1: the big button on phones moves one step to the edge, or it would sit on COACH. A thumb that already rests there has to press again.
- 2026-12-31, 0.7.1: alone the key stands between the eyes of the moon. With several people each key hangs over the head of its hero.
- 2026-12-31, owner: the words on the first screen stand still and glow slowly. In 0.7.1 they jumped, because two animations had the same name.
- 2026-12-31, owner: Play must always start. A picture of the scenery that is lost or takes over six seconds is left out, and the game goes on. Go says Loading while it waits. Before, one lost picture made Go do nothing at all.
- 2026-12-31, Gate 3, owner: `prompts/gate-3-online.md` is the brief for online play. It wins over `prompts/gate-3.md` and older parts of TECH.md. Blue Moon is fun and good and is not redesigned.
- 2026-12-31, Gate 3, owner: every hit on a gun, an eye, a clamp or a boss says one of three things: it works, it barely works, it does nothing and here is what it needs.
- 2026-12-31, Gate 3, owner: a Punt that hits a bell dazes Big Coo. The second half inside the moon takes a robot sixty seconds at most, by taking away waiting and not tricks.
- 2026-12-31, Gate 3, owner: Play Together sits beside Play. A code of four letters, a share link and a QR code. The code stays for the evening. Nobody types a name and nothing about anybody is stored.
- 2026-12-31, Gate 3, owner: every device has its own camera. The leash is only for people who share a screen. Two people can have the same hero.
- 2026-12-31, Gate 3, owner: a robot takes over for whoever drops out, within three seconds. This replaces the statue of 30 seconds. He gets his hero back through the same link, and a late friend takes over a robot at once.
- 2026-12-31, Gate 3, owner: when the host hides the game everybody pauses. When the host is gone for good one tap makes somebody else the host, from the last checkpoint. This replaces "host leaving ends the run".
- 2026-12-31, Gate 3, owner: Skip online needs everybody, or the host holding it for two seconds. Anybody may pause for ten seconds, once a minute.
- 2026-12-31, Gate 3, owner: music is never sent. Each device plays what it sees, with its own sound settings.
- 2026-12-31, Gate 3, owner: a snapshot is 1,100 bytes at most.
- 2026-12-31, Gate 3, owner: direct connections first, with our own `iceServers`. The relay is prepared in `relay/` and the owner switches it on himself. Claude never makes accounts or keys.
- 2026-12-31, Gate 3: the three answers are one rule (`src/sim/answers.ts`). Under a quarter of a normal hit counts as barely. Gas and fire only speak up through what they do, because a cloud hangs around.
- 2026-12-31, Gate 3: machines and cheese crack, whoever is alive gets plasters. An eye has no health, so its bar shows how close it is to popping open.
- 2026-12-31, Gate 3: a bell rung by a Punt also hurts Big Coo. An ordinary ball that rings it from far away does not use it up. SPIDER robots need about 54 seconds for her now, 89 before.
- 2026-12-31, Gate 3: inside the moon the Champ waits for you and comes back for whoever missed him. His bar used to go up right through whoever stood on the floor there.
- 2026-12-31, Gate 3: inside the moon the sky lifts as soon as it has landed, an empty tank fills up next to the big mold, and a string that hangs for a long time gets thinner. Robots need 22 to 27 seconds on average for the second half, 28 to 46 before, and never more than 52 in 480 games.
- 2026-12-31, Gate 3: Playwright is a dev dependency now, for tests in real browsers. It never ships.
- 2026-12-31, Gate 3: a guest runs the same game a little ahead of the host and goes back over the last steps whenever the host speaks. So everything that can hit him is shown in the time his buttons count, and a warning is as long as on the host. Only friends and what they shoot are shown about 100 ms late.
- 2026-12-31, Gate 3: heroes and platforms travel in parts of 128 of a pixel, everything else in eighths. In eighths a hero sometimes missed his platform by a hair. Snapshots still fit.
- 2026-12-31, Gate 3: a snapshot is never bigger than one packet, by rule. What does not fit waits for the next one: platforms go first, things on the ground last.
- 2026-12-31, Gate 3: events also go over the fast channel, numbered, and are repeated until the other side has them. Nothing is lost or played twice, and one lost packet does not hold up the rest. Lobby, levels and results use the sure channel.
- 2026-12-31, Gate 3: "150 ms" is measured one way in all tests, so there and back is 300 to 380 ms. That is harder than the brief asks.
- 2026-12-31, Gate 3: a link is the address with the code behind a `#`. A browser never sends that part to any server.
- 2026-12-31, Gate 3: a device is a few random letters that live as long as the tab. Friends only see a scrambled form of them, so nobody can take a seat that is not his.
- 2026-12-31, Gate 3: the host sends the whole evening again whenever something changes, instead of single changes. It is about 600 bytes, and nobody can miss a part.
- 2026-12-31, Gate 3: a code has three doors. When a host vanishes, his door stays shut for a while, so the next host opens the next one and the same code still works.
- 2026-12-31, Gate 3: PeerJS and the whole online part load only when somebody opens Play Together or a link with a code. Before that nothing connects to anything.
- 2026-12-31, Gate 3: with friends on other devices every boss warning takes 20 steps longer. Measured: most warnings reach a player 150 ms away on time, but one that somebody else set off came up to 19 steps late. Alone nothing changes.
- 2026-12-31, Gate 3: a page that closes says goodbye, so the others see "Keep going?" after about three seconds. A host who only looks away gets 20 seconds before somebody else may take over.
- 2026-12-31, Gate 3: whoever comes late gets a robot's seat. The seat of a friend who dropped out is only given away when there is no other. This replaces an earlier choice, after the review.
- 2026-12-31, Gate 3: a host who slept looks for his friends. If one of them is the host by now, he sits down there, so a code never means two tables.
- 2026-12-31, Gate 3: the same seat in two tabs: the newer tab plays and the older one says why it stopped.
- 2026-12-31, Gate 3: within a minute of a break the pause button opens a small menu instead, with Settings and the way out, while the game goes on.
- 2026-12-31, Gate 3: two versions in one room: both the friend and the host get a Refresh button, and the host keeps his code.
- 2026-12-31, Gate 3: big corrections are counted in two groups. A jump because the host put the hero somewhere (he fell, got up, or the crew started again) also happens alone. Only the others are wrong guesses, and those are what the limit of one a minute is about. `tools/party.mjs` prints both.
- 2026-12-31, Gate 3: a guest who presses Ready on and off can hold up the start. Left as it is: you only share the code with friends.
- 2026-12-31, Gate 3: the relay gives out at most 60 passwords an hour for everybody together, each good for six hours.
- 2026-12-31, Gate 3: the season words open Level Select for now.
- 2027-01-01, first live night, the owner's words: bosses get out of the corner, calmer hits, less help and more lives lost, the boys visible in the menus, a faster first page. Merged with his approval given in advance.
- 2027-01-01, first live night: one free help in every life, then a fall costs a bowl. It also holds for somebody who plays with robots. Extra bowls for friends stay, because falls cost more now.
- 2027-01-01, first live night: bosses behave exactly as before for somebody alone. Breaking out needs a crew of two.
- 2027-01-01, first live night: Big Coo has a little less health with a crew, because she now gets to fight back (the share for friends went from 1.1 to 0.85).
- 2027-01-01, first live night: the lobby is one row. What is for dinner opens from its own button, and names replace the second set of portraits.
- 2027-01-01, first live night: `sharp` turns every picture into lossless WebP during the build. In the repo they stay PNG.
- 2027-01-01, owner: whoever disconnects becomes a robot until he returns, and the game never waits forever. This replaces the "Keep going?" button for a host who is gone.
- 2027-01-01: after a host is gone the game goes on right where it was, not from the last checkpoint. Measured in every scene: robots finish from a guest's copy as well as from the host's own world.
- 2027-01-01: a host who locks his phone gives the table away after six seconds in a game. He gets his hero back, but somebody else stays the host.
- 2027-01-01: on the title the three big buttons stand in the middle under the name, and the best wave has a line of its own inside Late Night.
- 2027-01-01, Gate 3.5, owner: `prompts/gate-3.5.md` is the brief and wins over anything older. The levels, heroes, enemies and bosses stay as they are.
- 2027-01-01, Gate 3.5, owner: keep it simple. A new player chooses Training or hops right into the story. No pop-ups, questions, introductions, slow motion or suggested difficulty, and nothing starts by itself.
- 2027-01-01, Gate 3.5, owner: the title has four big buttons, Play, Training, Arcade and Play Together, and two small ones, Meet Everybody and Settings. This replaces the eight buttons, and Level Select moves into Play.
- 2027-01-01, Gate 3.5, owner: every menu is laid out for upright and sideways phones, tablets and desktops. Menus work upright, only playing asks for a turned phone. This replaces "an upright phone draws the whole game sideways" for menus.
- 2027-01-01, Gate 3.5, owner: in Sock Storm you can lose. This replaces "Nobody can go down". Sixty seconds, 45 before.
- 2027-01-01, Gate 3.5, owner: music is a vibe with room for more. Arcade is new and the default, made by the owner, and nobody changes the songs. Who had Original keeps it, everybody else gets Arcade. This replaces "New is the default" from Gate 2.9.
- 2027-01-01, Gate 3.5: a vibe chosen on the title or in a silence plays ten seconds of its street song, because every vibe has the same song there. Closing the list ends it.
- 2027-01-01, Gate 3.5: Arcade plays at 0.56 to 0.72 of the loudness of Lo-fi, each song by its own number. It measures the same and covers more.
- 2027-01-01, Gate 3.5: in Lo-fi the rooftops and Clear the Air keep stink-street, as they had it.
- 2027-01-01, Gate 3.5: choosing a vibe switches the sound on, if it was off.
- 2027-01-01, Gate 3.5, owner: SPIDER has the same layout in Meet the Crew as everyone else.
- 2027-01-01, Gate 3.5: that layout is measured once with the cards of all four heroes, so the grid, the pictures, the height of a card and the buttons are the same for everybody and on every page.
- 2027-01-01, Gate 3.5: Play says "Continue: 5. The noodle truck" as soon as the story has gone past its first level. Level Select, machines and Try it do not move that place. An older save continues at the furthest level it knows, or at the start if it has seen the end.
- 2027-01-01, Gate 3.5: leaving a game goes back to the menu it was started from, not to the title.
- 2027-01-01, Gate 3.5: every menu moves with arrows and Enter or the stick and A. Escape and B go back. The frame only shows for those who use it.
- 2027-01-01, Gate 3.5: the noodle school is a scene of its own in the Back Room. A button only works once it was taught, so nobody trips over one he does not know.
- 2027-01-01, Gate 3.5: the Stink Bug is two steps, duck and then smash. His shots are slow in school, and after the duck he has none left.
- 2027-01-01, Gate 3.5, owner: "Dinner is ready" always starts at level 1, with Continue and the Play menu next to it.
- 2027-01-01, Gate 3.5: in Sock Storm things hit each hero by his own number (`storm.hurts`), because robots with SPIDER never got to the end and with JARL almost always. The heroes themselves are as they were. Solo robots on Spicy now make it about half of the time with everybody.
- 2027-01-01, Gate 3.5: the first fifteen seconds of a Sock Storm hit about half as hard, so a newcomer gets to see the first gong.
- 2027-01-01, Gate 3.5: there are four gongs: red ones at 15, cans at 30, more at 45 and everything for the last ten seconds.
- 2027-01-01, Gate 3.5, owner: the results show a time for each level and a total, so there is something to race. Best times are kept by crew size.
- 2027-01-01, Gate 3.5: retries count, pictures and pauses do not. Level Select gives times but no total, and a level begun in the middle gives none. The running clock is a switch in Settings, off at first.
- 2027-01-01, Gate 3.5, owner: Clear the Air needs something of its own. It is now flying on your own gas, with stinkers that split. This replaces crates, and boost to boost chains.
- 2027-01-01, Gate 3.5, owner: in Rooftop Rush the time only counts down, falling is real, and nobody can stand still and throw things. This replaces seconds for lanterns and five seconds for a fall in the brief.
- 2027-01-01, Gate 3.5: so there are three falls, one more for each friend, only bodies and fists pop lanterns, and roofs give way after two and a half seconds at first and about one at the end.
- 2027-01-01, Gate 3.5, owner: the pictures on the machines looked wrong. They are cabinets now, with a painted scene each.
- 2027-01-01, Gate 3.5: the first three waves of Late Night are 55, 65 and 75 percent as large and a little slower, and the first boss has two thirds of his health. Bests stay comparable, because nobody lost there.
- 2027-01-01, Gate 3.5, owner: gas in Clear the Air has to be earned, and then you move freely until it runs out. Bursting fills the gauge, full is endless for five seconds, and the floating tank is gone.
- 2027-01-01, Gate 3.5: hero lessons and drills are more lists for the same classroom, so the board, the glowing buttons and "nobody can lose" are the same everywhere.
- 2027-01-01, Gate 3.5: Try it for one of the big four still goes to his own level. Everybody else has a drill.
- 2027-01-01, Gate 3.5: Call somebody is a page and the game waits behind it. So it works with a finger, keys and a gamepad, and nothing lies over the health bars. The pause menu of the Back Room has it too. The number keys still work.
- 2027-01-01, Gate 3.5: the list of moves shows the next three you have not done, and how many there are.
- 2027-01-01, Gate 3.5: the waiting room follows the menu rules too. On an upright phone it stands in rows, because Ready was outside of the screen.
- 2027-01-01, Gate 3.5: on a low screen the page of a machine does not repeat its line, so the spice level fits without scrolling.
- 2027-01-01, Gate 3.5: on glass the lessons say "Stick down" and "Tap your face", and the third lesson says that gas fills by itself. A fresh reader did not get it before.
- 2027-01-01, Gate 3.5: dinner from the start, or "From the start" in Play, keeps the saved place until the first level is done. Level Select shows a total only for somebody who begins at level 1, and never saves it.
- 2027-01-01, Gate 3.5: when a screen comes up in a fight, what was held does nothing until it is let go, and for 0.7 seconds no direction moves to another button. Pause always opens on Resume, B closes it, and Escape goes back one page.
- 2027-01-01, Gate 3.5: after Clear the Air everybody has the Special he came with. On a gamepad, A on a list takes the next one.
- 2027-01-01, Gate 3.5: `app.ts` and some others are longer than 200 lines. Taking `app.ts` apart is a job for its own, at the start of the next gate.
- 2027-01-02, Gate 3.5: approved by the owner, PR 17 merges as 0.8.0.
- 2027-01-02, Gate 3.5, owner: plain words go next to the food words on the title, the home song stays as it is, Support gets no lesson, and `app.ts` is split at the start of the next gate. All of it belongs to the next brief.
- 2027-01-02, Gate 3.6, owner: `prompts/gate-3.6.md` is the brief and wins over anything older. A refine round. Late Night, the lessons, the ramen menu, the songs and the levels stay as they are, apart from the small changes written there.
- 2027-01-02, Gate 3.6, owner: every arcade game lasts exactly one minute and is the same minute every time. This replaces the ninety seconds of Rooftop Rush and the clock of Clear the Air that got time back.
- 2027-01-02, Gate 3.6, owner: each machine has four house scores to beat, the Cook, the Champ, Big Coo and the Stink, and a trophy in the shop window for beating the Stink.
- 2027-01-02, Gate 3.6, owner: Rooftop Rush is a run to the right with one hundred lanterns in patterns, and a ghost of your best. Falling costs two seconds and ends nothing. This replaces three falls.
- 2027-01-02, Gate 3.6, owner: Clear the Air is flying with two controls, hold Jump to fly and dash to burst. Six skies of ten seconds, a hundred stinkers. This replaces splitting stinkers and earned gas.
- 2027-01-02, Gate 3.6, owner: Sock Storm is a bet. Hits fill a basket, different moves raise its multiplier, Support cashes it in, being hit spills it. Golden socks are earned.
- 2027-01-02, Gate 3.6, owner: nothing on the screen covers anything else. One desk for the top, one big text at a time, and a test that measures it.
- 2027-01-02, Gate 3.6, owner: after the first tap a phone is sideways and stays sideways, menus as well. A setting brings back menus that turn. This replaces "menus work upright, only playing asks for a turned phone".
- 2027-01-02, Gate 3.6, owner: on the rooftops a bell only rings once the gang next to it is beaten, and one short rush comes before the sign falls. The level itself stays.
- 2027-01-02, Gate 3.6, owner: the clock is on by default. This replaces "off at first".
- 2027-01-02, Gate 3.6, owner: sitting down on the stoop heals, fills gas and half of the Special, and everybody sitting gives the crew one life.
- 2027-01-02, Gate 3.6, owner: Spicy is the default and easy to see. The last stand gets more life around it if it feels empty, never harder.
- 2027-01-02, Gate 3.6, owner: the ending says one drop is left, one drop is enough, and something bigger smells dinner. It ends with the last run. This replaces "TO BE CONTINUED" and the walk home.
- 2027-01-02, Gate 3.6, owner: the title says what each food word means, for example "Side dishes: beat a score".
- 2027-01-02, Gate 3.6: `app.ts` is a folder, `src/game/app/`, one file for each job. `App` holds what there is, and the files next to it are functions that get it. The scripts in `tools/` reach them through `tools.ts` there, only behind `?debug`.
- 2027-01-02, Gate 3.6: `npm run check` runs lint, types, tests and both scans side by side.
- 2027-01-02, Gate 3.6: one queue for big words and one for small lines. More important news cuts in, and what was cut off comes back if most of it was left. What waited over three seconds is dropped.
- 2027-01-02, Gate 3.6: while a life is won or lost, the clock, the job and the boss bar step aside, and the bowl says it in the middle.
- 2027-01-02, Gate 3.6: labels in the world (numbers, toppings, HELP!) look for a free spot near their hero. The dice of COACH that find none are left out.
- 2027-01-02, Gate 3.6: a phone whose page turns itself remembers which way it was last held, so it is never upside down for somebody who holds it with the top on the right.
- 2027-01-02, Gate 3.6: the menu setting only shows on devices with a touch screen. Before the first tap the page follows the phone, because nobody has chosen anything yet.
- 2027-01-02, Gate 3.6: the sign says CLICK TO START and PRESS A TO START, so it reads like one sentence on every device.
- 2027-01-02, Gate 3.6, owner: on phones the title menu was too big and covered the crew, menus like Play were not tidy, and the orange highlight was confusing. Offer the options in a clean and simple way.
- 2027-01-02, Gate 3.6, owner: hero training has to cover every unique ability of each hero. This replaces "the lessons stay as they are" for that one list.
- 2027-01-02, Gate 3.6: no orange in menus. A cream frame means chosen, a gold button means go, and the four buttons of the title all look the same. Rows share four columns.
- 2027-01-02, Gate 3.6: hero moves leaves out what everybody can do, what happens by itself, and high and low versions of the same hit or shot.
