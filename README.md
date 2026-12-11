# Emberdeep Delve

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/hannya1/roguelike-deckbuilder-01/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/hannya1/roguelike-deckbuilder-01/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)

**Emberdeep Delve** is an original roguelike deckbuilder: Wren, a lamp-keeper, descends the living Emberdeep to relight the Heartforge. Turn-based card combat with 3 Ember per turn, a 10-card starting deck, Burn-combo synergies, enemy intents you can read and plan around, and a branching 3-floor map of combat, elite, rest, shop, event, treasure and boss rooms — ending in a fight with the Hollow King.

Built for the [make.fun bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600) "Make the best roguelike deckbuilder game". All art is drawn as canvas vector shapes; no external assets, no network, no libraries.

## How to play

- Serve the game locally: `node serve.ts`, then open http://localhost:8080
- Or open `game/index.html` directly in a desktop browser (ES modules need a server for local files, so the server is the reliable route).
- Click a card, then click a target enemy (or yourself for skills). End Turn when done. Keys: `1-9` play a card, `Space`/`Enter` end turn, `M` map, `D` deck view, `Esc` close overlays.

## How to hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
