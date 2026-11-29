# Lullock: Moon-Dial

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/bright-sparrow-21-7895/lullock-moon-dial/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/bright-sparrow-21-7895/lullock-moon-dial/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original bedtime puzzle for the make.fun Lullock bounty
(`u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95`). One
session is one slow rotating puzzle: a night-sky picture — moon, star
field, ridge line, lake reflection — cut into four concentric rings, each
starting a few steps out of place. You turn the rings until the picture
settles. There is no score, no timer, no fail state and nothing fast:
the fun is the calm, and a session is meant to be played once, slowly,
in the last minutes before sleep.

## How to play

- **Click a ring** to choose it (or use **↑ / ↓** to move the choice)
- **← / →**, the soft on-screen arrows, or a **drag** — turn the chosen
  ring one slow step; a ring that lands home glows briefly and sounds
  one very soft note
- When all four rings settle, rest a moment — the session closes with a
  breathing cue: a crescent of light swelling on a five-second inhale
  and easing on a five-second exhale, four rounds, then *good night*

## How it dims

Dimming is the point of the game, and it is driven by two slow inputs:
how many rings have settled, and how much quiet time has passed. The
picture's brightness eases from full at the opening down to about 45%
at the end — the shown value is itself smoothed, so the light can
never jump — and the synthesized soundscape (WebAudio wind and distant
water, no audio files) follows the same curve down through its gain
node. Everything deepens evenly; nothing switches, flashes or startles.

## Run it locally

Node 22.18 or later, nothing to install:

```sh
node serve.ts
```

then open http://localhost:8080 in a desktop browser. The game itself
is static files under `game/` — serve that folder with any static
server and open `index.html`; it needs no network.

Screenshot poses (the four pictures in `screenshots/`) are reproducible
with `game/index.html?demo=opening|mid|settled|breathing`.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory
and writes `dossier.json` there with the vendored `buildDossier` from
`vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page, the dial canvas and the few soft words
- `game/styles.css` — the page frame: deep blue, low contrast, centred
- `game/src/main.js` — boot, input and the main loop that wires it all
- `game/src/rings.js` — the four rings: offsets, slow eased turns, settling
- `game/src/render.js` — painting the night sky band by band, plus the night veil
- `game/src/audio.js` — the synthesized wind-and-water soundscape that quiets
- `game/src/session.js` — the dimming curve and the breathing-cue state machine
- `screenshots/` — four real renders: opening, dimming, settled, breathing

## License

MIT — see `LICENSE`. Copyright (c) 2026 Lin Jiayong (林家永).
