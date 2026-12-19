# Social week 2: Dec 16-20, 2026 (every other day; Jeremy OK'd Dec 11: schedule once Saturday's posts are out)

Same setup as week1.md: 5:30 PM PT, TikTok "Your brand", YouTube Short / Gaming / not for kids, YouTube text carries
the itch link, TikTok/Instagram say "link in bio". Clips in docs/release/media (git-ignored; remake with
`node tools/media/clips.js <name>` from a scratch folder on the release build, then `frames_mk.py`, then
social_music.js + the loudnorm mux in week1.md). Buffer's 10-post queue: schedule these once Saturday's three posts
have gone out. If Google approves the launch during the week, the launch drafts go first and these say "Out now on
Google Play" instead of the demo line.

Buffer assets (uploaded Dec 11): pointer 6b1c825445878bb4dc0be917, puzzle 6b1c9b430ecf221fa30429a3 (post_puzzle1.mp4, Dec 12: the hand-made puzzle was dropped, see below; old assets 6b1c8255a1b967204a03cf59 and 6b1c99b79cca016117122a91 are unused),
pocket 6b1c8260302024a0917bac0a. Launch drafts: asset 6b1c30e71e623e6e5af17247, posts 6b1c3104493a6639d486e480 (TikTok),
6b1c31068f298016c652a00f (Instagram), 6b1c31072db604a508919d39 (YouTube).

Scheduled in Buffer Dec 12 (morning; the 10-post limit is per channel, so it all fit): Dec 16 at 12:00 PM PT (timing test vs the usual 5:30 PM, Jeremy Dec 12), Dec 18 and 20 at 5:30 PM PT. Covers via thumbnailOffset: pointer 6 s, puzzle 1.5 s (tray before the answer), pocket 5 s.
Post ids: Dec 16 TikTok 6b1d8670466ad54a07808fb7, IG 6b1d8676e4127730e174ea92, YT 6b1d867ef30f22d706dccee2; Dec 18 TikTok 6b1d867f6424bceeb22d81ea, IG 6b1d8681669944ad5fe91eec, YT 6b1d8685669944ad5fe91f18; Dec 20 TikTok 6b1d8687669944ad5fe91f1b, IG 6b1d8689bc9ba00e327c65b6, YT 6b1d868ce4127730e174f0ce.
Dec 12: the first TikTok (Dec 11 howto, video 7718207536800795918) posted without error but doesn't show on the profile yet; most likely TikTok's review of a new account.

## 4 · Wed Dec 16 · Pointer fetches by himself (post_pointer.mp4, 12 s)
Title (YouTube): My dog plays the dice for me 🐕🎲
Caption: Meet Pointer, the Ranger's pet. Draw one path and every die beside him gets +1, every turn, on his own. Good boy. Free demo: link in bio
Tags: #roguelike #indiegame #dicegame #gamedev #indiedev #dog

## 5 · Fri Dec 18 · Find the kill (post_puzzle1.mp4, 16 s)
Title (YouTube): Can you find the kill? 🧩 (3... 2... 1...)
Caption: 16 dice, one path, Beaker Breakers with 16 health, and one way to deal exactly 16. Pause and find it before the countdown ends. Comment your path! Free demo: link in bio
Tags: #puzzle #roguelike #dicegame #indiegame #brainteaser #indiedev
(The comment ask is the point: puzzle clips get replies. Jeremy answers with "Nice!" or the hint "Boosts double the next Hit".)
(Dec 12: the original hand-made puzzle, post_puzzle.mp4, was checked with every legal path: 85 different ways to deal exactly 11 and the best path deals 19, so it was replaced by the finder's puzzle1, which has one answer.)

## 6 · Sun Dec 20 · Back Pocket save (post_pocket.mp4, 10 s)
Title (YouTube): Saved by a spare die at 0 HP 😮‍💨
Caption: Every die you skip goes into your Back Pocket. Drop to 0 health and one of them rolls in and saves you, once. Free demo: link in bio
Tags: #roguelike #indiegame #dicegame #roguelite #gamedev #indiedev

Next up (week 3): read Buffer's numbers for week 1 on Tue Dec 15 and lean on whichever clip type did best.

## Puzzle Friday (from Dec 18)

One "Can you find the kill?" clip every Friday, same caption pattern (foe, its health, "Comment your path!").
Trays come from `tools/media/puzzle_find.js` (only one best path, 5-8 dice) into puzzles.json; clips are
`node tools/media/clips.js puzzle1,puzzle2,...` (foe health = the answer, Skill shown as used), then frames_mk.py
and social_music.js + loudnorm I=-14 (post_puzzleN.mp4). Checked by eye Dec 12: puzzle1 and puzzle2 show the right
health in the pause and end on "Exact!".

| Week | Clip | Foe, health | Answer | Buffer (TikTok / Instagram / YouTube) |
| --- | --- | --- | --- | --- |
| Fri Dec 18 | post_puzzle1.mp4 (asset 6b1df51d936793d3fd29c2ce) | United Separatists, 16 | 5 dice (next best 14) | 6b1d867f6424bceeb22d81ea / 6b1d8681669944ad5fe91eec / 6b1d8685669944ad5fe91f18 |
| Fri Dec 25 | post_puzzle2.mp4 (asset 6b1df51d199b1d116ca17069) | Beaker Breakers, 23 | 6 dice (next best 22) | 6b1df54557640054284ccd11 / 6b1df54d2efac0defcec80c8 / 6b1df54e2efac0defcec8241 |
| Fri Jan 1 | post_puzzle3.mp4 (asset 6b1df51d75ca88f1d01c1616) | Wooden Golem, 14 | 7 dice (next best 13) | 6b1df5502efac0defcec8252 / 6b1df55174fb13340925729d / 6b1df553cc218f1d97793659 |
| Fri Jan 8 | post_puzzle4.mp4 (made, not scheduled) | Beaker Breakers, 23 | 8 dice (next best 22) | |
| Fri Jan 15 | post_puzzle5.mp4 (made, not scheduled) | Wooden Golem, 14 | 8 dice (next best 12) | |
| Fri Jan 22 | post_puzzle6.mp4 (made, not scheduled) | Wooden Golem, 10 | 8 dice (next best 9) | |

Dec 13: all six re-checked on 1.42.211 (one answer each) and re-recorded with the end card "N damage, N dice · out now on Google Play" (was "free demo on itch.io"). The foe is drawn at random each recording, so captions must name the foe in the new clip (puzzle1 is now United Separatists, puzzle2 Beaker Breakers). Puzzles 4-6 wait for room in Buffer's 10-post queue.

Only use finder trays: a hand-made tray (the old `puzzle` clip) had 85 answers.

## Week 3 (scheduled Dec 13)
- Mon Dec 22, 5:30 PM PT: vertical trailer (re-rendered Dec 13, Buffer asset 6b1de76aac2f055e929b46bb, cover at 14.25 s = the 36-damage counter). TikTok 6b1de77b4e5641fbcc90da85, Instagram 6b1de77c74fb133409219b81, YouTube Short 6b1de77e74fb133409219bec ("Dungeon Scramble – Trailer 🎲"). Once it's up, set the old Short nnYn4LTtMsg to Private.

## Week 1 numbers (read Dec 15, 9:30 AM PT; views TikTok / Instagram / YouTube)
| Clip | Posted | Views | Notes |
|---|---|---|---|
| Foe intent, "Called it" | Dec 13 | 109 / 125 / 86 = 320 | best; IG's best by far; YT 3 likes, 1 comment |
| How to play | Dec 12 | 120 / 43 / 121 = 284 | best TikTok watch time (3.1 s avg) |
| Launch ("It's out!") | Dec 12 | 101 / 44 / 112 = 257 | |
| Boost chains | Dec 14 | 74 / 22 / 0 | only 16 h old; YT count not refreshed yet |
| 37 s trailer | Dec 11 | 97 / 18 / - | IG avg watch 6.5 s (longest) |
| Old Short nnYn4LTtMsg (Nov 25) | - | - / - / 417 | still the top YouTube video |
Average watch is about 2 s on 12-18 s clips everywhere: people swipe in the first seconds. Lean on: the payoff in the first frame (big number, foe's move cancelled), and the "outsmart the foe" angle that won this week. All scheduled captions already say "Out now on Google Play" (checked Dec 15).

## Payoff-first recuts (Dec 15)
Week 1 showed ~2 s average watch, so the Dec 16 Pointer and Dec 20 Back Pocket clips were re-recorded on 1.42.213 (end card now "out now on Google Play"; clips.js default endSub changed from the itch demo) and given a 1.4-1.6 s cold open of their payoff before the hook: Pointer opens on the -4/-5 Fetch hits and the "Exact!" stamp (raw 7.2-8.8 s), Pocket on the hit and the "Saved!" box (raw 4.85-6.25 s). Built with ffmpeg trim+concat from frames_mk output, music from social_music.js, loudnorm I=-14. Files: docs/release/media/post_pointer_v2.mp4 (13.8 s, Buffer asset 6b21790fe1035de58aa57fe6, cover 1.2 s) and post_pocket_v2.mp4 (11.2 s, asset 6b2179101d2fece1d7c998be, cover 1.0 s); swapped into all six scheduled posts. Compare their watch time with week 1.

## Dec 16 read: likes vs followers (Buffer metrics, refreshed Dec 15-16)

Jeremy noticed new Instagram followers but no likes. Per-post numbers for the five clips posted Dec 12-15:

| Clip | TikTok views / likes / avg s | Instagram views / likes / avg s | YouTube views / likes |
|---|---|---|---|
| Board-game story (37 s) | 97 / 1 / 2.2 | 18 / 0 / **6.5** (1 comment) | (not posted) |
| Launch | 101 / 1 / 1.8 | 44 / 0 / 1.9 | 119 / 0 |
| How to play | 120 / 1 / **3.1** | 43 / 0 / 2.7 | 123 / 0 |
| Called it | 109 / 2 / 2.2 | **125** / 0 / 2.1 | 94 / 3 (1 comment) |
| Boost | 74 / 0 / 1.7 | 22 / 0 / 1.5 | 80 / 0 |
| **Total** | 501 / 5 (1.0%) | 252 / 0 (230 unique reach) | 416 / 3 (+ old Short nnYn4: 417 / 3) |

Read:
- The views are real strangers: Instagram reached 230 unique accounts with fewer than 20 followers, so almost all of it came from the Reels feed. Bots that follow don't watch.
- The followers with no likes are most likely follow-for-follow or "promotion" accounts. Don't follow back or pay; ignore. Treat the follower count as soft.
- Likes are low everywhere (TikTok 1%, YouTube 0.7%, Instagram 0%; small accounts usually see 2-5%), and average watch is ~2 s. People swipe before the game makes sense. The problem is the first two seconds, not bots.
- Two hints: the board-game story clip held Instagram viewers 6.5 s (3x the rest) and got the only Instagram comment, so the "we made this from our board game" angle holds people. Kat's making-of videos fit that. On TikTok, How to play held best (3.1 s).
- YouTube Shorts gives the most views per post and most of the likes; the "Called it" Short had a like rate of 4%.

Next to measure: the payoff-first recuts (Pointer Dec 16, Back Pocket Dec 20). Success = average watch over 3 s and a like rate over 1%. Buffer can't show follower lists; check new followers' profiles by hand if curious.

## Lessons series (Dec 17)
Jeremy (Dec 16): the Pointer clip was hard to follow; make clips that teach the basics, and post faster than one a week.
Made with `node tools/media/clips.js lesson1,lesson2,lesson3` (captions on the step they explain), scheduled 5:30 PM PT on all three channels:
- Wed Dec 17: Lesson 1, how to play in 10 seconds (one path, orthogonal steps, every die hits).
- Fri Dec 19: Lesson 2, Boost dice (Boost a Boost = x4, Hit 3 lands for 12). **Re-cut Dec 18 evening for 1.42.216 (Boosts no longer stack):** Hit 2, Boost, Hit 3, Boost, Hit 2 = 2 + 6 + 4 = 12, end card "One Boost per die. Spread them out." New asset 6b25fb7016adc71f1b29ba87 swapped into all three posts with the new caption.
- Sun Dec 21: Lesson 3, the foe's next move (4 Block for a hit of 4, "Perfect Block!").
With the puzzle (Thu 18), Back Pocket (Sat 20) and the board-game story (Mon 22), something posts every day Dec 17-22.
- Tue Dec 23: Lesson 4, Minions (cover dice, block the path, each damage clears one).
- Fri Dec 26: Lesson 5, Swap dice (trade a Boost into the path, 10 damage).
- Mon Dec 28: Lesson 6, Camp (Rest or Train; 3 Attack I fuse into Attack II). Not scheduled yet: Buffer's free plan holds 10 scheduled posts per channel; a reminder (Dec 17 6 PM PT) schedules it once Lesson 1 posts. Asset 6b23375d00f2e336a615138d.
- Dec 17 read (Buffer, ~1 day after posting): **Pointer v2 (payoff-first)** TikTok 96 views / 0 likes / 1.9 s avg watch; Instagram 16 views (14 reach) / 0 likes / 2.7 s; YouTube 85 views / 0 likes. Below the 3 s / 1% target, and lower reach than week 1: the payoff-first recut did not fix the hook (Jeremy: hard to tell what's going on). Lesson 6 scheduled Dec 28 once Lesson 1 freed a slot; Lesson 1 posted Dec 17 5:30 PM, numbers tomorrow.
