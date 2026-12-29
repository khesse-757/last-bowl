# Gate 6: Late Night and release

Survival mode, polish, and version 1.0.0.

## Build

1. Late Night: waves, toppings, a boss every fifth wave, daily seed, score card picture, best runs.
2. A full pass on performance, loading, settings, accessibility, touch layout and error messages.
3. App icons, share picture, 404 page, credits, changelog, README with a GIF, ARCHITECTURE.md with diagrams.
4. A card for the games page and a blog draft in `docs/site/`, written from the devlog in the owner's plain style.

## Done when

- Late Night opens from the menu and from the word NOODLE, solo and with four
- The daily seed gives identical waves on two devices
- Budgets in TECH.md are met on the production build, with numbers reported
- `npm run check` passes, both agents have run once, blockers and majors are fixed, and CI is green

## The owner decides

Ship it. On a yes, set VERSION to 1.0.0 in a PR, merge it, and check the release.

## How to finish

Push the branch, open the PR and get CI green. Update `docs/progress.md` and `docs/devlog.md`. Then write one message
headed `DECISION NEEDED` with the PR link, how to open the build on a phone, what to try in five minutes, whether to merge,
and your questions with your picks. Then stop. After a yes, merge and check that the live site loads.

## Goal line

```text
/goal Every item under "Done when" in prompts/gate-6.md is met, and Claude has shown the proof for each one in this conversation (command output, screenshots looked at, PR link), updated docs/progress.md and written a DECISION NEEDED message for the owner. Also stop if a DECISION NEEDED message is waiting on something that blocks all remaining work, or after 100 turns.
```
