# Embercurrent — one dusk on the reedwater

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Bozet404/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Bozet404/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
It runs in a desktop browser from static files with no network request, played
with keyboard and mouse.

## The game

Four minutes of light, from bright afternoon to first stars, on a reedwater
river. Hold to charge the cast and release to throw — farther casts reach
deeper, rarer water, and the wind drifts your bobber. Small dips are nibbles;
strike only on the big dip. Then the fight: hold to reel, release to ease the
tension, and steer with the fish's run, because red tension snaps the line and
a slack line lets it shake free.

- **Four spots** — Reed Shallows, Lotus Pool, Fallen Jetty, Deep Channel —
  each with its own water, scenery and fish.
- **Twelve species**, from the Reed Minnow to the Golden Arowana and the
  Mudskipper King, each drawn from its own body, pattern and fins.
- **A shop and a ledger** — buy bait, upgrade line, reel and charm, sell the
  creel, and watch what the day was worth, fish by fish.
- **Weather and dusk** — wind, passing rain showers that wake the fish, and a
  golden hour when the rare ones bite.
- **Synthesised sound** — splashes, reel clicks and landing chimes, no audio files.

## Controls

| Input | Action |
| --- | --- |
| Hold mouse / SPACE, release | Charge and cast |
| Click / SPACE on the big dip | Strike and hook the fish |
| Hold mouse / SPACE | Reel in |
| A / D or mouse position | Steer with the fish's run |
| 1–4 | Change fishing spot |
| 5–8 / B | Buy bait |
| L | Sell the creel |
| P · M · H · R | Pause · mute · help · restart day |

Every button in the shop panel is clickable, and the big action button follows
the moment: HOLD TO CAST, STRIKE!, HOLD TO REEL.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Node 22.18 or later
runs `main.ts`, which copies `game/` and `screenshots/` to the output
directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/species.js` — the twelve fish, the spots, the bait, fish painting
- `game/src/world.js` — sky, water, scenery and the angler, by time of day
- `game/src/engine.js` — casting, bites, the fight, shop, creel, the day
- `game/src/hud.js` — ledger, shop panel, tension bar, cards and overlays
- `game/src/audio.js` — WebAudio-synthesised river sounds
- `game/src/main.js` — boot, keyboard and mouse input, the frame loop
- `main.ts` — the hand-in program; `vendor/makefun-game.ts` is the kit's copy
- `screenshots/` — four real renders of the game

## License

MIT — see [LICENSE](LICENSE).
