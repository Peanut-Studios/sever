# Game design: Sever

- **Title:** Sever
- **One line:** Five cuts a wave. Whatever you leave whole hits you.
- **Why:** z scrapped Orbit Knight (2026-12-22) and asked for "another geometry wave based game ... void, dark, abstract, brutal", then picked this direction out of four. No spam clicking, no luck, and it has to run light.
- **The one verb: cut.** Drag to aim, let go to cut. The line runs across the whole screen and splits every slab it touches. Numbers are sizes (area / 100). Pieces under 80 shatter.
- **A wave:** slabs slide in and creep toward you. You have five cuts. Time almost stops while you aim, and the aim shows exactly what will happen: dying parts turn solid red, the rest show their new sizes, and the bar shows how hard what is left will hit. After the last cut, everything still whole slams into you for its size. Unused cuts heal 3 each.
- **Limits that make it a puzzle:** the line may not pass through you. Steel edges stop the blade from the front, not from behind. Mirrors turn it.
- **Slabs:** slab, shard (thin, fast), hearted (cut the heart and the whole slab dies), plated (two steel edges facing you), mirror (cannot be cut, turns the blade), and two bosses: The Wall (wave 6, three hearts in a zigzag) and The Monolith (wave 12, five hearts in a ring). No single line takes every heart of a boss.
- **Between waves:** pick one of three upgrades (11 in all): another cut, brittle, bleed, echo, twin edge, rebound, shrapnel, clean work, shove, thick hide, mend.
- **Win / lose:** win by clearing wave 12 (about 5 to 10 minutes), then keep cutting through endless waves that hit harder each time. Lose at 0 health. Best score and wave are saved.
- **Art:** black void, bone outlines, one arterial red that only exists inside things. Huge condensed type (Six Caps). Slabs carry growth rings, cut faces step down through five reds.
- **Feel:** white flash along the cut, a short freeze that grows with the kill count, a shove, slivers, a scar left in the void, a kill count.
- **Sound:** all computed in code. A low machine drone that opens up as the danger grows and goes under water while you aim.
- **Out of scope:** meta progression, more than one player, story.
- **Playtest bot:** tries many lines through the real preview and takes the best. A careful bot (140 lines per cut) wins about 9 runs in 10, a hasty one (4 lines) about 1 in 4, random cuts almost never. The playtest pins that spread.
