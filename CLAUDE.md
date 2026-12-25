# Game repo rules

This repo is one small game made from the studio web template (`MiBingy/web-game-template`). Read `GAME.md` first: it is the design and the scope.

## Scope
- z picked this direction ("void, dark, abstract, brutal") on 2026-12-22 as Orbit Knight's replacement. One core verb (cut), a 12-wave run of about 5 to 10 minutes. `GAME.md` is the scope.
- z rejects spam clicking and luck: cuts are few, and the aim preview always tells the exact truth. Keep it that way.
- Cut features before cutting polish. If it is not in `GAME.md`, it is out of scope.
- `docs/ARCHITECTURE.md` is the contract between modules. Change it together with the code.

## Stack and layout
- Plain JavaScript ES modules, HTML and CSS. No bundler, no framework, no build step: `game/` is the web build.
- Keep the rules pure and runnable in Node (`data.js`, `geo.js`, `logic.js`, `bot.js`: no DOM).
- `window.__pw` exposes the game for the browser smoke test. Keep it working.

## Look (this game: black void, bone outlines, one arterial red; NOT pixel art)
- Red exists only inside things: cut faces, hearts, damage, and the button you should press. Nothing else is red.
- Six Caps for anything loud (40 px and up only), Archivo for sentences. After adding a character outside plain ASCII, run `tools/fonts.sh`.
- Everything sits on a fixed 1280x720 stage scaled to the window. All art is drawn in code.
- It must run cool (z's PC fans): see "Runs light" in `docs/ARCHITECTURE.md`. No blur, filters or full-screen effects.
- Every asset not made in this repo gets a line in `CREDITS.md` with its source and license.

## Balance
- `node tools/balance.mjs [runs]` prints win rates for careful, average, hasty and random bots. The playtest pins the spread.

## Done means
- `tools/verify.sh` passes: syntax check, the playtest (rules and bot runs), the web build (under 10 MB) and the browser smoke test, where the bot plays a whole run by clicking the real interface with no script errors.
- Look at the screenshots in `build/screens/` before calling a visual change done.
- The playtest bot (`game/js/bot.js`) still plays the real mechanic. When the mechanic changes, update the bot and keep (or add) checks. Never delete a check to get green.
- `itch/cover.png` (630x500) is up to date: run `node tools/cover.mjs` after art changes. The studio PC uploads it to itch.io by itself within 15 minutes of the change reaching `main`, so never ask the person to upload it.
- `itch/embed.json` holds the itch.io embed size (default 1280x720). Keep it matching the game's layout; the studio PC applies it to the itch.io page automatically.
- `itch/page.json` is the itch.io store page: `tagline`, `genre` (action, adventure, puzzle, platformer, shooter, simulation, strategy, survival, rpg, other, ...), up to 10 `tags` (itch.io tag slugs people search, such as `roguelite` or `pixel-art`; not the genre or platform) and `description` (blank lines split paragraphs, `## ` starts a heading, `- ` lines make a list). Write it from `GAME.md`. The studio PC applies it automatically.
- `itch/devlog/YYYY-MM-DD-short-name.md` tells players about an update. Add one in the same change whenever the game is public on itch.io and a player would notice what is new or fixed. Leave it out for internal, docs or store page work and before the game is public. The studio PC publishes it as an itch.io devlog by itself once that build is live, so never post by hand. The file starts with a `---` line, `title: ...`, `type: general` (`major` only for real new content, never for fixes) and another `---` line, then the text (same markup as the `page.json` description, plus `**bold**`). Keep it short and in plain words for players: what changed and what they had complained about. Only claim what this update contains and you have checked, and name known problems that are still open. One file per update; a posted file is never posted again.
- Work on a `claude/*` branch and push it. A green build of the branch ships it: `automerge.yml` merges its PR, or opens one itself (or merges the branch straight into main) when none is open, and `main` auto-ships to itch.io. Open a PR when your session can; it is fine if it cannot. Never ask the person to click or merge. To keep a branch from shipping, open it as a draft PR or label its PR `hold`.

## Git
- Small commits with plain messages. PR description: what changed, how it was verified (paste the playtest output).
