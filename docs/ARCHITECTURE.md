# How Sever fits together

| File | Job | DOM |
| --- | --- | --- |
| `data.js` | every number: rules, waves, upgrades | no |
| `geo.js` | polygons: split, area, chord, overlap. Point `i` carries the flag of edge `i` to `i+1`: skin, raw (cut open) or steel | no |
| `logic.js` | `Game`: phases, the blade, what a cut does, movement, damage, picks | no |
| `bot.js` | the playtest bot, also plays behind the title | no |
| `scene.js` | draws the board on one 2D canvas | yes |
| `audio.js` | computes and plays every sound (`RECIPES` run in Node for the tests) | playing only |
| `ui.js` | counters, title, picks, endings | yes |
| `main.js` | input, time, screens | yes |

## Rules
- Phases: `enter` (slide in), `fight`, `reckon` (what is left comes for you), `pick`, `over`, `won`.
- One cut: `blades()` gives the paths, `resolve()` says what they do without changing anything, `land()` applies it. The preview, the bot and the real cut all go through `resolve()`, so the preview is never wrong.
- Every slab is convex, and cutting a convex shape gives convex shapes, so overlap and clipping stay simple.
- Events (`game.take()`): `wave, fight, cut, die, tally, chip, refund, hit, reckon, clear, over, won, pick`.

## Runs light
- Slabs never overlap, so each color is one path for all of them. No blur, no filters, no WebGL.
- Real elapsed time drives the rules. Above about 116 Hz the game draws every second (or third) refresh, never a time-based cap, which gives uneven frames.
- Nothing is drawn while a menu is open or the tab is hidden. The canvas is at most 1920 wide, and drops to one pixel per point if drawing is slow.
- The smoke test prints the frame cost of the busiest waves and fails above 16 ms on a CPU.
