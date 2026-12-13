# The Glass Reef

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mola000011/glass-reef-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mola000011/glass-reef-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Bounty: [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)

A clear-water fishing day. The cove is glass: every fish is visible swimming
under the surface, so you cast at the shadow you actually want — a Glass
Minnow near the top, an Ember Koi over the coral, or the Glass Leviathan
cruising the deep after dusk. One day runs dawn to night; rarer fish bite
as the light dies, and the day log shows exactly what the day was worth.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no build step, no libraries.

- **Mouse / ← →** aim at a visible fish
- **Hold + release SPACE (or mouse)** to cast — power sets the distance
- **Click / SPACE the instant ! flashes** to strike
- **Hold to reel**, ease off when the fish surges: keep line tension in the
  green or the line snaps
- **Q** sonar ping reveals species and values
- **B** pier shop & day log — Carbon Rod, Prism Lure, Sonar Charm upgrades
- **P** pause · quests pay bonus coins · streaks pay +25%

Eight original species, a quest chain, combo streaks, a shop, a counted
catch log, and a full dawn→night cycle with lantern light at the end.

## Structure

- `game/src/config.js` — species, upgrades, quests, tuning
- `game/src/world.js` — fish AI, cast/bite/reel fight, shop, quests
- `game/src/render.js` — glass-cove canvas rendering, HUD, log, shop
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio bleeps, no audio files
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and fixed-step loop
- `main.ts` + `vendor/makefun-game.ts` — hand `game/` and `screenshots/` in with a dossier

MIT licensed. Original idea, art, sounds and names.
