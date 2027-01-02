# Fart Boyz: The Last Bowl

A side scrolling pixel brawler for one to four players. Everything smells terrible, the ramen has run away, and four
friends with years of immunity are going to get it back.

![The crew](docs/art/crew-lineup.png)

**Status:** in development. Follow along in [docs/devlog.md](docs/devlog.md).

## Run it

```bash
npm install
npm run dev
```

Opens at `http://localhost:5190`. To test on a phone on the same Wi-Fi, use `npm run dev:phone`.

## Music

The songs are finished files in `src/assets/music/`. Nobody needs Python to run, build or test the game. Only to make music again,
with `python3 tools/music/beats.py <out dir>` (Lo-fi) or `python3 tools/music/arcade.py <out dir>` (Arcade), install `numpy` and `scipy`, and `ffmpeg` to pack the result.

`?jukebox` opens a page that plays every song and layer, all vibes side by side. Which song plays where is in `src/audio/score.ts`.

## Stack

TypeScript, Vite, PixiJS, PeerJS, Web Audio. Hosted on GitHub Pages, no backend.

## License

MIT
