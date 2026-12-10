# Google Play launch: earn the Steam and Apple fees (Dec 10, 2026)

**Goal (Jeremy, Dec 10):** the Play release pays for Steam ($100 per game, returned after $1,000 of Steam sales) and
Apple ($99 a year): about **$200**. At $4.99 Google keeps 15% (if the account is in the 15% service-fee tier; 30%
otherwise), so a US sale nets about $4.24 and a sale abroad a bit less (local prices include sales tax): **about 50
sales** (about 60 at 30%). Google pays monthly, around the 15th, for the month before.

Counted in the Tracking table of `outreach.md` (Play sales: Play Console > Monetize with Play > Overview / Orders).
Play data (players who share): `unlock_offer` = the $4.99 screen shown, `unlock` with how `purchase` = bought,
`store_link` = a demo player tapped "Get the full game on Google Play".

## Before launch (Jeremy)
- Play Console: check the account is in the **15% service fee** tier (it is opt-in; look under the developer account's
  settings for "15% service fee" / account group). Worth up to $0.75 a sale.
- Test purchase on the phone (Settings > Full Dungeon) once 1.42.204 reaches the closed test.

## Launch day, in this order
1. **Play Console:** Production > Create release > Add from library (the closed-test bundle) > release notes from
   `play_production_listing.md` > staged rollout 20% > Start rollout. Store listing text, pictures and video already in.
2. **Claude:** flip `PLAY_LIVE` to true in src/data.js and release. That turns on: the gold "Get the full game on
   Google Play" button on the itch demo's end screen, the "Out now on Google Play" line and button on
   dungeonscramble.com, and the Google Play row in the press kit. (itch updates itself on push; the site too.)
3. **itch page:** replace the third paragraph of the description with:
   > The full game, with three floors, 56 loot dice, 27 relics and the Big Bosses, is out now on Android: https://play.google.com/store/apps/details?id=com.dungeonscramble.game (Floor 1 free, one $4.99 purchase unlocks the rest, no ads). iPhone and Steam are next.
4. **Tester group:** the launch thank-you in `play_testers.md` (asks for a review).
5. **Friends and family:** the text below. Ask each one who plays to leave an honest review: early reviews are what
   Play's ranking leans on most.
6. After two days with no crash reports in Play Console (Quality > Android vitals): rollout to 100%.

### Text to friends and family
> Our dice game is out on Google Play! https://play.google.com/store/apps/details?id=com.dungeonscramble.game
> Floor 1 is free; the full dungeon is $4.99 once, no ads. If you play it, a quick review would help us a lot. Every sale goes toward putting it on Steam and iPhone next.

## Launch week (one a day; answer comments the same day)
| Day | Where | What |
|---|---|---|
| 1 | Tester group, friends and family, itch devlog | thank-you post; text above; devlog below |
| 2 | r/AndroidGaming (check the rules: developer posts usually need a flair or a set day) | text post below |
| 3 | r/roguelites | "Out now on Android" with clip_turns.mp4 |
| 4 | Discord: the 2-3 playtest / self-promo channels used Dec 10 | one line + Play link + clip_turns_small.gif |
| 5 | r/IndieGaming | video post, clip_turns.mp4, title below |
| 6 | r/RoguelikeDev Sharing Saturday (if it falls on a Saturday) | dev story: board game to Play Store |
| 7 | Numbers: sales, installs, reviews; decide on a launch sale if under 15 sales |

### itch devlog (Day 1)
**Title:** The full game is out on Android
> Dungeon Scramble is out on Google Play: https://play.google.com/store/apps/details?id=com.dungeonscramble.game
> The demo here stays free (Floors 1-2). The Android version has the whole dungeon: Floor 3, the Big Bosses, 56 loot dice, 27 relics and 10 classes. Floor 1 is free there too; one $4.99 purchase unlocks the rest, no ads.
> Every sale goes toward the Steam and iPhone versions. Thank you for playing the demo!

### r/AndroidGaming (Day 2)
**Title:** [Dev] Dungeon Scramble: a dice-path roguelike, Floor 1 free, no ads
> My wife and I turned our board game into a phone game. Each turn you roll 16 dice into a 4x4 tray and draw one path: each die you step on hits, blocks or heals, in order. Monsters always show their next move, so every roll is a small puzzle.
> Floor 1 is free to play start to finish; one $4.99 purchase unlocks the full dungeon (3 floors, 10 classes, 56 loot dice, a Daily Dungeon). No ads, no account, plays offline.
> https://play.google.com/store/apps/details?id=com.dungeonscramble.game
> Happy to answer anything about the design.

### r/IndieGaming (Day 5)
**Title:** Our board game is now a dice roguelike on Android: roll 16 dice, draw one path

## If sales are slow (after week 1)
- **A launch sale** on Play (Monetize > Products > the purchase option > a temporary price, e.g. $2.99 for a week).
- **Bring Steam forward:** the $100 comes back after $1,000 of Steam sales, and a PC demo already exists (`--steam --demo`).
- **Look at the funnel in the play data:** unlock screens shown vs purchases (is it the price?) against demo players
  tapping the Play button (is it traffic?).
