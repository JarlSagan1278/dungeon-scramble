# Bluesky plan (Dec 29, 2026)

Jeremy (Dec 29): stay on Buffer's free plan, drop YouTube, put Bluesky in its channel slot. Bluesky has a lot of
indie devs and players under #gamedev / #indiegames, so posts can say a bit about making the game, not only what it is.

- One post a day at 9:40 AM PT (17:40Z), so it doesn't land at the same minute as IG/TikTok (11:15 AM PT).
- Max 10 scheduled per channel (Buffer free plan). Bluesky text limit 300 characters; links count.
- Video: the trimmed boss clips already in Buffer (asset ids below), same files as IG/TikTok.
- Voice: docs/release/voice.md. Link: Google Play, plus itch for people on a computer.

Profile bio link: dungeonscramble.com/bsky (Dec 29; Android to Play, else itch, referrer shows Bluesky).

Link line used in every post: `Free to try: https://dungeonscramble.itch.io/dungeon-scramble (browser) or Google Play.`
(The Play link is long; itch is shorter and plays on a computer, where most Bluesky people are.)

## First 9 posts: one boss rule a day

| # | Boss | Trimmed asset id | Text (before the link line) |
|---|---|---|---|
| 1 | Rogue Golemancer | 6b318cca31d7481c3e97bd7a | Every boss in Dungeon Scramble got its own rule this month. The Rogue Golemancer takes half damage while its golems are up, so you clear them first. #gamedev #indiegames #roguelike |
| 2 | Heating Elemental | 6b318ccb3f34ab1228302807 | The Heating Elemental runs hot. Poison ticks twice on it, but so does its healing. #indiegames #roguelike |
| 3 | Grosteque Grafter | 6b318ccb22c45fa4f1ad7010 | Knock a third of the Grosteque Grafter's health off and a graft falls off, along with one of its moves. #indiegames #roguelike |
| 4 | The Necrorancher | 6b318ccbf780eab863ba9de4 | The Necrorancher's herd is part of it. Every Minion you clear off your dice tray hurts it too. #indiegames #roguelike |
| 5 | Bellicose Biomancer | 6b318cccf780eab863ba9de5 | The Bellicose Biomancer's weak spot moves every turn: Hit, then Combo, then D.O.T. #indiegames #roguelike |
| 6 | Ceramic Golem | 6b318ccc99ac07dd4d3e4471 | Wait for the Ceramic Golem's Shield to break, then hit it with everything. Your next path does double. #indiegames #roguelike |
| 7 | Extruzeon | 6b318ccc99ac07dd4d3e4472 | Extruzeon gets stronger every time it hits you, and it doesn't go back down. Kill it fast. #indiegames #roguelike |
| 8 | Toadtaur Wizard | 6b318ccdb732f321afa7e447 | The Toadtaur Wizard blinks away from a straight attack. Lead with a Maneuver or your hits get weaker. #indiegames #roguelike |
| 9 | Myceleus | 6b318ccaf780eab863ba9de1 | Myceleus heals off the Minions left on your tray. Clear them and it starves. #indiegames #roguelike |

## Next in line (one a day at 9:40 AM PT, added as slots free)
Text = the IG caption of the same clip (docs/release/posts/class_clips_jan.md has the IG post ids; get_post gives the
text) minus "First two floors free on Google Play: link in bio" and the IG hashtags, plus `#indiegames`, a blank line
and the link line. Puzzles keep their "Pause and find it! Comment your path." line. Check the 300-character limit.

| # | Day | Clip | Asset | IG post (caption source) |
|---|---|---|---|---|
| 10 | Jan 8 | Knuckleduster | 6b319103141a24e05fe4073b | done: Bluesky post 6b345c2357756705bf87c15c |
| 11 | Jan 9 | Trickster | 6b3191042e3fff490bfc0a39 | done: Bluesky post 6b357ced6fcef7f14c32a340 |
| 11b | Jan 10 | Bot clip (the path search tries all 45,586 paths, then the exact kill) | 6b36879da48f01aa3e23ae7c | done: Bluesky post 6b36c0da2d966fc1e364ba0d |
| 12 | Jan 11 | Engineer | 6b3191042e3fff490bfc0a3a | done: Bluesky post 6b381259392b2fb2d3e78044 |
| 13 | Jan 12 | Alchemist | 6b31910422c45fa4f1ad76c6 | 6b31913731208f43e1b98888 |
| 14 | Jan 13 | Dungeoneer | 6b3192953f34ab12283030f6 | 6b329dfebea3262700f1953a |
| 15 | Jan 14 | Puzzle 7 (Wooden Golem 16) | 6b318fb422c45fa4f1ad74a7 | 6b31913c463a1e3678970000 |
| 16 | Jan 15 | Puzzle 8 (Filament Bunny 12) | 6b329f2938c905d7d8495ada | 6b329f76308dc3a0c633ebc7 |
| 17 | Jan 16 | Devlog: how it plays (text only) | none | text: Dungeon Scramble started as a board game my wife Kat and I made. You roll 16 dice into a 4x4 grid and draw one path through them, kind of like Boggle. That path is your whole turn. #gamedev #indiegames |
| 18 | Jan 17 | Devlog: balance (text only) | none | text: I balance it with a bot that plays thousands of runs. Players finding broken combos is fine. A foe killing you in a turn you couldn't see coming isn't, so every foe shows its next move. #gamedev |
| 19 | Jan 18 | Devlog: iPhone bug (text only) | none | text: A tester bug I liked: on iPhone, dice that only changed their outline sometimes didn't redraw, so your path looked wrong. The fix was drawing the path rings on their own layer over the dice. #gamedev |

Rows 17-19 are text posts (no video): use the text as written plus the link line.

## Path puzzle pictures (Dec 31, Jeremy: "Do 1", still-picture puzzles)
Cards: docs/release/posts/puzzles/card_<n>_q.jpg (puzzle) and card_<n>_a.jpg (answer), 1080x1350, made by
tools/media/puzzle_cards.js + puzzle_cards_mk.js from real trays in the release build (puzzle_find.js, one best set of
dice; the game's counter checked every answer). p<n>.json holds each one's numbers. To post a row: upload_asset with
file (name + exact byte size), PUT the file to the returned URL with curl, then create_post with the image ids in the
order given. Alt text: puzzle "A 4x4 tray of dice from Dungeon Scramble. One path through it deals <dmg> damage."; answer
"The answer to Path Puzzle #<n>: the path drawn on the tray, <sum from p<n>.json joined with + > = <dmg>."
Bluesky text = the row text, a blank line and the link line. Already uploaded: card_1_q 6b35dd78a48f01aa3e227fc7,
card_1_a 6b35dd79a48f01aa3e227fc9.

| # | Day | Pictures | Text (before the link line) |
|---|---|---|---|
| 20 | Jan 19 | card_1_q.jpg | Path Puzzle #1: one path deals 22. Can you find it? Comment your path. Answer tomorrow. #indiegames #puzzle |
| 21 | Jan 20 | card_2_q.jpg + card_1_a.jpg | Path Puzzle #2: one path deals 17. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 22 | Jan 21 | card_3_q.jpg + card_2_a.jpg | Path Puzzle #3: one path deals 8. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 23 | Jan 22 | card_4_q.jpg + card_3_a.jpg | Path Puzzle #4: one path deals 8. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 24 | Jan 23 | card_5_q.jpg + card_4_a.jpg | Path Puzzle #5: one path deals 15. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 25 | Jan 24 | card_6_q.jpg + card_5_a.jpg | Path Puzzle #6: one path deals 11. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 26 | Jan 25 | card_7_q.jpg + card_6_a.jpg | Path Puzzle #7: one path deals 24. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 27 | Jan 26 | card_8_q.jpg + card_7_a.jpg | Path Puzzle #8: one path deals 20. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 28 | Jan 27 | card_9_q.jpg + card_8_a.jpg | Path Puzzle #9: one path deals 19. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 29 | Jan 28 | card_10_q.jpg + card_9_a.jpg | Path Puzzle #10: one path deals 19. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 30 | Jan 29 | card_11_q.jpg + card_10_a.jpg | Path Puzzle #11: one path deals 16. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 31 | Jan 30 | card_12_q.jpg + card_11_a.jpg | Path Puzzle #12: one path deals 13. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 32 | Jan 31 | card_13_q.jpg + card_12_a.jpg | Path Puzzle #13: one path deals 11. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 33 | Feb 1 | card_14_q.jpg + card_13_a.jpg | Path Puzzle #14: one path deals 11. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 34 | Feb 2 | card_15_q.jpg + card_14_a.jpg | Path Puzzle #15: one path deals 33. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 35 | Feb 3 | card_16_q.jpg + card_15_a.jpg | Path Puzzle #16: one path deals 32. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 36 | Feb 4 | card_17_q.jpg + card_16_a.jpg | Path Puzzle #17: one path deals 31. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 37 | Feb 5 | card_18_q.jpg + card_17_a.jpg | Path Puzzle #18: one path deals 22. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 38 | Feb 6 | card_19_q.jpg + card_18_a.jpg | Path Puzzle #19: one path deals 22. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 39 | Feb 7 | card_20_q.jpg + card_19_a.jpg | Path Puzzle #20: one path deals 20. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 40 | Feb 8 | card_21_q.jpg + card_20_a.jpg | Path Puzzle #21: one path deals 14. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 41 | Feb 9 | card_22_q.jpg + card_21_a.jpg | Path Puzzle #22: one path deals 12. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 42 | Feb 10 | card_23_q.jpg + card_22_a.jpg | Path Puzzle #23: one path deals 11. Can you find it? Comment your path. Second picture: yesterday's answer. #indiegames #puzzle |
| 43 | Feb 11 | card_23_a.jpg | The answer to Path Puzzle #23. That's the last one for now. Did you get it? #indiegames #puzzle |

After #43 the queue is empty: tell Jeremy, and suggest a devlog-style text post (Bluesky likes those) or new clips.

### Instagram + TikTok: the bot clip (Dec 31, Jeremy: Bluesky first, then IG and TikTok)
Wed Jan 14, 11:15 AM PT, both channels, video asset 6b36879da48f01aa3e23ae7c, thumbnailOffset 6600 (the best path drawn),
IG metadata instagram type reel, shouldShareToFeed true. Caption: "Our balance bot tries every path through the dice:
45,586 on this tray, and one kills the Wooden Golem exactly. You get one turn. First two floors free on Google Play: link
in bio" then a blank line and "#roguelike #indiegame #dicegame #indiedev #gamedev". Status: not scheduled yet.

### Instagram: one puzzle carousel a week (Tuesdays 11:15 AM PT)
Instagram channel 6b1c24ea5ead0a865d98468a, type post (carousel: puzzle, then answer), shouldShareToFeed true. Caption =
the row text, then " First two floors free on Google Play: link in bio", a blank line and
"#puzzle #roguelike #dicegame #indiegame #brainteaser #indiedev". Only when IG has a free slot (10 max) and the day has
no other IG post.

| # | Day | Pictures | Caption start |
|---|---|---|---|
| IG1 | Tue Jan 19 | card_1_q.jpg + card_1_a.jpg | Path Puzzle #1 🧩 One path deals 22. Find it, then swipe for the answer. Comment how fast you got it. |
| IG2 | Tue Jan 26 | card_2_q.jpg + card_2_a.jpg | Path Puzzle #2 🧩 One path deals 17. Find it, then swipe for the answer. Comment how fast you got it. |
| IG3 | Tue Feb 2 | card_3_q.jpg + card_3_a.jpg | Path Puzzle #3 🧩 One path deals 8. Find it, then swipe for the answer. Comment how fast you got it. |
| IG4 | Tue Feb 9 | card_4_q.jpg + card_4_a.jpg | Path Puzzle #4 🧩 One path deals 8. Find it, then swipe for the answer. Comment how fast you got it. |
| IG5 | Tue Feb 16 | card_5_q.jpg + card_5_a.jpg | Path Puzzle #5 🧩 One path deals 15. Find it, then swipe for the answer. Comment how fast you got it. |
| IG6 | Tue Feb 23 | card_6_q.jpg + card_6_a.jpg | Path Puzzle #6 🧩 One path deals 11. Find it, then swipe for the answer. Comment how fast you got it. |
| IG7 | Tue Mar 2 | card_7_q.jpg + card_7_a.jpg | Path Puzzle #7 🧩 One path deals 24. Find it, then swipe for the answer. Comment how fast you got it. |
| IG8 | Tue Mar 9 | card_8_q.jpg + card_8_a.jpg | Path Puzzle #8 🧩 One path deals 20. Find it, then swipe for the answer. Comment how fast you got it. |
| IG9 | Tue Mar 16 | card_9_q.jpg + card_9_a.jpg | Path Puzzle #9 🧩 One path deals 19. Find it, then swipe for the answer. Comment how fast you got it. |
| IG10 | Tue Mar 23 | card_10_q.jpg + card_10_a.jpg | Path Puzzle #10 🧩 One path deals 19. Find it, then swipe for the answer. Comment how fast you got it. |

## Done
- Dec 29: plan written; Jeremy swapped YouTube for Bluesky in Buffer (channel 6b345be1ff36e1dda236e98b, dungeonscramble.bsky.social).
- Dec 29 evening PT: scheduled #1-#9 (Dec 30-Jan 7) and #10 Knuckleduster (Jan 8), all 9:40 AM PT, automatic publishing works. 10/10.

- Dec 30 (sent now, outside the queue): "Dungeon Scramble is on Playgama now..." with the Playgama link
  (Buffer 6b34b1f1131484acae616ae2, https://bsky.app/profile/did:plc:2ndle63ujs66f2imsnelwa37/post/3n5unc6fgq22d).
  Its link started Playgama share boost cmy9t9hs006s9j80hy3b8oenm (RUNNING Dec 30 to Jan 2, ~50 plays; 2 free boosts left).
  One more post link can be added to the same boost later for more budget.
- Dec 30: #1 Rogue Golemancer went out; scheduled #11 Trickster (Jan 9, 9:40 AM PT). 10/10.
- 2026-12-31: row 11b (bot clip) scheduled on Bluesky Jan 10 9:40 AM PT (6b36c0da2d966fc1e364ba0d). Instagram and TikTok are at 10/10, so the IG/TikTok bot clip waits.
- 2027-01-01: row 12 (Engineer) scheduled on Bluesky Jan 11 9:40 AM PT (6b381259392b2fb2d3e78044). 10/10. Instagram and TikTok still 10/10, so the IG/TikTok bot clip and IG puzzle carousel wait.
