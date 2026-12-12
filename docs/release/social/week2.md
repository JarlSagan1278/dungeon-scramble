# Social week 2: Dec 16-20, 2026 (every other day; Jeremy OK'd Dec 11: schedule once Saturday's posts are out)

Same setup as week1.md: 5:30 PM PT, TikTok "Your brand", YouTube Short / Gaming / not for kids, YouTube text carries
the itch link, TikTok/Instagram say "link in bio". Clips in docs/release/media (git-ignored; remake with
`node tools/media/clips.js <name>` from a scratch folder on the release build, then `frames_mk.py`, then
social_music.js + the loudnorm mux in week1.md). Buffer's 10-post queue: schedule these once Saturday's three posts
have gone out. If Google approves the launch during the week, the launch drafts go first and these say "Out now on
Google Play" instead of the demo line.

Buffer assets (uploaded Dec 11): pointer 6b1c825445878bb4dc0be917, puzzle 6b1c99b79cca016117122a91 (re-recorded Dec 12: the foe now shows the answer's health during the pause; old 6b1c8255a1b967204a03cf59 is unused),
pocket 6b1c8260302024a0917bac0a. Launch drafts: asset 6b1c30e71e623e6e5af17247, posts 6b1c3104493a6639d486e480 (TikTok),
6b1c31068f298016c652a00f (Instagram), 6b1c31072db604a508919d39 (YouTube).

## 4 · Wed Dec 16 · Pointer fetches by himself (post_pointer.mp4, 12 s)
Title (YouTube): My dog plays the dice for me 🐕🎲
Caption: Meet Pointer, the Ranger's pet. Draw one path and every die beside him gets +1, every turn, on his own. Good boy. Free demo: link in bio
Tags: #roguelike #indiegame #dicegame #gamedev #indiedev #dog

## 5 · Fri Dec 18 · Find the best path (post_puzzle.mp4, 17 s)
Title (YouTube): Can you find the kill? 🧩 (3... 2... 1...)
Caption: 16 dice, one path, Beaker Breakers with 11 health, and you have to hit exactly 11. Pause and find it before the countdown ends. Comment your path! Free demo: link in bio
Tags: #puzzle #roguelike #dicegame #indiegame #brainteaser #indiedev
(The comment ask is the point: puzzle clips get replies. Jeremy answers with "Nice!" or the hint "Boosts double the next Hit".)

## 6 · Sun Dec 20 · Back Pocket save (post_pocket.mp4, 10 s)
Title (YouTube): Saved by a spare die at 0 HP 😮‍💨
Caption: Every die you skip goes into your Back Pocket. Drop to 0 health and one of them rolls in and saves you, once. Free demo: link in bio
Tags: #roguelike #indiegame #dicegame #roguelite #gamedev #indiedev

Next up (week 3): read Buffer's numbers for week 1 on Tue Dec 15 and lean on whichever clip type did best.

## Puzzle Friday (from Dec 25)

One "Can you find the kill?" clip every Friday, same caption pattern (foe, its health, "Comment your path!").
Trays come from `tools/media/puzzle_find.js` (only one best path, 5-8 dice) into puzzles.json; clips are
`node tools/media/clips.js puzzle1,puzzle2,...` (foe health = the answer, Skill shown as used), then frames_mk.py
and social_music.js + loudnorm I=-14 (post_puzzleN.mp4). Checked by eye Dec 12: puzzle1 and puzzle2 show the right
health in the pause and end on "Exact!".

| Week | Clip | Foe, health | Answer |
| --- | --- | --- | --- |
| Fri Dec 25 | post_puzzle1.mp4 | Beaker Breakers, 16 | 5 dice |
| Fri Jan 1 | post_puzzle2.mp4 | United Separatists, 23 | 6 dice |
| later | puzzles 3-6 in puzzles.json | to record | 7-8 dice (harder) |
