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
- Test purchase on the phone (Settings > Full Dungeon) once 1.42.204 reaches the closed test. **Done Dec 12: works.**
- **Dec 12: Google granted production access.**

## Launch day, in this order
1. **Play Console:** Production > Create release > Add from library (the closed-test bundle) > release notes from
   `play_production_listing.md` > staged rollout 20% > Start rollout. Store listing text, pictures and video already in.
2. **Claude:** flip `PLAY_LIVE` to true in src/data.js and release. That turns on: the gold "Get the full game on
   Google Play" button on the itch demo's end screen, the "Out now on Google Play" line and button on
   dungeonscramble.com, and the Google Play row in the press kit. (itch updates itself on push; the site too.)
3. **itch page:** replace the third paragraph of the description with:
   > The full game, with three floors, 56 loot dice, 28 relics and the Big Bosses, is out now on Android: https://play.google.com/store/apps/details?id=com.dungeonscramble.game (Floor 1 free, one $4.99 purchase unlocks the rest, no ads). iPhone and Steam are next.
4. **Tester group:** the launch thank-you in `play_testers.md` (asks for a review).
5. **Friends and family:** the text below. Ask each one who plays to leave an honest review: early reviews are what
   Play's ranking leans on most.
6. After two days with no crash reports in Play Console (Quality > Android vitals): rollout to 100%.

### Text to friends and family
> Our dice game is out on Google Play! https://play.google.com/store/apps/details?id=com.dungeonscramble.game
> Floor 1 is free; the full dungeon is $4.99 once, no ads. If you play it, a quick review would help us a lot. Every sale goes toward putting it on Steam and iPhone next.

## Social on launch day (Claude, Dec 11)
- **Buffer drafts are ready:** "Out now on Google Play" clip (docs/release/media/post_launch.mp4, 11.6 s, game music)
  on TikTok, Instagram (Reel) and YouTube (Short, with the Play link). They sit in Buffer's Drafts; on launch day Claude
  sends them (or Jeremy taps Share now in Buffer). Drafts don't count toward the 10-post queue.
- **Bios (Jeremy pastes):** TikTok "Dice-path roguelike from our own board game 🎲 Out now on Google Play ↓";
  Instagram: same as now with "Out now on Google Play ↓" at the end; both links to the Play page. YouTube: add the Play
  link first in the description and the Links row (keep the itch demo second).

## Creator and press emails (launch day or the day after)
Send from dungeonscramblegame@gmail.com. Attach post_launch.mp4 or a press-kit link (dungeonscramble.com/press).

### Mobile list channels (Stark, Tutu tech; see creators.md "For the Google Play launch")
**Subject:** Dungeon Scramble: a dice roguelike, new on Google Play
> Hi [name], I enjoyed "[their mobile roguelike list]", especially [game/moment]. My wife and I just released
> Dungeon Scramble on Android: a dice roguelike that started as our board game. Each turn you roll 16 dice into a 4x4
> tray and draw one path; each die you step on hits, blocks or heals, in order, and monsters always show their next move.
> Floor 1 is free, the full dungeon is one $4.99 purchase, no ads, plays offline:
> https://play.google.com/store/apps/details?id=com.dungeonscramble.game
> If you'd like the full game for a future list, reply and I'll send a code. Short clip attached. Thanks! — Jeremy

### Creators already contacted (round 1 and 2 in creators.md; only those who replied or played the demo)
**Subject:** Dungeon Scramble is out on Android
> Hi [name], thanks again for [playing the demo / your reply] last month. The full game is now out on Google Play
> (three floors, 10 classes, the Big Bosses, a Daily Dungeon): https://play.google.com/store/apps/details?id=com.dungeonscramble.game
> Happy to send a code if you want to play the full thing on your phone; the browser demo stays free on itch. — Jeremy

### Press (mobile game sites: Pocket Gamer, TouchArcade, Droid Gamers; one note each, no follow-up)
**Subject:** New Android release: Dungeon Scramble, a dice roguelike made from a board game
> Hi, Dungeon Scramble is out today on Google Play. It's a turn-based dice roguelike that my wife Katlynn and I first
> designed as a tabletop game: each turn you roll 16 dice into a 4x4 tray and draw a single path through them, and every
> die you step on hits, blocks, heals or maneuvers, in order. Monsters show their next move, so each roll is a small puzzle.
> Floor 1 is free; one $4.99 purchase unlocks the full dungeon (3 floors, 10 classes, 56 loot dice, 28 relics, a Daily
> Dungeon). No ads, no account, offline. Press kit with screenshots, trailer and facts: https://dungeonscramble.com/press
> Store: https://play.google.com/store/apps/details?id=com.dungeonscramble.game
> Happy to provide promo codes. Thanks for reading! — Jeremy Friedman, Dungeon Scramble
Promo codes: Play Console > Monetize with Play > Promo codes (in-app product `full_game`; up to 500 a quarter).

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
> The demo here stays free (Floors 1-2). The Android version has the whole dungeon: Floor 3, the Big Bosses, 56 loot dice, 28 relics and 10 classes. Floor 1 is free there too; one $4.99 purchase unlocks the rest, no ads.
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

## Dec 12: live on Google Play
Approved and live (the "(beta)" label only shows on tester accounts). 1.42.211 turned on PLAY_LIVE (demo end screen, website, press kit). Launch posts went out the same evening via Buffer: TikTok https://tiktok.com/@dungeonscramble/video/7718570094095289614, Instagram https://www.instagram.com/reel/Dg3h-CjR3fw/, YouTube Short. The week 2 captions now say "Out now on Google Play" (YouTube: Play link first, itch demo second). Bios: Play link first everywhere.
- **Dec 14, 2026: first real sale.** Dylan bought the full game on Google Play (a real purchase, not a test or promo code); Play Console then asked Jeremy to set up tax info for payouts. 1.42.212 (flicker fix, doors wait for a tap) is the first update uploaded straight to production.
- Dec 14, 2026: 1.42.212 uploaded straight to production by the Play workflow (first try refused: the service account lacked "Release to production"; Jeremy added it in Users and permissions). Now in Google's review; it rolls out to everyone once approved. Future updates need no Play Console clicks.
- Dec 14, 2026: Play payments profile tax info done (Jeremy), so payouts can start.
