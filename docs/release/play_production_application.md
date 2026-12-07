# Google Play: apply for production, paste-ready answers (Dec 7, 2026, build 1.42.202)

Where: Play Console > Dashboard > "Apply for access to production" (the box unlocks once the closed test shows
**12 testers opted in for 14 days**; on Dec 6 it read 11 days, so expect Dec 8 or 9). Google's review takes up to
~7 days. The question wording below is from memory of Google's form and may differ a little; the answers fit either way.
Be plain and specific: Google rejects vague or copy-paste answers.

---

## Part 1: About your closed test

**How did you recruit users for your closed test?**
```
Three ways. First, friends and family who already played the web version of the game (it started as a board game my wife and I designed). Second, players of our free web demo who offered to help. Third, tester-exchange communities (r/AndroidClosedTesting, r/TestersCommunity and "12 testers" Google Groups), where I tested other developers' apps for the full 14 days in return. Everyone joined through our Google Group and the Play opt-in link.
```

**How easy was it to recruit testers?** Neither easy nor difficult (friends came quickly; the last few needed exchanges).

**Describe the engagement you received from testers.**
```
33 people joined the tester group, about 25 installed the app, and 12 or more stayed opted in for the whole 14 days. Installed devices held steady at about 20 across the US, Germany, Brazil and Belgium. Testers who turned on the optional "Share play data" setting sent anonymous run records (rooms reached, turns, how a run ended), so we could see where players got stuck, not just what they told us. Several testers played many runs, unlocked new classes and sent detailed written notes.
```

**Summarize the feedback you received and how you collected it.**
```
We collected feedback by email, by replies in the tester group and Reddit threads, from written notes testers sent after playing, and from the opt-in anonymous play data. Main points: it was hard to get back to the main menu after a win; the quest sign could be hidden behind large monster art; one class skill could change a die already in the path (an exploit); new players who skipped the tutorial made one-die moves and lost early; the first boss-like enemy on Floor 1 killed many beginners; some effects stuttered on budget phones; testers wanted tiered achievements and more classes. Testers also told us what they enjoyed: planning a path around the enemy's shown next move, and the class unlocks.
```

## Part 2: About your app or game

**Who is the intended audience?**
```
Teens and adults (mild cartoon fantasy combat, no blood) who like turn-based strategy, puzzle and roguelike games such as dice and deck-building games, and board-game players. It suits short sessions on the phone: a fight takes a few minutes and a run 20 to 40 minutes, playable offline.
```

**How does your app provide value to users?**
```
Dungeon Scramble is a strategy puzzle in every turn: sixteen dice land in a 4x4 tray and you draw one path through them, and each die you step on attacks, blocks or heals in order. Enemies always show their next move, so luck is in the roll but the win comes from planning. It has 10 classes, 37 achievements, a Daily Dungeon that is the same for everyone, and difficulty levels for experienced players. No ads, no account, no energy timers, and it works offline. Floor 1 is free; one purchase unlocks the full game.
```

**How many installs do you expect in your first year?** 0 - 10K.

## Part 3: Your production readiness

**What changes did you make based on what you learned during the closed test?**
```
We released about 50 updates during the test. Based on tester feedback: a Menu button on the end screens; tapping the quest sign opens it as a large poster that monsters can't cover; the skill exploit was closed; a one-time hint teaches beginners to chain dice into longer paths; the Floor 1 boss warns a turn early with a clear tip, and the defeat screen explains what killed you; slow phones switch to lighter effects automatically; tiered achievements and six unlockable classes were added; a bug that stopped testers after Floor 1 was fixed the same day. We also fixed iPhone and small-screen display problems and added an optional tester name to the play data.
```

**How did you decide your app is ready for production?**
```
Every build runs an automated test suite in a real browser (computer-played games with every class, saving and resuming, every screen photographed on two phone sizes and checked for layout and text that is cut off), plus a longer bug hunt of over 100 automated games. In the last week of the test, testers reported no crashes and no new blocking bugs, the play data shows new players finishing Floor 1 and full runs, and the last feedback was about polish rather than problems. The in-app purchase and the free Floor 1 limit have been tested.
```

---

## Before pressing Submit
- Dashboard shows 12+ testers for **14 days** (it lags a day; don't apply early, the box stays locked anyway).
- Keep the closed test running and testers opted in until Google answers (if the count drops the review can fail).
- The last answer says the purchase was tested. Google's form is due before `full_game` exists (Jeremy, Nov 25: create it
  after the test). Either create `full_game` + License testing + one test purchase first (a day's work), or change that
  sentence to: "The free Floor 1 limit and the unlock screen have been tested; the purchase goes live with the
  production release after a license test purchase."

## After approval
1. Create in-app product `full_game` ("Full Dungeon", $4.99, one-time) if not done; License testing on Jeremy's account; one test purchase.
2. Store listing from `play_production_listing.md` (screenshots, feature graphic, icon, YouTube how-to video).
3. Production release: promote the newest closed-test bundle (Releases > Production > promote from Alpha), release notes from `app/play-whatsnew/whatsnew-en-US` rewritten for launch, staged rollout 20% then 100%.
4. Closed testers who opted in will be charged for the full game once `full_game` is live (only License testing accounts buy free); thank them in the group and say so before launch.
