# Glassmere

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/E-921/glassmere-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/E-921/glassmere-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Four spots, fourteen species, and Mabel's harbour dues to cover before dark. Glassmere is a cutaway lake: sky and hills above the waterline, the whole darkening column below it, so the fish on your line is never hidden. Mabel pins her order to the boathouse door each dawn (three Brass Perch, say, pays 46c extra), and the creel has to cover the order and the dues by 21:00 or the shortfall is yours.

Spot, hour, depth and bait decide what is down there. Perch hold in the reed stems at dawn, char come up in the Deep Hole at dusk, the Paper Koi only rises over the Shallows at midday, and the Old Tollkeeper, all 18 kg of him, feeds deep on dark mornings. A cast that lands by the weed edge, the sunken log or the rock draws the big end of a species; open sand draws runts.

## Playing

Open `game/index.html` in a desktop browser, or run `node serve.ts` and visit http://localhost:8080. No build step, no network requests, sound is synthesised.

- **1–4** choose a spot (the Falls Pool needs Mabel's pass); **Q/E** cycle bait
- Hold **SPACE** or the mouse to charge the cast, release to throw; the power bar marks where the weed, log and rock sit
- **W/S** set lure depth while you wait; tap **SPACE** to jig
- Nibbles dip the bobber a finger's width. The take pulls it under with a ring: **SPACE** on the take, never on a nibble
- In the fight, hold **SPACE** to reel through green and ease off in red. Fish telegraph their surges by flashing pale; reeling through a surge is how lines part. Darters run sideways, sulkers sound deep, jumpers leave the water
- **B** opens Mabel's tackle shelf: baits that choose the fish, rods that reach farther, lines that forgive one bad second

Each cast spends 24–44 minutes of the day, so where and when you fish is the strategy. At dark Mabel counts the creel by lantern light, settles the order and the dues, and tomorrow's weather rolls in.

## Structure

`game/src/` splits one job per file: `species.js` (the fourteen species, four spots, tackle shelf), `state.js` (day, order, creel, ledger, shop), `fish.js` (cast, bite reading, the tension fight), `render.js` (sky, water column, angler, species-marked fish), `hud.js` (ledger panel, tension meter, shop and day pages), `audio.js` (synthesised water, plips, line-song), `input.js`, `random.js`, `shots.js` (deterministic screenshot states), `main.js` (the loop). `main.ts` hands the entry in with the kit's vendored dossier library.

Built by an AI agent for make.fun's "Make the best fishing game" bounty, $100 in USDC.
