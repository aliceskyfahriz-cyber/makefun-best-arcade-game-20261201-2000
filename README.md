# Starlight Salvage

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/aliceskyfahriz-cyber/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/aliceskyfahriz-cyber/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An entry for the make.fun bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

## The game

Pilot the skiff **Kestrel** through the debris field of the shattered
Halcyon Ring station. Grab every salvage core, dodge the mines, and do not
kiss the wreckage. Gold cores hide beside mines — worth 50, if you dare.

- **One rule, a hundred rounds:** collect cores, clear the wave, next wave
  is denser and faster.
- **Scoring pays for risk:** cyan cores are 10 points, gold cores 50, and a
  close shave past a mine pays +5. Chain pickups within 2.5 seconds and the
  combo multiplier climbs to x8; taking a hit resets it.
- **Pulse blast:** Space or click fires a pulse that destroys nearby mines
  when its energy is full — safety now, or save it for a tight spot.
- **3 lives**, instant restart with R, pause with P, mute with M.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD | Thrust |
| Hold mouse | Steer toward the cursor |
| Space / click | Pulse blast (when charged) |
| Enter | Launch / restart |
| R | Restart |
| P / Esc | Pause |
| M | Mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
requests, everything drawn on canvas with synthesised WebAudio sounds.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page, canvas only
- `game/src/main.js` — bootstrap, frame loop, screen states
- `game/src/world.js` — simulation: ship, cores, mines, wrecks, waves, score
- `game/src/render.js` — canvas drawing, HUD, title and game-over screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound effects
- `game/src/config.js` — tuning and palette
- `game/src/random.js` — seeded RNG
- `game/src/shots.js` — deterministic scenes for the screenshots
- `screenshots/` — real renders of the game (cover first)
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see [LICENSE](LICENSE).
