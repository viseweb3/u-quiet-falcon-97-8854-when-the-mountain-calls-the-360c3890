# When the Mountain Calls — Nine Regions, One @, Every Encounter a Choice

[![make.fun bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/viseweb3/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/viseweb3/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original ASCII roguelike for the desktop browser. One adventurer, shown as `@`,
crosses a seeded mountain pass of **nine connected regions**, one keyboard turn at a
time. Each seed sets a single quest — **recover a relic, break a curse, or drive out
a beast** — and a **true clue** points the way. The gear you find gets you past the
danger (crampons cross the icefall, rope crosses the chasm, a lantern reveals intents
in the dark caves), and **the pass is changed when you turn back through it**: storm
rockfalls, spreading ice, hungrier foes. Death ends the run.

## Ordinary encounters are the tactical choice

Every foe **telegraphs its intent** (wolf LUNGE, bandit SHOOT, raven STEAL, goat
HEADBUTT, wraith DRAIN…) and marks the tile it will hit. The encounter panel prices
every answer with exact outcomes given your gear and the ground you stand on: step off
the red tile, strike, shove into a hazard, throw a stone to stun, bait with a ration,
flare the lantern, throw salt, or brace behind a shield. Same wolf, seven different
endings — the gear you carry decides which are cheap.

## Play

Open `game/index.html` via any static server (e.g. `node serve.ts`, then
http://localhost:8080). No network, no library, no external art — original ASCII
glyphs only. Pick a seed with `?seed=123`; the same seed always builds the same
pass, quest and clue.

**Controls:** arrows/WASD/vi-keys move one turn (bump = strike) · `F` strike ·
`T` throw stone (stun) · `G` shove · `B` bait ration · `1` lantern flare ·
`2` salt · `E` eat ration · `.` brace/wait · mouse: click adjacent tile to
step, click anything to inspect · `R` retry seed / `N` new seed after the run ends.

## Source layout

- `game/src/data.js` — nine regions, three quests, gear, foes and intents
- `game/src/world.js` — seeded pass generation, gear gates, true clue
- `game/src/rules.js` — telegraphed intents, priced verbs, quest, changed return, death
- `game/src/render.js` — ASCII map, HUD, minimap, encounter panel, outcome
- `game/src/input.js` — keyboard turns and mouse
- `game/src/shots.js` — screenshot scenes staged through the real rules
- `main.ts` / `vendor/makefun-game.ts` — make.fun kit hand-in (dossier)

Submitted as @oxcaleeev for the make.fun bounty "u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890".

License: MIT (see LICENSE).
