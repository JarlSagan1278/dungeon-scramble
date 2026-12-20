# Google Play production listing, paste-ready (Dec 3, 2026, build 1.42.183)

For Play Console > Grow users > Store presence > Main store listing, before applying for production (Dec 8-9). Dec 20: Jeremy updated the live listing to this text (two floors free, 1.42.222). Older
draft and age-rating, privacy and category answers: docs/release/store_listing.md (still valid). Wording rules: "each die
you step on hits, blocks or heals, in order"; never "every die fires"; no "free", "best" or "#1" in the title.

## App name (max 30)
```
Dungeon Scramble: Dice Crawler
```
(30) Study E: the name alone never matches a "dice" search, and Play weighs the title most. Fallback if Google objects
to the suffix: `Dungeon Scramble` (16).

## Short description (max 80)
```
Dice roguelike: roll 16 dice, draw one path. Each step hits, blocks or heals.
```
(77) Puts "dice roguelike" first, where search weighs it most.

## Full description (max 4000)
```
Roll your dice. Draw one path. Every step counts.

Dungeon Scramble is a turn-based dice roguelike. Each turn, sixteen dice land in a 4x4 tray and you draw one path through them. Each die you step on hits, blocks or heals, in order, so the order you choose is the strategy. Monsters always show their next move, and bosses warn you a turn early, so every roll is a small puzzle: finish the fight now, or block the big hit?

Maneuver faces like Leap, Sidestep and Pivot bend the rules of the path. Boost doubles the next die. Combo grows with the attacking dice beside it. Chain them right and a modest roll becomes a monster-flattening turn.

WHAT'S INSIDE
- 4 origins and 10 classes: 4 to start and 6 to unlock, including a Ranger with Pointer, a gray schnauzer who gives +1 to the dice around him. Each class has its own zone of the tray and a once-per-turn skill.
- 3 dungeon floors with 37 monsters, 12 traps and 9 bosses, including 3 Big Bosses
- 56 six-sided loot dice to find, equip and unlock as starting boons
- 28 relics and 32 shrines
- Camps where you choose to rest or train your dice
- The Daily Dungeon: the same dungeon for everyone each day, one scored try, a result to share
- Guild Rank: every run earns renown toward a permanent rank, with a starting gift at each step
- Depth: 10 stackable difficulty modifiers for when the dungeon gets easy
- 37 achievements

FAIR PRICE, NO ADS
The first two floors are free to play, start to finish. One purchase unlocks the full dungeon for good. No ads, no energy timers, no account. Your progress stays on your phone, and the game plays offline.

Made by Jeremy and Katlynn Friedman, from the board game we designed together.
```

## Release notes for the production release (Dec 10; max 500, this is 432)
Paste into the production release's "Release notes" box when promoting from Closed testing (the promoted release keeps the testers' notes otherwise).
```
Dungeon Scramble is here!
Roll 16 dice, draw one path, and each die you step on hits, blocks or heals, in order. Monsters show their next move, so every roll is a small puzzle.
- Floors 1 and 2 are free; one purchase ($4.99) unlocks the full dungeon for good
- 10 classes, 56 loot dice, 28 relics, 9 bosses
- Daily Dungeon, Guild Rank and Depth challenges
No ads, no account, plays offline. Thank you to every tester who helped get it here!
```

## Graphics
- **Phone screenshots (1080x1920):** `play_1_path.png`, `play_2_boss.png`, `play_3_shrine.png`, `play_4_victory.png`
  (remade Dec 9 on 1.42.204, victory without the loot rain: `node build.js --release && node tools/media/shots.js path,boss,shrine,victory && node tools/media/play.js`;
  in docs/release/media/, git-ignored).
- **Feature graphic (1024x500):** `play_feature_1024x500.png`. **Icon (512x512):** `play_icon_512.png`.
- **Video (Dec 13):** the re-rendered trailer, https://youtu.be/jHe-jtdhSwo (37 s, landscape; replaced the Nov 25 cut JPX5PqwpdOg, whose damage counter showed negative thousands). Play takes a plain YouTube link, not a Shorts link; keep the video public or unlisted, with ads off.

## Settings to check
- Category: Role Playing (or Strategy); tags: Roguelike, Dungeon crawler, Turn-based, Fantasy, Offline, Single player.
- In-app product `full_game` ("Full Dungeon"), $4.99 (Jeremy, Dec 5), one-time. Payments profile verification was pending on Dec 5.
- Contains ads: No. Data safety and content rating: as answered in store_listing.md.
- Release notes for the production release: app/play-whatsnew/whatsnew-en-US (rewrite for launch day).
