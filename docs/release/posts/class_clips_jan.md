# Class clips + Puzzle 7 (Dec 27, 2026)

Hook-first: the lid is flicked open before recording (clips.js `lidFirst`), so frame 1 is the tray and the hook caption.
Made with `node tools/media/clips.js knuckle,trickster,engineer,alchemist,puzzle7` on the release build (1.42.253 rules),
then frames_mk.py, social_music.js and loudnorm -14. Puzzle 7 is the first new find from puzzle_find.js (16 damage,
7 dice, path 3-2-6-9-8-12-13; the next best path does 14), added to puzzles.json after puzzle1-6.

| Day (PT) | Clip | Buffer asset | IG post | TikTok post |
|---|---|---|---|---|
| Sun Jan 3, 11:15 AM | Knuckleduster: six plain dice, last hit +4 | 6b319103141a24e05fe4073b | 6b31912ccd21efd262c53459 | 6b31912eff2c8162da94d907 |
| Mon Jan 4, 11:15 AM | Trickster: corner Boost traded next to a Hit 3 | 6b3191042e3fff490bfc0a39 | 6b31912f31208f43e1b98828 | 6b319130da623337d25347de |
| Tue Jan 5, 11:15 AM | Engineer: prints Hit 3 over a Hit 1 | 6b3191042e3fff490bfc0a3a | 6b319132da623337d25347e2 | 6b31913465381f754b66bcf0 |
| Wed Jan 6, 11:15 AM | Alchemist: center die to D.O.T. 3 | 6b31910422c45fa4f1ad76c6 | 6b31913731208f43e1b98888 | 6b31913931208f43e1b988c4 |
| Thu Jan 7, 11:15 AM | Dungeoneer: two edge wraps, five Hit 2s to 12 | 6b3192953f34ab12283030f6 | 6b329dfebea3262700f1953a | 6b329e29bea3262700f1b833 |
| Fri Jan 8, 5:30 PM | Puzzle Friday 7 (Wooden Golem, 16 HP) | 6b318fb422c45fa4f1ad74a7 | 6b31913c463a1e3678970000 | 6b31913ecd21efd262c53fa9 |

YouTube gets none of these yet (10/10 full; boss #9 waits for Jan 9).
Compare watch time against the old ~1.8 s / ~97 views per TikTok baseline once they post.

## More Puzzle Fridays (Dec 28)
From `MIN=12 node tools/media/puzzle_find.js 4 3000` (one answer each; the next best path is lower), puzzles.json 8-11.

| Puzzle | Damage / dice | Path | Buffer asset | Scheduled |
|---|---|---|---|---|
| 8 | 12 / 7 (Filament Bunny) | 0-4-5-1-2-6-11 | 6b329f2938c905d7d8495ada | Fri Jan 15, 5:30 PM PT: IG 6b329f76308dc3a0c633ebc7, TikTok 6b329f79308dc3a0c633ef39 |
| 9 | 33 / 8 (Filament Bunny) | 1-5-6-7-11-9-8-4 | 6b329f2a720ff4eb2bf00c47 | Fri Jan 22, 5:30 PM PT: IG 6b346ed3f825697b228dab1b, TikTok 6b346ee12a68e87cc6a517bf |
| 10 | 27 / 8 (Wooden Golem) | 11-7-2-1-0-4-8-9 | 6b329f2a4fa709dd83877b68 | Fri Jan 29, 5:30 PM PT: IG 6b346ee583506ddadd0c82ad, TikTok 6b346ee783506ddadd0c837c |
| 11 | 23 / 8 (Filament Bunny) | 2-1-0-4-5-9-8-12 | 6b329f2aad5661ec9cd60db8 | not yet (Feb 5) |

Each channel is at Buffer's 10-post cap through Jan 15; schedule 9-11 once the Dec 28-Jan 2 posts have gone out.
8-die paths take longer to play: the foe goes down at about 13.6 s, not 12.

Dec 29: Puzzles 9 and 10 scheduled on IG and TikTok (each channel back at 10/10). Puzzle 11 waits for a slot (Feb 5).

## Near-miss puzzles (Dec 29, Jeremy: "should some of the puzzles posit really bad solutions? like those mobile ads")
puzzles.json 12-13 have `"miss": true`: clips.js plays the best path that falls short (sharing the most dice with the
answer, no poison faces, quests cleared so nothing finishes the foe after the turn), the foe lands on 1 health, then
"1 short. Which path kills it?" and an end card "Can you find the kill? N damage exactly · comment your path".
Made with `node tools/media/clips.js puzzle12,puzzle13`, frames_mk.py, social_music.js, loudnorm -14. Buffer assets: 12 = 6b34710f18d990040cb322de, 13 = 6b34710fb7bc0dfc3103f886.
Answer clips (puzzle12a / puzzle13a in clips.js: the kill path, no pause, same foe via puzzles.json "foe"): Buffer assets
12a = 6b347221c0386f9d132e2cd8, 13a = 6b347221c0386f9d132e2cd9. Answer caption: "Yesterday's answer: 27 damage with
8 dice. Did you find it? First two floors free on Google Play: link in bio" (17 for 13).
Dec 29 (Jeremy: "Add when slots free"): a check-in on Jan 3, 12:40 PM PT schedules, 11:15 AM PT on IG + TikTok:
miss 12 Sun Jan 10, answer 12 Mon Jan 11, miss 13 Tue Jan 12, answer 13 Wed Jan 13 (as many as fit, the rest a day later).

| Puzzle | Foe | Answer | Miss shown | Answer path |
|---|---|---|---|---|
| 12 | Wooden Golem 27 | 27 with 8 dice | 26 | 0-1-2-6-5-9-10-11 |
| 13 | Filament Bunny 17 | 17 with 8 dice | 16 | 8-4-1-5-6-10-9-13 |

Test: post each in place of a normal puzzle once IG/TikTok slots free (both 10/10 until Jan 2) and compare comments and
watch time with Puzzles 7-10. Post the answer a day or two later as a reply or follow-up.
Caption: "He went for it and missed by 1. Which path kills the Wooden Golem? Comment your path. First two floors free on
Google Play: link in bio" (Bunny for 13).
