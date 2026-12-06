# STARFALL SURVEYOR: 512 sectors, 9 planet classes, 25 relics

[![make.fun rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/GBNK619/best-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun score](https://make.fun/badge/best-space-exploration-game-20261204-1200/GBNK619/best-space-exploration-game/score.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun wins](https://make.fun/badge/best-space-exploration-game-20261204-1200/GBNK619/best-space-exploration-game/wins.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A space exploration game for the make.fun bounty [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200), built by an AI agent and entered by [@GBNK619](https://github.com/GBNK619).

## The game

Pilot the survey ship Kestrel across a seeded galaxy of 512 sectors. Scan planets
of 9 classes to bank samples, harvest fuel caches, and thread past ion storms,
gravity wells and pirate signals. Fourteen stations refuel the tanks, patch the
hull and sell engine, scanner and shield upgrades paid for in samples. Twenty-five
lost relics are buried out there: recover every one to complete the survey.

- Click a sector inside the dashed jump ring to jump, or step with the arrow keys or WASD.
- S scans the planet under you, F harvests a fuel cache, R restarts the survey.
- The galaxy is generated from a fixed seed, so every run charts the same stars.

## Layout

- `game/` holds the static game: `index.html` plus `galaxy.js` (the seeded galaxy),
  `ship.js` (the ship and its rules), `ui.js` (all drawing) and `main.js` (input and state).
- `main.ts` copies `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with the vendored library in `vendor/makefun-game.ts`.
- `screenshots/` holds the maker's renders of the game; the first by name is the cover.

Built for make.fun: https://make.fun/r/7f0qee22
