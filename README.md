[![Word Game](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mdcg9911-lab/best-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mdcg9911-lab/best-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Wordforge

Fuse two everyday words into one real word — before the clock runs out.

## The twist

Every word you make must be a real **compound word**: SUN + FLOWER = SUNFLOWER.
Then link your words letter to letter: a word that starts with the last letter
of your last word — SUNFLOWER → RAINBOW — pays double (**CHAIN ×2**). Each
round hides a **SPARK LETTER** worth +50%. A wrong pair costs a spark; lose all
3 sparks and the forge goes cold.

## How to play

1. **Pick** — click one card from each side of the table.
2. **Forge** — if the two parts make a real word, it fuses and scores 10 points
   a letter. Picking the second card forges at once.
3. **Survive** — 3 rounds × 60 seconds. Clear a round's table for a time bonus.

Controls: mouse to click cards · **Enter** forges a picked pair · **H** hint ·
**P** pause.

## Play it

No install, no network: serve `game/` with any static server and open
`index.html` in desktop Chrome, or run `node serve.ts` and open
http://localhost:8080.

## Entry

Built for the [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
bounty on make.fun. `main.ts` (Node 22, standard library only) hands the game
in: it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.
