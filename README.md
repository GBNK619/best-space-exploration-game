# best-space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/GBNK619/best-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/GBNK619/best-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

STARFALL SURVEYOR is a space exploration game that runs as a plain static web page. Every run charts the same seeded galaxy of 512 sectors, scattered with planets, hazards, stations, and hidden salvage. You pilot a lone survey ship outward from sector to sector, deciding where to spend fuel and hull in order to complete the survey.

The win is a full recovery: 25 lost relics are buried across the galaxy, and collecting all of them finishes the game. Along the way you scan planets to bank samples, harvest fuel caches to keep moving, and dock at 14 stations to trade samples for engine, scanner, and shield upgrades. Ion storms, gravity wells, and pirate signals make some routes costly, so the map rewards planning over wandering.

- Seeded galaxy of 512 sectors, identical on every run
- 9 planet classes to scan for samples
- 3 anomaly types: ion storms, gravity wells, and pirate signals
- 14 stations selling engine, scanner, and shield upgrades
- 25 lost relics to recover for the win
- Fuel, hull, and sample management on every jump
- Plain canvas rendering, no build step, no network requests
- Mouse and keyboard controls

## How to play

- Click a sector inside your jump range to jump there
- Press S to scan the planet in your current sector
- Press F to harvest a fuel cache
- Press R to restart the survey

## Layout

- `game/index.html`: the game page
- `game/galaxy.js`: the seeded galaxy generator
- `game/ship.js`: the ship, its resources, and its rules
- `game/ui.js`: canvas drawing and interface
- `game/main.js`: input handling and game state
- `vendor/makefun-game.ts`: the vendored make.fun game library
- `main.ts`: copies the game and screenshots to the output directory and writes the dossier
- `screenshots/`: renders of the game, the first by name is the cover

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=7f0qee22&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
