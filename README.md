# The Last Lighthouse — a point-and-click adventure

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/1WEIpeng1/the-last-lighthouse/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/1WEIpeng1/the-last-lighthouse/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

The lamp is out. The ship comes tonight, and the keeper is too ill to climb
the tower. You are Mara, his apprentice. Light the lamp — before the rocks
find the ship.

## Run it

```sh
node serve.ts
```

Then visit http://localhost:8080 — or just open `game/index.html` in a browser.

## How to play

Open `game/index.html` in a browser (or run `node serve.ts`, then visit
http://localhost:8080). Click a glowing hotspot and Mara walks over and does
the sensible thing. Click an item in your pack to hold it in hand, then click
a hotspot to use it on. The top bar always shows what to do next.

- Mouse: walk & use
- 1–4: pick an item from your pack
- Space / Enter: advance dialogue
- Esc: put the item away
- M: mute sound
- R: play again (after winning)

## The puzzle (9 steps)

1. Go to the cottage and talk to the keeper.
2. Open the bedside drawer — take the brass key.
3. Unlock the wooden chest with the key — take the lens cloth.
4. Take the oil can from the table.
5. Take the matches from the fireplace mantel.
6. Unlock the lighthouse door with the key and climb to the lamp room.
7. Clean the great lens with the cloth.
8. Fill the lamp with oil.
9. Strike a match and light the lamp. The ship is safe.

Wrong-item uses are gently refused, never punished — and Mara says what the
hotspot actually needs (the brass key for the chest and the door, the cloth
for the lens, oil first and then a match for the lamp), so a wrong try still
teaches the puzzle. Every hotspot answers with a line of dialogue, including
the seagull.

## What is inside

- Three painted scenes, all drawn in code: the Cliff Path (storm sea,
  lighthouse, rowboat, gull), the Keeper's Cottage (fireplace, bed, chest)
  and the Lamp Room (great lens, round window, the ship near the rocks).
- A walking character with a lantern, a typewriter dialogue box, a four-slot
  inventory, and synthesized WebAudio sound (clicks, chimes, a fanfare) —
  no audio or image files, nothing loads from the network.
- Seeded ambient randomness (`?seed=N`): the gull, the boat and the flames
  move from one seed, so the same night paints the same way every time.
  Screenshot staging (`?shot=play|cottage|lamp|win`) freezes a fixed frame
  for captures.

## Files

- `game/index.html` — the game page
- `game/src/config.js` — canvas size, scenes, hotspots, items, dialogue
- `game/src/random.js` — seeded random numbers
- `game/src/world.js` — pure game logic (no drawing, no DOM, no sound)
- `game/src/render.js` — canvas painting of every scene and the UI
- `game/src/input.js` — pointer + keyboard
- `game/src/audio.js` — WebAudio synthesis
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — boot + game loop
- `tests/test-world.mjs` — headless logic tests (node)
- `tests/test-browser.mjs` — real headless-Chrome click tests (CDP)

## Tests

- `node tests/test-world.mjs` — full 9-step puzzle chain, wrong-item
  refusals, restart, hotspot lookup. 45 checks.
- `node tests/test-browser.mjs` — real mouse clicks in headless Chrome:
  title → start → cottage → keeper → drawer → key in the pack. 10 checks.

## License

MIT — see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?ref=P7MLQU&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
