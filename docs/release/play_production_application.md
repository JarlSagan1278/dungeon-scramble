# Google Play: apply for production, paste-ready answers (Dec 7, 2026, build 1.42.202)

Where: Play Console > Dashboard > "Apply for access to production" (the box unlocks once the closed test shows
**12 testers opted in for 14 days**; on Dec 6 it read 11 days, so expect Dec 8 or 9). Google's review takes up to
~7 days. The question wording below is from memory of Google's form and may differ a little; the answers fit either way.
Be plain and specific: Google rejects vague or copy-paste answers. Each answer must be under 300 characters (Jeremy, Dec 8: the form's limit); all are 244-288.

---

## Part 1: About your closed test

**How did you recruit users for your closed test?**
```
Friends and family who played our web version, players of our free web demo, and tester-exchange groups (r/AndroidClosedTesting, r/TestersCommunity, Google Groups), where I tested their apps for 14 days in return. All joined via our Google Group and the Play opt-in link.
```

**How easy was it to recruit testers?** Neither easy nor difficult (friends came quickly; the last few needed exchanges).

**Describe the engagement you received from testers.**
```
33 joined the group, about 25 installed, and 12+ stayed opted in all 14 days. About 20 devices stayed installed (US, Germany, Brazil, Belgium). Testers who opted in shared anonymous run records, so we saw where players got stuck. Several played many runs and sent written notes.
```

**Summarize the feedback you received and how you collected it.**
```
Collected by email, group and Reddit replies, written notes and opt-in play data. Main points: hard to return to the menu after a win, a quest sign hidden by monster art, a skill exploit, tutorial skippers making weak moves, a tough Floor 1 boss, stutter on budget phones.
```

## Part 2: About your app or game

**Who is the intended audience?**
```
Teens and adults who like turn-based strategy, puzzle and roguelike games (dice and deck-builders), and board-game players. Mild cartoon fantasy combat, no blood. Short sessions: a fight takes minutes, a run 20-40 minutes, and it plays offline.
```

**How does your app provide value to users?**
```
A strategy puzzle every turn: 16 dice land in a 4x4 tray and you draw one path; each die attacks, blocks or heals in order. Enemies show their next move, so planning wins. 10 classes, a Daily Dungeon, difficulty levels. No ads, no account, offline. Floor 1 free, one purchase unlocks all.
```

**How many installs do you expect in your first year?** 0 - 10K.

## Part 3: Your production readiness

**What changes did you make based on what you learned during the closed test?**
```
About 50 updates during the test: a Menu button on end screens, a quest poster monsters can't cover, the skill exploit closed, a hint to chain dice, a boss warning tip, a defeat screen that explains the loss, lighter effects on slow phones, tiered achievements, new classes.
```

**How did you decide your app is ready for production?**
```
Every build passes automated tests in a real browser (bot-played games with every class, save/resume, screens checked on two phone sizes) and a 100+ game bug hunt. The last week brought no crashes or blocking bugs, and play data shows new players finishing runs.
```

---

## Before pressing Submit
- Dashboard shows 12+ testers for **14 days** (it lags a day; don't apply early, the box stays locked anyway).
- Keep the closed test running and testers opted in until Google answers (if the count drops the review can fail).
- Purchase wording (Jeremy, Dec 7): the last answer uses the softer sentence; `full_game` is created after approval.

## After approval
1. Create in-app product `full_game` ("Full Dungeon", $4.99, one-time) if not done; License testing on Jeremy's account; one test purchase.
2. Store listing from `play_production_listing.md` (screenshots, feature graphic, icon, YouTube how-to video).
3. Production release: promote the newest closed-test bundle (Releases > Production > promote from Alpha), release notes from `app/play-whatsnew/whatsnew-en-US` rewritten for launch, staged rollout 20% then 100%.
4. Closed testers who opted in will be charged for the full game once `full_game` is live (only License testing accounts buy free); thank them in the group and say so before launch.
