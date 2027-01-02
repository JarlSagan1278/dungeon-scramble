# Boss of the week (Jan 2, 2027; Jeremy: "Yes" to a weekly series, so people have a reason to follow)

Why: Buffer, Dec 3-Jan 2: Instagram 27 posts, 1,252 reach, 2.7 s average watch, 0 follows; TikTok 26 posts, 2,457 reach,
1.9 s average watch. People see the clips but nothing gives them a reason to follow. A series that always names next week's
part does.

Clips: `docs/release/media/boss_week/<n>_<rule>.mp4` (git-ignored). Remake: `node build.js --release`,
`python3 tools/media/trim_lid.py TRIM docs/release/media/bosses/clips/*.mp4`, `node tools/media/boss_week.js TRIM`.
Each is the boss_clips.js clip with the lid cut off, a gold "Boss of the week N" pill on top, and a card over the last
1.6 s naming next Sunday's boss (the ninth ends on "That's all nine bosses. Which one got you?").
These are the Dec 20 boss clips recut. They went out daily Dec 20-28 to a very small audience; most of the new reach is
people who never saw them.

Sundays 11:15 AM Pacific, Instagram reel + TikTok. Text = line + " A new boss every Sunday. First two floors free on
Google Play: link in bio\n\n#roguelike #indiegame #dicegame #indiedev #boardgame" (the ninth drops "A new boss every Sunday.").
Buffer holds 10 posts per channel: schedule each week's post as a slot opens (one post goes out most days).

| # | Sunday | Boss | Line | Buffer (IG / TikTok) |
|---|---|---|---|---|
| 1 | Jan 10 | Rogue Golemancer | Boss of the week 1: the Rogue Golemancer. It takes half damage while its golems are up, so you clear them first. Each golem you clear hits it for 2. | 6b3863b85491fab3507b22d2 / 6b3863b87dc5efb27392375e (asset 6b3863a972f9a1108d028a7a) |
| 2 | Jan 17 | Heating Elemental | Boss of the week 2: the Heating Elemental. Poison ticks twice on it, which is great, but so does its healing. | |
| 3 | Jan 24 | Grosteque Grafter | Boss of the week 3: the Grosteque Grafter. Every third of its health you knock off, a graft falls off and it loses a move. | |
| 4 | Jan 31 | The Necrorancher | Boss of the week 4: the Necrorancher. Its herd is part of it, so every Minion you clear off your tray hits it for 1. | |
| 5 | Feb 7 | Bellicose Biomancer | Boss of the week 5: the Bellicose Biomancer. Its weak spot moves every turn: Hit, then Combo, then D.O.T. | |
| 6 | Feb 14 | Ceramic Golem | Boss of the week 6: the Ceramic Golem. Break its Shield with Shatterpour and your next path does double. | |
| 7 | Feb 21 | Extruzeon | Boss of the week 7: Extruzeon. Its attack goes up every time it hits you, and it stays up, so it's a race. | |
| 8 | Feb 28 | Toadtaur Wizard | Boss of the week 8: the Toadtaur Wizard. Lead with a Maneuver, since dice after it do more and dice before it do less. | |
| 9 | Mar 7 | Myceleus | Boss of the week 9: Myceleus. It heals 1 for every Minion still on your tray, so clear them and it starves. | |

Read after 3 weeks: reach, average watch and follows on weeks 1-3 against the Dec numbers above.
