# Dungeon Scramble: store listing draft

Drafted Oct 21, 2026 from build 1.41.76, text revised Oct 23 to match the press kit; Nov 9: counts rechecked on 1.42.72 (unchanged), Dodge became Sidestep, Wanted posters line added, Play image specs added (content counts read from `src/data.js` and `src/depth.js`). Recount before submitting if content changes. Character counts were measured with a script (spaces included). Apple and Google count characters, not bytes; the em dash is avoided so nothing counts double anywhere.

## Content counts used (build 1.41.76)

| Content | Count | Source |
|---|---|---|
| Origins | 4: Dwarf, Gnome, Halfling, Pixie (some unlock by playing) | `ORIGINS` |
| Classes | 4: Armsmaster, Guard, Dungeoneer, Arcanist (Debug class excluded) | `CLASSES` |
| Floors | 3 (Floors 1-2 end in one of 3 bosses each; Floor 3 ends in one of 3 Big Bosses) | `FLOORS`, `BIG_BOSSES` |
| Monsters | 37 enemies + 12 traps (unique names across the 3 floors) | `FLOORn_ENEMIES`, `FLOORn_TRAPS` |
| Bosses | 9 (6 floor bosses + 3 Big Bosses) | `FLOORn_BOSSES`, `BIG_BOSSES` |
| Shrines | 32 (11 / 11 / 10) | `FLOORn_SHRINES` |
| Loot dice | 56 (20 Alloy, 20 Gilded, 16 Magic) + 6 basic dice | `ALLOY`, `GILDED`, `MAGIC`, `BASIC_DICE` |
| Relics | 27 (4 of them origin relics earned by winning) | `RELICS` |
| Depth | 10 modifiers; max depth 28 if every rank is taken (shown as Depth 0 to 28; Rationing rank 2 costs 2 since 1.42.167) | `DEPTH_MODS` |

## App name (max 30)

**Dungeon Scramble** (16)

## App Store subtitle (max 30)

**Dice-Path Roguelike Crawler** (27)

Alternates: "Roguelike Dice-Path Dungeon" (27; repeats "Dungeon" from the name, which wastes keyword weight), "Trace Dice Paths, Beat Monsters" (31, one over: would need "Trace Dice Paths, Beat Foes", 27).

## Google Play short description (max 80)

**Roll a 4x4 tray of dice, trace one path, and smash through the dungeon.** (71)

## Promotional text (App Store, max 170)

**Roll the dice, draw your path, kick in the door. A roguelike dungeon crawl with telegraphed fights. Two floors free; the rest is one purchase. No ads.**

Promotional text can be changed without a new build: use it later for launch news or a sale.

## Full description (max 4000; this draft 1420)

Wording follows Jeremy's Oct 23 press-kit edits ("activates its face" became "takes effect, in order" on Nov 5), telegraphed fights, class "skill", "three dungeon floors", rounded "50+ / 20+" counts, no "second phase", no story section.

```
Kick in the door. Roll your dice. Find the path.

Dungeon Scramble is a turn-based roguelike. Your dice land in a 4x4 tray, and you trace one path through neighboring dice. Each die you step on takes effect, in order: Hit, Block, Heal, Combo, Boost, Freeze and more. Monsters always show their next move, so you can plan around it. Maneuver faces like Leap, Sidestep and Pivot bend the rules of the path. Chain them in the right order and a modest roll becomes a monster-flattening turn. Block the big hit, freeze the wind-up, or burst it down before it lands. Wanted posters on the wall pay out for daring routes.

WHAT'S INSIDE
- 4 origins (Dwarf, Gnome, Halfling, Pixie) and 9 classes: 4 to start and 5 to unlock, among them a Ranger with Pointer, a gray schnauzer who boosts the dice around him. Each class has its own zone of the tray and a once-per-turn skill
- 36 achievements, with bronze, silver and gold milestones
- 3 dungeon floors with 37 monsters, 12 traps and 9 bosses, including 3 Big Bosses
- 56 six-sided loot dice to find, equip and unlock as starting boons
- 28 relics and 32 shrines to discover
- Camps where you choose to rest or train your dice
- Depth: 10 stackable difficulty modifiers, with class badges and dice finishes to earn

Expect monsters like the Anti-Euclidean Space, the Gnomeowners Association and Extruzeon, Co-consul of Waste.

FAIR PRICE, NO ADS
The first two floors are free to play, start to finish. One purchase unlocks the Full Dungeon for good. No ads, no energy timers, no account. Your progress stays on your device, and the game plays offline.

Designed by Jeremy and Katlynn, who first built it as a board game.
```

Claims check: "you always see / show their next move" = the face-off next-turn chips (`enemyNextTurnPreview`); "unlock as starting boons" = 3 copies rule; "rest or train your dice" = the camp fire is Rest OR Train; "plays offline" = true for the web build (service worker) and the native app, apart from the store purchase itself; "50+ loot dice" (56) and "20+ relics" (27) are deliberately rounded (Jeremy, Oct 23). [CONFIRM what exactly Floor 1 free includes, e.g. all four classes or only some, and update "The first two floors are free to play, start to finish."]

## App Store keywords (max 100)

```
roguelike,roguelite,dice,path,puzzle,crawler,loot,relic,boss,strategy,turn based,offline,math,grid
```
(98)

No words from the name ("dungeon", "scramble"). Apple also indexes the subtitle, so with the subtitle above "dice", "path", "roguelike" and "crawler" are counted twice; to widen reach, swap them for e.g. `fantasy,rpg,tactics,board` (`roguelite,puzzle,loot,relic,boss,strategy,turn based,offline,math,grid,fantasy,rpg,tactics,board` = 96). No trademarks (no Boggle, Slay the Spire, Balatro, D&D or other game names).

## Categories

- **App Store:** primary Games; game subcategories **Role Playing** (primary) and **Strategy** (secondary). Alternative: Puzzle + Board.
- **Google Play:** category **Role Playing** (alternative: Strategy). Tags to pick in Play Console: Roguelike, Dungeon crawler, Turn-based, Fantasy, Offline, Single player.

## Age rating notes

Questionnaire answers this build supports:
- **Violence:** cartoon or fantasy violence, infrequent/mild. Turn-based dice combat against fantasy monsters; damage is shown as numbers, health bars and shakes; no blood, gore or realistic violence; no human-on-human violence beyond fantasy adventurers.
- **Horror/fear themes:** none to mild (creepy-eyed minion dice, skeleton and fungus monsters, cartoon style).
- **Gambling:** none. Dice are game pieces; there is no betting, wagering, casino play or paid random rewards (answer "No" to simulated gambling).
- **Language, sexual content, drugs, alcohol, tobacco:** none. Note for reviewers: some monster names are puns on real words (e.g. "Leper Colonizers", "Unauthorized Transfusion", "Ergot Eruption"); none depict drug use. [CHECK the full names sheet once before submitting.]
- **User-generated content / chat / sharing:** none. A typed character name stays on the device.
- **In-app purchases:** yes, one non-consumable unlock ("Full Dungeon", $4.99 on phones: Jeremy, Dec 5).
- **Ads:** none.

Expected results: Apple 9+ (infrequent/mild cartoon or fantasy violence); IARC (Google Play) likely PEGI 7 / ESRB Everyone 10+ or Everyone. [CONFIRM after completing the questionnaires.]

## Privacy answers (for App Store "App Privacy" and Google Play "Data safety")

From the play-data code (see `docs/release/privacy.html`). Only applies because of the optional, opt-in play data:
- **Apple App Privacy:** declare **Usage Data > Product Interaction** (run events) and **Diagnostics > Other Diagnostic Data** (error messages; Crash Data too if you prefer to be broad). The random play-data id is generated by the app, not a device-level id like the IDFA/IDFV, so it is usually not "Device ID"; Apple's closest box is **Identifiers > User ID**. [DECIDE using Apple's current definitions.] For every type: **Not linked to you**, **Not used for tracking**, purpose **Analytics** (and App Functionality for diagnostics).
- **Google Play Data safety:** collects **App activity > Other actions** (gameplay events), **App info and performance > Crash logs / Diagnostics**, **Device or other IDs** (random app id). Collection is **optional** (user can choose); **not shared** with third parties (Google as the developer's own processor counts as a service provider, not sharing); **encrypted in transit: yes** (HTTPS); **users can request deletion: yes** (by email with the device id).
- Privacy policy URL: https://dungeonscramble.com/privacy (publish `docs/release/privacy.html`).


## Google Play images (Nov 9, build 1.42.72)

Made by `node tools/media/shots.js all && node tools/media/play.js` (release build), output in `docs/release/media/` (git-ignored; send from there):
- **Phone screenshots, 1080x1920 (9:16):** `play_1_path.png` (Draw one path), `play_2_boss.png` (Read the boss's next move), `play_3_shrine.png` (Shrines, relics and loot), `play_4_victory.png` (Conquer three floors). Play needs 2-8; it rejects images whose long side is more than twice the short side, so the 1290x2796 App Store shots (`appstore_*`) can't be used on Play.
- **Feature graphic, 1024x500:** `play_feature_1024x500.png` (cover art with its logo on the right, "Draw one path. Every step counts." on the left).
- **App icon, 512x512:** `app/www/icon-512.png` (made by `tools/app/icons.py`).

## Age rating (IARC), Dec 12, 2026
Rated through Google Play's questionnaire on Dec 12. **IARC Global Rating ID: 63e00b69-1cd3-8a8a-86f0-3fd8aa897dc5**
(product title "Dungeon Scramble: Dice Crawler"). Other IARC storefronts (e.g. Microsoft Store, Nintendo eShop) accept this ID
instead of a new questionnaire. Steam and Apple don't use IARC; they have their own forms.
