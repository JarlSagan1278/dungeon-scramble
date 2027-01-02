# Changelog

## 1.42.269 (Jan 2, 2027)
- Playtest site, itch demo and portal build: the title cover shows while the game loads (0.1-0.4 s in throttled tests, was 0.5-5.2 s), then hands over to the title. New Run comes 0-0.3 s later for it on a slow phone. Store app and Steam unchanged. New check: `loading`.

## 1.42.268 (Jan 2, 2027)
- Playgama/YouTube build: the title cover with a filling bar is the loading picture (was Playgama's logo). It is part of the page, so it shows almost at once, and it goes as soon as the title is ready. The ready signal is also sent from a background tab. Other builds unchanged.

## 1.42.267 (Jan 2, 2027)
- Playgama/YouTube build: the game downloads while the site's SDK starts instead of after it, and the title cover right after the game code. Title usable 0.2-1.9 s sooner in throttled tests. New `loading_step` events (sdk_ready, code_ready, title, with seconds) show where players leave while loading. Other builds unchanged.

## 1.42.266 (Jan 2, 2027)
- Title cover saved as WebP (295 KB, was a 404 KB JPEG, the largest file loaded before the title): about 110 KB less to download before the game starts, no visible change. Full-quality original kept in tools/art/source/ for the media tools.

## 1.42.265 (Jan 2, 2027)
- Google Play app: beating the Floor 1 boss asks once for a rating (Google's own sheet, at the next camp), free players included. Before, only players who had unlocked the full game were asked, so the game had 1 rating.

## 1.42.264 (Dec 31, 2026)
- Playgama site shows Bridge's loading screen (a Playgama logo that fills as the game downloads) instead of a blank page; YouTube keeps its own loader. Game code unchanged.

## 1.42.263 (Dec 31, 2026)
- Combo help text said "Shield" where the player's face is called Block (face card and the Combo glow tip).
- Media: path puzzle picture cards (tools/media/puzzle_cards.js + puzzle_cards_mk.js), 23 puzzles in docs/release/posts/puzzles/.

## 1.42.262 (Dec 31, 2026)
- YouTube Playables funnel: each fight's result also says its average dice per path and how many turns sent one or two dice.

## 1.42.261 (Dec 31, 2026)
- First game: the Equip window opens with the Suggested die already picked, so Replace is one tap, and its first tip is shorter (35 words, was 54).
- First game: the Wooden Golem's door shows the goal line even when the guided fight's turn-2 lessons carry into that fight.

## 1.42.260 (Dec 31, 2026)
- First game, one lesson per fight: the first fight after the Wooden Golem opens on a tray where a Leap over a blank joins two groups of attack dice (the best path needs it), and the Maneuver tip points at that Leap. The game's first Minion gets a Leap lined up to jump it, with the Minion tip.
- First game: the class Skill card waits for the fight after the Golem, so fight 2 is about its big turn.
- Fix: a New Action card could cover a tip a moment after it opened, and the tip was lost (it happened to the Leap tip, the Skill-blank tip and the boss's rule). Tips covered that fast now come back.
- Fix: the class Skill card could open behind the fork doors and the Equip window, where Got it couldn't be tapped.
- The Combo card no longer pops up after the guided fight, which already teaches Combos.

## 1.42.259 (Dec 31, 2026)
- First game: fight 2's first roll holds one long path (Hits, then Combos) that kills the Wooden Golem in one turn. Nothing points at it.
- First game: a die you equip lands face up on its first roll, with a New mark until you play a turn.
- First game: each door before the boss counts the rooms left to it ("Goal: beat the Floor 1 boss. 4 rooms left, counting this one.").
- Medals can now unlock during a run, with a short pop-up at the top. Three new first-time medals: Pentagonal Path (a 5-die path), Remainder Theorem (an Overkill), Handy Lemma (a Relic from a Shrine). First Blood now unlocks at the first win instead of at the end of the run.

## 1.42.258 (Dec 31, 2026)
- First game: the loot window and the relic shrine mark one pick as Suggested (any pick still works). Later runs show no mark.
- CrazyGames build: the play-data question is asked only on the end screen, not mid-run.
- Playgama build: its funnel now also reports each fight's start, the loot window, the shrine, turns per fight and minutes played.

## 1.42.257 (Dec 30, 2026)
- Playgama build only: if the game's code fails to download, it tries once more after 1.5 s instead of leaving the player on the loading screen.

## 1.42.256 (Dec 30, 2026)
- Playgama build only: it downloaded the game's code twice on start (once for the loading bar, once to run it). Now it runs the first copy, so the title shows about 2 s sooner on a slow phone connection (6.4 s to 4.4 s at 1.5 Mbps).

## 1.42.255 (Dec 30, 2026)
- Playgama build only: it now tells Playgama's stats how far each run got (run started, first move, each fight won or lost, the guide finished, the run's end), so we can see where new players stop. Nothing changes on screen.

## 1.42.254 (Dec 28, 2026)
- **Shrines: a quick tap now says to keep holding.** Letting go of the Hold button early used to do nothing you could see; now its label changes to "keep holding it down" and the button gives a small shake. A first-run player left at a shrine. New `expect` rule.
- The Engineer's Print said "Tap a die to reroll" after you pick the face to copy; it now says "Now tap a die in your zone".

## 1.42.253 (Dec 27, 2026)
- **Shared results link to dungeonscramble.com/play** (was the itch demo): a friend on an Android phone lands on Google Play, anyone else on the free browser demo. Covers the share text, the Daily result and the share card picture. Steam and the portal build still say dungeonscramble.com. The website gets the /play page (tools/site.js), and itch's referrer list shows these visits apart.

## 1.42.252 (Dec 27, 2026)
- **Smoother on slow phones.** A fight no longer re-measures the scene, the path line and the chest on every step of a turn when nothing moved. On a phone slowed 6x, freezes over a tenth of a second during a turn dropped by about a third, and the worst frame went from 250 to under 190 ms.
- The fighters' idle sway no longer restarts on every redraw.
- The path line now moves back onto the dice when the tray stops shaking (it used to stay a few px off until the next tap).

## 1.42.251 (Dec 27, 2026)
- **A set first game** (Jeremy). A device's first run now has a fixed Floor 1: Filament Bunny (the guided fight), Wooden Golem, a door between the Healthy Hearth shrine and Unbound Automa, camp, Viscous Orb, a door between Feral Pet Rock and Amanitabomination, then the Grosteque Grafter. Later runs are random as before.
- **No healing foe in a run's first fight.** United Separatists and Beaker Breakers can still turn up later. Two new players stalled on United Separatists: its heal undid their one-die turns.
- **Short-path hint.** Tapping Go on a 1- or 2-die path while a 4-die path is open now stops once per fight and says longer paths hit harder; Go again sends it. It stops coming back once a player has sent 5 long paths on that device. New check `firstgame`.

## 1.42.250 (Dec 27, 2026)
- **YouTube build: between-run ads and a Daily leaderboard** (Jeremy). Leaving an end screen (Menu, Play Again, the demo ending's buttons) can show one ad: never in the first 2 minutes of a visit, at most one every 3 minutes, never mid-run, and the game is silent while it plays. A failed or missing ad just goes on. A scored Daily try posts its points to YouTube's leaderboard (1,000 per fight won, 5,000 for reaching the end, plus a bonus for fewer turns). Other builds have neither.

## 1.42.249 (Dec 26, 2026)
- **Menu without a reload** (Jeremy): Menu on the end screens, Settings > Main Menu, Abandon Run, Play Again and the demo ending's buttons now go back on the same page instead of reloading it, so the title comes back at once (a reload was slow on weak phones, and game sites may flag it). Anything a run left waiting is dropped with it.

## 1.42.248 (Dec 26, 2026)
- **YouTube Playables build** (Jeremy: "Build both"): `node build.js --playables` makes the free demo for YouTube through Playgama's Bridge SDK. Progress saves to YouTube, sound stops while YouTube pauses or mutes the game, and it makes no outside calls or links (no play-data question, share card or backup code there). Other builds are unchanged.
- **Play listing test:** a new first screenshot (a Floor 1 boss and its rule) and a new short description, to test against the current listing in Play Console.

## 1.42.247 (Dec 24, 2026)
- **Slow phones** (Jeremy: build the fix, from the real-phone frame timing): the game now checks how smoothly each fight ran when it ends, not only the first few rolls, so a phone that slows down later in a run (one tester's went from smooth to ~18% frozen frames) still gets the gentler effects. On a phone judged slow, the dice drop in flat from the flick's side instead of tumbling as 3D cubes: at budget-phone speed that halves the roll's frame time (about 110 ms to 50 ms a frame, freezes over 100 ms almost gone). Fast phones and the Gentler effects setting look the same as before. check.js scramble covers both.

## 1.42.246 (Dec 24, 2026)
- **First boss heads-up** (Jeremy, from the weekly players read: new players' first runs end at the Floor 1 boss): until you have beaten a boss, the boss door carries a note: "Every boss has its own rule. Read the purple plaque under it before your first path." In a fight, a foe's rule tip now comes before the Big Hit warning, and the Big Hit warning can still show in the same fight.

## 1.42.245 (Dec 23, 2026)
- **Fixed, Play app: the Back button could leave a run stuck.** On a loot, relic, shrine or replace-a-die window, Back threw the window away and left nothing to tap until the game was closed. It now opens Settings over the window, as it does in a fight.
- **Fixed: backup codes leave the purchase alone.** A code made on a phone with the Full Dungeon unlocked it on any other, and restoring an older code took the purchase off. It belongs to the store account now (Restore Purchase).
- **Fixed: Union Dues charges only for a boon.** It took 2 Health on entering a shrine with options, even if you then walked away.
- **Fixed: Ctrl+R, Ctrl+C and other browser shortcuts work in a fight.** They tapped a die instead.
- **Fixed: Reset Progress also clears the Hall of Heroes** and the Codex's NEW! tags; its window says so.
- **Fixed: a turn still playing out can't write the old run back** after restoring a backup, resetting progress or abandoning a run.
- **Fixed: a hero name with < in it** shows as typed in Run History and on the depth seal.

## 1.42.244 (Dec 23, 2026)
- **Fixed: a foe killed by its own hit stays dead.** With Equal and Opposite, a Blocked hit could kill the attacker mid-turn; Beaker Breakers and the United Separatists then healed back to 1 Health, and a boss still landed its special move. Its turn now ends there.
- **Fixed: giving up the Daily uses up its one scored try.** Abandoning it (or starting another run over it) left no result, so it could be restarted until it went well. The Abandon and New Run windows now say so. A given-up Daily doesn't count for the streak or the Trickster. The title's Daily button carries on with today's saved Daily instead of offering to replace it.
- **Fixed: the Daily's shrines no longer change if you close the game.** After Continue, shrine offers and dice went back to random rolls; they now follow the day's own dice again.
- **Fixed, Engineer: a printed Swap or Reroll works.** The copy did nothing; now it works like the face it copies, once a turn, and is back the next turn. A printed Reroll is final like any other: Clear returns neither it nor the Print.
- **Fixed, Engineer: a Minion covers a printed die.** It could still be played, and fed Combos, through the Minion. The print is back once the Minion is gone.
- **Fixed, Ranger: Fetch after a final Leap** no longer clears a Minion somewhere else on the tray.
- **Fixed: a new Starting Boon is still announced** on the end screen after closing the game mid-run.

## 1.42.243 (Dec 23, 2026)
- **The demo's ending gives two ways to play on** (Jeremy picked A of three mockups), where the Next goal line was: today's **Daily Dungeon**, and the **other origin** (Play as a Gnome after a Dwarf run, and the other way round), which opens the character screen with it chosen. Once today's Daily is played, its button is a practice run and says a new one comes tomorrow. Demo and portal builds only.

## 1.42.242 (Dec 23, 2026)
- **The Daily Dungeon's relic shrines are the same for everyone.** They drew from 17 relics for a new player and 24 for one who had won at depth; now everyone draws from all 24 in the Daily. Normal runs still unlock the strong ones. Loot dice already matched; a check now holds both.
- **A locked class shows how far along you are** on the character screen: "7 of 10" and a bar in the class color (the Engineer shows your best Depth).

## 1.42.241 (Dec 23, 2026)
- **A relic earned by your first win with an origin gets its own card** (Jeremy picked C of three mockups), after any rank-up or new class, like theirs. It only showed behind Details before. These cards now sit above the falling loot.
- **Reduced motion**: end screens fit small phones again (the win screen ran 28 px past a 360x722 phone). The setting left every size change "animating" for an instant, so the code that shrinks a screen to fit measured it too early; transitions are now fully off.

## 1.42.240 (Dec 23, 2026)
- **A demo build for browser-game sites** (`node build.js --portal`, for CrazyGames): the free Floors 1-2 without store links, itch links, our fullscreen switch or the offline worker, and with the wide layout in small frames. Cover pictures: `tools/media/portal_covers.js`. Submission sheet: `docs/release/crazygames.md`. Nothing changes in the other builds, except the fight's hint line keeps clear of the gear under 960 px.

## 1.42.239 (Dec 23, 2026)
- **Camp upgrade rows say why** a combine can't be done ("needs 2 more in Pocket", "2 of 3 owned") instead of only "8 owned". The Train button gives the same number, and it now counts what is still missing (it said 2 when one of the two was already there).

## 1.42.238 (Dec 23, 2026)
- **Next goal after a win** (Jeremy picked A of three mockups): the win and demo-clear screens name what to go for next, in the same line the defeat screen has, just above Play Again: a signature relic you don't have yet (origins you can pick), then the next Guild Rank and its gift, then a class still locked. The Biggest turn board there uses the defeat screen's compact size, so the screens are no taller.

## 1.42.237 (Dec 23, 2026)
- **Daily Dungeon**: an origin's signature relic (earned by winning a run with it) stays out of the Daily too, scored and practice, so a new player and a veteran start the same.

## 1.42.236 (Dec 23, 2026)
- **Daily Dungeon**: Guild Rank gifts (tokens, max health, level II dice, Patron's Gift) no longer apply, in the scored try or in practice, so everyone's rank starts equal. You still earn renown from it. Base Camp and the rank list say so.

## 1.42.235 (Dec 22, 2026)
From the clarity review (Jeremy picked mockup A and changes 2, 4 and 5):
- **Next Turn plaque**: one sign under the foe replaces the two rows of small chips. The big number is what you'll really lose, counting the Block, Freeze and Minions of the path you're building. Red = a wind-up or heavy turn, blue = your Block soaks it all, ice = frozen. Tap it for the split. It lines up with the foe-rule sign below it.
- **Wanted posters**: goals and rewards are 11 px, on slightly wider paper, and the Floor 3 bosses no longer cover the rewards. A path that finishes a goal lights the poster up (the old glow never showed).
- **Tutorial**: the first bubble is just "Tap the glowing die." and no longer covers your hero's name and Health. Maneuvers are explained the first time one can reach a die a plain step can't.
- **Master Tactician** now says what it checks: a win with each starting Class.

## 1.42.234 (Dec 22, 2026)
Bugs from a full review of the rules code (each one now has a check: `undo` and `lethal` in tools/check.js):
- **"Lethal next turn" tells the truth.** It missed deadly turns when a foe's Shield soaked your path, when a heal went past full Health, and when the foe was about to add D.O.T. (Scorch, Grazing, R.O.T.: it ticks the same turn). It also warned when you were safe: H.O.T. keeping you up, your path's D.O.T. killing the foe first, or Minions you clear before a Stampede. 21,000 random turns: none missed, none false (the old one was wrong about 1 turn in 40).
- **Clear after Skill + Swap**: a Minion shaken off by a Skill came back on the wrong die if that die had been swapped, and not at all after closing the game and pressing Continue.
- **Reroll** on a die left blank by a cleared Minion spent the token and stayed blank; it now shows its new face.
- **Engineer**: Print copied the face hidden under a printed die instead of the one you see, and Clear erased an earlier turn's print if you had printed over it.
- **Freeze token**: a second one on the same turn was spent for nothing; the button now reads "Frozen" and waits.
- **Daily Dungeon**: it used up the die you kept from your last defeat (even in practice); that die now waits for your next own run. After a Daily, normal runs kept rolling from the Daily's fixed dice until the game was closed.
- **One-path medals** (Light on Your Feet, Flurry of Blows, Chain Reaction) count dice as played, so Skill faces, prints and used Swaps count.
- **Minion eyes** are yellow again (the dimming of unusable dice had turned them nearly black).
- `node tools/check.js only a,b` runs just those checks.

## 1.42.233 (Dec 22, 2026)
- **The Punished** (Jeremy): a quest, "8 D.O.T.: deal 16+ damage in a single round". Hitting the Asymptote cap now pays D.O.T., which ignores the cap.
- **Foe rule plaque** (phones): the number inside the rule line no longer carries the title's gap ("max 16  a turn" read off-centre), and the plaque stays 34 px from the room's edge so the arch's mushrooms no longer cover its end.
- **Damage counter**: a foe-rule chip (Capped at 16, Blink, Minions: half...) gets its own centred row, so Block/Heal/D.O.T. no longer hang off the bubble's edge. The bubble now draws over the rule plaque, not under it.

## 1.42.232 (Dec 21, 2026)
- **Pop-ups grow before they scroll** (Jeremy: "plenty of room to grow menus upward"): on phones every pop-up may use the whole screen height, not 85% of it, like Settings and Equip. With 8 relics, the relics list and hero sheet scroll 64 px instead of 142 on Kat's S10; windows that already fit look the same (all 32 screen pictures match).

## 1.42.231 (Dec 21, 2026)
- **Equip window** (Jeremy's phone): like Settings, it uses the whole screen height on phones instead of 85% of it, so the full tray and the Keep in Pocket / Suggest buttons show without scrolling (checked at 395x754, 395x769 and 360x722).

## 1.42.230 (Dec 21, 2026)
- **Chain flicker** (Jeremy's clip under the loot window): the relic keychain redrew its chain, padlock cut-out and screen-sized picture every frame even when nothing moved (about 1,900 changes in 2 s). It now redraws only when the chest moves, and a gem at rest stops updating. Less work for the phone in every fight with relics too.

## 1.42.229 (Dec 21, 2026)
- **Settings** (Jeremy's phone): the book uses the whole screen height instead of 85% of it, so it no longer scrolls on a phone (rows sit a little closer on short screens like Kat's).
- **Main Menu** (Jeremy): during a run, Settings has a Main Menu tile. It saves the run and goes back to the title; Continue Saved Game picks it up.
- **Foe picture vanishing on Android** (Jeremy's clip: the Lichen-Thrope disappeared while a tip showed): a fight held about 87 MB of picture layers at phone pixel density, and the phone dropped the foe's layer to make room for the tip. On phones the floor light, hall glows and chest glow now hold still at their usual brightness, the dust motes are gone and combo rings stop pulsing: about a quarter less (66 MB, 32 layers instead of 56). Torches, breathing portraits and the quest candle still move; PC keeps every loop.

## 1.42.228 (Dec 21, 2026)
- **Fewer forced layouts:** the screen fade no longer forces a full layout of the new screen on every screen change, and the tip bubbles that re-place themselves every 300 ms only touch the page when they actually moved.
- **Play data:** each fight now files a `frames` event (frames timed while turns play and dice roll: count, median, 95th percentile, worst, frames over 50 and 100 ms), so real phones can be compared build to build.

## 1.42.227 (Dec 21, 2026)
- **Faster turns on slow phones:** each redraw used to ask the browser for every running animation once per screen region, which forced a full style pass each time (up to about 130 ms a turn at S10 speed). The game now keeps its own list of the animations it starts. The path line measures all its dice before drawing instead of between segments.

## 1.42.226 (Dec 21, 2026)
- **Smoother fights** (Kat's S10, Jeremy's clip): every redraw during a turn rebuilt all 16 dice and the chest art (the chest art sits inside the tray and threw off the dice count), the room floor was rebuilt whenever the fighters' ground shadows moved, and the foe's picture was replaced on the first Go of each room. All of them now keep their element. The torches, glows, floor light and portrait breathing pause during a turn instead of stopping, so pressing Go no longer throws away and rebuilds most of the screen's layers (the tray's blank flash).
- **Lid throw** no longer redraws the whole screen on the first throw of a room.
- **Floor card** stays until you tap it ("Tap to go on").

## 1.42.225 (Dec 21, 2026)
- **Equip screen dice** (Kat's phone): the dice in "Your Tray" now lay out like the fight tray's. The word (Hit, Sidestep) was pushed below the die and cut off, and the die's name ran into the icon.

## 1.42.224 (Dec 21, 2026)
- **Title dice** (Jeremy): a tap is never lost. Tapping a die mid-roll rolls it again, a tap while it is still falling rolls it once it lands, and the small dice on the logo have a bigger tap area. Shaking the phone (three jolts, like the fight's dice cup) rolls the dice that are out.
- **Loot window help** (Jeremy): the "hold any face / the dots" line is now a one-time tip bubble on your first loot screen (tap to close; Settings tips off skips it). The window no longer grows for it.
- **Ranger Fetch preview** (Jeremy): while you build a path, the dice Pointer will bring get a dashed green ring and their order (1, 2). The damage counter already counted them.

## 1.42.223 (Dec 21, 2026)
- **Winged Boots**: Nullify became Block 2 (Jeremy, after the buff study: runs holding the Boots won no more than runs without loot; with Block 2 they win about 9 points more).

## 1.42.222 (Dec 20, 2026)
- Extruzeon's **Layer by Layer stops at +6** (Jeremy, after the fairness study: uncapped, its attack reached a full health bar in one turn at Depth 7+; with the cap it is as deadly as the Toadtaur Wizard and Myceleus). The plaque and the action tip show the cap.
- The room floor and the ground shadows are no longer rebuilt when a resize or a late image moved nothing (they sometimes redrew in the middle of a path tap; found by the paint check).

## 1.42.221 (Dec 20, 2026)
- Phone app: **Floors 1 and 2 are free** (was Floor 1), the same as the itch and Steam demos (Jeremy; Grangerer: Floor 1 was too short a look). The unlock screen comes after the Floor 2 boss and names what the purchase adds: Floor 3, the Big Bosses, Magic loot and Depth. A run saved at the old Floor 1 gate plays on into Floor 2. Google's rating sheet still waits until after the unlock. Store listing, press kit and website texts say two floors free.

## 1.42.220 (Dec 20, 2026)
- Extruzeon shows its rule like the other bosses: a **Layer by Layer** plaque ("+1 each hit", then "hits +5, grows +2" as the layers build up), its own first-time tip and a Codex entry. The growing attack itself is unchanged.
- Foe-rule plaques sit under the foe (centred under it, nudged left only when a long one would leave the room), not under your hero (Jeremy).
- Fix (Exothermic, 1.42.218): the numbers floating over the Heating Elemental on a D.O.T. or H.O.T. tick showed one tick, not the doubled amount it lost or healed; and the "Lethal next turn" warning counted one tick when deciding whether its D.O.T. kills it first.
- On the phone the room sits above the Tray, so a plaque under the foe reads over the damage counter's rim instead of being half hidden by it.
- Codex > Key: the "Foe rules" heading is the red ribbon the other Codex sections use (gold on parchment was hard to read).
- Tests: check.js `pathpaint` also runs in iPhone mode.

## 1.42.219 (Dec 20, 2026)
- Your H.O.T. now stacks up to 9 (was 6; Grangerer, Jeremy). Bot study: win rates the same as with 6 or with no cap, and the stack never reaches two digits.

## 1.42.218 (Dec 19, 2026)
- Bosses break the rules (Jeremy). All nine bosses now follow their own rule, shown on the face-off like Odd Permutation, in the Codex's Foe rules list and on the path counter:
  - Rogue Golemancer, **Load-Bearing**: takes half path damage while any Minion stands; each Minion you clear deals it 2.
  - Grosteque Grafter, **Grafted Limbs**: at 2/3 and 1/3 health a graft tears off: first Harvest, then Grafted Plate become a do-nothing Limp.
  - The Necrorancher, **Herd Mentality**: each Minion you clear (damage, Leap or Nullify) deals it 1.
  - Ceramic Golem, **Brittle**: the turn after Shatterpour drops its Shield, your path's damage is doubled.
  - Toadtaur Wizard, **Blink**: dice before your path's first Maneuver deal x0.75, dice after it x1.25.
  - Heating Elemental, **Exothermic**: every D.O.T. and H.O.T. on it ticks twice a turn.
  - Bellicose Biomancer, **Mutation**: one face type deals x1.5 to it, changing every turn (Attack, Combo, D.O.T.); the plaque shows this turn's and the next.
  - Myceleus, **Spore Bloom**: at its turn it heals 1 for each Minion still on your Tray.
  - Fix: the first-time tip for a boss rule had no text and threw (tips are off in tests; check.js expect now covers every foe rule).
  - Bot-tested first (STUDY_FINDINGS "Boss rule-breakers"): none raises boss losses by more than chance except Blink (+5 points at Depth 7, fights no longer).
- Doors no longer say "tap to enter" (they open by themselves; Grangerer).
- Sidesteps, Leaps and Pivots pass a Boost on to the next die instead of wasting it (Jeremy: softens the Boost change).
- The swap suggester counts a blank face against a die (a blank can wall off a path), so it suggests Attack Die I out before Maneuver Die I; healing dice count as much as players value them.
- Less flashing while placing a path (Kat): a tap no longer rebuilds the damage counter, the enemy's health bar or the Quests sign (they update in place, so their animations don't restart), and the chain layer lost its whole-layer glow filter and fade (the glow is now a soft stroke under each chain), so adding a link no longer repaints every chain. check.js `pathpaint` fails if a path tap rebuilds anything outside the tray.

## 1.42.217 (Dec 19, 2026)
- The Toadtaur Wizard fight fits the phone card again (it was 2 px too tall at 395x769): its three-line name in the face-off is set a little tighter (11.5 px, line height 1). Only this boss's name is long enough to use it.

## 1.42.216 (Dec 19, 2026)
- Boosts no longer chain (Jeremy): a Boost right after a Boost replaces it, so x2 then x3 is x3. Only the last Boost before a die counts. Healing is never boosted: Heal, Regen and the healing half of Leech stay at their face value.
- Depth grows by floor (Jeremy): the Tougher Scuffs and Dread Health bonuses are x1 on Floor 1, x1.75 on Floor 2 and x2.5 on Floor 3 (the strong-foe cap grows with them). Depth 0 is unchanged.
- New S relic, Compound Interest: Boosts in a row multiply each other again (x2 then x3 is x6), for the rare run built around chaining. Healing is still never boosted.
- The Boost token's badge no longer marks a die past a Boost face (that Boost face replaces the token, unless you hold Compound Interest).

## 1.42.215 (Dec 18, 2026)
- Less flicker: seven more looping glows repainted the screen every frame (setup Start button, camp upgrade button, camp organize targets, the boss's rage glow, the loot chest ring, the tutorial die outline, the PC cursor ring). Each now pulses a layer's opacity instead (setup screen: 240 repaints in 2 seconds before, 0 now). The boss's rage glow is a red halo behind it.
- Quests are easier to read (Jeremy): "Path 1-3" now reads "3 dice or fewer", and "8+ dice in path", "Hold 10+ Block", "Deal 20+ damage", "Leave 8+ blanks", "2 Support dice". Tapping the sign opens the poster, which explains each quest in a full sentence.
- Profane and Sacred(?) Geometry: their mirror quests show the running total ("Your H.O.T. 4/10"). They always added up over the fight; the sign made it look like you needed 10 H.O.T. at once, above the H.O.T. limit of 6 (Grangerer).
- Floor bosses drop the next floor's loot (Floor 1 boss: Gilded, Floor 2 boss: Magic) (Grangerer).
- Loot offers lean toward dice you have seen least across your runs, so runs feel less alike (Grangerer). The Daily Dungeon is unchanged.
- Small relic buffs: Mandated Lunch Break heals 3 (was 2), Percolation Theory +4 at Rest (was 3), Klein Bottle +10 max health (was 8), Exponential Decay +2 D.O.T. (was 1), Union Health Plan +2 heal (was 1), Strength in Mooks 2 Block per Minion (was 1), Bloodthirst Overkill at 5 extra damage (was 6).

## 1.42.214 (Dec 18, 2026)
- Fixed flashing on some phones when a long path turns the damage counter orange or red: the counter's glow used to repaint the screen every frame, which made the path, the counter and the relic chain flicker. It now pulses without repainting (453 repaints in 3 seconds before, 6 now). Found by Kat.

## 1.42.213 (Dec 14, 2026)
- Equipping a loot die: the sheet says your Tray holds 16 dice and shows each die's blank faces, with the change when you pick one to replace (for example "3 blank (+2)"). The first-swap tip adds that a blank does nothing and ends your path. From a player who wasn't sure what a swap did.

## 1.42.212 (Dec 14, 2026)
- Smoother on older phones: a fight no longer redraws the whole screen at every step (about 4 full redraws a turn before, none now), and the stone arch, vines and room light stay put instead of being painted again. Two players reported flicker on Android.
- Room doors wait for your tap again ("tap to enter"), instead of opening by themselves.
- Google Play updates now go straight to the public release.

## 1.42.211 (Dec 12, 2026)
- Dungeon Scramble is out on Google Play! The free demo's end screen offers "Get the full game on Google Play", and the website and press kit link to the store.

## 1.42.210 (Dec 12, 2026)
- Spelling: Filament Bunny (was Filement) and Anti-Euclidean Space (was Euclidian). Saved Bestiary entries, run history and runs in progress keep working under the new names.

## 1.42.209 (Dec 12, 2026)
- Codex > Bestiary has a "Have a code?" button. The right code adds a secret page.
- Ranger: the path counter now includes the damage from Pointer's Fetch.
- iPhone app: App Store wording, and no Apple sign-in prompt at launch.
- Relics: the keychain now runs behind the chest's padlock instead of across it.

## 1.42.208 (Dec 11, 2026)
- Ranger: Fetch! now happens by itself every turn; no Skill tap needed (the Ranger has no Skill button).

## 1.42.207 (Dec 10, 2026)
- Phone app: Google Play's own rating sheet is offered at two happy moments (the first camp after beating a Floor 2 or later boss, and the first victory), once each. Google decides whether it shows.
- Settings > Full Dungeon is now a proper card for players: what the full game adds, Unlock with the price, Restore purchase (the tester diagnostics are gone).

## 1.42.206 (Dec 10, 2026)
- Phone app: Unlock never gives the full dungeon away for free. If Google Play hasn't found the purchase yet, the game asks again (and retries a few times after launch); if it still can't, it says so and charges nothing.

## 1.42.205 (Dec 10, 2026)
- Free demo: once the game is out on Google Play, the end of the demo offers "Get the full game on Google Play" (off until launch day).
- Phone app: the play data counts how often the unlock screen is shown, next to purchases.

## 1.42.204 (Dec 9, 2026)
- Phone app: Settings > Full Dungeon shows whether this phone has the full game and whether Google Play offers it, with Unlock, Restore purchase and Check store again (test the purchase without finishing Floor 1).

## 1.42.203 (Dec 7, 2026)
- The Guild's play-data question now comes after your second won fight (it came right after the guided fight, where several new players left within seconds of it).

## 1.42.202 (Dec 7, 2026)
- Title: no more runs and victories count (it made players afraid to spoil their ratio); a Win streak shows instead once you have one (best streak on hover). A defeat or an abandoned run ends it (Jeremy).
## 1.42.201 (Dec 7, 2026)
- Foe H.O.T. is capped at 3x what one channel adds (Ergot Eruption: 9). It used to grow every turn without limit, so a long fight could turn unwinnable (loop census: a foe healed from 37 back to 97). The tooltip says how much a foe can store.
## 1.42.200 (Dec 7, 2026)
- Settings: with Share play data on, an optional "Your name for the developer" line (up to 20 letters). It's sent with each shared run and the Export, so play data says who is who. Privacy policy and the play-data server script updated (new Name column).
## 1.42.199 (Dec 7, 2026)
- New unlockable class: the **Knuckleduster** (a tester's Monk idea; Jeremy named it). No zone, no Skill. Flurry: the last damaging die deals +1 for each plain Attack or Maneuver die in the path past the first two (beads on the damage counter keep score, and a "+N Flurry" pops on the hit). Dedication: Training at camp doesn't use the campfire, so it can Rest and Train. Unlocks after Training 15 times at camp; signature object is a bead abacus.
- Class picker: the six unlockable classes sit in two rows of three. The end screen now notices a class unlocked mid-run.
## 1.42.198 (Dec 7, 2026)
- Achievements: the tapped medal's description stays pinned to the bottom of the list, so it shows without scrolling to the end (Jeremy).

## 1.42.197 (Dec 7, 2026)
- Thaw: while the enemy thaws, your Freeze dice (and the Freeze token) turn icy blue, so you can see they won't work this turn (Jeremy).

## 1.42.196 (Dec 7, 2026)
- Thaw: an enemy that was frozen thaws for its next turn, so a Freeze (face, token or quest reward) can't stop it twice in a row. A slashed Freeze chip shows on a thawing enemy, a Freeze in the path counter greys out, the Freeze token waits, and a Freeze quest reward becomes a token instead. Freeze study: ends freeze chains (7% of fights) for 0-5 points of bot win rate.

## 1.42.195 (Dec 7, 2026)
- Maneuver Die I: one blank face is now Pivot (Dodge, Dodge, Leap, Leap, Pivot, blank). Floors 2-3 enemies have 10% more HP. Study round 3: Maneuver I is worth more and the game is a bit harder (bot wins 82 -> 77%, Depth 7 bot 73 -> 71%).

## 1.42.194 (Dec 6, 2026)
- Camp Train: the upgraded die always lands in the Tray (it went to the Back Pocket when all three copies came from there, Nick). It takes the place of a die of its kind, which moves to the Pocket; refilled Tray slots take a die of the same kind first.

## 1.42.193 (Dec 6, 2026)
- Faerie Fire (Pixie relic) adds up to +6 per path (was +2).
- End screens: a Menu button goes back to the title; Play Again / Try Again goes straight to the character screen (Nick: the way back to the menu was hard to find after a win).
- Depth: Setup suggests one past the chosen class's best clear, and follows the class you pick until you change the depth yourself (it could stay on the depth last played).

## 1.42.192 (Dec 6, 2026)
- Fix: the Ranger's tray showed stray text instead of Pointer on its die (since 1.42.189). The regression sim now fails on any such leak.
- Ranger: Fetch! is visible. Pointer runs to the dice it brings, or shakes his head when there is nothing to fetch.
- Ranger: pet Pointer at the campfire (he barks, and wags faster the more you pet him).
- Codex: the Dice tab shows the basic Attack and Maneuver dice, I to III.
- Achievements: each tiered family sits together, lowest tier first.
- Loot swap: tap the picked die again to unpick it.

## 1.42.191 (Dec 6, 2026)
- Settings: your player ID is shown beside the version (it matches the Player column of the shared play data).

## 1.42.190 (Dec 6, 2026)
- Character creation: the portrait arrows have a bigger tap area, so they are easier to hit on a phone.

## 1.42.189 (Dec 6, 2026)
- Hall of Heroes replaces Records: every win keeps its victory picture (portrait, class, gear, trophies, relics) in a gallery; Rank, Run History and Achievements stay as tabs. The title button reads Heroes.
- Victory: the art of every loot die you own rains down with the confetti.
- Character creation: arrows beside the portrait step through the origin's portraits.
- Ranger: Fetch! now starts from Pointer: it adds the die it sits on and one die beside it toward the end of your path, and never ends on a Boost. The class picture shows Pointer hopping, its +1 dice and the Fetch.
- Relic gems dangle from a keychain on the chest and swing when poked or when the room shakes; tap the tag to see your relics.
- Bosses' second phase: a throbbing red outline, a sting and the music lifts; the Heating Elemental darkens and sizzles below half health.
- Music: longer arrangements with bass-only stretches, a tension layer before a heavy enemy turn and a heartbeat at low health.
- Title screen: the torches flicker, the doorway glows and the orb pulses.

## 1.42.188 (Dec 6, 2026)
- Title screen: the two dice painted beside the logo are real 3D dice (an Attack die and the Dwarf die) that rattle now and then. Tap one and it pops out of its slot, tumbles down and lands above New Run, where it turns slowly; tap it again to roll it.

## 1.42.187 (Dec 5, 2026)
- Camp Train: the three dice rise as 3D cubes, spin together and knock into one, and the upgraded die pops out before settling into its tile.
- Back Pocket save: the die that saves you rolls in across the room as a cube and lands on the face that saved you.
- Loot tumble: the cubes no longer flash in the top-left corner before flying out, every side shows a real face, and the corners are solid black.

## 1.42.186 (Dec 5, 2026)
- Codex: the 3D dice have thicker ink lines and paper grain with soft shading, to match the hand-drawn art beside them.

## 1.42.185 (Dec 5, 2026)
- The dice in your tray show a sliver of their sides, so they read as real cubes sitting in the box (blank and unreachable dice keep theirs, darkened).
- Codex: each die's page shows it as a 3D cube that turns slowly; drag it to see every face, top and bottom included.

## 1.42.184 (Dec 4, 2026)
- Loot dice tumble out of the chest as real 3D cubes: each spins through the air showing its faces, lands on its headline face, then rolls over onto its picture. (Skipped with Reduce motion.)

## 1.42.183 (Dec 2, 2026)
- The Guild's play-data question (asked once, after your first loot) now shows while the next room's door is still closed, instead of popping up a few seconds into the next fight.
- Shared play data: a copy is also sent when a fight ends, and leaving the game soon after a copy is now recorded too, so we can see which fight a player stopped on.

## 1.42.182 (Dec 2, 2026)
- Faster path taps on slow phones: the gold next-move rings no longer measure every die on each tap (the dice are measured once per tray), which saved about a quarter of the script time per tap.

## 1.42.181 (Dec 2, 2026)
- Short phone screens: on a phone showing less than 720 px of height (an iPhone SE in Safari, short or zoomed-in Android screens, the itch page on small phones) the whole game now scales down to fit, so the bottom row of dice is no longer below the screen edge.

## 1.42.180 (Dec 1, 2026)
- Free demo: clearing it now counts as a finished run, like a win or a defeat: it adds to your run count (toward the Field Medic), your lifetime totals and achievements, and opens the Daily Dungeon. It used to give renown only.

## 1.42.179 (Nov 29, 2026)
- New achievement, Method of Exhaustion: defeat a foe over 5 or more turns without any one turn dealing more than a quarter of its health (the way Eudoxus and Archimedes closed in on a circle).

## 1.42.178 (Nov 27, 2026)
- If you open a menu (Settings, Codex, Records, an info window) while a turn plays out, the Victory chest, equip screen or a shrine or relic choice now waits and opens when you close it (they used to open behind the menu).
- The next-move rings are drawn straight away after every tray redraw (once, they could go missing).
- Rank-ups and new classes are moments: a guild certificate with the rank's seal stamped on, or the new class's object sliding onto its card, before the end screen.
- The first time you reach Floor II or III, the Floor card says what loot drops there (Gilded, then Magic).

## 1.42.177 (Nov 27, 2026)
- iPhone: Swap and Reroll targets, the Skill's zone highlight, Boost hints, Combo glows, Pointer's +1 tags and path step numbers now redraw reliably (Safari could skip redrawing a die whose only change was its look).

## 1.42.176 (Nov 27, 2026)
- iPhone: the gold rings on the dice a path can step to, and the darkening of the ones it can't, now show on every die (Safari only redrew some dice); both are drawn as their own layer over the tray.
- Dimmed dice are solid again (they had turned see-through and showed their neighbors' shadows).
- The guild notes use the game's normal buttons (the round seal buttons didn't match).

## 1.42.175 (Nov 27, 2026)
- Once a path starts, every die it can step to next gets a gold ring, so the possible moves are marked.
- iPhone: after tapping a die, the dice you can't reach now darken again (Safari skipped the redraw, so every die looked tappable).
- Your biggest turn on a little board: the end screen's run card and the shared card image show the dice as they stood, with your path drawn over them, lighting up step by step (runs played from this version on).
- End screen: Details is a leather ledger with a bookmark, and the play-data question is a guild note pinned to the wall with wax-seal answers.
- Less app, more dungeon: every "are you sure?" is a pinned guild note with wax-seal answers (Reset Progress a torn contract); Settings is a page of your journal with brass levers; notices are pinned paper slips; a locked class shows a tag tied to its button; Records has ribbon bookmarks (Backup moved to Settings); tokens are coins you tap.
- A run now starts with a beat: the Floor I stair card, then the first door; the room lights up and your hero walks in.

## 1.42.174 (Nov 27, 2026)
- New players: the guided first turn no longer flashes a red "1 short!"; tapping Skip tutorial asks once; on the first loot screens a note says how to read a face and what the dots on a die mean, and holding a loot face now says what it does; the Daily Dungeon appears after your first run.
- The "Your relics" hint now shows once per device (it came back every time the game was reopened).
- Faster fight redraws on slow phones (one layout pass instead of two); old unused code and styles removed.

## 1.42.173 (Nov 26, 2026)
- New players: if your first runs show one-die paths while a longer one was possible, a one-time tip shows how to grow your Path.
- Worn gear: the Charge-Atlatl and Leeching Lance no longer poke past the left edge of narrow phones.
- Little things to touch: torches flare, vines rustle, Pointer wags, the class objects react, the campfire sparks, achievement coins spin. The class objects have a paper grain.
- Accessibility: easier-to-read text on several buttons and tags (WCAG AA contrast), bigger tap areas on small controls, and the loot chest's rays hold still with Reduced motion.
- PC: a hero sheet (your class, every relic with its full text, the Back Pocket and your Guild Rank). On a wide window it stays open beside the fight; otherwise the Relics sign, Tab or a controller's left bumper slides it in.
- Text: American spelling throughout; "Health" in sentences (was a mix of HP and Health); "path" written the same way everywhere.

## 1.42.172 (Nov 25, 2026)
- The secret Additive Inverse die has its own look: a violet void with a magic pulse running backwards, and every few seconds it flips to its negative.

## 1.42.171 (Nov 25, 2026)
- The first time a boss's big hit is coming next turn, a tip points at it and explains how to answer it (Block, Freeze, or win first). Floor 1 study: the Rogue Golemancer's wind-up was the main wall for new players.
- Steam: achievements report to Steam once the app is on Steam (nothing changes elsewhere).
- Store, press kit and website text: 9 classes (5 to unlock), Pointer, 35 achievements.

## 1.42.170 (Nov 25, 2026)
- The five unlockable classes each bring a signature object, shown beside the hero all run: Pointer the grey schnauzer (Ranger), a little 3D printer (Engineer), a bubbling cauldron (Alchemist), a field kit (Field Medic) and a deck of cards (Trickster). Pointer's head on the dice is no longer cut off.
- The Wanted pop-up is the paper poster itself, enlarged, with route goals explained on it.
- First-fight Skill tips for the five new classes; long-press and hover explain printed dice and Pointer's +1.

## 1.42.169 (Nov 25, 2026)
- Five new classes to unlock: Field Medic (play 10 runs), Trickster (play 5 Daily Dungeons), Ranger and his dog Pointer (reach the Rational Guild Rank), Alchemist (earn Rule Breaker), Engineer (win at Depth 3). The class picker has two rows; a locked class shows its goal, and the end screen announces a new one.
- Field Medic now turns a die into Heal 1 (was Heal 2); half of any overhealing becomes Block.
- Locked class tabs: tapping one names the class, and a new tap replaces the last message instead of stacking. On PC the Origin and Class columns line up.
- Text audit: nothing is cut off or crammed any more (locked tab names, "Sidestep" on small loot tiles, Codex tags, the victory card's name and summary line). The Dwarven Doohickie now reads "Brace with Block, then Boost a big Hit."

## 1.42.168 (Nov 25, 2026)
- A secret: something waits for anyone who gazes into a fountain's water.
- Tap the Wanted sign to read the quests in a large pop-up (a big monster's art could cover the sign).
- Fix: a class Skill can no longer change a die that is already in your path (converting a Pivot kept its diagonal step and added the damage).
- Battery: the game stops its frame loop when no controller is connected, and the room's looping decorations pause after 20 seconds with no input.
- 19 new achievements: bronze, silver and gold steps for Overkills, damage, monsters, runs, Shrines, Exact! kills and Depth wins, plus one-path feats (10 Maneuvers, 10 Hits, 5 Boosts or Combos).

## 1.42.167 (Nov 25, 2026)
- Null Hypothesis shows next turn's immunity too ("Immune to Combo this turn, D.O.T. next turn").
- Odd Permutation: the right parity deals x1.25 (was x1.5). Gnome Chomper health 28 -> 32.
- Loot: Greathammer (a blank became Block 2), Greaterhammer (a blank became Combo 2), Longsword (a blank became Hit 2), Grappling Set (its blank became Combo 2), Humor-inverter (a Fumble became Heal 2).
- Depth: Rationing Rations rank 2 (camp rest heals nothing) costs 2 Depth (was 1); the highest Depth is now 28.

## 1.42.166 (Nov 25, 2026)
- New achievements: Rule Breaker (beat every foe that follows a rule), Daily Conqueror (win a scored Daily Dungeon), Creature of Habit (a 30-day Daily streak).

## 1.42.165 (Nov 25, 2026)
- Three new foe rules: Zero-Sum Game (Rogue Technician: Block you gain heals it twice as much), Pythagorean Theorem (Anti-Euclidian Space: dice reached by a diagonal step deal x1.5), Asymptote (The Punished: your path deals it at most 16 a turn; D.O.T. ignores the limit). Each with its plaque, counter badge, call-out, tip and Codex entry.
- Daily Dungeon: at most one Deadly room per Daily, and none before the middle of Floor 2.

## 1.42.164 (Nov 25, 2026)
- Codex: the foe rules (Null Hypothesis, Odd Permutation, Most Wanted) under the Key, and on each such foe's Bestiary page, once you've met it.
- Sound: New Action cards and tips now chime when they appear.
- Play app: until the full_game product is offered, the Floor 1 unlock stays free (testers were stuck after Floor 1).
- A hero's back gear no longer pokes past the screen edge when the hero recoils (phones).

## 1.42.163 (Nov 25, 2026)
- Attack dice are a deeper red, so players with red-green colour blindness still see them darker than the cream maneuver dice.
- Slow phones switch to the lighter effects by themselves (the dice roll stuttered at budget-phone speed); the room floor is cached per size.

## 1.42.162 (Nov 25, 2026)
- Settings > Fast turns: the path and the foe's reply play about 1.6x quicker.
- Long paths play quicker on their own: the first three dice keep their beat, each die after that comes faster (down to 60%).

## 1.42.161 (Nov 25, 2026)
- PC: the blurred cover behind the game is replaced by a dark stone dungeon wall lit warm from below.
- High Depths: Elite and Deadly foes' Depth health bonus (Tougher Scuffs + Dread) adds up instead of multiplying, capped at +80% (a Floor 2 Whence Wolf reached 156 HP at Depth 14; now 109).
- Play app: real Google Play purchase for the full game (needs the full_game product in Play Console).

## 1.42.160 (Nov 25, 2026)
- Play data: each run records which build it came from (app = Google Play, tester = playtest site, demo = itch, steam).

## 1.42.159 (Nov 25, 2026)
- Tutorial and tip bubbles point at what they talk about: the bubble slides over its target, the arrow sits right above it, and a dotted line runs down to the ringed die or button (Go, Skill and lower rows included).
- Floor Cleared / unlock and the other end screens never scroll on a phone: a card taller than the window (a short phone, a long run card) shrinks just enough to fit.

## 1.42.158 (Nov 25, 2026)
- Room doors open on their own after a beat (1.2 s, a boss's 1.9 s); a tap still opens them sooner.
- A calmer kill: no New Action card or tutorial toast on top of the win; they wait for the next calm moment.
- One lesson per room: a floor tip or a New Action card, never two back to back; the rest come in later rooms.
- Guided first fight: a one-turn kill (the path can go past the three glowing dice) moves the turn-2 lessons (flick the lid, the next move) to the next fight.

## 1.42.157 (Nov 25, 2026)
- Snappier turns: the foe's reply skips its empty beats (no D.O.T. on it, nothing ticking on you) instead of pausing 0.55 s for each. Median wait after Go in a first run: 2.9 s -> 1.8 s.
- The first-loot tip no longer pops up after you've already picked where the die goes.

## 1.42.156 (Nov 25, 2026)
- Foe rules on phones: the rule is a one-line plaque at the bottom of the room, so the tray and chest no longer get pushed off the bottom of the screen (it was 37px too tall on a 769px phone).
- Odd Permutation never shows or deals fractions ("0.8 damage"): a path's total is rounded to a whole number.
- PC: Go's Enter key cap moved to the bottom corner (the damage counter covered it).

## 1.42.155 (Nov 25, 2026)
- A bit harder: shrines appear less often (30/35/40% per room slot on Floors 1-3, was 40/45/50%) and Floor 2-3 enemies have another 10% health. Floor 1 is unchanged.
- Steam desktop app: the game in its own window (steam/, built by the Steam build workflow for Windows and Linux), fullscreen by default and remembered, Quit Game in Settings.

## 1.42.154 (Nov 25, 2026)
- Steam-ready PC polish: camp fills big windows, the settings gear grows with the window and sits in the fight's hint footer, a larger footer on big screens, Fullscreen (Settings switch, F11, Alt+Enter), controller button glyphs.
- Null Hypothesis softened: it alternates Combo and D.O.T. and never cancels Hit (the Hit turn was unfair).
- A one-time tip the first time you meet each foe rule.

## 1.42.153 (Nov 24, 2026)
- Foe rules: Null Hypothesis (Illegal Operation: one face type deals it no damage each turn), Odd Permutation (Transposer Kitty: the right path parity deals x1.5, the other x0.75), Most Wanted (Gnome Chomper: completing its Wanted poster makes the path hit twice). Each shows a plaque under the foe, marks on the dice or the damage counter, and a callout.
- The defeat screen explains the loss from the killing blow and the fight.
- Base Camp names your rank gifts (or the Daily); achievements for clever plays, a 7-day Daily streak and the Irrational rank; rank numbers show on the Rank ladder.

## 1.42.152 (Nov 24, 2026)
- Daily streak: consecutive Dailies on the title button and in the share line.
- Depth closes in: a crimson vignette in the fight room that grows with Depth.
- Fix: renown gave Depth 0 runs the Depth 1 bonus, and the after-win pointer named the wrong Depth.

## 1.42.151 (Nov 24, 2026)
- A bit harder: enemy health +5% on Floor 1 and +15% on Floors 2-3.
- End-screen Highlights show the dice of your biggest turn, in order.
- After a win, the renown box points to the next Depth and its renown bonus.

## 1.42.150 (Nov 23, 2026)
- Guild Rank: every run earns renown (foes, bosses, floors, a win; times Depth; at least 10), raising a permanent rank through 12 number systems (Natural to Infinite). Each rank adds a starting gift to every run: a Reroll token, +3 max health, a Swap token, Patron's Gift (pick 1 of 3 found relics at Base Camp), a level II Attack and Maneuver die, a 4-relic Patron, +3 more health, then cosmetic titles. Renown bar and rank-ups on the end screens, a Rank tab in Records, the rank on the title.
- Daily Dungeon: the same dungeon for everyone each day (same rooms, shrines and loot offers), one scored try with an emoji share line, then unscored practice runs.
- Clever-play stamps: Exact!, Perfect Block!, Called it!, Clever route!, counted as Clever plays in the Run Summary.
- Loot cards show Starting Boon progress (copies collected; Boon! on the pick that completes one).
- Buffed the five weakest loot dice: Dagger, Leeching Lance, Whip, Unlabelled Mixture, Blunderbuss.
- Copyright line in Credits; PC end screens fit at 1024x640 with long results.

## 1.42.149 (Nov 21, 2026)
- Run card: opens with the moment (the defeat scene, or the hero with trophies after a win), ends with "Draw one path. Every step counts." and the itch link; the share sheet gets the link too, and the button reads "Share Card" where the phone can share.
- Android: a portrait screen is no longer required (Play availability warning).

## 1.42.148 (Nov 21, 2026)
- No "Tap to begin" splash: the game opens on the title, and the first touch (usually New Run) starts the music and still does what it touched.
- Guided fight, turn 2: the highlight rings the dice (it was on the next-move chips, which only opened a tooltip) and the text leads with "build any Path".
- The itch demo now uploads itself on every release (GitHub workflow with butler).

## 1.42.147 (Nov 18, 2026)
- Foes no longer carry a loot item in fights (Jeremy: there are several loot choices). The defeat scene's winner still wears your best piece.

## 1.42.146 (Nov 15, 2026)
- Route map: forks split the inked path to their two doors and rejoin after; the fork you stand at is one line (its doors are on screen). The Floor tab's text is centred in a slightly wider box.

## 1.42.145 (Nov 15, 2026)
- Route map (Jeremy picked C): the route bar is a torn parchment map with an inked path, cleared rooms crossed off, forks as a split path to two doors, a gold coin token for the hero; finished floors' maps pile up underneath and a red tab names the floor.
- The Floor/Round label above the chest is gone; an open round quest on the Wanted poster counts the rounds itself ("Reach Round 3/5").

## 1.42.144 (Nov 15, 2026)
- Foes carry their drop: an Elite-door foe or a floor boss visibly carries one loot die (worn like the hero's gear, mirrored), and that die is always one of your loot choices. Placement follows each monster's visible body (MONSTER_ART_BOX, tools/art/monster_boxes.py).
- Defeat scene: the room you fell in, the hero down with their gear scattered, the winner wearing your best piece. Under the title on the defeat screen (the run card's dice now sit in two rows of eight), in place of the portrait on the keep-a-die screen, atop the details column on PC.
- Fix: during turn playback, gaining Block could drop the +Block tag from your health number until the next full redraw.

## 1.42.143 (Nov 15, 2026)
- The item pop-up beside the hero when a loot die plays is gone (too crowded; the dice, path and damage numbers already show it). On the victory stage, floor gear sits above the name banner.

## 1.42.142 (Nov 15, 2026)
- Hero gear touch-ups: the Dagger, Charge-Atlatl and Leeching Lance are bigger and set out past the shoulder so they show behind hair and hoods; the Axiom of Choice is slung with its head over the shoulder; the Hataxe sits lower on the head (less over the Wanted poster); the Drill Shield is smaller; the Winged Boots and Tarot Deck come halfway back in; the Grappling Set's rope no longer crosses the hand. The Genetic Drifter is now a ground item, lying on the floor like a skateboard, wheels down.

## 1.42.141 (Nov 14, 2026)
- Hero gear touches (Jeremy's review of every item): floating items 30% bigger and sit lower (clear of the Wanted poster); the Dagger and Hidden Estoc are worn hilt-up, the blade hidden behind the hero (point-up they read as back stabs); Winged Boots, Trained Transposer, Eye-Frame, Pleasant Parasite? and Phlebotomizer are mirrored; the Tarot Deck is smaller, and it and the Winged Boots float well away from the hero; the N-th Dimensional Printer, 273.15 Kelvin Box, Hospitaler's Merciful Guillotine and Portable RNGenerator stand level on the floor. Per-item settings live in LOOT_FLIP, LOOT_HILT_UP and LOOT_GEAR_TWEAK (assets.js).

## 1.42.140 (Nov 14, 2026)
- Hero gear (Jeremy's review): back items are slung diagonally across the back, heavy end beside the left shoulder and a little shaded (they read as hitting the hero's head); the floating item moved to the right.
- Slots corrected by Jeremy: Hospitaler's Merciful Guillotine, Trained Transposer, Humor-inverter, Maximum Capacitor, Portable RNGenerator to the ground; Aloo'Minium Armor, Axiom of Choice, Glacial Gorget, Phlebotomizer to the back; Winged Boots and the shields (Spiked Shield, Buckler, Thorned Bulwark, Drill Shield) floating; the Hataxe gets its own slot, worn on top of the head. Item sizes are capped by their current slot.

## 1.42.139 (Nov 14, 2026)
- Hero gear (Jeremy): the back item is behind the left shoulder (the floating item moves to the right to make room), and both ground items stand a little closer in to the hero.

## 1.42.138 (Nov 14, 2026)
- Hero gear (Jeremy: back items read as a second floating item): the back-slot weapon or shield is tucked behind the hero's shoulder, so the body covers part of it and it reads as carried on the back.

## 1.42.137 (Nov 14, 2026)
- Loot on the hero (Jeremy's notes): each item is sized from its own outline thickness so it matches the hero's line weight (measured per picture; LOOT_GEAR_SIZE in assets.js), which makes most items bigger, ground items most of all. The two ground items stand close in, overlapping the hero's feet, at different heights and tilts instead of a mirrored pair.

## 1.42.136 (Nov 14, 2026)
- Loot on the hero (Jeremy picked B + C of the proposals): every loot die has a slot: back (weapons and shields, behind the hero over a shoulder), ground (potions, food, boxes, gear at the feet) or float (charms, cards, gadgets bobbing by the head). The rarest item you own per slot shows on the hero in fights and on the victory stage (ground shows two); not at camp, where the hero rests unencumbered. Placed in the hero's own box, so it fits all 48 portraits with no per-portrait work. The victory trophies show the rest of your loot (nothing twice). The 60 slot tags are Claude's first draft (LOOT_SLOT in assets.js) for Jeremy to correct.
- When a loot die's face plays in a turn, its item flashes up beside the hero with a gold burst.

## 1.42.135 (Nov 14, 2026)
- Chips audit (Jeremy: the Run Summary pills looked web-app-like). A script listed every visible thin-outlined or flat pill-shaped element on 13 screens. The Run Summary is now a grid of stat tiles like the run card's (gold number over a small label, chunky outline and drop shadow), with your relics as gems underneath; setup's depth rows, the "No wins yet" depth badge, the Origin Relic Earned card and the class Skill icon get the toy outline and drop shadow instead of thin 1 px lines.

## 1.42.134 (Nov 14, 2026)
- Victory screen (Jeremy: needs more juice and a bigger adventurer): a stage under the title with the hero large on a stone plinth (name and depth) in front of a turning gold sunburst, dropping in with a squash and a gentle bob; the run's loot dice stand either side as trophy portraits (best first), popping in one by one with a chime; the outcome line sits under the plinth. The run card drops its small portrait row (the stage says it). Fits the phone (395x769 and 360x722) and spans both columns on PC. Reduced Motion: still.

## 1.42.133 (Nov 14, 2026)
- PC victory screen: the Save Card / Play Again buttons and the play-data question sit under the run card in the left column, so both columns are about even and the screen scales up (at Steam Deck size it was shrunk to 75% to fit the tall details column).

## 1.42.132 (Nov 14, 2026)
- PC layout: each pop-up window is enlarged as far as it fits the screen (up to 1.9x), measured from its own content, and refitted when its content changes and on resize. At Steam Deck size the loot pick-one window, relic choice, tutorial, Records, credits and Back Pocket were drawn at their smallest; they now fill the screen. Long scrolling windows (Codex, Settings, relic list) stay at the base size.

## 1.42.131 (Nov 14, 2026)
- Momentary scrollbars removed (Jeremy: the loot choices twitched and the window flashed a scrollbar when moving between them). Cause: the PC cursor's highlight set its own animation and shadow, which replaced the element's own, so a loot card's settle animation replayed when the cursor left it, poking past the window. The cursor is now a plain outline that leaves an element's own look alone.
- Audit of every scrolling box (a script opened every window and screen at phone and Steam Deck sizes with animations running and sampled every 25 ms): boxes that scroll up and down no longer scroll sideways (browsers allow it by default, so a bounce or wiggle flashed a horizontal bar: windows, Codex, Records, lists, log, depth panel, end-screen details); the keep-a-die list after a defeat no longer scrolls (its dice's wiggle flashed a bar); the loot window keeps scrolling on very small screens but never shows a bar.

## 1.42.130 (Nov 14, 2026)
- Dice rings cleaned up (Jeremy: too many outlines): one meaning per ring. At rest only your class's zone dice have a ring (a little thinner); the thin gold "you can pick this" ring is gone (dice you can't pick are already dimmed), as is the hover ring (it stuck on touchscreens: Jeremy saw a yellow ring on a die for no reason). Picked dice share one plain white ring and stay bright instead of dimming like unpickable dice; the last pick keeps its number and still undoes on tap (no red ring). Converted and Boost-target dice keep their badges, without extra rings. Choosing states (Swap/Reroll, Skill armed), the tutorial link and the PC cursor are unchanged.
- The dice now sit above the box's back rim (and behind its front wall), so a top-row die's ring is never cut off.

## 1.42.129 (Nov 14, 2026)
- PC cursor (Jeremy, Steam Deck): on a tray die the highlight is now its own gold ring drawn on top of the box (the dice sit in a layer under the box's walls, which cut the die's own outline off), placed from the dice grid's layout, not screen measurements. The numpad moves the cursor by key position, NumLock on or off: 4/6/8/2 move, 5 or 0 presses. Numpad digits no longer tap dice (with NumLock on, numpad 4 used to tap the 4th die instead of moving right).

## 1.42.128 (Nov 14, 2026)
- PC cursor (Jeremy, Steam Deck: How to Play unreachable on the title, like the 4th dice column before): the cursor no longer skips things it measures as past the window's side, and when nothing is found in a direction it steps to the next/previous thing in page order, so every button stays reachable however the browser measures. The old-Chrome position correction now also requires that the browser lacks currentCSSZoom (both changed in Chrome 128), so it cannot switch on for a browser that does not need it.

## 1.42.127 (Nov 14, 2026)
- PC cursor (Jeremy, Steam Deck): in the fight's tray the cursor now moves by the dice grid and the button rail's order instead of by measured positions: left/right/up/down step through the 4x4 dice, right from the 4th column goes to the rail (Go, Skill, Pocket, Item, Clear, top to bottom), left from the rail comes back to that row. On the Deck it could not get past the 3rd column. The pointed-at die is raised above its neighbours so they never cover its gold outline.

## 1.42.126 (Nov 14, 2026)
- PC cursor (Jeremy): the gold outline now shows on dice inside your class's highlighted zone too (their glow ring's rule removed any outline).

## 1.42.125 (Nov 14, 2026)
- Older Chrome (the Steam Deck's): two compatibility fixes found from Jeremy's Deck photos.
  - Positions: Chrome before 128 reports where things are inside a CSS-zoomed block divided by that zoom. The PC layout zooms its blocks, so everything placed by measuring (the cursor, the hint footer, the tutorial bubble and ring, tooltips, doors, kill and relic callouts, flying chips, the path line, the room floor) landed off target. On such a browser the game now corrects those measurements at startup, so all of them line up without changing each one. Checked by making a modern browser act like the old one: all PC checks pass.
  - Outlined text: Chrome before 123 draws the thick outline over the letters, so health bar numbers (and the damage pops, turn total and kill callouts) read as black blobs. Those browsers get a shadow outline instead.
- Settings (PC mode) also shows the Chrome version and whether positions are being corrected.
- check.js pc: DS_LEGACY_ZOOM=1 runs the PC checks as old Chrome.

## 1.42.124 (Nov 14, 2026)
- PC layout (Jeremy, Steam Deck: the hint footer overlapped the panels): the hover/hint footer is now the fight layout's own third row, placed by the browser under both panels, instead of being positioned from measured screen coordinates (the Deck's Chrome measured them differently).

## 1.42.123 (Nov 14, 2026)
- PC layout (Jeremy, Steam Deck): the gold keyboard/controller cursor is now an outline drawn on the thing it points at, so it always sits exactly on it (on the Deck it was drawn from measured positions and landed off to the side). The fork's two doors are much bigger, filling the room. "Tap to enter" is a small dark tag on the door's lower panel instead of a line under the door that could sit on the hero's name (phone too).

## 1.42.122 (Nov 14, 2026)
- PC layout (Jeremy, Deck screenshot): the room door and the fork's doors stand in the room's own archway, centred on the room and sized to fit inside it (they were centred on route + room and covered the hero and the route); a picked fork door still glides into place. The hover caption is a framed footer of fixed height under both panels, so panels and caption are one centred group (it floated as a loose line).

## 1.42.121 (Nov 14, 2026)
- PC layout on Steam Deck (Jeremy's photos): Chrome at 125% gives a 1024x640 window, and the phone card's 720 px minimum height still applied, so every screen sat 40 px low with its bottom cut off (camp's hint, the hover caption over the room). PC mode drops that minimum; title, setup and camp fill exactly the window.
- Settings (PC mode) shows which controller the browser reports, or that it sees none; a "Controller connected" note appears when one is found. The game already reads any controller the browser reports; on the Deck, Chrome only gets it with the right Steam and Flatpak settings.
- check.js pc: title, setup, camp and victory also checked at 1024x640.

## 1.42.120 (Nov 14, 2026)
- The dice box is now a strapped chest seen slightly from above (Jeremy's design, mockup https://claude.ai/artifact/AJBD5RJxY15cD9vV4e8z3T): the tops of the walls, the inside of the back and side walls, and the front of the box passing just in front of the bottom row of dice; a riveted iron band across the front with strips down the corners; the lid's straps carried on down the front and clipped over the back wall; the padlock in front. The lid is a barrel lid (its boards curve round the dome) and overhangs the box slightly. Dimmed dice are solid instead of see-through. Drawn at the box's own size on every screen (phones, PC).
- check.js morph: leaves out the layers that fast redraws keep on purpose (chest art, dice roll) when comparing with a fresh draw.

## 1.42.119 (Nov 14, 2026)
- Gag stickers on the dice box lid are much more common (Jeremy): 4 rooms in 10 now get one (was 1 in 10).

## 1.42.118 (Nov 14, 2026)
- Route: the character on the route is a fixed square, so it can no longer be squeezed narrower by its fit-to-content holder (Jeremy saw it squashed sideways; WebKit can size that holder before the picture has loaded).

## 1.42.117 (Nov 14, 2026)
- New sound: every kill now lands with an impact hit at the moment of the ink impact frame (a fast slash, a deep thump and a crack; heavier for bosses and overkills). A plain kill used to play nothing until its victory chime on the next bar of the music. It plays even with Reduce Motion, which skips the frame itself.

## 1.42.116 (Nov 14, 2026)
- Dice roll calmed down and quicker (Jeremy): a tighter wave, quicker quarter-turns, a third tumble on 1 in 4 dice (was 1 in 2), less travel and hop, a shorter, gentler settle. The slowest die lands in about 0.8 s (was about 1.1 s).
- New sound: a boss bending its health bar when it lands on it: an iron groan as the bar sags, a twang as it springs back, two rivet ticks as it settles.
- Quest poster: the done ticks are now a small green toy seal with a drawn check (they were plain typed check marks), on "This path!" and in front of a quest the path completes.
- The "tap me" wiggle (loot chest, doors, shrine, campfire, Skill-ready die, keep-a-die) comes every 5.2 s instead of every 2.6 s, first one about 2 s in.

## 1.42.115 (Nov 14, 2026)
PC layout fixes from Jeremy's review (phones unchanged):
- The route and the room now share one framed panel, the same brown frame as the dice box, and both panels are exactly the same height at every window size (checked at 1280x800 to 2560x1440). The route sits a little above the doorway arch instead of under its stones.
- Kill impact frame: in the enlarged room it was drawn at phone size in the top-left corner; it now covers the whole room like on the phone.
- Hover caption: the die's six faces are bigger and full strength (they were faded, with small icons); the face showing has a thicker gold ring, and the strip always has room for a die's full caption.
- Door choices (the room door and the fork's two doors) are centered on the combat panel, and stay centered after the layout settles or the window is resized.

## 1.42.114 (Nov 14, 2026)
- PC layout fix: the Equip window was taller than the screen, so Keep in Pocket and Suggest sat below the fold (the window scrolled). On PC it is now side by side (the New/Out rows and the buttons on the left, Your Tray on the right) and sits in the middle of the screen like the other windows. Phones unchanged.
- check.js pc: the Equip window fits with its buttons on screen at 1920x1080 and 1280x800.

## 1.42.113 (Nov 14, 2026)
- PC layout: the Codex opens as a two-page book. The list stays on the left page and the entry you pick reads on the right page (the chosen card is outlined), so you can flip through entries without going back and forth. Tabs with nothing to open (Key, or before anything is discovered) use the whole book. Phones unchanged.
- check.js pc: the Codex book check.

## 1.42.112 (Nov 14, 2026)
PC layout consistency pass (phones unchanged):
- Title: sits on the same blurred backdrop as every other screen, with the cover in a framed card and the buttons in a dark-brown card (it was a flat dark screen with loose buttons).
- Victory and defeat: the run card and its Details (depth seal, relic, achievements, Starting Boons, Run Summary) sit side by side; the Details button is gone on PC. The card scales to the window by its real width and height, and can shrink when needed so nothing is cut off.
- Camp: the route is about the same size as the fight's.

## 1.42.111 (Nov 13, 2026)
- Defeat, keep-a-die screen: the content sits in the middle of the phone (the bottom half was empty) and the dice to choose from are 40% bigger.
- Equip window: before you pick the die to replace, the Out row shows six empty, dashed face slots in the same grid as the New row (it was a plain empty bar).

## 1.42.110 (Nov 13, 2026)
- PC layout: the room door and the fork's two doors now stand inside the room (centered on it, at its middle height) instead of in the middle of the window, where the second fork door sat on the dice box. A picked fork door still glides into the room door's place.

## 1.42.109 (Nov 13, 2026)
- PC fight screen tidied (Jeremy: the route looked small and silly, the room was taller and lower than the dice box, the hint box was too big and empty): the route now heads the room column at the room's own width and scale; route + room and the dice box are exactly as tall and start at the same height (sizes are measured, so a taller tray still lines up); the room's floor stops at the bottom of the room with a short fade instead of running to the window's edge; the hint box is now a quiet caption strip under both columns, only as tall as what it says.

## 1.42.108 (Nov 13, 2026)
- PC layout is now on by default on a wide landscape window (at least 960 px wide and 1.25 times wider than tall); phones and narrow windows are unchanged. Settings has a new **Wide-screen layout** switch (shown on wide windows) to turn it off or back on.
- Landscape title: the whole cover art at window height on the left (the phone crops its sides), the buttons on the right.
- Landscape setup: Origin on the left; Class, Starting Boon, Depth and Enter the Dungeon on the right.
- Landscape camp: the route across the top, the campfire (Rest/Train, Break Camp) on the left, Train and Organize Dice on the right; a big Back Pocket shrinks the camp to fit instead of folding.
- Victory, defeat, demo-end and unlock screens: the card is scaled up to the window height (it was phone-sized in the middle of the screen); Details on the end screens measures correctly when scaled.
- check.js pc: title, setup, camp (full Back Pocket) and victory at 1920x1080 and 1280x800 sit side by side inside the window; the Settings switch turns it off and is remembered.

## 1.42.107 (Nov 13, 2026)
- Dice landing clicks now follow the 3D roll: each click plays the moment a die settles, in that die's material (magic = glass chime, gilded = bright ring, alloy = dull metal tick, the rest wood). Every loot die gets its own click; wood clicks are thinned to 4 (2 on Low Intensity), at least 70 ms apart. A Minion-covered die lands as wood, so the sound never gives away what's under it. Reduced Motion keeps the old timed clacks.
- check.js scramble: the clicks match the landings and materials.

## 1.42.106 (Nov 13, 2026)
- New dice roll (Jeremy picked option G): when the lid comes off, each die tumbles as a little 3D cube through two or three of its own real faces, rolling the way you flicked (some roll sideways to it), in a wave starting from the side you flicked from, then lands a touch past its slot, rocks on the edge it rolled over and settles. Minion-covered dice tumble as their Minion, so nothing is revealed. The landing clicks are spread out to match. Reduced Motion keeps the old flip. Made from the dice already on screen (no new pictures, nothing new to download).
- check.js scramble: the roll's cubes appear and clean up after themselves.

## 1.42.105 (Nov 13, 2026)
- PC layout (still opt-in, ?pc=1): keyboard and controller play (mockup H). A gold cursor moves between everything clickable on the current screen (dice, buttons, loot, doors, menus): arrow keys / D-pad / left stick move it to the nearest thing that way, Space / A presses it like a finger (so holding it works for the shrine's Hold button), Esc / B goes back (closes the top window; in a fight steps the Path back one die or disarms the Skill), X is Skill, Y or Start is Go, Select opens Settings. Sliders move with left/right. The cursor starts on each screen's main thing, follows redraws, and hides when the mouse moves. The hover panel explains what the cursor is on. Go, Clear and Skill show their key or controller button. Standard-mapping gamepads (Steam Deck included) are read with the Gamepad API.
- Fixed in PC mode: at Steam Deck height the setup screen's Enter the Dungeon button sat below the window (setup's shrink-to-fit measured page scrolling, which PC mode doesn't have); pop-up windows are a little smaller on short screens.
- check.js pc (12 checks): a keyboard-only run from the title into a fight, and a simulated controller through a turn, Settings and a shrine.

## 1.42.104 (Nov 13, 2026)
- PC layout (still opt-in, ?pc=1): hover panel and key letters (mockup G). A strip under the room explains whatever the mouse is over: a die (its name, all six faces with the one showing marked, what that face does, and "Step N of your Path" / "Changed for this turn"), or anything with a description (a monster's move, a relic, a quest row, a button), with the label as a heading. A die under a Minion only says Minion, so hovering can't scout. Each die shows its key (1234 / QWER / ASDF / ZXCV) on its right edge; the keys already worked. The browser's own tooltip is parked while the panel shows the same text.
- New check, pc: off without the flag and on phones; at 1920x1080 and 1280x800 the room is left of the tray, nothing scrolls, the path line joins its dice, hover explains a die and hides a Minion's, the key cap picks its die and Enter plays the turn.

## 1.42.103 (Nov 13, 2026)
- PC layout, first slice (opt-in: add ?pc=1 to the address on a wide landscape window; phones and the normal desktop view are unchanged). The fight screen is Jeremy's Nov 4 pick D: route across the top, the room on the left, the tray and its buttons on the right, each enlarged to fill the window (sizes computed for any window; checked at 1920x1080 and 1280x800 Steam Deck). Built from the phone's own components with CSS zoom, so it stays one game. The path line and the room's stone floor follow the enlarged panels; pop-up windows, the room door, fork doors and the big-turn stamp are enlarged; other screens show the phone card scaled to the window's height. tools/pc_shots.js takes the pictures. Still to come: hover panel and key letters (G), controller cursor (H), a real landscape camp/setup/title.

## 1.42.102 (Nov 12, 2026)
- Turn playback updates the screen in place: a changed region (a fighter's side, the quest sign, the button rail) and each changed die are updated with morphHTML instead of swapped whole, so their unchanged parts keep running (a playback redraw ~3.9 ms instead of ~4.5 ms in the test browser). Every redraw on the fight screen, camp and setup now goes through morphHTML.
- Fix (from 1.42.100): an in-place redraw rewrote the dice's clock-based animation phase (--gd), which could put a kept die's idle twitch out of step with the others after a tap. morphHTML now leaves a value that differs only in such a phase alone, so a kept die stays in step. check.js morph compares with those phases normalized; playback, pathrender and trayfast unchanged.

## 1.42.101 (Nov 12, 2026)
- Swap, Reroll and Skill taps update the tray in place (morphHTML), like path taps: the dice an action doesn't touch keep their element and running animations, and the swapped/rerolled/converted die still plays its flourish (the class lands fresh on the kept element). trayfast (3 classes) and trayact (18 checks) unchanged; check.js morph covers the Skill conversion.
- morphHTML keeps attributes in the markup's order when an element gains or loses one (a reroll could add one at the end), so an in-place redraw now serializes exactly like a fresh draw; the full suite caught it (trayfast compares the tray as text). check.js morph now compares exact text too.

## 1.42.100 (Nov 12, 2026)
- Path taps update the dice and the path coins in place (morphHTML) instead of rebuilding the tray: dice a tap doesn't change keep their element and their running animations (idle twitches, combo rings, the Skill knock), and the next turn's playback keeps its per-die cache instead of rebuilding the whole tray on its first frame. A tap takes ~1.8 ms instead of ~2.8 ms in the test browser. The damage counter is still rebuilt on purpose (its pop-in replays on every tap). check.js morph covers path taps (equal to a fresh draw, untouched dice kept, Go still plays the turn); pathrender: 44 taps, 0 mismatches.

## 1.42.99 (Nov 12, 2026)
- Setup: picking an origin, class or boon updates its showcase card in place (morphHTML) instead of rebuilding it, so the portrait and dice faces aren't recreated when only the text changes. Setup already redrew only the card you picked; the whole screen is still drawn once on entry. check.js morph now also covers setup (12 picks, each equal to a fresh draw).

## 1.42.98 (Nov 12, 2026)
- Camp redraws in place: after the first draw, each change at camp (picking a die, Train, Rest, upgrades) updates only what changed instead of rebuilding the page, so the campfire's flicker, the hero, the dice and the buttons stay put and keep their animations. New shared `morphHTML` (render.js), the first step to one redraw path for every screen (polish roadmap A4); the Upgrade buttons' hover hints are bound once. New check, morph: over 10 real camp redraws the result always equals a fresh draw of the same markup, the fire stays the same element, Rest still works.

## 1.42.97 (Nov 12, 2026)
- Code tidy, no visible change: the 202 pictures moved out of src/assets.js (7.2 MB of base64 -> 12 KB) into image files in src/art/ (5.6 MB). assets.js keeps the same constants with "art:<path>" references; tools/art/inline.js turns them back into data: URLs in build.js and tools/gen.js, so the tester, demo and app builds came out byte-for-byte identical to before. tools/art/export_art.py and import_art.py work on the files now (same folder format, so the repaint and black-edge tools are unchanged).

## 1.42.96 (Nov 12, 2026)
- Code tidy, no visible change: the fight screen's tray, path and damage counter (93 rules -> 73, 7 fewer !important) and face-off (205 rules -> 166) merged into one block each with tools/css. The quest poster and shrine boon sign keep their own blocks. stylediff: 0 differences on every component across all recorded screens and states (styledump gained the covered tray and an armed Swap); stylediff now skips the damage floaters' random tilt and the chest lock's clock variable, which differ between any two runs.

## 1.42.95 (Nov 12, 2026)
- Code tidy, no visible change: the title screen (32 rules -> 18, 2 fewer !important), Codex (40 -> 37) and end screens (27) each merged into one block with tools/css. Kept in place: the selected Codex tab's gold base (the per-tab colours override it) and the end screens' heading margin (the defeat screen overrides it). stylediff: 0 differences on the title, Records, all four Codex tabs, both defeat screens and victory, and on every component merged before; styledump gained the Codex tabs.

## 1.42.94 (Nov 12, 2026)
- Code tidy, no visible change: four more components' styles merged into one block each with tools/css: loot window (94 rules -> 81), equip window (53 -> 36), shrine (71 -> 66) and setup screen (38 -> 37); stylesheet 3,800 -> 3,740 lines. Kept in place: the defeat screen's keep-a-die tile (it reuses .swap-item), the shrine's boon sign (it overrides the quest poster) and the tap-cue rules. stylediff: 0 differences on each, at both phone sizes; styledump gained loot-open, shrine-choice, shrine-done and setup-fresh states.

## 1.42.93 (Nov 12, 2026)
- Code tidy, no visible change: camp's styles (112 rules: camp-, campfire-, cf-, organize-, upgrade-) merged into one "Camp" block (92 rules, 3 fewer !important, 50 lines shorter). The dice tiles and stack badges in Organize/Pocket stay where they were (they override the dice block), as do the tap-cue rules. stylediff: 0 differences on camp (5 camp states) and dice, both phone sizes. styledump gained camp states (train, rested, fire out, organize pick).

## 1.42.92 (Nov 12, 2026)
- Code tidy, no visible change: the dice styles (81 rules spread over the whole stylesheet) are merged into one "Dice" block (65 rules, 3 fewer !important); the base `.die` rule stays first because other screens' dice rules override it. New tools: `tools/css/merge.py` (merges one component's rules), `tools/css/styledump.js` + `stylediff.js` (record every computed style on the picture-check screens and prove a refactor changed nothing: 0 differences here, across 18 screens and dice states at both phone sizes).

## 1.42.91 (Nov 12, 2026)
- One "tap me" cue everywhere (Jeremy picked "Knock"): anything a screen is waiting on you to tap sits still, then gives a quick wiggle every 2.6 s, starting after 1.2 s: the Skill-ready die, the keep-a-die tile on the defeat screen, the loot chest, the room door, the fork doors, the shrine button, and camp's Rest and Train while neither is chosen. Replaces the chest and door bobbing, the shrine button's pulse and the defeat die's hop. One shared block at the end of styles.css; off under Reduced Motion and during turn playback.

## 1.42.90 (Nov 12, 2026)
- Saves keep the run, not the screen: every field of the game state is now listed as run data (saved) or screen state (animations, playback, open panels: never saved) in logic.js. A save writes run fields only and a load keeps run fields only, so an old save's stray animation clock or playback flag can't come back. New check, savefields: every field the code sets is listed, bot runs add no unlisted field, and save -> load -> save is unchanged at camp, in a fight and at the loot chest.

## 1.42.89 (Nov 12, 2026)
- Code tidy, no visible change: the quest poster's styles (72 rules in ~30 places, Oct 13 - Nov 9) are merged into one block in styles.css (36 rules, 6 fewer !important). Checked by comparing every computed style of the poster in six states (plain, done, live, stamp, reduced motion, playback) before and after, plus the screen pictures.

## 1.42.88 (Nov 12, 2026)
- Big-turn crescendo: after the last die of a big path (8+ damage, or a big share of the monster's health) the turn's total slams onto the monster ("18 DAMAGE", bigger and hotter at 15 and 25), with the closing chord and a shake, and holds for 0.65-0.95 s before the monster answers (the chord and shake used to fire as the monster's turn began). Small turns stay quick, Skip skips it, a kill keeps its own beat, Reduced Motion shows the number without the slam or shake. New check: crescendo.

## 1.42.87 (Nov 12, 2026)
- New check, screens: 15 screens (title, setup, fights, boss, camp, shrine, loot, equip, both defeat screens, victory, settings, Codex, Records) at 395x769 and 360x722; fails if one is taller than the phone or looks different from its approved picture (tools/tests/screens/, approve with `node tools/tests/test_screens.js approve`).
- Fixed (found by it): after a first win, the setup screen scrolled 3px on a 360x722 phone; one more tightening step (smaller Enter button and Depth row padding) only when needed.

## 1.42.86 (Nov 12, 2026)
- The monster's next-turn damage is exact: Gambeson's -1 and Warding Bell's half now count in the number (it used to show more than landed with them); the tooltip names the relic. New check: preview.
- Defeat screen: a "Next goal" line in place of the flavor sentence (first win unlocks the Halfling, Depth and new relics; win as this origin to earn its relic; clear the demo), plus "Furthest yet" / "You reached the Floor N boss" when true. Same height as before at 360x722.

## 1.42.85 (Nov 12, 2026)
- Codex class badges: a class with no wins reads "No wins yet" instead of "Not cleared".

## 1.42.84 (Nov 12, 2026)
- Defeat screen: the keep-a-die step says to tap ("Tap it to keep it: it joins your tray at the start of your next run") and the die gives a small nudge now and then; the screen has no buttons until you pick, and nothing said the die was tappable.
- Checked, no change needed: title (fresh and returning, Start New Run over a save asks first), setup (locked origins preview and say how to unlock), Settings (keyboard shortcuts are hidden on phones), victory screen.

## 1.42.83 (Nov 12, 2026)
- The turn locks in at Go (Jeremy): pressing Go saves the board with the committed path; if the game is closed while the turn plays out, Continue finishes that same path at once. Before, it resumed before Go and let you play the turn again differently.
- Records: a finished demo run reads "Cleared the demo" (it was listed as "Fell on Floor 2"); a lost run names what beat you ("to Beaker Breakers"); Clear History needs a second tap within 3 seconds (one tap used to wipe every run).
- Checked, no change needed: forks (both doors, picking, and resuming with the doors up).
- check.js resume: closed mid-turn.

## 1.42.82 (Nov 12, 2026)
- Closing the game on the loot chest, the equip sheet or a relic pick now resumes on that same choice. Before, nothing was saved while a choice was open, so you came back to the fight before the killing turn (the monster alive again) and could replay it for a fresh set of loot. Shrine choices still aren't saved (they hold code, not data).
- check.js: resume.

## 1.42.81 (Nov 12, 2026)
Fresh-eyes polish pass (camp, shrines, Codex):
- Camp: the chosen Rest/Train button no longer grows a line (the check sat on its own row), so nothing below jumps when you choose; "You rested at this fire, so no training here" sits over the dimmed upgrade rows instead of adding a line (Rest made the camp page scroll 16px); the "Rested" strip no longer covers the health bar filling up (the button already says "Healed +N"); a die type already combined at this camp says "done this camp".
- Shrines: a Heal option says what it will really do ("Restores 20 health now", "Heals 6 (you're 6 below full)", or dimmed "You're already at full health"); it used to say "Get back up to 20 health", which read as setting your health to 20.
- Codex Bestiary: quest rewards use the wall poster's red badges (they were gold-on-brown blobs) and a monster's actions read as icon + number chips (the number was hidden inside the icon).

## 1.42.80 (Nov 11, 2026)
- Path counter (Jeremy picked A1): one rounded capsule with the number, DAMAGE, and the other effects in two columns underneath, so a path with many effects grows downward instead of covering the Round badge and the dice icons. The number stops growing past a 46 px size (its colour and glow still climb with the total).

## 1.42.79 (Nov 11, 2026)
- Back Pocket saves are an event: a "Saved!" card over the room names the die that saved you and the face it rolled ("Your Back Pocket's Hidden Estoc rolled Hit 2. Back to 5 HP, 2 spare dice spent"), with a chime and sparks; the turn waits 1.4 s to let it be read (Skip goes straight on). It replaces the small "Saved!" strip.
- Bug hunt: RELICS=1 runs every game with every relic and spare Back Pocket dice; 32 runs on 1.42.78, no findings.

## 1.42.78 (Nov 11, 2026)
Bug fixes from a fresh-eyes code read:
- A Back Pocket save during the monster's turn left the turn unfinished: same round, same roll, your D.O.T./H.O.T. never ticked, and the path you had just played stayed selected, so Go replayed it for free. The turn now finishes as usual after a save.
- When one enemy hit took you to 0 while Equal and Opposite's reflect killed the monster, you won the fight at 0 HP and played on. Now your defeat is handled first: a Back Pocket save brings you back and you win the fight; an empty Pocket ends the run.
- Nullify can no longer leave a tray slot without a die (same safety as the other Minion clears).
- check.js: bothdown.

## 1.42.77 (Nov 10, 2026)
- The path counter says what it counts: a small "DAMAGE" under the number (the playtester asked what the "11" meant, at 9:22 in the video).
- A path with no damage but other effects (Block, Heal, D.O.T., H.O.T.) shows just those, a little larger, instead of a big "0".

## 1.42.76 (Nov 10, 2026)
- Myceleus, Co-consul of Rot: 93 -> 84 health (Jeremy: "trim a bit"; deaths per fight 4.0% -> 3.1% in a forced-boss study, level with the other Big Bosses).
- Square Root (2x2 square) on the Wooden Golem pays +3 instead of +5 (the easiest poster).
- Straightedge keeps its name.

## 1.42.75 (Nov 9, 2026)
- Play data, asked earlier: the "Help balance the game?" question now also comes once mid-run, after your first loot pick (it waits for the next room's banner). Yes shares this run and future ones; No is final. The end-of-run ask stays for anyone not yet asked.
- Live copies: with sharing on, a copy of the run in progress (outcome `in_progress`) is sent when a room starts (at most every 4 minutes) and when the page is hidden or closed, so runs players walk away from are counted. The receiver (tools/playdata/apps_script.gs) replaces an in_progress row with each newer copy and finally with the finished run. Needs the Apps Script redeployed (New version).
- Privacy policy updated (effective Nov 9) to say runs in progress are sent once you opt in.
- check.js: shareask.

## 1.42.74 (Nov 9, 2026)
- Quest "this path" highlight: darker green (#17501b), so it stays readable with red-green colour blindness (the lighter green read as greyed out in a deuteranopia/protanopia simulation). Boost reach and the blue/red status chips passed the same check.
- Rulebook: new "Route goals" paragraph listing all eight shapes.
- Audits (no change needed): first-run tip pacing (at most two tips a turn, none over the dice), per-encounter fairness (STUDY_FINDINGS).

## 1.42.73 (Nov 9, 2026)
- Route goals: Turning Number ("Turn 3 times") is replaced by **Straightedge** ("4 in a line": four dice along a full row or column, one after another). Bots met Turning Number by accident in 97% of fights, so it never changed a route; Straightedge is met 17% by accident and 53% when aiming (Unbound Automa +5, The Warcart +8).
- Short phones: below 736px tall the page margins go, so the 720px card fits a 360x722 phone without scrolling (it scrolled 6px).
- 360px-wide phones: the character name field's "New Character" no longer gets cut off.
- Text: press kit, website and store listing say Sidestep (not Dodge) and "free demo (the first two floors)"; Google Play screenshots (1080x1920) and the 1024x500 feature graphic are made by tools/media/play.js.

## 1.42.72 (Nov 8, 2026)
- The free demo now covers Floors 1 and 2 (was Floor 1 only): Floor 2's monsters, traps, shrines and bosses are in the demo file, and the run ends after the Floor 2 boss ("Floor 2 Cleared!", with a peek at Magic dice from Floor 3). The store app is unchanged (Floor 1 free, then the unlock screen).
- check.js quickstart: the demo goes on to Floor 2, Floor 3 is stripped, and the demo ends after Floor 2.

## 1.42.71 (Nov 8, 2026)
- Class Skills say plainly that they work on blank faces too (Armsmaster, Guard): the Skill intro ("Blanks too!"), the Skill tip, the class text ("even a Blank"), the armed hint, and a new one-time tip that points at a blank in your zone. Rulebook updated.
- Boost reach: while a Boost waits for its next action, the dice you can step on next show it: a small gold Boost chip on the ones it would multiply, the others fade a little.

## 1.42.70 (Nov 8, 2026)
Route goals (the playtest's "one best path, maneuvers feel forced"; Jeremy picked option C):
- New Wanted posters ask for a path shape inside one Path, next to each monster's usual quest: Square Root (2×2 square), Running Start (Move, Boost), Leapfrog (Leap to Leap), Diagonal Argument (3 on a diagonal), Pivot Point (Pivot, Combo), Turning Number (Turn 3 times), Antipodal (Far corners), Hollow Proof (Edge path 5+). 13 monsters carry one; reward +5 damage on Floor 1, +8 on Floor 2, +10 on Floor 3. The sign shows only the short condition; long-press names the goal and its rule.
- A quest the current path would complete now turns green with a ✓ (the yellow box is gone).
- The first loot pick explains that a new die replaces one in your 16-die Tray and the old one goes to the Back Pocket.
- Quest papers nudged where the taller signs let a monster cover a reward (Grafted Grifter, The Warcart, Roudy Rinotter, Anti-Euclidian Space, Bio-Mutant Escape).
- check.js: routegoals (every shape check, sign fit, a real turn).

## 1.42.69 (Nov 8, 2026)
From the We Playtest Games session (docs/playtests/2026-11-08_weplaytestgames_wndg.md):
- Status chips take their owner's colour: yours are blue, the monster's deep red (the tester could never tell whose D.O.T. was whose).
- When a D.O.T. lands, a label floats over whoever got it, in that side's colour: "D.O.T. 2 → Filement Bunny" or "D.O.T. 1 → You" (dice, Fumble, quests, enemy attacks).
- Dodge is renamed **Sidestep** (the tester thought Dodge defends; it only moves the Path diagonally). Internal face codes are unchanged, so saves are fine.
- Four new one-time tips: Sidestep (moves diagonally, blocks nothing), D.O.T. (how it ticks, blue vs red chips), the Skill on your second turn if unused (what it turns which dice into), and longer Paths (the first time a Path reaches 4 dice).
## 1.42.68 (Nov 7, 2026)
- The quest poster's badge says "Wanted" instead of "Bonus" (Jeremy). The one-time tip now reads "Wanted! Do what the poster says…".
## 1.42.67 (Nov 7, 2026)
- Monster footing for the traps (Monster Footing page, refreshed with the traps added): Transposer Lair (lower, 1.15x), Adhesive Pest Traps (lower, 1.2x), Leper Con-Trap, Ditched Heist (0.85x), The Strike/Break-er (0.9x), Unauthorized Transfusion (0.75x), Unventilated Workshop (0.9x), Bio-Mutant Escape (0.95x), Ergot Eruption.
- Quest paper never hangs past the line where the wall meets the floor (13 of 34 signs did, by up to 60 px): "BONUS" and its subtitle share one small line, the sign is a little wider (126 px) so every condition stays on one line, smaller text and tighter rows (a 3-quest sign is 94 px tall instead of ~146-171). A sign that would still cross the line is scaled down from its top, measured once per fight (none need it today).
## 1.42.66 (Nov 5, 2026)
- Wording (Jeremy didn't like "every die fires"): the guided first fight now says "Each die you step on hits, blocks or heals, in order." Same change across the README, store/press/itch texts ("takes effect, in order"), post templates, creator note and the QR card (tagline "Draw one path. Every step counts.").
## 1.42.65 (Nov 4, 2026)
- Impact frame toned down (1.42.64 was too intense): the room stays visible under a see-through parchment wash (lighter around the monster), 22 thinner speed lines at 72% ink that stop short of the monster, and a solid ink silhouette punched 4% forward. Held ~110 ms (~190 ms on bosses, no reversed frame), then a ~0.2 s fade.
## 1.42.64 (Nov 4, 2026)
- Kill impact frame redone (it read as a glitch): instead of flickering the whole room into a negative, a held comic panel covers the doorway for ~150 ms (paper background, the monster as a solid ink silhouette punched slightly forward, ink speed lines aimed at it), then fades out. Bosses get one reversed frame (ink background, paper silhouette) in between. Skipped with Reduce Motion / Low intensity, as before.
## 1.42.63 (Nov 4, 2026)
- Speed: while a turn plays back, each redraw swaps only the parts whose markup changed (the two fighters' sides, the route, the vs mark, the quest sign, the button rail and the individual dice) instead of rebuilding the whole screen. Checked against a full redraw after every step (new check: playback, 6 fights incl. two bosses). On a cheap-phone profile (CPU x6, web build) a playback redraw takes ~60 ms instead of ~74 ms and its forced layout ~25 ms instead of ~41 ms.
- Fix: the HP number roll keeps its real target, so a redraw that keeps the HP bar can't read a half-rolled number back as the new value.
## 1.42.62 (Nov 4, 2026)
- Room tracker: a fork's two doorways now stack one above the other (a branch, like a map) instead of side by side, which read as two rooms in a row.
## 1.42.61 (Nov 4, 2026)
- Room tracker: a fork now shows as two narrow copies of the tracker's own arched doorway, side by side (same stone border, dark inside, paper texture). The kind is the doorway's border colour plus a glyph: "?" unknown, purple "!" Elite, red "!!" Deadly, teal Shrine, green Trap.
## 1.42.60 (Nov 4, 2026)
- Room floor streaks in the Claude preview (iPad): the floor's perspective rows set the texture's scale and offset with the pattern's own transform, which that viewer ignores, so every row drew the texture's first line. The scale and offset now go in the canvas transform instead (same picture everywhere).
## 1.42.59 (Nov 4, 2026)
- The room door no longer swings open after you tap it; it just fades away.
- The Bonus quest poster keeps the same size all fight: the live count ("2/3") is the same size as the quest text, "This path!" takes the place of "In one turn" without resizing, and the sign stays at the height it had when the room started.
- Room floor: the floor picture is drawn on a fresh canvas each time instead of redrawing the one on screen (1.42.55 started redrawing it while still visible, a likely cause of streaky floors on phones).
## 1.42.58 (Nov 4, 2026)
- Forks: the two doors now float over the room you just finished, behind the same dimming as the room door and the loot chest (no separate screen). Picking one glides it to the middle and grows it into the room's own "tap to enter" door, which takes over in exactly that spot (no pop-in), so the chosen door becomes the room's door; the other door fades away.
## 1.42.57 (Nov 4, 2026)
- Fork screen: just the two doors, floating on their own like the loot chest (no panel, no title, no notes; each door keeps its kind ribbon), slightly bigger, with a gentle offset bob. What each door pays is still in its hover text.
## 1.42.56 (Nov 4, 2026)
- The Elite door's reward is richer: its third loot choice now comes from the next floor's better loot (a Gilded die on Floor 1, a Magic die on Floor 2; on Floor 3 it stays Magic). The door says so ("one from the Gilded floor") and the loot card wears its own tier colour with a "Deeper loot" tag. A fork no longer shows a leftover door from the room before.
## 1.42.55 (Nov 4, 2026)
- Forks in the road. At the two Elite rooms of each floor you now choose between two doors, seeing only the room type: the Elite (or Deadly, or Elite Trap) door, or a Standard-slot door (a Standard monster, a Shrine or a Trap). The harder door pays one more loot choice (pick 1 of 3 instead of 1 of 2). The route bar shows forks ahead as two stacked mini doors; the fork screen reuses the room doors, with what each costs and pays. No forks during the guided first fight or at Night Shift II (where every room is Elite). A run saved at a fork resumes on the same two doors. New automated check (check.js: forks); the sim, bug hunt and balance bots know how to pick a door (balance bots: cfg.fork = elite | standard | random, default elite).
## 1.42.54 (Nov 4, 2026)
- Speed pass. The itch demo now ships as the split web build (page plus art files fetched as needed) instead of one 5.6 MB file: on a 4 Mbps connection with a phone-speed CPU the title screen shows in about 3.4 s instead of 12.3 s, and the first fight's art arrives ~0.1 s later. Each full redraw now measures everything before writing (fitFoChips, decorateArch, syncRoomFloor, the VS mark), so it lays the page out once instead of up to six times (redraw time itself is unchanged within noise, about 90 ms at 6x CPU).
## 1.42.53 (Nov 4, 2026)
- Quests easier to understand: the sign now carries a red "Bonus" badge and shows each reward as a red "+N" chip; while you build a path it counts live ("2/3 Maneuvers"), and when the path would complete a quest the row lights gold and the heading reads "This path!". The first fight with a quest shows a one-time tip naming that quest and its reward. Quest rules now live in one function (questEval) used by both the live count and the end-of-turn check.
## 1.42.52 (Nov 4, 2026)
- Swap and Reroll faces in the tray now wiggle every couple of seconds until you start your path, so they read as "use me first".
- Enemy ability notes: a boss's plain attack is named ("Hit 5", not just "5"), long move names stay on one line at a smaller size, a little more space before the number and between the header and the rule, and "damage-over-time" no longer breaks across lines.
## 1.42.51 (Nov 4, 2026)
- Impact frames on a kill: during the hit-stop the room flips to an ink negative for one frame, then a stark black-and-cream frame with speed lines bursting from the enemy, then snaps back (bosses get an extra negative frame). Off with Reduce Motion or Low intensity.
## 1.42.50 (Nov 1, 2026)
- Music: Elite and Deadly fights now play the fast bass with the quiet melody over it (it was the fast bass alone). The title overture gains the same pairing as a step between the quiet half and the action melody (two new sections; the build is now quiet bass, + quiet melody, fast bass + quiet melody, then the full action).
## 1.42.49 (Nov 1, 2026)
- Sound Board round 2: the boss door creak loses its low rumble (it read as "farty"); Boost is now a charge-up (pips climbing and getting louder over a rising sweep, stopping at the top) so it promises a payoff.
## 1.42.48 (Nov 1, 2026)
- Sound pass from Jeremy's Sound Board notes. Redone: door creak (a real wooden stick-slip creak instead of a ghostly tone; boss door lower and longer), enemy-turn drum (louder, two beats), new-floor sound (walks down instead of up), shrine burst (finishes the shrine-room chime's phrase) and blessing (its home chord), and a fully Blocked hit / enemy Shield now uses the Block sound. Tweaked: boss landing louder, dice roll (dice bouncing to rest instead of a card shuffle), chest opening (an octave leap), Freeze (ice crackle), strong-die glint (shimmer), D.O.T./Leech (a darker cousin of the attack), quest start (sounds like a question), relic trigger (a shine on top), Reroll (lower, hollower), Skill and Swap trade sounds, Nullify (a friendly bell), strong-turn tally (lands home instead of hanging), Boost (magical sparkle), Maneuver whoosh (louder and longer).
## 1.42.47 (Nov 1, 2026)
- New Hataxe art: the axe stuck in a miner's helmet (Jeremy's drawing, with the paper texture).
## 1.42.46 (Oct 31, 2026)
- Music: a middle level for Elite and Deadly fights. They now play just the fast part's bass line (with its low octave on Floor 2 and the wood clicks on Floor 3), between the lonely downtime bass and the full action music, which is now for bosses only.
- The gold path line no longer twitches when a hit shakes the screen: it now lives inside the tray panel and moves with the dice.
- Shrines: the boon note is pinned between the two portraits on the same paper notice as a fight's quests, instead of under the shrine.
## 1.42.45 (Oct 31, 2026)
- Title screen on short phone screens: the class depth badges under the buttons were cut off. The buttons and badges now keep their full height and the cover art gives way instead (cropped from the bottom, where it is only floor).
## 1.42.44 (Oct 31, 2026)
- The floor label takes its floor's loot die colour (Jeremy): Floor I steel (Alloy), Floor II gold (Gilded), Floor III purple (Magic), on the tray badge and the Floor card tablet.
## 1.42.43 (Oct 31, 2026)
- The title screen no longer scrolls slightly on phones whose browser leaves less than 736 px of height: it fills the real screen height instead of the game card's 720 px minimum.
## 1.42.42 (Oct 31, 2026)
- **App icon (Jeremy picked A):** a clean cut-out bust of the red rogue with the whole torch flame, on the dark brown with the paper grain (the old crop sliced the flame at the corner and showed a corner of the dwarf's sword). Web icons, Android launcher icons and splash screens all regenerated.
- **Floor card text crisp:** the old banner's dark text-shadow doubled the letters on the light stone and parchment, and the tablet's slight tilt softened them.
- **New door creak:** an old hinge groaning open (two detuned tones through a narrow filter, sliding up and sagging with a slow wobble), a short squeak, and a dull wooden bump as the door stops. Boss doors lower and slower.
## 1.42.41 (Oct 31, 2026)
- The D.O.T. icon without a number reads as three whole droplets: the middle drop is one shape instead of a tip and a body with a gap (the gap is kept only where a number sits in it).
## 1.42.40 (Oct 31, 2026)
Shrine choices (Jeremy picked S1, S2):
- **Choices (S1):** a "Pick one" ribbon and a card per option: a drawn icon (gold + badge when it adds or upgrades), the effect in the title font and one plain line ("Heal 20 / Get back up to 20 health now", "1 of 4 relics / Costs 3 max health", "Walk away / Take nothing"). Two or three across.
- **Boon text (S2):** a small parchment note pinned under the shrine, effect words in bold. Every shrine's line is reworded plainly ("Heal 20 or +10 max health", "5 Nullify tokens, plus one of two loot dice"); the rulebook picks it up too.
## 1.42.39 (Oct 31, 2026)
- The last text-character icon is gone: new achievements and the class-converted die badge use the drawn star instead of ✦.
## 1.42.38 (Oct 31, 2026)
- **Kill callouts (K1):** an Overkill stamps a red wax seal onto the defeated enemy. A boss kill shows a wooden plaque (the doors' wood and rivets) with the boss's name and a red DEFEATED ribbon low in the room, with the seal on the boss if it was also an Overkill. No more outlined words over the tray.
- **Log (G1):** a parchment journal: rooms grouped under floor headings, a small coloured icon per entry (door, hit, quest, relic, D.O.T., H.O.T.), the key word in bold and details on a second line, shorter wording ("Entered Rusty Golem"). Opens scrolled to the newest entry.
## 1.42.37 (Oct 31, 2026)
- Codex: locked loot dice show a dark die silhouette (like the Bestiary's monster shadows) instead of a thin padlock; the Relics tab loses its stray "Relics ?" line and gets a count line like the Dice tab ("Shrine relics: 2/23 found").
- The lethal warning's skull is drawn, not a text character.
## 1.42.36 (Oct 31, 2026)
- Camp: Rest has a subtitle like Train's, "Scramble & heal" (still no heal number, per the Oct 16 decision).
## 1.42.35 (Oct 31, 2026)
- **Speed:** a full screen redraw is about a third faster (124 -> 84 ms with the CPU slowed 6x like a cheap phone). The path coins no longer measure the screen mid-redraw (that forced an extra layout every time); each coin sits in a CSS slot that shrinks as the path grows, so they overlap on their own.
## 1.42.34 (Oct 31, 2026)
- Floor card stairs simplified (Jeremy): four big steps, each a light tread over a dark riser, on one stone stair body, narrowing toward the dark doorway.
## 1.42.33 (Oct 31, 2026)
- **Door creak:** opening a room's door creaks (stick-slip wood, then a soft thud); boss doors creak lower and slower.
- **Floor card fixed:** it looked warped: an old ribbon-shaped clip notched the arch's sides, and the stacked steps read as a pyramid going up. The arch is whole now and the stairs are drawn in perspective, going down into the dark.
- **Lid stickers:** the class crest is gone. About 1 room in 10, the closed dice-box lid wears a gag sticker (picked per room, never in the guided first fight): FRAGILE / contents may bite, THIS SIDE TOWARD ENEMY, SHAKE WELL before use, DO NOT FEED THE MINIONS, IF FOUND, RETURN TO the Dungeon, WARNING: CONTAINS PROBABILITY.
- Path coins keep a fixed space for the path total (their spacing could differ by a tap between the fast and full redraw).
## 1.42.32 (Oct 31, 2026)
Jeremy picked R1, B1, F1, D3 (all built to the art rules: 3px outlines on big shapes, 2px on chips, the paper texture on every new surface):
- **Round badge (R1):** "F2 · Rd 3" is now a two-part tag, "Floor II" on a stone tab and "Round 3" on parchment ("Floor II | Shrine" at shrines). Quests read "Reach Round 4".
- **Boss door (B1):** reddish stone, a darker door with studded iron plates, a skull knocker and a red glow. All doors now share one paper overlay over stone, wood, iron and knob, like the dice chest.
- **Floor card (F1):** a stairway going down through the same stone arch, two flickering torches, the floor on a carved stone tablet and its name on a parchment strip.
- **Lid crest (D3):** the closed dice-box lid shows your class crest, your class colour and icon on a shield (Hit, Block, Leap, Boost), under the lid's paper texture.
## 1.42.31 (Oct 31, 2026)
- Boss Phase 2 label is "Phase 2" (or "Phase 2 · Wind-up!") on one line; "Phase 2 · Next turn" wrapped and pushed the move chips onto the tray. Enemy turn labels never wrap.
- The Minion count chip under your name shows a tiny minion die (dark, two eyes, like on the tray) and the number, instead of "Min 3".
## 1.42.30 (Oct 31, 2026)
- The new-room door's handle read as a 0: it is now an iron backplate with a round brass knob and a keyhole, below the plaque.
## 1.42.29 (Oct 31, 2026)
Screen polish two (Jeremy picked 1A, 2A, 3A, 4A):
- **Equip (1A):** your tray shows in its real 4x4 layout, one tile per slot, and fits without scrolling; the picked die lifts and tilts and its faces fill the OUT row (a quiet dark well until then). The "?" sits next to OUT; the title fits on one line.
- **Achievements (2A):** each medal shows its own icon, a dark silhouette until earned, then a gold coin.
- **New-room intro (3A):** a dungeon door built from the game's own pieces (the room's stone arch, the dice chest's wood, iron straps and rivets) with the room's name on a pinned parchment plaque and a ribbon for its kind (Enemy, Elite, Deadly, Trap, Shrine, Boss). It swings open on tap. "You scramble into a ... room" is gone.
- **Loot (4A):** a bigger Victory! with a gold "Pick one" ribbon; blank faces are dark wells instead of dashed boxes.
## 1.42.28 (Oct 31, 2026)
- How to Play trays: every die is the same size (the selected ones were drawn bigger), step numbers sit in the dice corners above the path line, and the hop example no longer lands on a dark blank die.
## 1.42.27 (Oct 31, 2026)
Screen polish (Jeremy picked 2A, 3A, 4A, 5A, 6A):
- **Character select (2A):** class and die text 12-13 px; the hero's name sits on a parchment nameplate; locked origins are dimmed with a gold padlock badge.
- **Records (3A):** no runs yet shows a drawn, bare trophy shelf ("The trophy shelf is bare").
- **How to Play (4A):** every page has a picture (a tray with a numbered path, a path with a hop, the route doors, the Codex book) and shorter text.
- **Defeat / victory (5A):** title and line centred and bigger, with room above.
- **Loot chest (6A):** the fighters' names, health bars and chips hide while the chest is up.
## 1.42.26 (Oct 31, 2026)
- Headings and paragraphs with a note (Camp, Campfire, Train, Organize, Equip, the Back Pocket) get a small toy "?" coin instead of a dotted underline (in the title font it read like a spelling squiggle). Short inline labels (the consent line) keep the dotted underline.
## 1.42.25 (Oct 31, 2026)
- Action icons that normally hold a number (Hit, Combo, Block, Heal, D.O.T., H.O.T., Leech) are solid when there is no number to show: the Codex key, tooltips, floating Block/Heal numbers, quest rewards, chips. Dice and anything with a value keep the hole with the number in it.
## 1.42.24 (Oct 31, 2026)
- The empty Back Pocket nods to Bilbo's riddle: "What have I got in my pocket?" / "Nothing, not even a ring."
- Enemy action notes drop the monster's flavor line (icon, number, when, and the rule only).
- Em dashes out of player text: Base Camp ("Nothing here is required. Set out whenever you're ready."), the Freeze/Boost token messages, the camp "not enough spare dice" warning and the loot-die face tip.
## 1.42.23 (Oct 31, 2026)
Giving it character (Jeremy picked E1, T1, G1, B1, K1, R1, S1 and the small fixes):
- **Enemy actions (E1):** tapping an enemy's action or a status chip pins a parchment note next to it (icon and number, when it comes, the monster's flavor line, the plain rule) instead of opening a full window. Any tap closes it.
- **Tooltips (T1):** long-press bubbles are toy bubbles with a tail, the face icon in a tile and the name in the title font; no more "Name — text".
- **Go (G1):** idle Go shows a faint GO with "pick dice" under it.
- **Empty pouches (B1, K1):** a drawn pouch with a joke and one line on how it fills ("Just lint and a moth"; "Nothing to use yet").
- **Your Relics (R1):** a display case, big gems two per row.
- **Settings (S1):** stitched dividers instead of pills, little dice as toggles, no "100%" readouts, drawn toy icons on the tiles.
- **Small fixes:** "N short!" instead of "So close — N short"; drawn check, arrow and star marks in chips; a faint GO on the greyed Go at shrines; the (i) dots are gone (the label gets a dotted underline and tapping it shows the note).
## 1.42.22 (Oct 31, 2026)
- The Leap line on the path is a real hop now: it arcs upward (sideways on a vertical leap), peaking about a sixth of the leap above the straight line (was a slight 9px bow).
## 1.42.21 (Oct 31, 2026)
- **Tray rail:** Go's top lines up with the top of the open dice box and Clear's bottom with the box's bottom. The round badge and path tokens now run across the full width, so the tokens spread out (less overlap); the path total sits over Go's top corner, and Skip appears in that slot above Go during playback (a blue toy button).
- **Quests sign (Q2):** the "Quests" title is gone and "In one turn" is the header (or "Quests" when every quest runs all fight); the rows go from 8.5 to 11 px. The enemy's "Every turn / Heavy in 3" label goes 8.5 -> 10 px.
- **Relics (R1 + R2):** a small gold "Relics" tag sits on top of the relic column; the first time you ever get a relic, the column glows and a chip says "Your relics: tap to read".
- **Quest beats (P1):** a quest finished at the end of a turn gets its own beat: its DONE stamp and "Quest done!" chip land 0.35 s after the damage total, a second quest 0.35 s after that.
## 1.42.20 (Oct 31, 2026)
- The Toadtaur Warrior and Wizard stay separate (Jeremy): the Warrior no longer joins Leap Year, Warrior Smash is gone, and Leap Year is back to Lily Pod and Chimeronslaught. The Warrior is still a Floor 3 elite.
## 1.42.19 (Oct 31, 2026)
- The Toadtaur Warrior really joins the Toadtaur Wizard at Leap Year (its second half): "Toadtaur Warrior joins the fight!", it drops into the doorway at the Wizard's side, and Leap Year gains its move, Warrior Smash (10 damage), between Lily Pod and Chimeronslaught.
## 1.42.18 (Oct 31, 2026)
- The final boss gives no loot: its chest (the purple Magic chest) bursts open straight onto the victory screen.
## 1.42.17 (Oct 31, 2026)
- Each floor's room colour now also covers the stone floor below the arch, down to the bottom of the screen.
- The Skill button doesn't pulse until the lid is off.
## 1.42.16 (Oct 31, 2026)
- Every health bar (hero, monsters, traps, camp) is held by iron brackets with rivets at both ends, like the boss bar.
- Nothing shows outside the arch: torch light and monsters too tall for the doorway are cut at the stonework's outer edge.
- No random skin tones at character creation; heroes appear as drawn (older saves with a tinted hero load in the drawn colours).
- Equip window: the button says Suggest until you pick a die; pressing it highlights and compares the suggested die and turns into Replace, so a quick double press equips the suggestion.
## 1.42.15 (Oct 31, 2026)
New banners (Jeremy's picks A + B from the banner research; the diagonal ribbons are gone):
- At the source: quest done, minion cleared, relic Block and mirrored H.O.T./D.O.T. pop as a short chip on the quest sign, the monster or the health bar they belong to.
- Headline strip: everything else (new relic, equipped, upgraded, rested, Back Pocket saves...) is one level line at the top of the scene, a bold keyword plus detail, shown 1 s + 0.3 s per word, queued instead of replacing each other. Taps pass through both.
- Quest messages use the sign's wording ("2 Dodges") instead of the internal code ("5 damage: 2 dodge").
Also:
- The damage badge now covers the path line when a big total grows over the dice (the line was drawn on a layer above it).
- No sticky hover on phones: the option or button under your last tap no longer looks highlighted (the shrine's middle option looked picked).
## 1.42.14 (Oct 31, 2026)
- Fix: monsters stand at their Monster Footing height all the time. The idle sway animation replaced the footing drop, so a monster stood at the wrong height while swaying and jumped to the right one during a turn's playback (Jeremy saw the Rogue Golemancer float up, then sink when hit).
- Rogue Golemancer's drop 21.7% -> 10.8%: its feet rest in the dip of its sagging health bar.
## 1.42.13 (Oct 31, 2026)
- Shrines keep the whole button rail (Go, Skill, Pocket, Item, Clear) in place, greyed out, instead of hiding it.
## 1.42.12 (Oct 31, 2026)
- Shrines keep the chest lid closed over the dice (nothing to roll there).
## 1.42.11 (Oct 31, 2026)
- The "New Action" card for a die face waits until the lid is off (it used to pop up over the closed lid).
- "Flick to open" moved off the lid onto the Go slot ("Flick the lid to open"), which turns into "Tap dice to draw a path" once the dice are out.
## 1.42.10 (Oct 31, 2026)
- Title: the "A dice-path roguelike from the board game by Jeremy and Katlynn Friedman" line is gone (Jeremy). The credit stays in Settings > Credits.
## 1.42.9 (Oct 30, 2026)
- Guided first turn introduces the dice colours: red dice are actions (Hit, Combo), white dice are Maneuvers that bend your Path (Leap, Dodge, Pivot).
## 1.42.8 (Oct 30, 2026)
Jeremy's tutorial notes:
- Guided first turn shows Hit vs Combo clearly: the Combo now touches three Hits, the dice feeding it glow, and the bubble uses the real numbers ("A Hit deals just its number. A Combo grows with every die touching it: this one touches 3, so it deals 4", then "Hits 3 + Combo 4 = 7 damage").
- No shrine in the first two rooms of a run (a shrine as room 2 interrupted the tutorial).
## 1.42.7 (Oct 30, 2026)
- Blank die sides are plain again (Jeremy's pick A): the engraved socket from 1.41.99 ran into the curved names on loot and origin dice.
## 1.42.6 (Oct 30, 2026)
Jeremy's playtest notes:
- Title: the cover's logo is centred (the art has it a little right of centre), and the screen fits with every class's depth badge (smaller badges; the tester-only playtest note and version line are gone from the title, the version is in Settings).
- Guided first turn: once the three glowing dice are in the Path, any other legal die can extend it before Go (it used to stop the Path there).
- No "try your Skill" flashing in shrine rooms.
- Camp fits the phone with a full Back Pocket: smaller campfire scene, slimmer upgrade rows, and the "Choose Train" hint line dropped (the Train button already says it unlocks combining).
## 1.42.5 (Oct 29, 2026)
- Inked ivy (Jeremy's pick V2): the arch's moss and vines get the same dark outline as the rest of the art, and the hanging ivy gathers at the arch's two shoulders with real leaves, more strands on deeper floors.
- Each floor looks deeper (Jeremy's pick D1): warm torchlight on Floor 1, cool and damp on Floor 2, deep violet with darker edges on Floor 3. Only the room behind the fight changes.
## 1.42.4 (Oct 29, 2026)
- Toy controls: Settings uses chunky on/off switches and volume sliders with a fat round knob instead of the browser's own; the "i" info dots are small raised buttons; tooltips and count badges get the standard outline and shadow.
## 1.42.3 (Oct 29, 2026)
- How to Play is a parchment page, like the Codex (Jeremy: parchment is for in-world objects).
- Enter the Dungeon and the camp's main button use the title font, like New Run (Jeremy: Metamorphous for titles and the one big main button on a screen).
## 1.42.2 (Oct 29, 2026)
- Consistent outlines and shadows: the fight rail buttons (Skill, Pocket, Item, Clear, Go) get the same raised toy bevel and shadow as every other button; settings rows, the setup screen's showcases and the loot cards get the standard outline weight (nothing is outlined at 1px any more). No sizes change.
## 1.42.1 (Oct 29, 2026)
- Codex (Jeremy's pick X1): a parchment monster book. Bestiary, Dice and Relics are card grids; tap a card for its own page.
- Records (Jeremy's pick R2): runs as cards in their class colour; achievements as medals (tap one to see how to earn it).
## 1.42.0 (Oct 29, 2026)
Second screen pass (Jeremy's picks T3, D1, C2, K1):
- Title: the cover fills more of the screen, New Run is the big button, Codex/Records/How to Play share a row, and a credit line names Jeremy and Katlynn.
- Defeat: a "What beat you" card with the monster, how close you got, and a short tip.
- Camp: upgrade rows show three small dice turning into one bigger die, and how many you own.
- Boss fights: the health bar is bolted to the room and starts straight; the boss drops onto it after the room banner and it sags under the weight (thump, creak, dust, cracks).
- The play-data question is one line ("Share your runs to help balance the game? Yes / No") on both win and defeat screens.
## 1.41.99 (Oct 28, 2026)
Screen fixes (Jeremy's picks 1C, 2A, 3A, 7A, 8B):
- Blank die sides show an engraved empty socket instead of a plain square.
- Before your first tap, Go is a dark slot that says "Tap dice to draw a path"; disabled rail buttons keep their colour, dimmed.
- The Victory chest takes the stage: no box, a big chest in turning gold rays, large "Victory!" and "Tap to open".
- Equip window: six empty "Out" slots and a "Pick a die first" button until you pick a die.
- Settings: icon tiles (Log, How to Play, Codex, Records, Credits), danger buttons on their own row, no Close button (the X closes).
- Fix: re-rolling a hero's look on the setup screen could now and then show the same look again.
## 1.41.98 (Oct 28, 2026)
- Cover art gets the same paper grain as the in-game art (Jeremy's pick C: medium on the scene and heroes, logo clean). Title screen, desktop backdrop, app and home-screen icons and the itch thumbnail match the game now. `tools/art/cover.py` rebuilds the cover from art/cover/.
## 1.41.97 (Oct 28, 2026)
- Type (Jeremy's pick T1): body text is Alegreya, bundled in the game so it looks the same on every phone (was Georgia, which Android swaps for its own serif). Numbers sit on the line. The smallest words (chips, die labels, rail buttons, tips) are 10-13 px. The board is unchanged.
- Buttons (Jeremy's pick B3): every button keeps its own colour and gets a chunky toy bevel (light top edge, dark bottom lip, rounder corners). Buttons with their own glow or shape keep theirs.
- Credits name both typefaces; Alegreya's licence is in docs/licenses/.
## 1.41.96 (Oct 28, 2026)
Release-review fixes (docs/RELEASE_GAPS.md, items 1, 4 and 5):
- New Action cards sit at the top of the fight scene, never over the dice, rail buttons, HP bars or next-move chips; they close on a tap elsewhere, after 9 s, or when a pop-up opens.
- Defeat: the keep-a-die screen shows the hero, what beat them and the run's numbers, with a clear "Keep one die for your next run"; the end screen reads "Your adventurer limps back to town. The dungeon will be waiting."
- Copy: no more double hyphens in tooltips (Leap, Nullify, route nodes, Halfling); hyphenated names never break across lines ("Co-consul").
- Player builds hide Export Play Data, Send Play Data and the title's version number; Settings gets a Credits page in their place. Keyboard shortcuts show only with a mouse or trackpad.
- Shrine descriptions are 12 px on a dark plate (were 10 px italic on the wall).
- On a computer, the cover scene (blurred, dark) frames the game card, and the gear sits on the card's corner.
- The title art's alt text no longer calls the game a deck-builder.
## 1.41.95 (Oct 28, 2026)
- Fix: the loot chest's opening timer could throw an error if the pick was already gone (seen in a test tour; could happen with Android Back mid-animation).
- Bug hunt gains a quick-start mode (QUICK=1). First-run difficulty study: docs/studies/2026-10-28_first_run.md.
## 1.41.94 (Oct 28, 2026)
- Quick start (Jeremy): a new player's first New Run skips character setup, Base Camp and the four welcome pages and opens straight on the guided first fight as a Dwarf Armsmaster (it took 8 taps and 4 popups to reach a die). Later runs show the setup screen as before; How to Play is still on the title and in Settings.
- Demo: the welcome text now says to beat the Floor 1 boss instead of "Clear all three floors".
## 1.41.93 (Oct 26, 2026)
- Skin tones: the three dwarves with white or grey beards keep their original colours (their beards are the same colour as their faces, so tinting turned the beards too; Jeremy).
## 1.41.92 (Oct 26, 2026)
- Skin tones (Jeremy: "too blotchy"): the tint now finds each face as a whole patch (filling the specks the paper texture left, never crossing the black outlines) and tints it evenly, so faces are one colour with the paper grain still showing. The gnome holding a cream map keeps its original colours (the map read as skin).
- Android build: fixed the build settings file (1.41.91's build didn't start).
## 1.41.91 (Oct 26, 2026)
- Store app unlock (checklist #30): new `--app` build. After Floor 1 the run waits on a "Floor 1 Cleared!" unlock screen (saved there): Unlock the full dungeon (the same run carries on into Floor 2), Restore purchase, or End run here. The store connection is a stand-in for now (a free test unlock, labelled as such) until the Google Play account exists. The tester site and the itch.io demo are unchanged.
- Android app: the Back button closes pop-ups first, pauses a run with the Settings menu, steps from character setup back to the title, and only sends the app to the background from the title. The screen stays on while the app is open, and the app is padded around Android's status and navigation bars.
## 1.41.90 (Oct 26, 2026)
- Shake to roll takes three jolts again (Jeremy: two rolled too easily in play); each jolt still only needs the lighter 8 m/s2 shake from 1.41.84.
## 1.41.89 (Oct 26, 2026)
- Floor tips (Jeremy, flaw #1 "too much to learn at once"): one-line lessons the first time a situation comes up, in the guide's bubble with a ring on the die, chip or health bar in question: a Combo touching 2+ attacking dice, a Leap with a Blank or Minion beside it, a heavy turn coming, Minions on the Tray, and a winning Path a few points short of Overkill. Each shows once per device, one at a time, never over the guided fight, a banner, a pop-up or a New Action card; a tap, a Path change or 9 s hides it.
- Next depth (Jeremy, flaw #3 "easy once learned"): after a win, the next Setup opens on the next depth's preset, marked "Suggested next step" (one tap on - steps back). Otherwise Setup opens on the depth last played.
## 1.41.88 (Oct 25, 2026)
- Play data (Jeremy): the end-of-run question now reads "Yes, share this run and future ones" and sends the run that just ended too, so a new player's first run can be seen. Older runs on the device are still never sent; the Settings switch still covers future runs only. Privacy policy updated (effective Oct 25).
- Larger text (Jeremy, #24): a Settings option that makes reading text in pop-ups, the Codex, How to Play and long-press tooltips about 20% bigger; the board keeps its size. "Reduce motion" and "Larger text" share one Settings row, so Settings still doesn't scroll.
## 1.41.87 (Oct 25, 2026)
- Speed (cheap-phone check): the chest lid now takes off the moment you flick and the screen redraws a frame later, so on a slow phone (CPU 6x slower) the lid no longer sits still for ~0.6 s after the flick.
## 1.41.86 (Oct 25, 2026)
- Guard's zone is a full 2x2 square again (middle right: rows 2-3, columns 3-4), Jeremy; it was a 3-square L since Oct 12. Class text, coach line and rulebook updated.
- Monster Footing: Filement Bunny 0.9x -> 0.65x (drop -1.2 -> -1.7 so its feet land where the page shows them).
## 1.41.85 (Oct 25, 2026)
- Chest lid redesign (Jeremy picked A1): a domed lid as wide as the chest that rises 26px above it and covers the top corner brackets, with two upright riveted straps over the curve and a riveted rim, all in the chest's own steel. The round badge stays on top of it.
- Go stays Go during the wait (greyed out like the other buttons; a tap rattles the lid). Double-tap or double-click the lid to open it; flick, shake and Enter still work. The guide's turn-2 bubble says so.
## 1.41.84 (Oct 24, 2026)
- Closed chest (Jeremy picked option D): before each roll a wooden lid with iron bands and a "Flick to open" plate covers the tray (replaces the five-pip dice). Dragging the lid pulls it along and rattles it; a flick throws it off in that direction while the padlock pops and the dice tumble out. Scramble, Enter and shaking still work.
- Shake to roll is more sensitive (Jeremy): two medium jolts within about half a second (was three hard ones).
## 1.41.83 (Oct 24, 2026)
- Scramble flick (Jeremy): each turn's dice wait in the cup (covered, showing only their colour and name) until the player flicks the orange Scramble button (it takes Go's spot until the roll) or the tray itself; dragging rattles the dice and pulls the tray along. On phones, shaking the phone rolls too (iPhone asks for motion access once). A plain tap only shows the hint; Enter rolls on a keyboard. Settings has "Flick or shake to roll each turn" to turn it off. The guided first fight teaches it on turn 2. The faces are still decided at turn start, so saves, bots and studies are unchanged.
- Depth presets (Jeremy): − and + beside the Depth number pick a ready-made set of modifiers for that depth (gentlest first), labelled Preset or Custom; the modifier list still adjusts each one. No extra height.
## 1.41.82 (Oct 24, 2026)
- New title/cover art, hand-drawn by Jeremy (replaces the ChatGPT cover). Same size and fade on the title screen; also used on the rulebook cover.
## 1.41.81 (Oct 22, 2026)
- Demo end teaser (Jeremy): each teased loot die now shows its six faces in a small grid beside its picture (blank faces as dark squares). Still fits the card.
## 1.41.80 (Oct 22, 2026)
- Demo build (Jeremy): the "Floor 1 Cleared!" screen shows three loot dice from the deeper floors (one Gilded, two Magic, picked at random from a showy shortlist with art), captioned "Two more floors wait in the full game, with dice like these". The intro line is shortened so the screen still fits the card with the play-data question showing.
## 1.41.79 (Oct 22, 2026)
- Guided first fight (release checklist #23): a device's first run opens its first room on the Filement Bunny with a ready-made Path (Hit, Hit, Combo) in the middle row. A speech bubble and a glowing ring walk the player through tapping it and pressing Go (other dice just wiggle), then point at the enemy's next-move chip on turn 2 and let them finish the fight. Skippable at any step; never shown to returning players or bots. The class Skill card and "New Action" cards wait until it ends. The bubble and ring float over the game, so the card never moves or grows.
## 1.41.78 (Oct 22, 2026)
- Freeze (Jeremy): a regular enemy now skips its whole turn even on a heavy turn (before, Freeze only cancelled the doubling); the skipped heavy turn still counts, and the next-turn chips show 0. Bosses unchanged (Freeze cancels the special; the every-turn attack still lands). Rulebook updated.
- Public builds (`--release`, `--demo`) hide the "Playtesting? Export Play Data" line on the title screen.
- Press kit page (docs/release/presskit.html) and marketing media capture scripts (tools/media/; screenshots, App Store images, path/boss GIF+MP4 into the git-ignored docs/release/media/).
- Rulebook text refreshed to the current game (1.41.77): Quest Health removed, current quest wording, health ranges now computed from the data, relic shrine offers, camp Train lock, minion and carried-die details, Records Backup, play-data wording. PDF regenerated (31 pages).
- Demo build (`--demo`) strips Floors 2-3: their encounters, Big Bosses, boss kits and 60 pictures (5.1 MB vs 7.6 MB).
## 1.41.77 (Oct 21, 2026)
- Release prep, Phase 1 (from the release plan):
  - Play data: saying yes now covers runs finished from then on only (no back-catalogue of older runs); the consent card says exactly what is sent (random device id, screen size, error messages).
  - Title font (Metamorphous, OFL) is built into the game: no Google Fonts call, and it works offline from the first launch. Page title no longer says "Prototype".
  - Saves no longer store the hero portrait picture (rebuilt on load): a saved run is ~5 KB instead of ~270 KB, so autosaves are faster. Saves carry a format version for future migrations.
  - Records -> Backup: copy a code holding this device's progress (unlocks, dice, Codex, records, saved run) and paste it to restore on a new phone; also shows the device's play-data id.
  - Build flavours: `node build.js --demo` makes a free Floor-1-only build (dist/demo/; beating the Floor 1 boss ends on a "Floor 1 Cleared!" screen, recorded as a demo, not a win); `--release` makes a public build (dist/release/). Both drop the 5-tap Debug unlock; the normal build is unchanged for testers.
- Drafts in docs/release/: privacy policy page, App Store / Google Play listing text, press blurb.
## 1.41.76 (Oct 21, 2026)
- Rename (Jeremy, "keep for now"): Goldberg's Rube Machine -> Goldman's Rube Machine; saves carry over. Rulebook PDF regenerated.
## 1.41.75 (Oct 21, 2026)
- Renames (Jeremy, release prep: names that borrowed another game's trademark): Displacer Kitty -> Transposer Kitty, Displacer Lair -> Transposer Lair, Domesticated Displacer -> Trained Transposer. Saved runs, dice copies, the Codex and run history carry over (one-time rename on load). Rulebook PDF regenerated.
## 1.41.74 (Oct 21, 2026)
- Jeremy's BATCH_AA restyle: Grafted Grifter, Anti-Euclidian Space (now pink accents), Oilephant's Foot and Ergot Eruption get crisp black outlines so they match the rest of the art. Same size and footing in game; Anti-Euclidian Space and Ergot Eruption also at higher resolution.
## 1.41.73 (Oct 21, 2026)
- Class depth badges have their own shapes (Jeremy, "try it"): Guard a shield, Armsmaster crossed swords behind the medal, Arcanist an eight-point star with its X, Dungeoneer a stone archway with a keystone. Bronze/silver/gold rims and ribbons as before.
- Hand-drawn texture pass (Jeremy) on the 15 dwarf and gnome portraits that kept their original art (Dwarf 0-3, 5-8; Gnome 0, 2, 3, 5, 6, 8, 11): slightly wobbly outlines and brush grain so they sit with the repainted ones. Pixies unchanged.
## 1.41.72 (Oct 21, 2026)
- Art consistency study, decisions 1 and 3 (Jeremy): 19 pictures that were stretched 1.3-1.8x on the phone were rebuilt at higher resolution from Jeremy's canvases (Golemancer, Grifter, Displacer Lair, Grosteque Grafter, Blastogenesis Engine, Fungal Flayer, Oilephant's Foot, Bio-Mutant Escape, Extruzeon, Myceleus, and the L-N shrines Surgery Community Theatre, Healthy Hearth, Ark of the Flood, Blood-Drive Treats, Ferrous Maiden, Goldberg's Rube Machine, Ruinous Rune Room, Charged Fae-Lines, Faustian Spreadsheet). Same size and footing in game. Targeted fixes: thinner outer outlines (Healthy Hearth, Sacred(?) Geometry, Adhesive Pest Traps), unified line colour (Oilephant's Foot, Ergot Eruption), more contrast (Anti-Euclidian Space, Blood-Drive Treats).
## 1.41.71 (Oct 21, 2026)
- Monster Footing round 6 (Jeremy): sizes and heights for 18 monsters and shrines, mostly the new L-N shrines (Ferrous Maiden 1.65x, Surgery Community Theatre 1.55x, Goldberg's Rube Machine 1.4x, Thom's Guide 0.75x, and others); Cryotherapist, Healthy Hearth and Madpie Nest face the other way. Feet within 0.4 px of the page.

## 1.41.70 (Oct 21, 2026)
- Jeremy's repainted loot, batches LOOT_3 and LOOT_4 (re-uploaded): 25 pictures. Sporific Staff came back unchanged; Dodecahedron of Future Pasts and Bonus Breakfast only lightly touched.

## 1.41.69 (Oct 21, 2026)
- Jeremy's repainted Floor 3 shrines (new Batch R upload): Scrying Spheroid, Heron's Fountain, Storied Emporium, Scroll Dispenser: TSOP.

## 1.41.68 (Oct 21, 2026)
- Jeremy's art for the 18 shrines that were borrowing another shrine's picture (batches L-N), including Goldberg's Rube Machine. Every monster and shrine now has its own art; SHRINE_ART_STANDIN is empty.
- Monster Footing round 5 (Jeremy, Oct 20): 23 size/height moves (Alchemists Stone, Department Spore, Ecclectrical Outlet, Eelagator Escapee, Enchanted Anvil, Expediting Spores, Extruzeon, Feral Pet Rock, Filement Bunny, Grafted Grifter, the three fountains, Leper Colonizers, Myceleus, Prickly Porcupanther, Rabbid Rabbats, Roudy Rinotter, Sacred Bellows, Scrying Spheroid, Toadtaur Warrior, Untamed Unicrows, Whence Wolf). Feet within 0.4 px of the page.

## 1.41.67 (Oct 20, 2026)
- Jeremy's repaints: the four Magic dice (Axiom of Choice, Domesticated Displacer, 273.15 Kelvin Box, Exile Elixir; were silhouettes), shrines (batches P-Q), portraits and loot. Correction (Oct 21): 70 of the 116 returned pictures were unpainted (all of R, Y, Z, LOOT_3, LOOT_4 and parts of S, T, U, V, LOOT_1, LOOT_2), so those still show the original art. Portraits capped at 400 px and loot at 220 px (sharp on a 3x phone, art file 5.7 MB).

## 1.41.66 (Oct 19, 2026)
- Batch J art: Extruzeon, Myceleus, Toadtaur Wizard, Toadtaur Warrior, Eelagator Escapee, Whence Wolf. Batch K art: Untamed Unicrows, Prickly Porcupanther, Rabbid Rabbats, Roudy Rinotter.
- Monster Footing round 4 (Jeremy): Bellicose Biomancer 1.35x, Gnome Chomper 1.1x, Gnomeowners Association 1.0x, The Punished 0.95x and turned; Chimeric Sludge, Extractnid Matriarch, Morel Dilemma, Toadtaur Warrior lower, Sacred(?) Geometry higher; Gestalt Network and Department Spore face the other way. Feet measured to within 0.1 px of the page.

## 1.41.65 (Oct 18, 2026)
- Monster Footing moves from Jeremy: Rogue Golemancer bigger (1.6x) and 28 px lower, Grosteque Grafter 5 px lower, Half-life Host size 1.0 (feet kept in place), Ecclectrical Outlet faces the other way. The Footing page was refreshed with the current art (batches F-I).

## 1.41.64 (Oct 17, 2026)
- Batch I art (Floor 3): The Punished (now round instead of tall), Profane Geometry, Sacred(?) Geometry, Ergot Eruption, Self-Replicating Forge, Bio-Mutant Escape.

## 1.41.63 (Oct 17, 2026)
- Batch H art (Floor 3): Morel Dilemma, Chimeric Sludge, Gnome Chomper, Gestalt Network, Oilephant's Foot, Extractnid Matriarch.
- The tap that dismisses the splash screen no longer also presses the title button under it (even when held past the fade).
- Art tools: names with an apostrophe (Oilephant's Foot) now export and import under their real name.

## 1.41.62 (Oct 17, 2026)
- Shrine Hold button rattles harder the longer it is held, with a light buzz on each rising note.
- Setup screen: nothing moves when an Origin, Class or Starting Boon is picked. Each showcase keeps the height of its tallest option, the boon panel always holds its place, and the layout is fitted once per visit (new fit4 step keeps veterans at 769px).
- Test fix: the class save/load check no longer fails 1 run in 6 (headless Chromium dropping a file:// page's storage on reload).

## 1.41.61 (Oct 17, 2026)
- Batch G art: Bellicose Biomancer, Ceramic Golem, The Strike/Break-er.
- Design pass 2 (rest of the Oct 17 audit): Metamorphous only on titles/headings (buttons plain serif, path counter Georgia); all pop-up titles centred with the same close button; gear hidden under pop-ups; Codex Key tiles drawn like dice; near-black outlines on camp/pocket/stat panels; brown round bubble with gold floor; shrine tray rail hidden; disabled buttons solid; each Origin/Class pill and shrine option its own colour; HP number inside the bar at camp and shrines; vines behind the quest paper; Bestiary lists each monster's quests; Codex/Records scroll once.
- Camp: Attack/Maneuver labels readable over the lock stripes; wall horizon lowered so the campfire sits on the floor; Rest/Train labels vertically centred.
- Loot chest outlines drawn on top of the fill.
- Setup screen no longer grows past 769px for returning players.

## 1.41.60 (Oct 17, 2026)
- Design fixes approved by Jeremy (Oct 17 audit): title and Settings buttons each their own colour (Codex green, Records blue, How to Play violet, Log orange, Export teal; Reset Progress now a dark red-ringed button next to the red Abandon Run); camp Attack/Maneuver combine rows red and cream with matching "?" buttons.
- Game over and Victory fit the screen (were up to 1,242px tall): run card, then Save Card + Try Again centred in one row, then a Details toggle for achievements and the run summary. Settings shows every button without scrolling.
- Quest papers move clear of big monsters on 11 cards: no reward badge is covered on any of the 42 quest cards.
- Camp: the Rest/Train confirm button takes the colour of the button that opened it (green/purple); Train says "Needs N spare dice in your Pocket" when that is what blocks combining; the rest message reads "Rested: +H HP" and sits below the Camp title.

## 1.41.59 (Oct 17, 2026)
- Quests (Jeremy, from the Oct 17 Quest Health study): Quest Health is gone -- every quest pays exactly what its paper says, and the gold "quest health" slice on enemy health bars is removed. Displacer Lair's quests now pay 5 / 5 / 5 (were 10 / 10 / 10, capped at 15), the one card that became trivial without the cap.
- Shrine renamed (Jeremy): Time-Intensive Shrine is now **Goldberg's Rube Machine** ("It takes all night to run: give up your next campfire..."). Same effect; still borrows the Scrying Spheroid's art until its own is painted.
- Art (Jeremy: "a lot of outline haloing", most on Fungal Flayer): every picture's outermost 2 px are now the black line colour (alpha kept), removing the light speckle halo the paper texture left around outlines. New repaints get this automatically (tools/art/black_edge.py, run by reimport_hires.py). Art data 3.52 -> 3.18 MB.

## 1.41.58 (Oct 17, 2026)
- Art: Batch F repaints imported (Half-life Host, Lichen-Thrope, Fungal Flayer, Illegal Operation, Adhesive Pest Traps, Ditched Heist), at 2x with the paper texture, same size in the game.

## 1.41.57 (Oct 17, 2026)
- Music on the web app (Netlify): the music code was never included in the web build (only in the single-file preview) since 1.39.5, so the live site had no music. Fixed.
- Trim (Jeremy: "cut out unnecessary stuff"), no visible change (72 screens pixel-identical before/after): shipped CSS 261 -> 176 KB (88 dead selectors, 431 always-overridden declarations, 25 duplicate/unused keyframes), unused JS removed (incl. makeTextureTiles, which ran a 65k-pixel loop on every load for nothing), unused art, CSS comments stripped from builds, rulebook-only logo left out of the game. Single-file game 4,377 -> 4,235 KB; web index 827 -> 740 KB.
- Testing: `node tools/check.js` runs every check in one browser (~1 min).

## 1.41.56 (Oct 17, 2026)
- Quests (Jeremy, from the Oct 17 audit): one consistent wording on the quest paper -- counts of dice in your path ("3 Maneuvers", "2 Heal dice", "2 Dodges"), thresholds noun-first ("Damage 10+", "Path 6+", "Path 1-3", "Block 5+", "Blanks 10+"), rounds as the tray bubble shows them ("Reach Rd 5") -- plus an "in one turn" line when the card has per-turn quests. Freeze and Nullify rewards show just the icon.
- Survive quests: "Survive to turn N" now completes on Rd N, as written (was one round late: Rusty Golem Rd 4, Heating Elemental Rd 5). "Survive N" (N turns survived) keeps its timing and reads "Reach Rd N+1".
- Bellicose Biomancer: its quests now count amounts -- gain 3+ H.O.T. / deal 5+ D.O.T. in one turn (were 3 H.O.T. dice / 5 D.O.T. dice, which the bot never managed).
- Geometry quests show their real reward: Profane pays D.O.T. on it, Sacred pays H.O.T. to you (the badge showed damage).

## 1.41.55 (Oct 17, 2026, preview only)
- Fix (bug hunt): Boost tokens now actually multiply the path. Since Sep 30 the token was cleared before the path was worked out, so it showed in the preview, was used up, and did nothing.
- Fix: a Dungeoneer's FTLeporter teleport between the two edges no longer counts as a wrap (it shows "Teleport"); wraps follow the same rule as path building.
- Arcanist tooltips (long-press and path coins) show the boosted value; the "+1 Wrap" pop sits below the die's corner number.

## 1.41.54 (Oct 16, 2026)
- Dungeoneer (Jeremy, from the Oct 16 study, option B): each wrap across the edge adds +1 damage to your next attacking die (wraps stack until spent); a "+1 Wrap" pops off the boosted die during the turn, and the damage preview includes it. Study: experts at depth 7 go from 36% to 55%. Skill text, tooltip and rulebook updated.

## 1.41.53 (Oct 16, 2026)
- Arcanist (Jeremy, from the Oct 16 study): every Boost you play is 1 stronger (x2 becomes x3); the tray shows the boosted value. Study: experts at depth 7 go from 34% to 49% (Guard 66%, Armsmaster 57%, Dungeoneer 36%). Skill text, tooltip and rulebook updated.

## 1.41.52 (Oct 16, 2026)
- Quest paper (Jeremy): smaller nicks (5.5 px deep, 7 px wide; were 8 by 10).

## 1.41.51 (Oct 16, 2026)
- Quest paper (Jeremy): the two nicks are now real cut-outs in the paper (the wall shows through, and the black outline and shadow follow the cut), not little triangles drawn on top.

## 1.41.50 (Oct 16, 2026)
- Camp (Jeremy): combine buttons that are possible keep their glow while locked (lighter stripes + lock on top) so you can see they're an option; tapping one before choosing Train gives the Train button a little shake instead.
- Quest paper: two small V-shaped nicks cut into its edges (right side and bottom).

## 1.41.49 (Oct 16, 2026)
- Quest paper (Jeremy): chunky black outline like everything else (was a thin brown border).

## 1.41.48 (Oct 16, 2026)
- Camp (Jeremy): Train is now chosen at the campfire (same one-time "Train here?" confirm). Until then the combine buttons are covered with stripes and a lock and can't be tapped, with a line saying to choose Train above; the "?" previews still work. The starting Camp stays free.

## 1.41.47 (Oct 16, 2026)
- Arcanist (Jeremy): diagonal steps only along the X -- from one X square to another. Steps onto or off the X follow the normal rules (was: any step into or out of the zone could go diagonally, since Oct 12). Skill text, tooltip and rulebook updated. Expect Arcanist to be notably harder (Oct 12 study: 29% vs 53% at depth 7).

## 1.41.46 (Oct 16, 2026)
- Character creation (Jeremy): a small round refresh button on the portrait's corner re-rolls your look (picture and skin tone; always a different one). Nothing else on the screen moves; the run starts with the look you rolled.

## 1.41.45 (Oct 16, 2026)
- Gear menu (Jeremy): "Restart Run" is now "Abandon Run" (button, confirm title and confirm button).
- Rulebook: says Abandon Run, and describes the opt-in automatic play data. tools/print_rulebook.js reprints the PDF.
- Play data confirmed working end to end on the live site (Apps Script authorized; first real run row arrived).

## 1.41.44 (Oct 16, 2026)
- Play data: a run counts as sent only when the server answers "ok" (the old upload couldn't see the reply, so a failing server silently dropped runs). Runs the old version marked sent are re-sent once; the server skips duplicates.

## 1.41.43 (Oct 16, 2026)
- Loot (Jeremy): the Suggested die to replace now waits 10 seconds without a tap before it shows (was 6).

## 1.41.42 (Oct 16, 2026)
- Class Skill sounds (Jeremy): arming plays a quick rising pair of notes, backing out (tap Skill again, or tap a die outside the zone) the same pair falling, and converting a die a bright upward sweep with a sparkle.

## 1.41.41 (Oct 16, 2026)
- Camp (Jeremy): the Rest button no longer shows "Heal about +X" (it still says when you're at full health or it would heal nothing).
- The first Rest or combine at a Camp asks once, briefly, that the fire gives only one of them ("Not yet" / "Rest" or "Combine"). Not asked at the starting Camp, where combining is free.
- Breaking Camp only asks for confirmation when the fire is still unused.

## 1.41.40 (Oct 16, 2026)
- Music (Jeremy: reopened mid-boss and the music never started): music now waits for the first tap instead of starting on a locked audio engine, and every tap revives the audio if it is not running (rebuilding it if the phone shut it off while the app was closed -- iOS reports "interrupted"), then restarts the music.

## 1.41.39 (Oct 16, 2026)
- Relic gems (Jeremy): thicker black outline (stroke 5 -> 9), so they hold up at their small in-fight size.

## 1.41.38 (Oct 16, 2026)
- Relics (Jeremy): when a relic acts, its gem on screen pops -- swells, wobbles and brightens, then settles back -- along with the ring and the number.
- Combonatorics and FTLeporter now report in too: Combonatorics on a Combo die that its diagonal neighbors grew (shows the extra damage), FTLeporter on the step a Pivot teleported to.

## 1.41.37 (Oct 16, 2026)
- Shrines (Jeremy): the round Hold button sits in the dead centre of the screen; Continue is now green so it reads apart from the gold Hold; tap a shrine to make it wiggle.
- The round bubble shows the floor too: "F2 · Rd 3" in fights, "F2 · Shrine" at shrines.
- Triangular relics: the shine sits on the gem (was floating to its left).
- Shrines can take a size, height and facing like monsters (ENCOUNTER_SIZE / ENCOUNTER_DROP / SHRINE_FLIP); all 32 are on the Monster Footing page. tools/monster_scenes.js captures them with SHRINES=1.

## 1.41.36 (Oct 16, 2026)
- Textures (Jeremy): the victory chests' wood and metal have the paper grain (the glow behind them stays smooth).

## 1.41.35 (Oct 16, 2026)
- Fix (Jeremy): a resumed run kept the portrait picture from when it started, so art updates (like the paper texture) never reached it. Saves now remember which portrait and skin tint it is and redraw it from the current art. Runs started before this version keep their old picture.

## 1.41.34 (Oct 16, 2026)
- Fix (Jeremy's screen recording): parts of the fight screen blanked out for a moment on his phone. The stone floor was a tilted 3D layer that used about 22 MB of graphics memory on its own; it is now drawn once, flat, with the same look (the fight scene uses about 48 MB instead of 73).
- Shrines (Jeremy): "Hold to receive the boon" is a round button over the dice tray with a ring that fills as you hold; it no longer fades away after a second (it shared a style with the floating reward numbers). Continue appears in the same circle. A shrine's loot pick comes up directly, titled with the shrine's name (no "Victory!" chest), and shrines that give a relic and a die go straight from one to the other.

## 1.41.33 (Oct 16, 2026)
- Fix (Jeremy, on his phone): the fight screen scrolled about 20px. The stone floor hung a fixed 30px below the game; it now stops at the bottom edge of the screen.

## 1.41.32 (Oct 15, 2026)
- Camp (Jeremy): the camp section cards are back to their light brown.

## 1.41.31 (Oct 15, 2026)
- Textures (Jeremy: texture is for in-world things, not UI): the camp cards and pop-up panels are plain again (camp cards keep their stone colour, no grain); hero select is unchanged. The campfire logs get the paper grain.

## 1.41.30 (Oct 15, 2026)
- Camp (Jeremy): the campfire scene darkens toward its edges, like a fire in a dark room.

## 1.41.29 (Oct 15, 2026)
- Textures (Jeremy): camp sections are stone-coloured cards with a light paper grain (the wood pattern is gone); the hero select boxes now show their light grain (the texture only loaded after the first fight before); much less wear on the chest's metal (the shine animation does that job).

## 1.41.28 (Oct 15, 2026)
- Textures (Jeremy, "do all 5"): the Quests sign is paper (a soft grain, so it stays readable); the camp scene stands in the dungeon (paper brick wall and stone floor); pop-up panels have a light card-stock grain; the brown panels (camp sections, hero select) have wood grain; the chest's iron corners and lock look worn; the route bar's doorways are paper.
- Monster Footing round 2 (Jeremy): new sizes for 24 monsters, Oilephant's Foot, Gestalt Network and Grosteque Grafter face the other way, and a few heights nudged.

## 1.41.27 (Oct 15, 2026)
- Scenery (Jeremy): heavy paper texture on the stone walls, the floor, the archway and the dice chest (the dice stay clean).

## 1.41.26 (Oct 15, 2026)
- Art (Jeremy): every portrait, monster and loot picture has a medium paper texture (paper tooth, fibres and a soft shadow; outlines stay clean).
- Art is now stored as WebP with transparency: the game file is about half the size (art 6.3 MB to 3.5 MB) even with the texture.

## 1.41.25 (Oct 15, 2026)
- Art: Jeremy's Batch E repaints are in (Displacer Kitty, Armored Gear-Pest, Rusty Golem, Rogue Technician, The Warcart, Blastogenesis Engine), at 2x resolution.

## 1.41.24 (Oct 15, 2026)
- Depth (per-modifier study): Rounding Error now adds 2 depth (was 1; it was the costliest modifier per point), and Rationing Rations rank 2 adds 1 (was 2; it was the cheapest).

## 1.41.23 (Oct 15, 2026)
- Shrines (Jeremy: every shrine at least as good as a same-floor loot pick; tested against one): Sacred Bellows +10 max HP; Half-Empty Fountain heal 20 or +10 max HP; Cryotherapist heals 15 and gives 2 Freeze tokens; Blood-Drive Treats offers 4 relics; Time-Intensive Shrine and Faustian Spreadsheet (now 3 max HP) let you take 2 of 4 relics; Charged Fae-Lines 2 of 4 path relics; Indoctrination Inoculation adds 5 max HP; Enchanted Anvil forges a new Gilded die (1 of 3) or upgrades two dice one level; every Scroll Dispenser gives more scrolls and also dispenses a loot die; Madpie Nest and Storied Emporium add a loot pick to their relic.
- Extruzeon has 10% more HP (90 to 99): it now threatens skilled players at depth like the other final bosses.
- Armsmaster's colour is violet (its Skill button was the same red as Clear).
- Automatic play data is live: the game asks once at the end of a run; finished runs go to the Play Data sheet.

## 1.41.22 (Oct 15, 2026)
- Monster tuning (Jeremy): The Strike/Break-er Hit 3; Myceleus 93 HP; Heating Elemental's Melting Point 4; Extractnid Matriarch Hit 6; Rusty Golem and Half-life Host a little less HP; Eelagator Escapee Hit 5; Rogue Golemancer, Fungal Flayer and Morel Dilemma a little more HP; Ditched Heist Hit 3; Ergot Eruption Hit 7.
- Floor 2 Easy rooms have about 25-30% less HP (The Warcart, Armored Gear-Pest, Roudy Rinotter, Adhesive Pest Traps, Unventilated Workshop).
- Automatic play data (off until the upload address is set): asks once at the end of a run, toggle in Settings; finished runs are queued and sent when online.
- Shrine engine: relic shrines can let you take more than one relic and add max HP; die-upgrade shrines can upgrade several dice one level (I to II, or II to III); any shrine can also give a loot pick (used by the coming shrine boosts).

## 1.41.21 (Oct 15, 2026)
- Art (Jeremy): Toadtaur Warrior and Rabbid Rabbats now face the other way; Eelagator Escapee shrunk to a normal size (0.95 to 0.65 height; it is a very wide picture, so this gives it about the area of a standard monster).
- Monster footing (Jeremy, Monster Footing page): 29 monsters sit higher or lower in the fight scene so they stand on the floor (`ENCOUNTER_DROP`, data.js).

## 1.41.20 (Oct 15, 2026)
- Fight scenes: the wall/floor line sits 16px higher on phones (Jeremy), so monsters stand on the floor instead of at its back edge.

## 1.41.19 (Oct 14, 2026)
- Safety-net badge on the Pocket button is now a drawn heart in a red circle (Jeremy: the tiny text heart read as a triangle).

## 1.41.18 (Oct 14, 2026)
- Art: silhouette placeholders for the four Magic dice without pictures (Axiom of Choice, Domesticated Displacer, 273.15 Kelvin Box, Exile Elixir), until the real art exists (Jeremy).
- Text: the Swap and Reroll Scroll Dispensers now say the tokens work "even mid-path" (they used to say "before you build your path").

## 1.41.17 (Oct 14, 2026)
- Stronger level II/III basic dice (Jeremy, "ship moderate"), so a Train (combine) at camp pays off and upgraded basics hold their Tray slots against loot: Attack II Hit2 Hit2 Combo2 **Hit1** + 2 blanks; Attack III Hit3 Hit3 Combo3 **Hit2 Hit1** + 1 blank; Maneuver II Dodge Dodge Leap Pivot **Block2 Block2**; Maneuver III Dodge Leap Pivot **Block2 Block2 Boost x2**. Bot study: combining is now worth +7 points (it was worth nothing); overall regular 57% -> 61%, new 35% -> 39%.

## 1.41.16 (Oct 14, 2026)
- Back Pocket revive (Jeremy): any Pocket is a full safety net, but a save spends the whole Pocket. At 0 Health the Pocket dice are rolled one at a time in random order; the first non-blank face saves you at 5 Health; then every Pocket die is gone (if all land blank, the run ends). It arms again when a new die lands in the Pocket. Combining dice no longer quietly costs revives (it was a trap: bots that never combined won 85-89% vs 66-70%). Bot study: regular 82% -> 56%, new players 68% -> 38%, expert depth 7 54% -> 27% (docs/studies/2026-10-14_campfire_backpocket.md); Jeremy wants the win rate nearer other roguelikes.
- A red heart on the Pocket button shows the safety net is armed; the Pocket window explains the rule; combining at Camp warns before it would use your last spare dice. Telemetry: `pocket_revive`. Rulebook updated.

## 1.41.15 (Oct 14, 2026)
- Campfire choice (Jeremy: camp had the least agency; "the upgrading should be the fusing"): every Camp after Base Camp has a "Campfire: choose one" panel, **Rest** (heal; the button shows about how much) **or** **Train** (combine 3 matching dice in the section below, now titled "Train: Upgrade Dice"; still one Attack and one Maneuver per Camp). The chosen one gets a check and a gold ring, the other fades; Organize stays free; Base Camp combining stays free. Leaving without using the fire asks first. Telemetry: `camp_choice`.
- Time-Intensive Shrine now costs your whole next campfire (no Rest or Train), since a skipped rest alone could be dodged by training.
- Tutorial/route text and the rulebook Camp chapter updated.

## 1.41.14 (Oct 14, 2026)
- Night Shift now does what its text says (Jeremy): rank 1 turns Easy rooms into Standard (it also used to turn Standard rooms into Elite); rank 2 turns Easy and Standard rooms into Elite. Shrine chances now follow each room's normal tier, so Night Shift no longer removes shrines at either rank (rank 2 used to remove them all). Texts say "Shrines appear as usual."
- Rulebook: the PDF is the rulebook (regenerated); the outdated Word copy was removed (Jeremy).

## 1.41.13 (Oct 14, 2026)
- Grosteque Grafter (Jeremy): Health 50 -> 40, same as the Heating Elemental. Its shield and heal are unchanged. In the bot study, fights of 8+ turns dropped from 17% to 14% (Dungeoneer 25% -> 14%) and it ends fewer runs (2.8% -> 1.5%). Rulebook PDF regenerated.

## 1.41.12 (Oct 14, 2026)
- Faster taps: Swap / Reroll and class-Skill taps redraw only the tray, path bits and Skill button (`renderTrayFast`), about 3x less work per tap at CPU x4 (73 -> 23 ms). The armed-Skill tap is handled in the tray's own tap handler; tapping a die outside the zone while Skill is armed backs out and taps that die normally. `tools/test_trayfast.js` checks fast vs full redraw.
- Boss chips: damage-per-Minion specials (e.g. Stampede) show the total for the Minions on your Tray, with a small Minion mark; the tooltip keeps the per-Minion number.
- Play data: Start New Run from the title over a saved run records that run as abandoned (`run_abandon` with `from:'title'`).
- Sound: the loot chest burst is now the spec's treasure arpeggio (A D F A, then the Bb-C#-D motif, landing on D major), keeping each tier's timbre and register.
- Tools: `tools/playdata/analyze.py` summarizes tester exports (per-floor damage, path length, think time, ability use, long fights, big hits, downs, loot take rates, and a Dungeoneer wrap-rule check).

## 1.41.11 (Oct 14, 2026)
- Dice finishes (Jeremy): a middle ground between the old and the 1.41.10 slim art -- thicker metal rim, bigger edge diamonds, Gold corner plates and Royal gems, with the corner scrolls kept small so they stay clear of the longest die names (checked on all origin dice, the longest loot names and basic dice, every tier).

## 1.41.10 (Oct 14, 2026)
- Dice finishes (Jeremy): Bronze / Silver / Gold / Royal now unlock at depth 3 / 5 / 7 / 9 cleared (was 0 / 3 / 6 / 10); the depth titles follow. The finish is slimmer and stays on the die's outer rim (thin rim, small corner scrolls, no inner frame line) so it no longer covers die names or face labels.

## 1.41.9 (Oct 14, 2026)
- Loot (tester idea, Jeremy approved): the equip pop-up has a blue **Keep in Pocket** button next to Replace. The new die goes straight to the Back Pocket and the Tray stays as it is (it counts as collected, for Starting Boon copies too). Telemetry: `loot_equip` with `pocket:true`, `replaced:null`.

## 1.41.8 (Oct 14, 2026)
- Fix (tester): the Dungeoneer's edge wrap let any die in the edge zone step straight up or down, so a Dodge (or Leap) could move like a plain step. Across the left/right seam each face now keeps its own move rule: a plain step crosses to the same row, a Dodge crosses diagonally (one row up or down), a Pivot either, a Leap can't use the seam. `tools/test_wrap.js` checks it (12 ok).
- Codex (tester): the Dice tab now lists the four Origin starting dice (with faces and a one-line role) above the loot dice; they don't count toward the found total.

## 1.41.7 (Oct 14, 2026)
- Icons (Jeremy): where the number sits beside the icon (enemy action chips, boss chips, your status chips over the doorway), Hit / Combo / Leech / Block / Heal show as solid shapes without the hole for an in-icon number. Dice faces keep the hole with the number inside.

## 1.41.6 (Oct 14, 2026)
- Enemy action chips (Jeremy): each shows its icon with a readable number beside it instead of a tiny number inside the icon plus a word ("Hit"); names are kept for boss specials only. Damage-per-Minion specials read "3 / [minion]".

## 1.41.5 (Oct 14, 2026)
- Music tempo (Jeremy): Floor 1 starts at 130 bpm, +5 per floor (130 / 135 / 140; was 140 / 145 / 150). The title theme and the end-of-run stings follow Floor 1's tempo (130).

## 1.41.4 (Oct 13, 2026)
- Music: end-of-run stings in the game's own synth, replacing the old fanfare and defeat sound effects. Run won: a fast freylekhs that opens with the Bb-C#-D sob, runs up the scale and lands on D major (Picardy third) with a snare roll and crash (~5.7 s). Run lost: a slow doina sigh down D harmonic minor over a falling bass, ending on a soft D minor chord (~5.9 s). The title theme fades back in after each. Both are on the music preview page.

## 1.41.3 (Oct 13, 2026)
- Play data (from the balance literature review): each run records its lifetime run number and depth; every turn records whether the lethal warning was up at turn start and when Go was pressed; each death records whether it came from a hit or D.O.T. and whether it was warned; relic shrines log the three relics offered and the one taken; Restart Run saves the run as 'abandoned' (a quit point). The export now opens with a summary: where runs end by floor, the first-10-runs win rate, take rates for every offered loot die / relic / shrine option, and deaths split into warned at Go / warning cleared by the path / never warned.

## 1.41.2 (Oct 13, 2026)
- Swarming rank 2 adds 2 depth instead of 3 (Jeremy; the 1.41.0 depth study found it the cheapest way to stack depth: -4.3 win points per depth point vs about -6.5 for the rest).
- Balance bot: shrine study knobs (shrineAll, forceShrine) and a shrine visit log.

## 1.41.1 (Oct 13, 2026)
- Loot dice (Jeremy, from the loot-dice study; each change keeps the die's own identity): Claymore Hit 2 x3, Combo 2, Fumble, blank (a blank became Hit 2); Acid Potion D.O.T. 1s became 2s; Medsack one Heal 2 became Heal 1; Winged Boots blank became Boost x2; Genetic Drifter blank became a second Leech 1; Domesticated Displacer blank became Combo 2. All six now sit at or near their tier's median value (docs/studies/2026-10-13_loot_dice.md).

## 1.41.0 (Oct 13, 2026)
- Maneuver dice scale with upgrades (Jeremy): Maneuver Die II = Dodge, Dodge, Leap, Leap, Pivot, Block 2 (the blank became Block 2); Maneuver Die III = Dodge, Dodge, Leap, Pivot, Block 1, Block 2. Regular bot with all starting Maneuver dice at that level: II 92% (Attack II 89%, old II 86%), III 95% (Attack III 95%, old III 91%).

## 1.40.4 (Oct 13, 2026)
- Music tempo per floor is now 140 / 145 / 150 bpm (was 140 / 150 / 160; Jeremy: it ended too fast). The key still rises each floor.

## 1.40.3 (Oct 13, 2026)
- Music: a 2-beat transition fill into the action music (a swelling snare roll and a bass walk-up, then a kick and a cymbal crash on the downbeat); the downtime part steps aside for it. If the next bar is closer than 2 beats, the switch waits one more bar.
- Title/end theme is now the long version (Jeremy): 8-bar blocks of downtime bass x2, downtime full x2 (ending in the fill), action without drums, action + countermelody without drums, action full x2, action bass x2, looping (80 bars).

## 1.40.2 (Oct 13, 2026)
- Equip picker: the Suggested die now appears only if you haven't tapped a die after 6 seconds (Jeremy), then fades in pre-compared. Tapping any die first cancels it.

## 1.40.1 (Oct 13, 2026)
- Equip picker (Jeremy picked mockup A): your weakest die by face value gets a "Suggested" ribbon and opens already compared; Replace still needs a tap.
- Balance bot: `manRider` test knob for level-scaled Maneuver faces (Riposte / Pounce).

## 1.40.0 (Oct 13, 2026)
- Floor 3 is harder than Floor 2 (Jeremy): attack +2 on every Floor 3 Easy, Standard and Deadly card, +1 on the Elites (doubled on heavy turns), +1 on all three Big Bosses' base attacks. Regular-player bot at Depth 0: HP lost per Floor 3 fight 7.2 -> 10.1 (Floor 2: 6.6), runs ending on Floor 3 6% -> 17% (Floor 2: 19%), overall win 77% -> 65%.
- Extruzeon, Co-consul of Waste: new "Layer by Layer" base attack starts at 2 and grows by 1 every turn (by 2 in Meltdown; the layers carry into phase 2), shown in its warning chip with a small arrow. Fast, bursty fights beat it cheaply; long ones get expensive. Now as dangerous as the Toadtaur Wizard (bot: ends 4.0% of runs that meet it vs 4.9%, 18 HP per fight).
- Swarming is capped at 2 ranks (Jeremy).
- Codex: one tabbed book in Settings and on the title screen -- Bestiary (new: every monster, trap and boss you've met, with art, tier, HP, moves, flavor and how often you beat it / it beat you; unmet ones show as silhouettes), Dice, Relics and the Action Key. Records: Run History and Achievements together. The settings menu is three buttons shorter.
- Lethal warning: your HP bar gets a red outline and a "Lethal next turn" tag when the enemy's coming turn plus your D.O.T. would finish you (counts the path you're building: its Block, Heal, Freeze, Nullify, or a kill).
- Class Skill teaching: the first fight with each class explains its Skill once; for Armsmaster and Guard the Skill button pulses until used each turn for that class's first three runs.
- Volume sliders for sound effects and music (0 = off).
- Run card on the win and loss screens: who, how the run ended, four headline numbers, the final tray and relics; "Save Card" shares or downloads it as an image.
- Performance: every idle loop now runs on the compositor (button pulse as an expanding ring, the quest note's candle flicker as a light layer, the art glint only while it shows, the idle sway as one transform). Idle board at CPU x4: ~1.1 s of browser work per 3 s -> ~0.15 s. During a turn's playback the remaining ambient loops rest (paint -34%, compositing -58%).

## 1.39.7 (Oct 13, 2026)
- Splash screen (Jeremy): a "Tap to begin" screen before the title, with "© 2026 Jeremy and Katlynn Friedman. All rights reserved." at the bottom. The tap unlocks the browser's audio, so the title theme plays as soon as the title appears.
- Shrine music: A freygish at 96 bpm -- a soft held drone under a glassy, shimmering melody that sighs through the Bb-C# "sob" and comes home to A (follows the floor's key).
- Title / end theme: a 32-bar version of the whole Floor 1 story (lonely bass, sad melody, the action with drums, the action with the countermelody), looping on the title and setup screens and on the win and loss screens. It starts on your first tap (browsers keep audio locked until then).
- All the game's music on one page: docs/music/game_music.html (built from the game's own music code by tools/music/build_game_preview.py).
- Victory chime (Jeremy; replaces the old fight-won ding): a quick accordion run up the A-Bb-C#-D motif to a trilled D over the triangle bass, landing on the next bar line of the music (in time and in key). Elite/Deadly wins play it an octave higher with woodblocks; bosses get a longer run with a drum roll. With the music off it plays right away.
- Loot chest burst: a chord that hints the tier -- Alloy a metal clink and A major, Gilded brighter with a bell on top, Magic a glassy shimmer through the Bb-C# "sob".
- Camp lullaby: 16 bars in 3/4 at 84 bpm (D harmonic minor) -- soft triangle bass, music-box melody, quiet accordion answers, ending on the Bb-C#-D motif. Crossfades in at camp and back out when you leave.
- Floors 2 and 3 (Jeremy: same tune, transposed): Floor 2 in E minor at 150 bpm with a plucked countermelody in the bass-only rounds and the action bass doubled an octave down; Floor 3 in F minor at 160 bpm with a buzzier pulse bass, soft woodblocks in downtime and the action drums all the time. Sound effects move into each floor's key too.

## 1.39.6 (Oct 13, 2026)
- Loot chest opening is smoother (Jeremy: it lagged): a smaller single sunray instead of two screen-sized wheels, no page shake, the cards' pulsing glow is a cheap fade, 6 comet streaks per card instead of 8. Phone-speed test: 95% of frames now at 60 fps (was 30).
- No scrollbar flash when you pick a loot die (Jeremy).
- Camp: duplicate dice now look like a pile -- copies of the die (in its own color and outline) peek out behind the top one, up to three layers for bigger stacks; stacked dice in the Back Pocket stay the same size as single ones (Jeremy).
- After a fight, the downtime music restarts its cycle: bass alone for the rest of that block and two more rounds, then the melody rounds (Jeremy).
- Camp rest: your hero gives a little shake as the healing fills in (Jeremy).
- Grafted Grifter faces the other way in fights (Jeremy: horizontal flip).
- Action music (Jeremy): Boss, Elite and Deadly fights switch to the action version on the next bar line -- the driving Palace-pump bass with the frantic melody on toy accordion the whole time; boss phase 2 brings in the toy drums. Winning the fight (or any other screen) drops back to the downtime version on the next bar. Both versions share one clock, so the beat never skips.

## 1.39.5 (Oct 13, 2026)
- Music (first try, Jeremy): the game's own synth plays the Floor 1 downtime sketch during a run -- an NES-style triangle bass with a toy-accordion melody, in 8-bar blocks: two rounds of bass alone, then two rounds of bass + melody, repeating (Jeremy). The melody sits lower in the mix, and no two melody notes overlap (the opening grace note now plays just before its note). No audio files (a few KB of notes). New Music switch in Settings, separate from Sound effects; it fades in at the start of a run and out on the end screens, and pauses in the background.
- Equal and Opposite (Jeremy): whenever your Block absorbs an enemy hit, the enemy takes the amount Blocked (was 2 damage, and only on a fully Blocked hit). Depth 7: about +6 win points (was about 0).
- Two new one-point depth levers (Jeremy): Union Dues (receiving a shrine's boon costs 2 HP) and Rounding Error (your Heal faces heal 1 less, never below 1). Each costs about 2-4 win points for a skilled player.
- Sound effects are in the music's key (Jeremy): every pitched sound sits in D harmonic minor, and the rising ladders (path steps, hits, heals, Block, D.O.T., Freeze...) climb the A freygish scale (A Bb C# D E F G) instead of a major pentatonic one. Happy sounds use A major (the bright chord inside the key); the victory fanfare ends on D major.
- The small Dodge icon (loot compare rows) has bold arrowheads, so it no longer reads as a plain X (Jeremy).
- Swap and Reroll (Jeremy): once used, the die becomes a Pivot for the rest of the turn instead of a blank that ends your path.
- Guard's zone is a 3-square L on the middle right (was a 2x2 block).
- Depth numbers start at 0 (Jeremy): the base dungeon is Depth 0, so the badges sit at 0, 3, 6 and 10. Your saved progress is unchanged; only the numbers shown are one lower.

## 1.39.4 (Oct 12, 2026)
- Fix: Go works right after building a path. Since 1.39.2 the Go button only responded after something forced a full redraw (like using the class ability), so the ability felt mandatory (Jeremy). `tools/test_pathrender.js` now clicks Go after path taps.
- Swarming rank 3 adds 6 depth (was 4).
- Stronger Infill: start every fight with 1 Block (Jeremy; was 2 in 1.39.3, 5 before).
- Zeal's extra damage now shows in the enemy's next-turn warning, so the numbers on the chips match the hit you take.

## 1.39.3 (Oct 12, 2026)
- Depth modifiers reshaped so each point of depth is worth about the same (depth study, two rounds): Swarming ranks add 1, 3 and 4 depth; Zeal rank 1 (cost 3) is +1 damage on every hit, rank 2 (+1) adds +1 more on heavy turns and boss specials; Dread also gives Elite and Deadly foes +20% HP per rank; Burden of Choice (one rank) removes the Overkill option and one option from every loot reward; Rationing Rations is half rest, then no rest (cost 1, then 2); Clumsy is 4 max HP per rank (rank 3 costs 2); Night Shift rank 1 costs 1.
- Classes (Jeremy, after the class × origin study showed class carries the wins): Guard converts to Block 1 (was Block 2); Dungeoneer's path wraps on every row (was the two middle rows). Arcanist's zone is both diagonals, and any step into or out of it may go diagonally (was: diagonal moves only between squares of the rising diagonal); bot win rate at depth 7 went from 29% to 53%.
- Prevented damage is visible (Jeremy): when Block absorbs an enemy hit, a blue "N blocked" floater rises from your HP bar, and the run summary counts Damage blocked.
- Sound: rolling the tray now lands each die in its own material (wood for the starting dice, a metal tick for Alloy, a bright ring for Gilded, a glass chime for Magic); a single Reroll has its own short tumble instead of the whole-tray rattle.
- Origin relics brought down to tier B (Jeremy): Stronger Infill starts fights with 2 Block (was 5); Coffee Break's H.O.T. faces add +1 H.O.T. (the Heal +2 is gone); Faerie Fire adds at most +2 damage per path. Measured at depth 7: +21, +13 and +12 win points (were +37, +46, +29); Mycorrhizal Bond +13 unchanged.
- Relics re-tiered from the depth-7 relic study: tier S (unlocks after clearing depth 2) is Scavenger's Acumen, Evasion Tank and Minus-One Mantra; tier A (after your first victory) is Hard Hat Act, Perfect Fifth and Prime Edge. Mandated Lunch Break and Combonatorics are no longer gated.
- Depth menu shows the depth each modifier's next rank adds (and the total once maxed).
- Music groundwork (no music in the game yet): spec, six MIDI sketches and a preview page in docs/music.

## 1.39.2 (released Oct 12, 2026; bug hunt clean, 24 setups)
- Much faster path taps: about 2.5x (median ~119 ms -> ~47 ms per tap, slowest 10% ~175 -> ~63 ms, at phone-like speed). A path tap now redraws only what it changes (dice, path coins, damage counter, Go, chest lock, the enemy bar's damage preview) instead of the whole screen; the stone arch is a cached image; the room floor no longer forces a second layout. `tools/test_pathrender.js` checks the fast update matches a full redraw.
- Relic gem families evened out (Jeremy): Equal and Opposite is now offense; Perfect Fifth and Combonatorics are path; Percolation Theory, Mandated Lunch Break and Bisection Method are loot/tempo. Families: 6 offense, 6 defense, 5 path, 6 loot/tempo. Effects unchanged.
- Shrine "Hold to receive the boon" and Continue buttons float in the tray's header row instead of taking their own row, so the dice no longer get pushed down (Jeremy).
- Relic gating (Jeremy): the strongest shrine relics are quietly held back. Tier A (Evasion Tank, Perfect Fifth, Mandated Lunch Break, Prime Edge, Combonatorics) joins shrine offers after your first victory; tier S (Scavenger's Acumen, Minus-One Mantra, Hard Hat Act) after you clear depth 2. Locked relics stay "???" in the Codex.

## 1.39.1 (released Oct 12, 2026; bug hunt clean, 24 setups)
- Swap and Reroll work mid-path (Jeremy): tap the face any time; neither can touch a die already in the path. Swap/Reroll tokens too.
- Reroll always lands on a non-blank face (a different one whenever the die has one).
- Jeremy's repaints (batches A-D, 27 pictures) re-imported from his canvases at twice the resolution, so they stay sharp on phone screens (the first import had scaled them down to the old picture size).
- Monster sizes set from line thickness: each picture's outline now renders at about the same thickness, so heavy-lined art shrinks (and is stretched less, so it is sharper) and thin-lined art grows a little. 37 sizes changed; the Filament Bunny keeps its new size.

## 1.39.0 (released Oct 12, 2026; bug hunt clean, 24 setups)
- Seven new monsters from Jeremy's Mechanics Document, with his flavor text and the original art already in the game: Untamed Unicrows (Floor 1 standard), Prickly Porcupanther (Floor 1 Deadly, only with the Dread modifier), Rabbid Rabbats and Roudy Rinotter (Floor 2 easy), Whence Wolf (Floor 2 Deadly), Eelagator Escapee (Floor 3 Deadly), Toadtaur Warrior (Floor 3 elite). Each was tuned to sit inside its tier.
- Third Big Boss: Toadtaur Wizard, Assistant to the Co-consul (78 health; Hex Factor, Square Root, Exponential Croak; phase 2 Leap Year, where the Toadtaur Warrior joins with Lily Pad Lemma). Floor 3 Big Bosses now cost 11.8-13.3 HP per fight for the bot.
- Four new Magic dice (names by Jeremy): Axiom of Choice (Reroll), Domesticated Displacer (Swap), 273.15 Kelvin Box (Freeze), Exile Elixir (Swap, Block, Freeze, Heal).
- Dread now also gives Floor 1 its own Deadly card.
- Jeremy's game text pass: tutorial pages, Dodge/Leap/Pivot/Block/Nullify/Swap/Reroll descriptions, enemy Minion, statuses, route tooltips; room banners now read "You scramble into a mysterious / welcoming / hostile room...".
- Relics are now cut gems (drawn in code, no art files): the cut and color show the family (red triangle offense, blue emerald-cut defense, green hexagon path, gold round loot/tempo, purple kite origin) and an etched glyph shows the relic. In a fight they stand in a column beside the hero (a second strip past 7 relics), so the buffs row is free and the hero sits lower.
- More relic renames (Jeremy picked from Claude's ideas): Minus-One Mantra, Percolation Theory, Perfect Fifth, Exponential Decay, Bloodthirst, Strength in Mooks, Bisection Method, Inductive Step, Mycorrhizal Bond, Coffee Break, Faerie Fire.
- Filement Bunny drawn larger so its filament detail shows.
- Action Key reworked: tap any action to read its description (the old hover tooltips never showed on a phone), uses the same text as the die long-press, and now includes Swap and Reroll.
- Every relic renamed by Jeremy (new badges too): Prime Edge, Mandated Lunch Break, Minus-One Mantle, Need Before Greed, Campfire Percolator, Hard Hat Act, Klein Bottle, Pentatonic Chime, Exponential Decanter, Thirsty Blade, Union Health Plan, Nature's Thorns, Power Word: Safe, Scavenger's Acumen, Equal and Opposite, Mook Shield, Evasion Tank, Terminal Velocity, FTLeporter ("Your Pivots can teleport: the next step may go to any die."), Giant Killer, Bisection Bell, n+1 Button, Combonatorics; origin relics Stronger Infill (Dwarf), Mycorrhizal Satchel (Gnome), Fine Coffee (Halfling), Faerie Fire Dust (Pixie).
- Jeremy's renames: The Strike-Breaker is now The Strike/Break-er; depth modifiers renamed: Tougher Scuffs (Tougher Foes), Rationing Rations (Hard Rations), Clumsy (Frail), Swarming (Swarm), Burden of Choice (Slim Pickings), Zeal (Fury), Night Shift (Gauntlet), Dread unchanged; the first-time action card reads "New Action".
- Jeremy's boss move names: Golem Lemma, Pre-heat, Melting Point, Grafted Plate, Pruning, Grazing, Slammerhand, Extrue-damage, Atomic Pull, Excessive Extrusion, R.O.T., Spore-Up, Be Fruitful and Multiply!, Toxic Trample, Lily Padding, Chimeronslaught, Lily Pod. The third Big Boss is Toadtaur Wizard, Assistant to the Co-consul. New flavor for Myceleus and the Wizard.
- Long boss move names shift the warning chips left instead of running off the screen.
- Floor 3 is no longer a breather: +1 attack for every Floor 3 standard and elite card, +2 for Morel Dilemma, Chimeric Sludge, Extractnid Matriarch, The Punished and Sacred(?) Geometry. Myceleus 106 health; Chimeronslaught 9.
- Gnomish Mushroom Cap: both D.O.T. 1 faces are now D.O.T. 2 (Gnome bot win rate 46% → 55%).
- Geometry quests are mirror rules: at Profane Geometry, every H.O.T. you gain also lands as D.O.T. on it; at Sacred(?) Geometry, every D.O.T. it takes also gives you H.O.T. (capped at 10).
- Sound palette: each action has its own instrument (sword hit, wooden Block knock, Heal/H.O.T. bell, D.O.T. pluck, glassy Freeze, Nullify swell, Boost whistle, airy Maneuver whoosh, Swap flip) and every path step climbs the scale. The enemy turn has sound now: a drum as it acts, a clank for Shield or a fully Blocked hit, a bell for its heals, squeaks for Minions, and a rising rumble when a wind-up or heavy turn is telegraphed. Your H.O.T. ticks and camp rests chime.
- Gnomeowners Association replaces Parasite Seer on Floor 3 (same stats), with Jeremy's new art.
- Jeremy's retouched Batch A art: Anti-Euclidian Space, Displacer Lair, Grafted Grifter, Grosteque Grafter, Unventilated Workshop, a gnome portrait, and new art for Rogue Golemancer and The Necrorancher (their pictures were swapped).
- Jeremy's shrine names: Scroll Dispenser: CRELA / GIB / TSOP / AWSP / DOER, Surgery Community Theatre, Healthy Hearth, Ark of the Flood, Loot-Diagonalizer, Blood-Drive Treats, Blood of Spanneroth, Ferrous Maiden, Thom's Guide, Time-Intensive Shrine, Cryotherapist, Ruinous Rune Room, Indoctrination Inoculation, Charged Fae-Lines, Madpie Nest, Faustian Spreadsheet, Correctly-Designed Fountain.
- Quest fixes: 13 quests that could never complete now work ("20+ damage", "8 damage/turn", "survive turn 4", combos/H.O.T./D.O.T. counts, Freeze rewards); "Bank 5 Block" checks Block actually banked; "2 nullify" needs 2.

## 1.38.1
- Pixie Powder: Combo 1 → Combo 2 and D.O.T. 1 → D.O.T. 2 (bot win rate 47% → 54%).
- Jeremy's retouched Batch B loot art: Grappling Set, Legendary Sheath, N-th Dimensional Printer, Pixie Powder, Warp Crossbow.

## 1.38.0
- New actions, Swap and Reroll: tap a Swap or Reroll face before you build your path, then tap a die. Swap trades the two dice's places; Reroll rerolls the chosen die to a different face. The Swap/Reroll die is used up for the turn (it acts as a blank). Clear undoes Swaps; Rerolls are final. Minion-covered dice can't be targeted, and mid-path the faces are plain steps.
- Pixie Powder: Dodge becomes Swap.
- Dice with new faces: Portable RNGenerator, Mining Mines and Tarot Deck (a blank becomes Reroll), Eye-Frame (a Dodge becomes Reroll), Cool Whip (a Combo 1 becomes Swap), Genetic Drifter (a Pivot becomes Swap).
- Swap and Reroll tokens (Item menu): a Swap token swaps any two dice, and a Reroll token rerolls one. New shrines Scroll Dispenser: SWAP (Floor 1, 2 Swap tokens) and Scroll Dispenser: REDO (Floor 2, 2 Reroll tokens), with stand-in art.
- New-action tutorial cards for both; test bots and the balance bot use them.

## 1.37.1
- The Strike-Breaker (Floor 2 Deadly) hits for 4 (8 on heavy turns), down from 6 (12): it ended a third of the runs that met it.

## 1.37.0
- Bosses evened out per floor (HP lost per fight now within about 15% on every floor): Rogue Golemancer's Golem Slam 7 and Brace 4; Heating Elemental's Flashover and Grosteque Grafter's Stitch-Rip 5; Bellicose Biomancer's Overgrowth Slam 8; Ceramic Golem's Shatterpour 7; Extruzeon base attack 3 (4 in Meltdown) and Waste Crush 8 (9 in Meltdown).
- The Necrorancher: 48 health (was 35); new move Dead Reckoning (2 D.O.T.); Cull 7; Stampede now brings its herd with the warning.
- Myceleus: 96 health (was 75), base attack 5; new move Fractal Rind (4 Shield) replaces Sporulate; Mycelial Burst now brings its spores with the warning.
- Herald minions: a boss's minion wind-up (Stampede, Mycelial Burst) places its Minions on the same roll that shows the warning, so you get exactly one turn to clear them, Leap them or brace for the hit.

## 1.36.0
- Shrine ritual: shrines get their own entrance ("A shrine hums in the dark…", soft chime, warming torches, rising motes); press and hold the shrine or its button to receive the boon (rising notes, the shrine lifts and bursts); rewards land where they live (relics fly into the relic strip, health stretches the bar with a big number, upgraded dice flip on the tray, tokens drop on the Item button). Simple results show in the arch instead of a popup; relic and boon choices fan in.
- 30 shrines (was 14), 10 per floor, about half giving relics: themed relic shrines (offense, defense, path and movement, loot and tempo) and bargain shrines (Blood Bargain: 3 max health; Hungry Idol: skip your next camp rest; Devil's Ledger: 5 max health for a choice of four), plus Wishing Well and Reliquary Font. New shrines use stand-in art for now.
- 12 new relics: Barbed Buckler, Overflow Chalice, Bloodletter's Fang, Spite Thorns, Grave Tally, Dodger's Cloak, Leaper's Spurs, Pivot Compass, Frost Charm, Warding Bell, Shrine Bell, Combo Gauntlet.
- Shrines get more common deeper in a run (40% / 45% / 50% per eligible room on Floors 1-3) and with depth (+3% per level, max 70%).
- Crash sim and bug hunt now activate shrines instead of stalling on them.

## 1.35.2
- First-time icon cards now say "New action" instead of "New symbol".

## 1.35.1
- "New symbol" cards show the whole icon (the icon's clipping box stayed at text size, so only a corner of e.g. Leap showed).

## 1.35.0
- Bosses reworked: base attack every turn plus a named special from each boss's own move list, shown a turn ahead; big telegraphed wind-ups (e.g. Waste Crush 12, Stampede 2 per Minion). Freeze cancels the special, not the base attack. Big Bosses enter Phase 2 at half HP (Extruzeon: Meltdown, Myceleus: Fruiting Body).
- Encounter tiers on every floor (easy / standard / elite / deadly). Rooms follow easy -> standard -> elite, Camp, standard -> elite, Boss. Deadly cards (The Strike-Breaker, Self-Replicating Forge) rarely take an elite room on Floors 2-3. Shrines only appear in easy/standard rooms (40% each, max one per segment).
- Elite enemies telegraph a heavy turn every 3rd turn, deadly every 2nd (double attack, or double their biggest effect); Freeze cancels it.
- Morel Dilemma and Unventilated Workshop now attack (2) with H.O.T. 1; Self-Replicating Forge spawns 4 Minions (was 6).
- New depth modifiers: Dread (more deadly rooms) and Gauntlet (rooms shift up a tier).
- Face-off shows the boss's next special, heavy turns in red, and Elite/Deadly tags.

## 1.34.0 / 1.33.x (uncommitted before this file; see commit)
- Minions: queued after the roll; leap/dodge/pivot onto covered spaces; reveal only during resolution; blank landing ends path; eyes + twitch; greyed like unreachable dice.
- Camp: Organize dice area folds to two rows when it would scroll; relics below health bar; title screen shows only earned badges and the version number.
- Class zones twitch when a Skill is armed; magic die purple pulse; upgrade button keeps button thickness.
- Web build: art extracted to cached /art files (offline verified); richer turn telemetry (tray, path, block).

## History (from commits)
- 1.32.77: block pull-to-refresh/overscroll bounce
- 1.32.76: loot dice join Compendium when taken; 3 copies unlock as Starting Boon; end-of-run announcement
- 1.32.74: telemetry: active-time clock, shrine/minion/damage-taken events, 1-based turns
- 1.32.73: one minion cleared per damage dealt
- 1.32.72: minion debuff under the player, live count, restore dice reliably
- 1.32.71: minions cleared between fights
- 1.32.70: shrines keep the dice box visible
- 1.32.69: torch light keeps breathing during the dice path (no dim at end)
- 1.32.68: tracker marker never hops in from the right
- 1.32.67: rounded boss bar ends, shorter DOT/HOT tooltips
- 1.32.64: boss arc same thickness and gradient as normal bars
- 1.32.63: unified wall/floor lighting
- 1.32.62: deterministic room layering under shake/kill
- 1.32.61: hit punch only moves fighters, room stays steady
- 1.32.61: keep room floor horizon in sync after layout shifts
- 1.32.60: quest paper outline
- 1.32.59: mid-size hero marker
- 1.32.58: Batch D floor 1 trap art
- 1.32.57: moss Pocket button, armed Skill lights class zone, bigger hero marker
- 1.32.56: Batch C floor 1 monster art; arched-door room tracker with ? rooms
- Steady lock when ready; action badges dark ink + bone rim (1.32.54)
- Enemy action badges: stone slab (1.32.52)
- Skill button takes class color (1.32.51)
- Horizon clears the longest quest note; floor widens exactly at pillar bottoms (1.32.50)
- Floor hard-cut at app width (1.32.49)
- Stone-floor room, brick back wall, ground shadows, solid class zone outlines, solid disabled Go (1.32.48)
- Room tracker floats without panel (1.32.47)
- Torch-lit quest note; infrequent idle moves (1.32.46)
- Quest note: aged parchment, no ruled lines (1.32.45)
- Warmer hallway floor, slate Round badge (1.32.44)
- Brown palette: 7-step tokenized ramp (1.32.43)
- Camp heal fills gradually; flames lose dark outline (1.32.42)
- Pause decorative loops while a path resolves (1.32.40)
- Slow path resolution beats (1.32.39)
- Idle v2: still bodies, glint pulse, player ready lean (1.32.38)
- Slow idle twitch cycle (1.32.37)
- Micro twitches (1.32.36)
- Distinct player/enemy idle twitches (1.32.35)
- Idle motion: twitches instead of breathing (1.32.34)
- Passive atmosphere: torch glow, dust motes, chest interior glow (1.32.33)
- Trim doubled effects: no tally shake/burst on killing blow, shake on boss rooms only
- Juice pass 3: quest stamp, D.O.T./H.O.T. tick floaters, door kick, kill hit-stop, camp dice fly-in, fire flare
- Add bugsearch.js (invariants, DOM/layout checks, save/resume fuzz)
- Don't persist animation clocks in saves; clamp HP roll progress
- Health bar segments meet in flat edges
- Crisp star-shaped combo rings with gap; remove first-Block bonus
- Rulebook update to build 1.32.26 (star combo outline, HOT cap, Nullify, Block, chest, skin tones)
- Star-shaped combo outline; balance: HOT cap 6, Nullify clears all, first Block +1
- Keep screen within 769px target after chest: shrink doorway min-height
- Chest lock animations, trimmed chest height
- Dice tray: oak-and-iron chest
- Dice tray styled as a runed vault chest
- Finish importing sealed outline art
- Outline pass: seal thin tinted hairlines inside the ink band
- Outline pass: repaint old colored rims black, clear specks
- Room, boss and floor callouts as ribbon banners
- Rounder, wonkier torch sconces
- Wall sconces under the torch flames
- Dark hallway lighting: torch foci, warmer brighter glow, near-black edges
- Arch: outlined bricks with subtle shade variation
- Shared outline pass (25 assets + one ink colour in the UI), bosses shrunk into the arc pocket
- Quest notice: two nails, narrower, balanced wrapping
- Quest box as pinned paper notice behind fighters
- Quests float above the vs in a labeled plate
- Normal enemies: bar/portrait lowered (kill-hint floats); boss portraits raised
- Boss arc spacing matches player bar; name shown as 'Name, Origin Class'
- Boss health bar as a U-shaped arc with inline BOSS tag
- Revert boss health bar plate (back to normal line thickness)
- Lift big normal monsters off the health bar; dark plate behind boss health bars
- Monster size: non-boss big ones sit above the health bar, bosses bigger, small ones smaller
- Monster size: grow upward until the arch, then downward so feet show below the health bar
- v1.32.19: per-monster size in the face-off (small ones shrink, big ones loom behind their health bar)
- v1.32.18: import edited Dwarf portrait 5
- v1.32.17: animation refinements (damage-scaled lunges, enemy wind-up timing, death, chest build-up, combo ripple, number drift, tray settle)
- v1.32.16: remove loot chest pips
- v1.32.15: shield amount shown in health bar text (14+4/20)
- v1.32.14: heal fill sweep, shield feedback, enemy wind-up, mascot hop, rolling HP numbers
- v1.32.13: idle breathing, attack lunges, health bar damage ghost
- v1.32.12: keep enemy portrait visible until the path finishes dealing damage
- v1.32.11: shield badge text only
- v1.32.10: show Shield/Block as a blue segment + badge on health bars
- v1.32.9: face-off arch frame matches tray panel width
- v1.32.8: contrast pass (edges, disabled upgrade rows)
- v1.32.7: flat dark brown page background
- v1.32.6: remove leftover body radial gradient; flat background
- v1.32.5: flat aubergine page background (no gradient) so it separates from the brown UI panels
- v1.32.4: random skin tone per run (Original/Green/Blue/Purple/Gray) for Dwarf, Gnome, Halfling portraits
- v1.32.3: import edited Dwarf portrait 1; outlined campfire logs
- Art: import edited Dwarf portrait 0
- v1.32.2: enemy Shield absorbs player damage; all statuses incl. Block reset each room; new video-game rulebook (docx/pdf) replaces old manual
- Manual: add Digital Edition progression and run-records section
- v1.32.1: re-encode all embedded art as clean 32-bit RGBA PNGs
- v1.32.0: run highlights, origin relic reveal, chest anticipation pips, near-miss callouts
- v1.31.12: upgrade-die preview popup uses loot-option style (die tile + face tiles)
- v1.31.11: banners use UI font; Maneuver shortened to Mvr in camp organize and Back Pocket
- v1.31.10: coin row reserves its height, tray no longer shifts when first coin appears
- v1.31.9: enemy statuses under name, 'Every turn'/'Cycles through' label, HP numbers inside full-width bars
- v1.31.8: ribbons keep slanted parallelogram shape with chunky outline
- v1.31.7: ribbons restyled to match art (flat colour, chunky outline, button drop edge)
- v1.31.6: title-case camp rest button
- v1.31.5: Rest button reads 'Stay a while & rest'
- v1.31.4: remove run-total dmg bubble; big outlined damage/heal numbers by portraits; use extra height on setup/camp/title
- v1.31.2: fit real-device viewport (411x785): screen height follows dvh up to 769, card width 395, title panel full width, doorway scene scales into extra height
- v1.31.1: manifest link sends credentials (works behind site password)
- v1.31.0: installable web app build (manifest, icons, offline cache) in dist/web
- v1.30.13: Parasite Seer uses gnome art; crow kept as unused
- v1.30.12: mirror Necrorancher, Biomancer, Ceramic Golem, Chimeric Sludge
- v1.30.11: Adhesive Pest Traps mirrored
- v1.30.10: Con-Trap/Pest Traps art swapped; Alchemists Stone cube only
- v1.30.9: mirror six more encounters
- v1.30.8: Golemancer un-mirrored; Leper Con-Trap shows placeholder (wrong art)
- v1.30.7: Unbound Automa art un-mirrored
- v1.30.6: restore mirrored encounter art; NO_FLIP exceptions list (Viscous Orb)
- v1.30.5: shrines shown in the doorway with their art
- v1.30.4: tap the selected die again to cancel organizing
- v1.30.3: no-op identical-die organize swap keeps selection; drop redundant damage ribbons
- v1.30.2: Go on top, un-mirrored encounter art, ribbon motion along own axis with in/out easing
- v1.30.1: remove ribbon speed streaks
- v1.30.0: diagonal ribbons replace toasts (combat slash + separate gold notice ribbon)
- v1.29.18: flavor text tooltip-only
- v1.29.17: center room callout horizontally
- v1.29.16: new-room callout centered in its own slot
- v1.29.15: shrine Reveal the boon fallback (stuck screen), tooltips dismiss on tap/close
- v1.29.14: remove frame lines around loot chest
- v1.29.13: class-coloured zone cells and armed ability button
- v1.29.12: reserved buff row, screen height 720 with larger doorway and fighters
- v1.29.11: reserved kill-hint slot, uniform 222px arch, screen height 660
- v1.29.10: arch frame sizing fix (animation scale), remove floor line, center quests, even top panel
- v1.29.9: fix squished camp portrait
- v1.29.8: hero portrait beside camp fire
- v1.29.7: larger Enter the Dungeon button
- v1.29.6: center rail button labels
- v1.29.5: centered loot prompts, centered basic die icons, buffs under hero name, quests under enemy
- v1.29.4: defeated monster stays gone, text-only Go/Skip/ability buttons, statuses+relics overlay the doorway (no height growth)
- v1.29.3: camp cog tucked beside heading
- v1.29.2: suppress OS long-press menu, delegated touch tooltips for all titled elements, monster-only death dissolve in face-off
- v1.29.1: face-off hit/heal flash on silhouette, floating numbers above heads
- v1.29.0: doorway face-off layout, floor-by-floor overgrown arch, health moves into the scene
- v1.28.6: round badge height matches coins
- v1.28.5: remove gap between Health label and bar
- Fix GAME_VERSION string to 1.28.4
- v1.28.4: unsquish loot tile name text
- v1.28.3: item art on the loot picker's big die face
- v1.28.2: loot picker as wide rows with bigger die and faces
- v1.28.1: enemy portrait full height, flavor beside it
- v1.28.0: contrast pass, unique button colors, Pocket/Item into rail, Key moved to Settings
- v1.27.2: all screens normalized to one min height (640px)
- v1.27.1: darker browns, setup label padding, portrait line removed, ability pulse no scale, damage bubble numeral, smoother path trail
- v1.27.0: tester note in export, Send Play Data on end screens, title hint
- v1.26.2: shorter Go, portrait restored to original overlapping size
- v1.26.1: character portrait back in the side rail
- v1.26.0: side-rail tray buttons with tall Go, shorter screen
- v1.25.1: plain serif UI font; drop-shadow lips so highlights aren't overridden
- v1.25.0: MedievalSharp + Metamorphous typography
- v1.24.0: QA pass (character select layout, class mini tray, darker bg gradient, camp art, tray button row)
- v1.23.10: loot modal hugs two options
- v1.23.9: loot face tiles with clean glyphs (no chip-disc styling)
- v1.23.8: loot faces as mini die tiles
- v1.23.7: simplified loot face dots, centered Victory header
- v1.23.6: center dice icons
- v1.23.5: very dark camp status card
- v1.23.4: highlight selected Origin/Class tabs
- v1.23.3: fix character-select Back button
- v1.23.2: coins without numbers; damage badge back up top
- v1.23.1: path shown as overlapping coin stack beside Round badge
- v1.23.0: toy theme (dark brown), larger dice, round badge moved out of tray, unified outline color
- v1.22.1: style tighten (radius/ease/shadow/font tokens, unified UI numerals)
- v1.22.0: juice pass 3 (kill hints, scramble polish, intensity/vibration prefs, UI ticks, NEW tags, floor card)
- v1.21.0: juice pass 2 -- enemy death beat before chest, relic proc rings/floats, camp fuse flash + chord, run-end tally count-up
- v1.20.0: juice pass 1 -- pentatonic pitch ladder, path tick sounds, tiered damage badge with rolling digits, hit-stop + impact punch, running damage tally, closing tally chord/shake
- Manual: add Relics section (shrine relics, origin relics, Relic Shrines)
- v1.19.0: Relics -- 11 shrine relics, 4 origin signature relics (start with it after a win), Relic Shrines, Relic Codex
- v1.18.2: fix Camp organize/upgrade stale-selection crash; heal corrupted saves; log JS errors to play data
- v1.18.1: export never claims a download succeeded; always offers copyable text
- v1.18.0: anonymous on-device play telemetry + Settings > Export Play Data
- v1.17.5: illustrated tier-colored loot chest
- v1.17.4: bigger twitching chest
- v1.17.3: narrow chest card, centered title, no tap-to-open label
- v1.17.2: compact loot screen so burst effects read; damage badge no longer blocks taps on top-right die
- Restore pointer cursor on loot cards
- Drop the per-card check button; tap a loot card to take it again
- Give the player a chest to tap after a fight before the loot appears
- Take loot with a check button instead of tapping the whole card
- Bring the loot-reveal animation mockup into the real loot screen
- Fix path-trail line drawing over the damage-total badge
- Fix stacked-dice count badge clipping and merge-glyph's open bottom die
- Use origin green for the Origin tab's selected glow
- Add distinct preview highlight for locked Origin tabs
- Fix Origin showcase panel height varying between Origins
- Replace Origin's circular face-icon picker with text tabs, matching Class
- Face-zoom the Origin picker circles; grow the showcase portrait to 150%
- Show when the class Skill button is armed, before a die is picked
- Fix cut-off feet on character-select portraits
- Fix clipped upgrade-row dice icon; add buffer below campfire
- Make Rest and Break Camp & Continue buttons equal width
- Fix: character-select die-face tooltips didn't work on touch devices
- Remove dev-facing art-coverage note; add hover tips to character-select die faces
- Camp layout cleanup + remove Log buttons, move Log into Settings
- Restructure New Room pop-up: name promoted to the big line
- Simplify Camp Rest button label
- Enlarge Origin showcase portrait on Setup screen
- No repeat Loot dice within a single run
- Add a custom die-face favicon to the shipped HTML file
- Fix stacked-die count badges getting cut off; unify the design everywhere
- Fix the Combo ring rendering as an oval instead of a circle
- Reorder Classes (Armsmaster before Guard) and sharpen the Combo ring
- Default-select Dwarf/Guard instead of just previewing them
- Give each Class its own identifying color in the Class picker
- Shrink Back Pocket, fan out stacked dice, and add a live Combo glow
- Redesign Camp Organize Dice as square card-stacks with a pocket UI
- Clarify Camp's dice-swapping interface: merge glyph, grouped lists, connected swap cue (v1.4.0)
- Make D.O.T./H.O.T. a depleting stack, not a flat standing effect (v1.3.0)
- Enlarge the room-entry popup and fix cramped Organize Dice labels
- Center the lock icon on locked Origin portraits in character select
- Strip decorative emoji in favor of inked icons, add Reset Progress to Settings (v1.2.0)
- Redesign Setup screen: WoW-style Origin/Class pickers, art-rich showcases, favorites, named runs (v1.1.0)
- Fix debug-unlock leaving portraits silhouetted and no Starting Boon shown (v1.0.22)
- Debug mode now really unlocks Origins, Achievements & Dice Compendium (v1.0.21)
- Turn the die-swap screen into a bottom-anchored pop-up (v1.0.20)
- Leaping clean over a Minion die now clears it (v1.0.19)
- Setup screen polish: drop lock emoji, silhouette locked Origins, raise callouts (v1.0.18)
- Unify toasts, kill callouts, and room callouts into one overlay spot (v1.0.17)
- Add achievement-gated Origin unlocks and Starting Boon picker (v1.0.16)
- Toast notifications: quick sweep-across banner instead of slow fade bubble
- Let the path-total badge overlap and grow instead of clipping
- Restyle flat list chips as inked game tokens, not app tags
- Fix white halo/bleed on monster and loot art; add art export/import tools
- Replace the Red Cross emblem on healing items with a heart
- Fix hard-to-read face chips on the loot screen
- Shrink the Camp screen's Upgrade Dice section and tighten overall spacing
- Pull the title button column up to overlap the cover art
- Revert title screen to full-height big art, shrink the button column
- Shrink title screen to 80% of viewport height, centered
- Make the title screen fill the whole phone viewport
- Remove top bar from all screens, use floating Settings button everywhere
- Remove the top bar entirely on the main game screen; move Settings into the util-rail
- Bump version to 1.0.2
- Collapse the top bar to just the Settings gear during encounters
- Add a visible semantic version number (v1.0.1)
- Remove emoji from character-select section headers
- Center-justify origin cards on the character-select screen
- Separate origin name from die name on character-select cards
- Write original flavor blurbs for Halfling and Pixie origins
- Move each origin card's labels above the art they name
- Flip mirrored dwarf portrait to match the other origins' orientation
- Fix remaining white halo on character portraits
- Re-randomize character-select portraits on every New Run
- Persist character-select portrait pick across page reloads
- Recolor the white-robed dwarf portrait to teal
- Properly fix halo artifacts across all art (previous fix was incomplete)
- Fix white halo around character portraits at small render sizes
- Increase combat-screen player portrait size by 50%
- Flip player portrait to face the dice tray during combat
- Fix two more monster-art bleed/wrong-crop issues found during art review
- Fix lingering neighbor-bleed on 38 monster-art entries
- Drop "more art is on the way" from Dice Compendium header
- Add origin starting-die art; fix path trail drifting on scroll
- Add hand-drawn loot-die art for all 52 Alloy/Gilded/Magic dice
- Fix portrait bleed/white-fringe and add 16 more monsters/shrines from new sheet
- Replace Dwarf/Gnome portrait pools instead of appending to them
- Fix monster-art mapping for the fungal/mycology row per labeled reference
- Replace all monster/origin art with new hand-drawn style, add Halfling/Pixie portraits
- Shrink and wrap enemy flavor text instead of truncating it
- Animate modal open/close instead of popping in and snapping away
- Fix shrine boon revealing before the room-entry callout is seen
- Replace all placeholder art with a CSS-only "mystery figure", like the campfire
- Main combat screen UI polish: framed portrait, tactile util-rail buttons
- General UI polish pass: icons on section headers, tactile button/card hovers
- UI/UX pass: real Camp screen, consistent modal chrome
- Cover the title's "1-4 Player Adventures" text by shifting buttons, not darkening
- Narrow/shift title buttons to hide cover text; silence camp-entry roll; add shrine room intro
- Add Dice Compendium to title screen; gate Loot die details behind discovery
- Let the title art show through behind the buttons; narrow the buttons
- Add cover art to title screen; give regular encounter kills a sound
- Add shrine-blessing chime and Victory confetti rain
- Add more juice moments: equip, floor transition, big player hits
- Add a proper title/landing screen ahead of character creation
- Add lifetime Achievements and combat screen-shake/particle juice
- Remove procedural dwarf portrait; fix setup/in-game portrait mismatch
- Fix stray fragment artifacts in portraits after outline thickening
- Remove white edge fringe from dwarf/gnome portraits, thicken outline
- Fit character-select screen to mobile viewport, add new dwarf portrait
- Shrink the app's max width to match its actual content
- Give the dice tray a minimum size so it never squishes
- Make the dice-scramble rattle louder
- Match Shrine entrance log text to combat encounters
- Carry one highest-tier die into your next run after a defeat
- Compact origin cards, crash-style damage sound, better dice rattle, swap die labels
- Realistic dice-rattle sound on tray scramble; curved Leap trail segments
- Add a sound for when the player takes damage
- Show tray dice as real die tiles in the swap/replace screen
- Faster per-die path playback; loot options wrap instead of scrolling
- Pitch-escalating hit tone, forcedFace cleanup fix, minion tooltip, status tooltips, swap UI improvements
- Sword-slash hit sound; center the log-event toasts
- Guarantee the very first encounter is never a Shrine or Trap
- Replace the turn-resolution modal with per-die animated playback
- Move the new-room banner onto the dice tray
- Hide the Debug class behind a secret trigger, add an in-run Win button
- Give the room-entry banner a solid background
- Make entering a new room more noticeable
- Code cleanup pass: remove variable-name shadowing of global helpers
- Add whole-tray rattle that plays alongside the per-die flip wave
- Fix portrait dmg/heal-flash overlay sticking fully opaque after animating
- Include the actual magnitude in enemy-action tooltips
- Add a conversion flourish to the class Skill ability
- Give Combo chains a visible ripple across the tiles that fed them
- Add a fade+rise transition between screens (Setup/Camp/Encounter/Victory/...)
- Turn the tray-reroll jitter-shake into an actual dice flip
- Make the encounter and player portraits react to hits/heals
- Fix stale dice tray carrying over into the next encounter
- Add an animated path trail line connecting tapped dice
- Give Boss kills and Overkill their own sound + callout, distinct from a normal kill
- Revert hand-drawn SVG art for 3 encounters + 4 loot dice, keep placeholders
- Fix shading/linework overlap in vector art; rebuild Rogue Golemancer as a dwarf
- Add first batch of vector monster/loot art, driven by the source docs
- Add persisted run history
- Fix remaining die icon/name-tag overlap
- Audit pass: remove dead code, unify overlay dedup, fix shrine-choice styling regression
- Add short first-run tutorial + manual "How to Play" access
- Fix shrine/loot popups stacking into duplicates
- Loot picker: die previews look like real tray dice; move Overkill badge
- Round fractional boss stats to whole numbers
- Collapse post-turn popup to 2 beats; make Skip resolve instantly
- Route bar tooltips, remove first-tip popup, fix die icon/name overlap
- Add a mouseover/long-press tooltip listing active status effects on health bars
- Simplify post-turn popup titles and text
- Bigger die-name text; tray panel no longer reserves empty space below
- Consolidate post-turn popups into one growing log
- Bigger die-name text; align util-rail portrait to tray bottom
- Arc die-name text along the top edge instead of truncating it
- Restore route-bar portrait alongside new util-rail character icon
- Enemy ability tooltips, drop Shrine/Trap chips, relocate character icon, add campfire placeholder
- Rework the Camp screen: drop the embedded log, fix text bunching, match game-screen height
- Fix stale Boost/Block wording in the manual
- Add a face preview to Camp die upgrades
- Add sound/haptics, reduced motion, keyboard shortcuts, magnitude-scaled damage numbers, and clearer regular-encounter action badges
- Add sequential path resolution reveal for multi-die paths
- Add a low-health warning vignette
- Add die-face tooltips, a forced-face highlight, and a Boost-target badge
- Add live damage-preview on the health bar and a Settings/Restart menu
- Add toast notifications, reducing reliance on the Log
- Five quality-of-life fixes: legal-move cue, camp confirm, save preview, segment status, Clear confirm
- Fix Boost being a no-op at its base tier; restore Block boost
- Boost no longer applies to Block
- Encounter card cleanup: quest health as a bar segment, tighter layout
- Shrink the Skill button and the enemy card height
- Move die name label to top, keep the effect at the bottom of the tile
- Fix dice overflowing the tray's bounding box
- Migrate Dungeon Scramble from single-file prototype to Claude Code project
