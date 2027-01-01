# Gate 3: Noodle night, from anywhere

Branch `gate-3/online`, brought up to date with main first, new PR. The music is live since 0.7.0, and the small fix for the last fart comes before this gate. This file replaces `prompts/gate-3.md` and wins over anything older, `TECH.md` included. The owner played Blue Moon and says it is fun and good. Do not redesign it.

**The goal:** four friends in four houses, on phones and laptops, are in the same game within thirty seconds of somebody saying "noodle night". And it feels like the game they know.

---

## 0. First, three small things

- **Every hit has to say what it did.** Inside the moon the owner hits the clamps and sees nothing happen. The reason: `clampSoak()` gives nothing for a clamp whose turn it is not and for one under mold, and a tenth for fists on the first one, but `hitFoe()` still flashes it and
  plays a normal hit. And when it does work, only a line two pixels high at the edge of the screen moves. Give all guns, eyes, clamps and bosses three clear answers:
  - **It works:** a big crunch, a chunk flies off, the drawing cracks in four stages, and a small health bar right **on the thing itself** drops.
  - **It barely works:** a small chip and a dull sound, and an arrow to what works better.
  - **It does nothing:** a gray clang, no flash, and a small picture of what it needs: a beam, gas, or a lock that means "not this one yet", with an arrow to the one that is open.
- **Big Coo and SPIDER:** a Punt that hits one of the bells dazes her. He should beat her in about the time the others need.
- **The second half inside the moon** takes no longer than sixty seconds for a robot. Take away waiting, not tricks.

Push these first with a PLAYABLE NOW note.

## 1. Getting together

- The main screen gets **Play Together** beside Play. Inside: **Host** and **Join**.
- **Host** shows a code of four big letters, a Share button that opens the phone's own share sheet with a link, and a QR code.
- **Join** is one box. The link skips even that: tap to start, and you are in the lobby. The same box still takes the secret words.
- **The lobby** is the booth at the shop. Every friend who joins drops into a seat with a sound of his own. Pick a hero right there: the four of them, two people can take the same one if they like. Emotes work while you wait, and somebody will fart.
- The host picks the level, Late Night or Sock Storm, the spice, and whether empty seats get robots. Everybody taps Ready. A countdown of chopsticks. Go.
- The code stays the same for the whole evening. After a run everybody is back in the booth.
- Nobody types a name. You are your hero. Nothing about anybody is stored anywhere.

## 2. Playing together

- **Each device has its own camera** that follows its own hero. The leash is only for people who share a screen. An arrow with a face at the edge shows where a friend is, and glows red when he needs help.
- Two people on one laptop can join together with two on phones, up to four.
- **Friends come and go.** If somebody drops out, a robot takes over his hero within three seconds, with a small note. When he comes back through the same link he gets his hero back, wherever they are. A friend who arrives late takes over a robot at once.
- **If the host hides the game or locks the phone,** everybody pauses with a clear picture, and it goes on when he is back. Suggest a laptop as the host, kindly, once.
- **If the host leaves for good,** nobody loses the evening: everybody else sees "Keep going?", one tap makes one of them the new host, and the crew starts again at the last checkpoint.
- Anybody can pause for ten seconds, once a minute. Bathrooms exist.
- Links, The Big One, picking up friends, the last stand and the last fart are what this is for. In the last stand allow for the delay: the gold ring counts as each player saw it on his own screen. The last fart waits until everybody has pressed, or five seconds after the first.
- **Music** plays on each device by itself, from what that device sees. It is never sent. Sound settings are everybody's own.
- **Skip** needs everybody: it shows 2/4 and goes when all have pressed, or when the host holds it for two seconds. Nobody misses the story because a friend is impatient.
- Results, awards, cheers and best waves are the same on every device. A best wave with friends goes into the list for that crew size on all of them.

## 3. How it works underneath

- The host runs the sim, everybody else sends inputs. The host's picture always wins. Never expect two browsers to calculate the same: they do not.
- Inputs 60 times a second with the last eight repeated. Snapshots 20 times a second. Both over a channel that may lose things. Lobby, level changes, results and important events over one that may not, each with a number, so nothing is played twice or missed.
- **Snapshots are too big today.** Measured with four busy robots, the small form of `pack()` is 700 to 2,660 bytes: the climb and the three machines are the worst. Aim for **1,100 bytes at most**, so one always fits into a single packet: positions and speeds as whole numbers in eighths of a pixel, only what
  changed since the last one the other side confirmed, and a full one now and then.
- Your own hero reacts at once. Predict his moves and attacks, and correct errors softly over 100 ms. The rest is shown about 100 ms late and smooth. Damage, deaths and pickups come from the host, but a hit that you land plays its sound and its spark at once.
- Gas and fog are regrown on each device from events and must look right. What they do to anybody is decided by the host.
- Bosses that aim at you must be fair with a delay: warnings for people far away are never shorter than for the host. Check the slams, the beams and the climb with 150 ms.
- Version check: "There is a newer bowl. Tap to refresh." Everybody ends up on the same version with one tap.

## 4. When the networks do not like each other

Two phones on mobile data often cannot connect directly. Then a relay has to pass the messages on. The game stays on GitHub Pages, and the relay is optional.

- Try direct first, always. Use `iceServers` of our own choice and do not count on the public relay that comes with the library.
- **Prepare a relay, do not switch it on:** a folder `relay/` with a tiny Cloudflare Worker that hands out short lived passwords for Cloudflare's relay service, only to our own address, with a limit per hour. The key lives only at Cloudflare, never in this repo, never in a chat.
  The game reads one public address from its config, and without it everything else still works. Write `relay/README.md` for the owner: every click and every command, about ten minutes. Creating accounts or keys is his job. Never do it for him.
- **Test my connection** in the menu: a small page that says in plain words what works. "You can play with friends on this Wi-Fi." "You can play with friends anywhere." "This network needs the relay."
- A failed join always says what to try next, in one sentence, with one button.

## 5. Prove it

- A fake network in the tests and behind `?net`: delay, jitter, loss, and a dead second. The overlay shows delay, loss, size of the snapshots and size of the corrections.
- Browser tests with a local meeting server, so they do not depend on anybody else's. One test a day may use the real one, by hand.
- Different browsers together: Chromium, Firefox and WebKit in one room. The owner's own phone uses Firefox.

## Order of work

0. The three small things. 1. The fake network and the new snapshots, in tests only. 2. Two browser windows on this Mac playing the street together. 3. Code, link, QR and the lobby. 4. All levels, Late Night and the finale with four. 5. Leaving, coming back, a new host. 6. The connection test and the relay
folder. 7. Polish.

## Done when

- `npm run check` and the build pass, CI is green on the new PR
- Four simulated players agree with the host after five minutes at 150 ms delay, 40 ms jitter and 5 percent loss, in the street, on the climb, on the truck, in the machines and in all of Blue Moon. No snapshot above 1,100 bytes, corrections above 48 pixels less than once a minute
- Real browsers: four pages join with a code, choose heroes, and play from the lobby to a results screen. Two of them are phone sized, one is Firefox, one is WebKit. Then Blue Moon from the siege to the last fart, with four
- Tests for: dropping out and coming back in the middle of a boss, joining late, the host hiding his tab, the host leaving and somebody else going on, two versions, two people on one device, a wrong code, a full room
- Every hit on a gun, an eye or a clamp gives one of the three answers, and the last fart still lights the right button for each player on his own device. Screenshots looked at
- Playing alone is exactly as it was: same speed, same feel, same replay, and nothing connects to anything until somebody opens Play Together
- One reviewer run that also looks for ways to crash a room or cheat it with broken messages. Blockers and majors fixed

Then `DECISION NEEDED`: how to try it on the Mac and a phone on the same Wi-Fi in five minutes, how to try it with one friend far away, the steps for the relay, what felt slow or odd, and questions with your recommended answers. Do not merge and do not change VERSION.
