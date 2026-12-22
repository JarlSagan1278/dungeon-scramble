# Boss rules posts (Dec 20, 2026, build 1.42.220; devlog updated for 1.42.222)

Written to docs/release/voice.md. Pictures: `bosses/slide_00.jpg` (all nine) + `slide_01..09.jpg` (one each), 1080x1350;
`bosses/bosses_16x9.jpg` (1920x1080). Short vertical videos: `bosses/clips/`. Remake with `node build.js --release &&
node tools/media/bosses.js` (and `boss_clips.js`). Steam posts don't link itch.
Posted Dec 20: itch devlog (Jeremy); Instagram carousel (Buffer, sent Dec 20). TikTok carousel failed on TikTok's photo-post outage
and went out on the retry Dec 21 5:14 PM PT (Buffer post 6b281e8bd041768ecbccedd4). Reddit: r/playmygame removed it (too soon after the last), r/IndieGaming
was only days ago, so this one goes to r/roguelikes (check its self-promotion rules first).
Posted Dec 21: Reddit post to r/roguelites (Jeremy; picked over r/roguelikes, which is mostly traditional roguelikes).

## Reddit (16:9 grid or one clip)

**Title:** I gave every boss in our dice game its own rule

My wife and I made Dungeon Scramble as a board game first. You roll a 4x4 tray of dice and pick a path through them,
kind of like finding a word in Boggle, and each die does its thing in order.

One of our testers pointed out that the bosses just felt like bigger monsters, and he was right. So this week each boss
got a rule that changes how you pick your path. It's on a plaque under the boss, and the damage counter shows it while
you build your path.

- Rogue Golemancer: takes half damage while its Minions are up, and each one you clear hits it for 2
- Heating Elemental: D.O.T. and H.O.T. tick twice on it (good for your poison, bad when it heals)
- Grosteque Grafter: loses a move each time it drops another third of its health
- The Necrorancher: each Minion you clear hits it for 1
- Bellicose Biomancer: its weak spot changes every turn, Hit, then Combo, then D.O.T.
- Ceramic Golem: when Shatterpour breaks its Shield, your next path does double
- Extruzeon: its attack goes up every time it hits, and stays up
- Toadtaur Wizard: start with a Maneuver, since dice after it do more and dice before it do less
- Myceleus: heals 1 for every Minion still on your Tray

The free demo is Floors 1 and 2 on itch: https://dungeonscramble.itch.io/dungeon-scramble

I'm curious which ones people find annoying in a good way vs a bad way.

## itch devlog

**Title:** Bosses have rules now

Every boss now has one rule that changes how you play the fight. It's on a plaque under the boss, the damage counter
shows it as you build your path, and the Codex keeps it once you've met that boss.

(same list as above)

Other stuff in this update: a Maneuver now passes its Boost on to the next die, the swap suggester knows blank faces are
bad, your H.O.T. can stack to 9, doors don't say "tap to enter" anymore, and building a path shouldn't make the screen
flash on some phones. Extruzeon's growing attack now stops at +6, since our bot kept finding turns where it took a full
health bar in one hit. And the Android app now gives you Floors 1 and 2 free instead of just Floor 1, same as the demo
(once Google approves the update).

The demo has six of the nine bosses (Floors 1 and 2, one boss per floor each run). The Floor 3 bosses are in the full
game on Google Play.

## Short post (X / Bluesky / Threads, with the grid or a clip)

Every boss in Dungeon Scramble has its own rule now. The Ceramic Golem takes double damage the turn after its Shield
breaks, Myceleus heals off your Minions, Extruzeon hits harder every turn. Free demo:
https://dungeonscramble.itch.io/dungeon-scramble #indiedev #roguelike

## Carousel caption (Instagram / Facebook)

Each boss has its own rule now. Swipe for all nine. Free demo, link in bio. #indiegame #roguelike #dicegame #gamedev

## One clip per post (captions for the boss videos)

- Golemancer: Half damage while the golems are up. Clear them first.
- Heating Elemental: Poison ticks twice on this one. So does its healing.
- Grafter: Knock it down a third and it loses a move.
- Necrorancher: Every Minion you clear hurts it too.
- Biomancer: The weak spot moves every turn.
- Ceramic Golem: Wait for the Shield to break, then hit it with everything.
- Extruzeon: It gets stronger every time it hits you.
- Toadtaur Wizard: Lead with a Maneuver or your hits get weaker.
- Myceleus: It heals off the Minions on your Tray.

## Sat Dec 26 · Sharing Saturday (r/roguelikedev; comment in that day's thread, attach bosses/bosses_16x9.jpg)

> **Dungeon Scramble** - https://dungeonscramble.itch.io/dungeon-scramble
>
> Dice roguelike my wife and I made from our board game. You roll 16 dice into a 4x4 grid and draw one path through them, and each die you step on hits, blocks, heals or moves you.
>
> This week every boss got its own rule. A tester told us the bosses felt like bigger regular monsters, which was fair: they hit harder and had more health, but you played them the same way. Now each one changes how you pick your path. The Ceramic Golem takes double damage the turn after its Shield breaks, Myceleus heals 1 for every Minion left on your tray, Extruzeon's attack goes up every time it hits and never comes back down, and so on (nine total).
>
> The rule sits on a plaque under the boss, and the damage counter shows what it's doing to your path while you build it ("Minions: half", "Blink x1.25"). When the rule kicks in you get a stamp on screen, and the Codex has all nine.
>
> We ran every rule through our balance bot before it went in, and a few didn't survive:
>
> - **Rot Clock** (Myceleus blanks a die on the edge of your tray each turn) was way too strong, even capped at 2 dice. Losing dice outright turned out to be the strongest lever in the whole game. We swapped it for Spore Bloom.
> - **Blink** started as "dice before your first Maneuver do half". Too harsh. Now it's x0.75 before and x1.25 after, which plays about even.
> - **Grafted Limbs** first removed the Grafter's moves as it lost grafts. That backfired: with fewer moves in its loop, its worst attack came every turn. Now a lost graft becomes a turn where it just limps.
>
> We also checked that no boss turned into a wall for one class, with four bot play styles (normal, aggressive, weak and a turtle that barely attacks). The final bosses are still the hard ones, which is what we wanted.
