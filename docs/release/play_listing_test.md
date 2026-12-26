# Google Play listing test (Dec 26, 2026)

Jeremy (Dec 26): "Build both." About 200 people a day see the game on Play and about 1 in 100 installs it. Play Console's
store listing experiments show a new version to half of the visitors and count who installs and keeps the game.

## Test 1: the first phone screenshot
- Now (A): `play_1_path.png`, "Draw one path".
- New (B): `play_b_1_boss_rule.png`, "Every boss has its own rule", a real Rogue Golemancer fight with its plaque, three
  Minions and a 10-damage path showing "Minions: half". Made by `node build.js --release && node tools/media/play_b.js`
  (docs/release/media, git-ignored; sent to Jeremy Dec 26).
- Variant B's screenshots: play_b_1_boss_rule.png first, then the current 2, 3 and 4.

## Test 2, after test 1 ends: the short description
- Now (A, 77): `Dice roguelike: roll 16 dice, draw one path. Each step hits, blocks or heals.`
- New (B, 80): `Turn-based dice roguelike. Every boss has its own rule to plan your path around.`
One test at a time, so we know which change did it.

## Steps (Play Console > Grow users > Store presence > Store listing experiments > Create experiment)
1. Store listing: Main store listing. Name: "Boss rule screenshot".
2. Target metric: Retained first-time installers. Audience: 50%. Leave the other settings as they are.
3. Variants: 1. Edit the variant's Phone screenshots: upload play_b_1_boss_rule.png and drag it first.
4. Start. Leave it until Play says one version won, or about 4 weeks.

## What to expect
At ~2 installs a day, Play needs weeks to call it and may end with "needs more data". Even then it says which version
people installed more; if B is ahead, apply it. A Reddit post or a feature that brings a burst of visitors shortens the test.
