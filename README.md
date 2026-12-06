[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Freshaaaa/point-click-lighthouse/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Freshaaaa/point-click-lighthouse/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Lighthouse Keeper's Last Night

An entry for the [make.fun point-and-click game bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

**3 clues, 1 cracked lens, 0 dawns left** — a point-and-click mystery in one
painted room.

Eleven forty-seven. The storm is eating the light, the great lamp's lens is
cracked, and the ship *Meridian* is foundering out on the black water,
steering by your beam. Examine the telescope, the logbook and the lamp, read
Mara's letter, and use the brass key to seat the spare lens before midnight —
or the light dies with the ship.

## How to play

- **Click a glowing ring** (or press `1`, `2`, `3`) to examine the telescope,
  the logbook, the great lamp.
- **Click an inventory object** to use it: the letter reads, the key opens
  the lamp cabinet.
- Find all **3 clues**, then **select the brass key and click the great lamp**
  to relight the beam.
- `H` help, `R` restart, `Esc` deselect. Mouse or keyboard; no sound
  required (WebAudio blips only).

## What the judge sees

- A painted lamp-room scene with a character (Elias, the keeper), three
  hotspots that look usable, a dialogue line, and an inventory strip with
  two objects — exactly the brief.
- A match that can end: the relight, the beam, the dawn screen with stats.

## Tech

- Plain static files under `game/` (desktop Chrome, no network request):
  `index.html` + ES modules in `src/`, canvas 2D, procedural paint only.
- `main.ts` (Node 22, stdlib only) copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `node serve.ts` serves `game/` on http://localhost:8080 for play-testing.
- Screenshots are real renders of the game's own code (`shots.json`:
  `?shot=start|play|end`).

## Credits

Original idea, art, sounds and names — no commercial game copied. Built for
the make.fun "Make the best point and click game" bounty, 7 December 2026.
MIT licensed.
