# CLAUDE.md: Fart Boyz, The Last Bowl

A side scrolling pixel brawler for one to four players, in the browser, on phones and desktops.
Static site on GitHub Pages. Metal Slug's lane, TMNT's fists, and a survival mode for replays.

## Read before working

1. `docs/design/STORY.md`: tone, plot, jokes and the honest beats
2. `docs/design/GAMEPLAY.md`: controls, gas, toppings, modes, codes
3. `docs/design/CREW.md`: the four heroes and how they look
4. `docs/design/STAGES.md`: routes, enemies and bosses
5. `docs/design/TECH.md`: architecture, netcode, budgets
6. `.claude/skills/last-bowl-art/SKILL.md`: load before ANY visual work
7. `docs/progress.md`: where things stand. Update it at the end of every session.
8. `docs/decisions.md`: what the owner has decided, and what you decided for them

The design files are the source of truth. If one is wrong or impossible, log it as a decision.

## Working alone

The owner wants you to work unattended and stop only at real decision points.

- **Decide it yourself** when it is easy to change later: tuning numbers, layout, names of enemies, file
  structure, library choices inside the stack. Write one line in `docs/decisions.md` under "Claude decided".
- **Ask** only when it is one of these:
  - a gate is finished: the owner plays it and approves the merge
  - two art directions are both good and the choice shapes everything after
  - it costs money or needs a new account, key or subscription
  - it changes a hero's likeness, a boss concept, the story or the tone
  - it changes repository settings, the domain, or anything outside this repo
- **How to ask:** finish everything that does not depend on the answer first. Then write a message headed
  `DECISION NEEDED` with the question, two or three options, your pick and why, and a link or screenshot.
  Batch questions. Then stop.
- Never wait on a question you could answer by building both versions behind a URL flag.

## Architecture rules

- TypeScript strict, Vite, PixiJS for drawing, PeerJS for connections. Files under 200 lines with one job.
- `src/sim/` is pure game logic: fixed 60 steps a second, seeded RNG, no renderer, DOM, network, audio or timers.
  ESLint enforces this. The renderer, sound and network only read sim state and events.
- Sim state must serialize to a compact snapshot. Assume four players from the first commit.
- Tuning values live in typed config files, not in logic.
- Dev tools only behind `import.meta.env.DEV` or `?debug`.
- Asset paths stay relative. The site must work in a subfolder and at a domain root.

## Quality

- Before every commit: `npm run check`. Never say something works without running it. Say what ran.
- **Lean checks.** Per change: quick tests, plus one screenshot of the screen you changed if it is visual.
  Full playtests and the independent review run once, at the end of a gate.
- Look at your own screenshots at phone size (844 by 390) before calling art done.
- The owner tests on real devices with `npm run dev:phone`. Prefer that over long bot tuning.

## Git and GitHub

- One branch and one PR per gate, such as `gate-1/look`. Small conventional commits, pushed often. Keep CI green.
- Merging to `main` deploys the live site, so the owner approves it. Ask in the gate's `DECISION NEEDED` message, and
  merge only after a yes in the conversation. Never work around this.
- Bump `VERSION` only when the owner approves a gate. That creates the release.
- Never force push, delete the repo, or change its settings.
- Commit before starting a worktree agent. It only sees committed work.

## Privacy

- This repo is public. Use the handles **JARL, SPIDER, INK and COACH** everywhere: code, docs, commits, PRs.
  Never write anyone's real name. `scripts/check-names.mjs` blocks commits that do.
- Real photos and voice memos stay in `.private/`, which git ignores. Never upload them to any service.
- No partners, children, workplaces, home addresses or real events from anyone's life.
- The ramen shop is **Dandelion**, by the owner's own decision (Gate 2.8, last word). Never Tanpopo. Our own lettering: never copy the sign or logo of a real place.
  Places are backdrops, not brands.
- No real logos, club crests, toy brands, car badges, card art, anime characters or known melodies.

## Secrets

- Keys (`ELEVENLABS_API_KEY`, optional `PIXELLAB_API_KEY`) live only in the owner's shell. Scripts read them
  from the environment. Never print, pass on the command line, or write them. A hook enforces this.
- Nothing secret reaches the browser. Sound and art are made offline and committed as files.

## Style

- No emojis and no em dashes in docs, commits or game text. Plain words, short sentences.
- Keep `docs/devlog.md` as you go: decisions, dead ends, surprises, numbers, before and after pictures. It
  becomes a blog post.

## Commands

- `npm run dev` for the dev server on port 5190, `npm run dev:phone` to open it to phones on the same Wi-Fi
- `npm run check` for lint, types, tests, secret scan and name check
- `npm run build` and `npm run preview`
