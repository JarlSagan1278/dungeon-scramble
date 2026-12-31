# Study findings (Oct 11–28, 2026)

What the bot studies, audits and research taught us, kept as reference. The full reports (32 study files,
the literature-review notes, the first-players research notes and the old mockups) were removed from the tree
on Oct 28; they are in git history at commit `44a9829` (`git show 44a9829:docs/studies/<file>`). Decisions that
came out of them are recorded in `decisions/` (index in `PROJECT_CONTEXT.md`); changes that shipped are in `CHANGELOG.md`.

All win rates are **bot** results, not human ones. Human experts will sit below the expert bot; the first real
numbers come from the play-data sheet.

## How the studies are run

- **Harness:** `tools/balance/harness.js` (plain DFS best-path bot) and `tools/balance/study_maneuver.js`
  (the player-like bot with switches; newer studies patch it). Results go to git-ignored `out_*.json`.
- **Bot profiles** (calibrated Oct 13, before any player data; re-tune once the sheet has real runs):
  - *Expert*: skill 1500, uses tokens, class Skill every turn, deliberate shrine/relic picks, Overkill- and quest-aware.
  - *Regular*: `{"skill":60,"abilityRate":0.35,"trayActRate":0.3,"tokenRate":0.3,"lootRandomRate":0.6}`.
  - *New*: about a fifth of the time for abilities/tokens, random loot 80%, short greedy paths.
- **Standard setup:** 4 origin/class pairs (Dwarf Guard, Gnome Armsmaster, Halfling Dungeoneer, Pixie Arcanist),
  150–300 runs per pair. Treat differences under ~3–5 points as noise. "Depth 7 loadout" = Tougher Scuffs 1, Zeal 1,
  Rationing 1, Swarming 1. Studies use internal depth; the game shows one lower.
- **Bot blind spots:** it barely uses Nullify/Swap/Reroll/Boost tokens, and its loot scoring gets worse with more
  choices, so token relics (Giant Killer, n+1 Button, Need Before Greed) and token shrines read low.

## Balance philosophy (literature review, Oct 13)

Designers of Slay the Spire, Monster Train, Vampire Survivors and others agree with Jeremy's rule: in a
single-player roguelike, rare over-strong player combos are fine (even fun); balance matters where enemies must be
readable and answerable (telegraphs, no unavoidable one-shots), where options are dead, and where difficulty steps
feel fair. Human win rates in the genre are low (Slay the Spire base runs ~9–16%), so bot win rates are not targets.
Measure: floor-by-floor run endings, take rates of loot/relics, warned vs unwarned deaths, abandoned runs.

## Classes and origins

- **Class decides runs; origin barely does** (Oct 12): class explains 96% of the win-rate spread, origin 3%, pairing 1%.
- **Ranking depends on the player.** The converter classes (Guard: free Block 2; Armsmaster: free Hit 2) need the
  Skill used every turn; the movement classes (Dungeoneer wrap, Arcanist diagonals) help automatically. So experts
  rank Guard first, new players rank the movement classes first. Hence: teach the Skill (done: Skill coach), don't
  nerf Guard.
- **Class passives (Oct 16, shipped 1.41.53–54):** Arcanist +1 to every Boost; Dungeoneer "+1 damage to the next
  attacking die after a wrap". Rejected: Maneuvers give Block (broke the class, 94%), edge Hit/Combo +1 (69%, too strong).
- **Baseline on 1.41.54** (the current reference table):

  | Profile | Guard | Armsmaster | Dungeoneer | Arcanist |
  |---|---|---|---|---|
  | Expert, depth 7 | 63% | 57% | 55% | 50% |
  | Regular, depth 0 | 70% | 68% | 83% | 79% |

  Arcanist deaths come early (36% on Floor 1 at depth 7); Guard/Armsmaster rarely die on Floor 1.
- Gnome is the weakest origin for skilled players; Halfling the strongest (spread ~10 points).

## Difficulty curve

- **Floors:** Floor 2 is the attrition floor; Floor 3 was made harder on purpose (1.40.0: +2 attack on Easy/Standard/
  Deadly cards, +1 on Elites and Big Boss base attacks), so for regular/new players the curve rises through Floor 3.
  On 1.41.0, runs ending per floor (share reaching it): regular 2/12/15%, new 6/26/27%.
- **First run (Oct 28, 1.41.94, forced Dwarf Armsmaster, random loot):** nobody dies in the first fight; Floor 1
  bosses cause ~70% of Floor 1 deaths. Floor 1 deaths: weakest bot 38%, middling 6–16%. No change; watch real deaths
  in fights 2–4 and soften those rooms at depth 0 first if they exceed ~15%.
- **Encounter tiers** (Oct 11): every floor's cards are tagged Easy / Standard / Elite / Deadly by HP cost; regular
  encounters rarely end runs, bosses do. Outliers flagged: The Strike-Breaker (ended 34% of the runs that met it; 4 damage recommended)
  and Self-Replicating Forge. Bosses were evened out per floor in 1.37.0.
- **Extruzeon "Layer by Layer"** (1.41.0): base attack starts at 2 and grows after every hit; tuned to be as dangerous
  as the other Big Bosses, easier or harder by playstyle.

## Depth

- **Depth curve on 1.41.17, expert bot:** 0: 88%, 1: 84%, 2: 79%, 3: 70% (Bronze), 4: 54%, 5: 47% (Silver),
  6: 47%, 7: 36% (Gold), 8: 26%, 9: 11% (Royal). About 8–10 points per depth step; every dice finish is reachable,
  Royal is the hard final goal.
- **Modifier costs** (Oct 15, ~9–10 win points per depth point on average): repriced in 1.41.24 Rounding Error
  1→2 depth, Rationing rank 2 2→1. Left uneven on purpose ("finding the cheapest set is part of the fun"): Union Dues,
  Zeal 2 and Swarming 2 are cheap; Tougher Scuffs 3–4 dear. Swarming is capped at 2 ranks.

## Systems

- **What carries a run** (knockout study, 1.41.16, regular bot, baseline 54%): loot reaching the tray −54 points,
  camp rest −22, Back Pocket revive −21, relics −19, quest rewards −16. Class Skill −2, tokens +1, Train +2,
  Swap/Reroll +2, shrines +5 (shrines replace fights, and fights give loot). No single hidden inflater.
- **Campfire Rest OR Train** (1.41.15): bots win more with the choice (regular 73→81%) because combining dice shrinks
  the Back Pocket (each Pocket die is a revive). A Back Pocket save spends the whole Pocket since 1.41.16.
- **Healing access decides Floor 2** (Oct 11): holding a Medsack at the start of Floor 2 took bots from 56% to 79%.
- **Maneuver dice** (Oct 11–13): a Maneuver face has no effect of its own; it routes the path, feeds quests and clears
  minions. Fixed by the Maneuver II/III Block ladder (1.41.0); Maneuver I unchanged. Boost on Maneuver II/III allowed.

## Relics (Oct 12, forced-relic study, win-rate change vs no relic)

- **S:** Scavenger's Acumen +42, Stronger Infill (Dwarf) +43, Minus-One Mantra +33, Hard Hat Act +33.
- **A:** Evasion Tank +28, Faerie Fire (Pixie) +27, Perfect Fifth +25, Mandated Lunch Break +21, Coffee Break
  (Halfling) +21, Prime Edge +21, Combonatorics +19.
- **B:** Klein Bottle +12, Percolation Theory +12, Mycorrhizal Bond (Gnome) +11, Terminal Velocity +9, Bisection Method +9.
- **C / duds:** Nature's Thorns +7, Strength in Mooks +5, Union Health Plan +4, Exponential Decay +2; FTLeporter,
  Equal and Opposite, Bloodthirst, Power Word: Safe ~0.
- Flat defence (Block every fight, −1 per hit, steady healing) beats damage and loot effects. Jeremy's idea: space relic power out over many
  runs by gating tiers (see decisions/relics_and_shrines.md).

## Loot dice (Oct 13, die replaces one Attack I from the start, regular bot, base 71%)

Tier medians: Alloy +8, Gilded +13, Magic +18. Strongest: Medsack +20 (Alloy), Triage Turret +21 (Gilded), Exile
Elixir +26 (Magic). Weakest were retuned in 1.41.x keeping their identities (Acid Potion, Whip, Claymore, Genetic
Drifter, Winged Boots, Domesticated Displacer and others).

## Shrines (Oct 13–15)

Rule (Jeremy, Oct 14): every shrine must be at least as good as a same-floor loot pick. Relic shrines clear the bar
easily; flat max-HP and token shrines fell short and were boosted (Oct 15, 1.41.23: option 2, loot added sparingly). The
bot undervalues tokens, so token shrines may read better with real players.

## Quests (Oct 12 and Oct 17)

- Oct 12: 15 of 78 quests could never complete (wording the checker couldn't read, missing counters); fixed in 1.39.0.
- Oct 17 audit: quests are checked within one turn (one path) except survive / Bank Block / Geometry; 6 papers said
  something the code didn't do, 21 were near-impossible, 11 free, 6 duplicates. Rewritten to one consistent wording
  that fits the 108px paper.
- Quest Health (the cap) removed in 1.41.59: it cut only ~11 damage per run; Displacer (now Transposer) Lair's rewards
  were lowered instead.

## Route goals and Maneuver value (Nov 8, 2026, build 1.42.70)

study_maneuver.js (bot scores route goals; `noRoute` removes them; `swapManeuver` turns every starting Maneuver die into
an Attack die of the same level), dwarf, Armsmaster and Dungeoneer, regular bot (depth 0) and expert bot (depth 7),
300 runs per cell. "Maneuver value" = win rate keeping the Maneuver dice minus win rate with them swapped for Attack dice.

| Profile | Class | Route goals ON: keep / swap (value) | OFF: keep / swap (value) |
|---|---|---|---|
| regular d0 | Armsmaster | 82 / 82 (0) | 80 / 75 (+5) |
| regular d0 | Dungeoneer | 93 / 90 (+3) | 92 / 94 (−2) |
| expert d7 | Armsmaster | 82 / 78 (+4) | 77 / 75 (+2) |
| expert d7 | Dungeoneer | 77 / 80 (−3) | 69 / 79 (−10) |

- **Maneuver dice gained a little, within noise:** average value +1 with route goals vs −1 without (each cell ±3).
  Maneuver dice are still worth about the same as Attack dice, no more.
- **Route goals made runs easier overall:** +4 points on average with Maneuver dice kept (80→82, 92→93, 77→82, 69→77);
  they are extra rewards. Bots finish ~35% of open route goals on Floor 1, ~25–50% later. Without Maneuver dice, Floor 1
  completions drop from ~300 to ~200 per 300 runs, so the dice do feed the goals.
- **Bots didn't change how often they step on Maneuver faces** (F1 1.74 vs 1.73 per turn): the goals are taken when
  they fall on the best path, not chased.
- **It is a Floor 1 problem:** of the Maneuver dice showing a face, the share the path uses rises by floor: F1 47–59%,
  F2 54–64%, F3 71–85%. Maneuver II/III carry Block 2 and Boost faces, and every Maneuver die is level I until the
  first Train, so the "useless Maneuver" turns are concentrated on Floor 1.
- Bots don't feel "forced", so this measures value, not how it feels; the playtest note was about feel.

## Route goals, poster by poster (Nov 9, 2026, build 1.42.72)

Regular bot, dwarf, 4 classes x 300 runs, bot aiming at quests vs ignoring them ("blind" = done by accident).
Share of fights with that poster where it was completed:

| Poster | Aiming | Blind | Verdict |
|---|---|---|---|
| Antipodal (Far corners) | 37% | 6% | good |
| Diagonal Argument (3 on a diagonal) | 41% | 14% | good |
| Hollow Proof (Edge path 5+) | 46% | 7% | good |
| Leapfrog (Leap to Leap) | 37% | 19% | good |
| Pivot Point (Pivot, Combo) | 40% | 24% | good |
| Running Start (Move, Boost) | 41% | 24% | good |
| Square Root (2x2 square) | 75% | 50% | easy (Floor 1 easy monster; kept) |
| Turning Number (Turn 3 times) | 99% | 97% | broken: almost every path turns 3 times |

Harder turn counts didn't help (4 turns: 98/90%, 5 turns: 89/74%): long paths wiggle. A straight run of 4 dice
(a full row or column, in order) came out 53% aiming / 17% blind, so it replaced Turning Number in 1.42.73
("Straightedge", 4 in a line). Win rates don't move with the posters (aiming vs blind within 3 points).

## Fairness check, per encounter (Nov 9, 2026, build 1.42.73)

Regular bot, 4 classes x 4 origins x 150 runs (2400 runs): 86% wins; deaths F1 31, F2 104, F3 190.
Death rate per fight (top of the list) and "healthy deaths" (the player entered the fight with >=60% HP):

| Encounter | Fights | Death rate | Healthy deaths | Median HP at start, deaths |
|---|---|---|---|---|
| Myceleus (Big Boss) | 733 | 5.5% | 11 of 40 | 46% |
| Whence Wolf (F2 deadly) | 328 | 4.0% | 1 of 13 | 25% |
| Bio-Mutant Escape (F3 elite trap) | 567 | 3.7% | 3 of 21 | 35% |
| Extruzeon (Big Boss) | 701 | 3.1% | 12 of 22 | 74% |
| Toadtaur Wizard (Big Boss) | 725 | 3.0% | 6 of 22 | 35% |
| F2 bosses (Necrorancher, Ceramic Golem, Biomancer) | ~770 each | 2.3-2.7% | 1-4 | 25-35% |
| Other F3 elites/traps | | 1.0-1.9% | 0-1 | |
| F1 bosses (Rogue Golemancer, Heating Elemental) | ~800 each | 1.1-1.6% | 0-1 | 30-45% |

- No regular enemy kills healthy players: outside the Big Bosses, deaths are attrition (the player arrives low).
- Extruzeon is the one that kills from full health, by design (Oct 13: "Layer by Layer", its every-turn hit grows
  +1 a turn, +2 in phase 2, so long fights end in an enrage). It is telegraphed by the next-turn chips.
- Outliers to watch, not changed: Myceleus kills about twice as often as the other Big Bosses (5.5% vs 3.0%);
  Bio-Mutant Escape is about twice as deadly as other Floor 3 elites (3.7% vs 1.5-1.9%), mostly attrition.

## Maneuver I with a Block or Pivot face (Nov 9, 2026, build 1.42.74)

study_maneuver.js `man1Faces` knob, dwarf, 300 runs per cell; regular bot (4 classes, depth 0) and expert bot
(Armsmaster + Dungeoneer, depth 7). Today Maneuver I is Sidestep, Sidestep, Leap, Leap, blank, blank.

| Maneuver I | Regular win | Expert d7 win | Deaths F1/F2/F3 (regular) | Maneuver steps/turn F1 | Share of showing Maneuver dice used, F1 |
|---|---|---|---|---|---|
| Today | 85% | 74% | 22 / 71 / 86 | 1.83 | 48% |
| A: one blank -> Block 1 | 90% | 88% | 0 / 35 / 84 | 2.03 | 56% |
| B: both blanks -> Block 1 | 94% | 97% | 0 / 6 / 68 | 2.70 | 60% |
| C: one blank -> Pivot | 87% | 77% | 7 / 57 / 90 | 2.48 | 54% |

- Block on the starting Maneuver dice is a huge lever (7 Maneuver I dice in every starting tray): A ends Floor 1 deaths
  and adds 14 points for experts at depth 7; B flattens the game.
- C (Pivot) is the "maneuvers matter" option: a third more Maneuver steps per turn on Floor 1, small difficulty change.
- Not applied: Jeremy's call (Nov 9).

## Myceleus trim (Nov 10, 2026, build 1.42.75)

Regular bot, 4 classes x 250 runs, every Floor 3 big-boss room forced to Myceleus (~900 fights per version):
today (93 HP) 4.0% deaths per fight, 13 deaths from >=60% HP, 31% HP taken; 84 HP: 3.1%, 10, 30%; every-turn hit
6 -> 5: 2.7%, 5, 23%. Jeremy asked for "a bit": 84 HP shipped in 1.42.76 (level with Extruzeon and Toadtaur Wizard, ~3%).

## Design, art and performance

- **Design audit (Oct 17):** every button its own colour, Settings fits without scrolling, camp rows match their dice,
  health numbers inside bars everywhere; shipped 1.41.60–61. Left: six `--` strings in data.js.
- **Trim (Oct 17):** 31.7 KB of dead CSS, unused functions (including a 65,000-pixel texture loop on load) and an
  unused silhouette removed with pixel-identical screenshots.
- **Art consistency (Oct 21):** the set hangs together after the paper texture and black edge; the real gap is blur
  (19 pictures shown 1.3–1.8x their pixel size). Targeted fixes + hi-res re-import shipped (1.41.72); the global pass
  was declined. `tools/art/consistency.py` has a speck-removal bug to fix before any global pass.
- **Performance:** about 1.5 s of script per turn at CPU x4 (renderGame/placeVs) and ~500 ms of style work during
  playback remain (TODO).

## Players and playtests

- **First tester (Oct 14, 2 runs):** strong player, won both (one at shown depth 2); the lethal warning worked as
  designed. Anecdote, not a sample.
- **First outreach (Oct 27–28):** r/playmygame image gallery: ~90 views, 4 itch clicks, 0 plays. A phone walk-through
  of the itch page found 8 taps and 4 popups before the first die → quick start (1.41.94).
- **Finding players** (research, Oct 28; full report `release/first_players.md`): a median itch browser game turns
  ~37% of page views into plays; comparable games (Balatro, Dicey Dungeons, Vampire Survivors, Die in the Dungeon)
  started slowly and took off when a streamer or curator picked them up. Post a short clip of one turn, one community
  a day; pitch creators.

## Speed check, build 1.42.34-35 (Oct 31, 2026)
Chromium, 395x769 at 2x, CPU slowed 6x (cheap phone). Load to title 3.3 s (7.8 MB single file). Full redraw 124 ms -> 84 ms after
removing a mid-render measurement in the path coins (renderPathStrip); one forced layout per redraw remains (placeVs /
decorateArch / fitFoChips read positions; batching them would save ~1 ms unthrottled each). Path tap 45-52 ms, lid flick to dice
~170-210 ms, room change ~215-260 ms. Turn playback: median frame 16.7 ms, 95th percentile 50 ms, a few frames up to ~180-220 ms
(the room/loot redraws). Memory: 40 auto turns across rooms, JS heap 25.2 -> 25.3 MB and page elements flat (no leak); no leftover
effect elements after the run.

## Speed check, build 1.42.53-54 (Nov 4, 2026)
Itch demo, Chromium 395x769 at 2x. **Load** (4 Mbps, 150 ms latency, CPU x4): single 5.6 MB file 12.3 s to a usable title; split web
build (1.07 MB page + art files on demand) 3.4 s, first fight art +0.1 s. Shipped: itch gets the split build. **Redraw** (CPU x6):
~90-110 ms per full render(), of which ~45 ms is the one style+layout of the new 339-node tree and ~20 ms the innerHTML parse (in the
single-file build ~100 KB of it is the three portraits' data URIs; the web build uses short art/ paths). Forced layouts per render
6 -> 1 after batching reads before writes, but time is unchanged within noise: the remaining cost is the full rebuild itself and the
117 KB stylesheet. A turn does ~7 full renders (3 path steps + enemy beats). Next lever if needed: a playback fast path like
renderPathOnly for the per-die steps and enemy beats.

## Playback fast path, build 1.42.63 (Nov 4, 2026)
patchGameDOM (render.js): during turn playback, regions marked in the markup (<!--zN-->) are compared as strings and only
changed ones are parsed and swapped; dice are swapped one by one. Chromium, 395x769, CPU x6, Dwarf Guard, 3 turns.
Per playback redraw (web build): ~74 -> ~60 ms (forced layout in placeVs 41 -> 25 ms); single file ~93 -> ~70 ms. Two
traps found on the way: parsing the whole screen into a template to compare was slower than a plain rebuild (239 ms),
and a `([\w-]+):-...ms` normaliser crawled over base64 image data (85 ms). Whole-turn main-thread time is dominated by
paint/compositing of the running animations (2 turns: script ~0.9 s, style ~0.7 s, layout ~0.5 s, paint+raster+commit
~2 s), so the next lever, if slow phones still stutter, is fewer animated layers during playback, not redraws.
Bug hunt on the change (tools/bugsearch.js, 16 full runs incl. resumes and relics): no findings.

## Bug hunt, build 1.42.54 (Nov 4, 2026)
After the week's changes (mid music, quest live count and tip, impact frames, Swap/Reroll wiggle, sound rework, redraw reorder).
tools/bugsearch.js: 24 full runs, 12 chest-lid runs (FLICK=1), 12 + 16 fresh-device runs (QUICK=1), 10 demo runs: no findings
except the old intermittent Debug-class "resume failed", which was the harness, not the game: it reloaded a file:// page, where
headless Chromium sometimes drops the session's localStorage writes (same cause as the Oct 31 test_ui flake). The hunt now serves
the game over http; the 16-run re-check (resume runs included) was clean. Quest rules refactor (questEval): identical to the old
checkQuests on all 56 quests x 400 random turns (22,400 cases). Live sign vs result: over 61 random turns the sign promised
"This path!" 6 times and the quest paid all 6; no quest paid without the promise.

## Forks: Elite door vs Standard door (Nov 4, 2026, build 1.42.55)
tools/balance/harness.js, 60 runs each, skill 1500, Dwarf Armsmaster, depth 0, cfg.fork = elite / random / standard. Win rate:
always Elite (pick 1 of 3 loot) 20%, random 33%, always Standard 40% (reached Floor 3: 30 / 39 / 45 of 60; deaths by floor
6-24-18 / 4-17-19 / 1-14-21). Noise is about +-6 points at n=60. Read: for this bot one extra loot choice does not pay for an
Elite fight, so the safe door dominates. If players should face a real dilemma, the Elite door needs a bigger reward (ideas: the
extra choice drawn from the next floor's loot tier, a relic offer, or a small heal) -- Jeremy's call; re-run this study after.
Re-run with the deeper-floor extra choice (1.42.56+, 80 runs each, same setup): always Elite 50% wins, always Standard 39%
(reached Floor 3: 58 / 63 of 80; deaths by floor 5-17-18 / 4-13-32). Damage taken on Floor 3 fights drops from 7.3 to 5.0 a fight
for the Elite path, so the deeper die pays for the harder rooms over a run. The Elite door is now the stronger pick for this bot;
that is a player-power edge (fine by the balance philosophy), and the Standard door stays the safer short-term choice.


## Known player IDs in the play-data sheet (Dec 6, 2026)
Colour-coded across the whole row on the Runs tab (legend in S1:U1). Confirmed from Settings (1.42.191 shows the ID): Jeremy's phone p-b1xld6j0skhs, Jeremy's PC p-x5ykt796qlk0 (no shared runs yet), Kat's phone p-aqcmiim0wh1p. Dec 21: p-mfx1gsi0xiib (411x786, 1.42.222) is Jeremy (he confirmed). Estimated: blue = Jeremy also p-ivfk7sddzy65 (411x786, Oct), p-jptt45y5zxj1, p-qp07r1qnxrjl (PC layout tests, Nov 13-14); yellow = Kat also p-7ksdnezyasjt (same 360x722 phone, Oct 19-25, before the move to the Cloudflare site) and p-ymq0yc74cp82 (360x699, from Nov 24, older Play builds; Dec 6: more likely Dylan, see below); green = Nick p-w2ufd840ax42 (411x822, Nov 6 - Dec 6, near-daily runs on current builds, run 18, wins at depth 9; confirmed by Jeremy Dec 6, earlier guessed to be Dylan); purple = p-sskpzx89hrp7 (384x744) is Jeremy on old builds (Jeremy, Dec 6; first guessed Dylan, then his brother), p-ug1bang6g7cq (one run on Thanksgiving, Nov 26, older app build) probably his dad. Leave these out when counting strangers. Dylan (Dec 6 guess, unconfirmed): p-ymq0yc74cp82, whose first run (a 49-minute quick-start win) ended Nov 24 at 23:53, the night before his Nov 25 first-run notes; Play app build 1.42.178; 9 runs to Dec 6.

## Play data check (Nov 12, 2026)
Sheet `1W1TyynfdWTlxMqzr7TJOTZKMY6sOPBVPfXVd41kcGSM`, 40 run records. **One** stranger so far (desktop, Nov 6, demo 1.42.66, first run): guided fight done, picked the Elite door at the first fork, cleared the (Floor 1) demo in 9.3 min, never below 10 HP, used the Armsmaster Skill on 11 of 15 turns, paths grew from 3 to 8 dice; no second run (the demo was Floor 1 only then). Everything else is 5 tester devices: 32 finished runs, 27 wins / 5 losses (84%), full runs 20-43 min, deaths at depth 1-2 to Floor 2 bosses/elites and on Floor 3. Live in_progress copies arrive (1.42.94 run today). **Too little for the funnel report (needs ~10 first runs); the bottleneck is new players, not analysis.** Next: compare itch views/plays with shares (Jeremy's dashboard) to tell "few players" from "players saying no to the ask".

## Play data check (Nov 19, 2026)
Since the Nov 12 check: no new strangers. New rows are the tester phones (p-w2ufd840ax42, p-aqcmiim0wh1p, p-b1xld6j0skhs: depth 3-8 runs, a depth 7 victory and a depth 7 Floor 3 defeat to the Extractnid Matriarch) plus two desktop IDs (p-jptt45y5zxj1 Nov 13 on 1.42.108, p-qp07r1qnxrjl Nov 14 on 1.42.130). Those two played playtest-site-only versions, never on itch, so they are almost certainly Jeremy's PC-layout testing, not strangers. Strangers who shared, all time: still 1 (p-w4nirwl3l1zv, Nov 6). Too few for funnel.py. Itch got demo 1.42.146 and a devlog Nov 16, and creator round 2 went out Nov 16; check again after the Nov 23 follow-ups.

## Class, build and loot check (Nov 23, 2026, build 1.42.149)
study_maneuver.js, 4 classes x 4 origins; expert at internal depth 7 (Tougher Scuffs, Zeal, Rationing, Swarming; 80 runs
per cell, Guard x7 200) and the regular profile at depth 0 (80 per cell).

| Class | Regular, depth 0 | Expert, depth 7 |
|---|---|---|
| Guard | 86% | 94% |
| Armsmaster | 88% | 87% |
| Dungeoneer | 93% | 88% |
| Arcanist | 93% | 80% |

- **Much easier than the Oct 16 baseline** (1.41.54: expert depth 7 50-63%, regular 68-83%). Bot win rates are not
  targets, but this matters for climbing: low Depths no longer challenge a careful player. Not retuned (TODO: retune
  only from real data); revisit with the first ~10 real runs.
- **Same class pattern as October:** movement classes help regular players most, the converter classes (Guard) reward
  skill. No class is clearly behind.
- **Builds** (main lean of the loot held when entering Floor 2, so short dead runs don't skew it): every lean wins
  82-100% for the expert; damage-heavy loot is the weakest lean (82% expert, 73% regular), Block and healing the strongest.
- **Weakest dice** (runs holding them, against the profile's average): Dagger -8, Leeching Lance -6/-5, Hidden Estoc -5,
  Whip -6, Unlabelled Mixture -6, Blunderbuss -5. Strongest: Thorned Bulwark +7, Medsack +5/+6, Triage Turret +4/+7.
  The five weak ones were buffed (decisions/depth_and_balance.md, Nov 23); Hidden Estoc was left (four Hit 2s: likely
  how the bot uses it, not the die).
- **Buff check (same setup, 60 runs per cell, with the buffs):** Dagger -1/-1, Leeching Lance +2/+6, Whip 0/-1,
  Unlabelled Mixture +4/+1, Blunderbuss -1/-1 (expert/regular, against the average); the expert bot now takes them more
  (Dagger held in 353 runs, was 115). All five are back in line; none overshoots.
- **Where the power comes from (ablation, expert depth 7, Armsmaster dwarf+gnome, 200 runs each):** base 82.5%;
  forks always Standard 85% (no effect); no quest posters 74% (-8.5); relics declined 69.5% (-13); no shrines 67.5% (-15).
  So the drift since October is not one new feature (forks don't matter); shrines, relics and posters carry most of the
  player's power, and many small player buffs since October likely added up. Tuning levers if real players also find
  it easy: shrine chance, poster rewards, relic strength. Not retuned (real data first).

## Enemy health sweep (Nov 24, 2026, build 1.42.150)
Guard and Arcanist x dwarf/gnome, regular depth 0 and expert depth 7, 60 runs per cell (80 for the chosen shape).

| Enemy health | Regular d0 | Expert d7 | Expert Arcanist |
|---|---|---|---|
| unchanged | 94% | 83% | 75% |
| +10% all floors | 88% | 79% | 66% |
| +15% all floors | 83% | 72% | 58% (Floor 1 deaths up) |
| +20% all floors | 82% | 60% | 48% |
| **+5% F1, +15% F2-3 (shipped 1.42.151)** | **87%** | **78%** | **70%** |

Uniform increases hit Arcanist hardest, on Floor 1; the shaped increase keeps the opening fair and puts the new losses on
Floors 2-3.

## Balance on 1.42.154 (Nov 25, 2026: harder enemy health, foe rules, dice buffs)
4 classes x 4 origins, 80 runs per cell.

| Class | Regular, depth 0 | Expert, depth 7 |
|---|---|---|
| Guard | 87% | 85% |
| Armsmaster | 80% | 74% |
| Dungeoneer | 91% | 77% |
| Arcanist | 89% | 74% |

Deaths by floor (share of all runs): regular 1% / 6% / 7%, expert 4% / 13% / 6%. Down from 86-93% / 80-94% on
1.42.149; the spread between classes is a little narrower; Floor 1 stays gentle. Gnome is the weakest origin for experts
(66-82%). The end-of-run loot lean puts damage-heavy and movement-heavy loot low, but that measure is skewed by short
runs that die early holding little loot (the Floor-2-entry measure on 1.42.149 showed every lean 73-100%).

## Rebalance levers (Nov 24, 2026, build 1.42.154)
Expert depth 7 and regular depth 0; Guard dwarf, Arcanist gnome, Armsmaster gnome, Dungeoneer dwarf; 60 runs per cell (240
per row, about ±3 points). Floor 1 unchanged in every variant.

| Variant | Expert d7 | Regular d0 | Deaths F1/F2/F3, expert | regular |
|---|---|---|---|---|
| unchanged | 76% | 81% | 5/15/4 | 0/9/10 |
| fewer shrines (30/35/40%, was 40/45/50%) | 70% | 81% | 6/18/7 | 0/10/8 |
| enemy health +10% Floors 2-3 | 65% | 79% | 6/22/7 | 0/10/11 |
| +1 damage per enemy hit, Floors 2-3 | 62% | 67% | 6/25/8 | 0/23/10 |
| fewer shrines + health +5% | 68% | 85% | 8/19/5 | 0/7/8 |
| **fewer shrines + health +10% (shipped 1.42.155)** | **68%** | **76%** | 6/17/9 | 0/13/10 |
| +1 hit on Floor 3 only | 75% | 80% | 7/15/4 | 2/8/11 |
| health +10% + Floor 3 hit +1 | 62% | 66% | 4/22/12 | 0/13/20 |

+1 per hit makes Floor 2 a wall (regular Armsmaster 50%), the kind of enemy-side jump the balance philosophy avoids. Fewer
shrines plus +10% health lowers both profiles by 5-8 points and spreads the extra deaths over Floors 2 and 3.

## High Depths (Nov 25, 2026, build 1.42.160)
Expert bot, 4 classes x dwarf/gnome, 50 runs per cell (400 per mix).

| Depth mix | Win % (Guard / Arcanist / Armsmaster / Dungeoneer) | All | Deaths F1 / F2 / F3 |
|---|---|---|---|
| 10a: Tougher Scuffs 2, Zeal 1, Rationing 1, Swarming 1, Dread 1, Clumsy 1, Union Dues | 44 / 22 / 24 / 21 | 28% | 37 / 28 / 7 |
| 10b: Tougher Scuffs 4, Dread 3, Night Shift 1, Rounding Error | 54 / 23 / 23 / 29 | 32% | 32 / 32 / 4 |
| 14: Tougher Scuffs 4, Zeal 1, Dread 2, Rationing 2, Swarming 1, Clumsy 1, Union Dues | 12 / 4 / 5 / 4 | 6% | 77 / 16 / 2 |

(Expert at the usual depth 7 mix: 68-76%.) The curve falls off a cliff between Depth 10 and 14, and the losses move to
**Floor 1**: at 14 the hero starts fight 2 at about 6 of 16 HP (Clumsy, Zeal's +1 per hit, nothing to heal with yet), and the
Floor 1 Deadly (Prickly Porcupanther, 42 HP there) or the Leper Con-Trap ends 53-56% of the runs that meet them. On Floor 2 the
Deadly Whence Wolf reaches 136-156 HP (base 32 x Floor 2 health x Tougher Scuffs x Dread, all multiplied) and ends 38-61% of the
runs that meet it. Guard holds up best at every high Depth.
- **After A (Elite/Deadly Depth health bonus added, capped at +80%; same setup):** 10a 28% -> 34%, 10b (the health-stacking mix) 32% -> 53% (Floor 1 deaths 32% -> 12%), 14: 6% -> 9%. Whence Wolf 136-156 -> 91-109 HP (dies 23-42% instead of 38-61%), Porcupanther 42-48 -> 28-34 HP. Depth 14 still loses 64% of runs on Floor 1: that wall is attrition (Clumsy, Zeal, Rationing), not foe health (option B would address it; not done).

## New foe rules (Nov 25, 2026, Jeremy picked 3 of 6 ideas)
Their foes drawn in about half the rooms of their floor, rule on vs off, five play styles (Guard dwarf = Block, Arcanist
gnome = diagonals/Boost, Armsmaster dwarf = burst, Dungeoneer dwarf = routes, Armsmaster gnome = D.O.T.), expert depth 7
and regular depth 0, 60 then 80 runs per cell. Numbers are per fight with that foe (on / off).

- **Zero-Sum Game (Rogue Technician, Floor 2): Block heals it.** At 1x Block it barely bit (+0.3 turns). At **2x** (shipped):
  fights +0.5 turns on average, but the Block-heavy Guard is hit hardest (expert 2.7 -> 3.5 turns, regular 2.8 -> 4.3, +1.5
  damage taken); deaths unchanged (expert 6/4%, regular 2/1%). The bot keeps blocking; a person who adapts loses less.
- **Pythagorean Theorem (Anti-Euclidian Space, Floor 3 trap): dice reached diagonally x1.5.** A mild reward: experts take
  5.9 -> 5.2 damage there, the Arcanist most (turns 2.5 -> 2.1); deaths unchanged within noise (8/6%, regular 12/11%).
- **Asymptote (The Punished, Floor 3 Elite): at most N path damage a turn, D.O.T. uncapped.** Cap 12 was too harsh (fights
  1.5-2x longer, expert Arcanist deaths 7 -> 20%). At **16** (shipped): fights 3.5 -> 5.0 turns, +2 damage taken, deaths
  9 -> 12% (expert), 4 -> 7% (regular); the D.O.T. style (Armsmaster gnome) unchanged for experts (14 vs 16%).

## Daily Dungeon spread (Nov 25, 2026)
The next 60 Dailies (Nov 25 - Jan 23), regular bot, 40 runs each: median win 84%, most days 60-100%, three days 28-32%
(Dec 17, Jan 8, Jan 19). The hard ones pair the regular bot's weakest set-up (a gnome Arcanist or Dungeoneer) with a
Deadly room (The Strike/Break-er) or Illegal Operation on Floor 2. Floor 1 deaths stay at 0-8% on every day.

## Content census and Depth ladder (Nov 25, 2026, build 1.42.166)
14,240 bot runs: 16 class x origin pairs, regular depth 0 and expert at the depth-7 preset (250 runs each); expert at every
Depth preset 0-27 and regular 0-10 (40 per class each). Report page: https://claude.ai/artifact/2TEXSTQ4rfA76qPnq2N1kk
- **Overall:** regular 79%, expert (depth 7 preset) 69%; expert Guard 83%, others 63-65%; Halfling the strongest origin.
- **Walls:** Illegal Operation (Null Hypothesis) ends 4.5% of regular fights vs 1.6% for other Floor 2 Elites (expert 7.6 vs
  4.6). Whence Wolf ends 16% of expert fights (other F2 Deadly 11.8%).
- **Pushovers:** Transposer Kitty (Odd Permutation) costs 9-10% health vs 16-17% for F2 Standard peers; Gnome Chomper (Most
  Wanted) is the easiest F3 Elite (13-19% vs 22-27%).
- **Loot:** heavy-blank weapons (Greathammer, Greaterhammer, Longsword) and move-heavy dice (Grappling Set, Winged Boots,
  Eye-Frame, Cool Whip) trail by 5-15 points in both profiles; experts never take Grappling Set or Humor-inverter (0% of
  ~3,000 offers). Healing leads (Medsack +14/+24, Healing Draught +10, Glacial Gorget +8). Taken-vs-skipped gaps are
  confounded by survival (heal/Block keep any run alive): leads, not proof.
- **Depth ladder (expert):** 98% at 0, 62% at 7, 61% at 8, **44% at 9** (Rationing rank 2: camp rest heals nothing, costs 1
  Depth), 37% at 10, 21% at 13 (Burden of Choice), <=12% from 17, <=2% from 20. Regular: 77% at 0, 47% at 3, 22% at 7, ~10% at 9-10.

## Prototype classes vs the starting four (Nov 25, 2026, build 1.42.167 + prototypes)
9 classes x 4 origins, 120 runs per cell (480 per class per profile): regular bot depth 0, expert at the depth-7 preset.

| Class | Regular d0 | Expert d7 | Expert deaths F1/F2/F3 % | Expert turns per fight |
|---|---|---|---|---|
| Guard | 78% | 81% | 1/9/9 | 3.7 |
| Armsmaster | 77% | 59% | 2/25/13 | 3.2 |
| Dungeoneer | 88% | 65% | 7/21/8 | 3.4 |
| Arcanist | 86% | 61% | 11/20/8 | 3.4 |
| Alchemist | 88% | 85% | 0/6/8 | 2.7 |
| **Field Medic** | 87% | **95%** | 0/0/4 | 4.0 |
| Engineer (prints last the fight) | 86% | 85% | 1/8/6 | 2.8 |
| Trickster | 81% | 70% | 5/22/4 | 3.2 |
| Ranger | 84% | 59% | 11/22/8 | 3.5 |

Regular players: every class 77-88%, all fine. Experts: the Medic is far ahead (overheal becomes Block, so it almost never
dies); Alchemist and Engineer sit at Guard's level and end fights fastest; the Ranger is understated because the bot's
path search counts Pointer's +1 but never plans where its path ends for Fetch.

**Recheck (Nov 25, after two fixes):** the bot now plans for Fetch (its path value includes Pointer's 2 steps): Ranger
expert 59% -> 65% (= Dungeoneer), regular 85%. The Medic converting half of its overheal (not all) changed nothing
(expert 96%); a cause test (expert d7, 320 runs each): no overheal Block 95%, Heal 1 instead of Heal 2: 85%, both: 84%.
The free Heal 2 every turn was the strength, so the Medic now converts to Heal 1 (keeps half overheal as Block).

## Dylan's playtest notes: early elites and the first run (Nov 25, 2026, build 1.42.167)
- **Floor 1 elites/deadlies with more health (idea: from run 2 on):** regular bot, Elite door at every fork, 320 runs per
  step. +15% health: they take 2.7 turns instead of 2.5 and cost 14% of max health (was 13%); +30%: 3.0 turns, 19%. No
  Floor 1 deaths at any step, overall win rate unchanged within noise (77/79/81%). +30% is felt without being unfair.
- **First run:** a novice-like bot (looks at few paths, rarely uses the Skill, Swaps or tokens, random doors and loot)
  wins 45% at Depth 0 (deaths F1/F2/F3 4/34/17%), against 86% for the regular bot with the same doors. A first run is
  more likely lost than won for a true beginner, mostly on Floor 2; the guided first fight and coaching aren't modelled.

## Easter egg fight: Your Additive Inverse (Nov 25, 2026, build 1.42.168)
Forced as Floor 2's first fight, regular bot, random doors, 320 runs per version (baseline without it: 82% wins, Floor 2's
first fight 0% deaths, 13% of max health). First cut (health 1.2x yours, hit 3, echo half capped at 10): 10.4% of runs
died there, 50% of max health taken, overall wins 76%: an unfair wall for a secret. A: 0.9x, hit 2, cap 8: 0.6% / 26%;
B: 1.0x, hit 3, cap 6: 1.3% / 38%; C: 0.8x, hit 3, cap 8: 0.9% / 25%. Runs that beat it win 85-87% (its die is
strong). Picked B: elite-level danger, a fight you feel.

## Real first runs (Nov 25, 2026, the play-data sheet: 69 shared runs, Oct 15 - Nov 25)
- First runs that finished: 4 wins, 1 loss (plus one demo ending). The winners took 26-49 minutes. The loss: a Play
  tester killed by the Feral Pet Rock (Floor 1, room 3, 4 minutes in).
- Five more first runs were shared unfinished (in_progress = closed mid-run): three stopped on Floor 1 (one at the
  Rogue Golemancer), two on Floor 2.
- One new Play tester (since Nov 24) is 0 for 7: four runs ended on Floor 1 (Feral Pet Rock, Amanitabomination, the
  Rogue Golemancer twice), three on Floor 2. The Golemancer stopped or killed three of the new players' runs.
- Reading: the experienced friends win their first run; true newcomers lose often, mostly on Floor 1, close to the
  novice bot (45% wins, deaths mostly Floor 2) but earlier. Raising elite health would hurt exactly these players, so
  it stays as is. Worth watching: the Rogue Golemancer as a newcomer wall; the Field Medic unlock (10 runs) reaches the
  struggling player at run 10. Small sample (about 12 players).

## Floor 1 bosses for newcomers (Nov 25, 2026, build 1.42.170; after the play data showed the Rogue Golemancer stopping 3 new players' runs)
Each Floor 1 boss forced, 240 runs per boss and profile (4 classes x 2 origins x 30, random doors).

| Boss | Novice: died at the boss | Novice: health lost there | Regular: died | Regular: health lost |
|---|---|---|---|---|
| Rogue Golemancer | **8.8%** | **38%** of max | 0.4% | 39% |
| Grosteque Grafter | 5.4% | 31% | 0% | 26% |
| Heating Elemental | 2.9% | 25% | 0% | 22% |

Novices reach the boss with ~57% health (regular ~70%). The Golemancer is the newcomer wall: ~3x the Elemental's kill
rate, from its 7-damage wind-up (Golem Lemma) landing while Summoned Golems clog the tray. Regular players are fine
with all three. Options (not decided): teach the wind-up the first time (a lesson bubble: "Block it or Freeze it"),
Golem Lemma 7 -> 6, or Summon Golems 2 -> 1 at Depth 0.

## Floor 1 bosses for newcomers, again (Dec 24, 2026, build 1.42.246)
Same setup as Nov 25 (each Floor 1 boss forced, 4 classes x 2 origins x 30 runs per boss and profile, random doors;
novice = few paths looked at, no Skill, Swaps or tokens, random loot). tools/balance bg_f1boss.py / agg_f1boss.py (git history).

| Boss | Novice: died at the boss | Novice: health lost there | Regular: died | Regular: health lost |
|---|---|---|---|---|
| Rogue Golemancer | **0.8%** (was 8.8%) | 27% of max (was 38%) | 0% | 16% |
| Grosteque Grafter | 0% (was 5.4%) | 19% | 0% | 11% |
| Heating Elemental | 0% (was 2.9%) | 24% | 0% | 13% |

Novices reach the boss with ~62% health (regular ~71%) and need ~4 turns. The newcomer wall from November is gone: the
wind-up tip, the boss rule-breakers and the Dec changes (Maneuvers pass a Boost, last Boost counts, swap suggester) all
landed since. No boss needs a change. This week's real newcomers agree: none died at a Floor 1 boss (STUDY_FINDINGS
Weekly players, Dec 24, corrected).

## Real phone frame timing (Dec 24, 2026; 'frames' events since 1.42.228)
Each fight files how its turn playback and dice rolls ran (median frame, 95th percentile, frames over 100 ms).
- **Nick's phone** (Play app 1.42.232, 411x822): smooth. Median 11-17 ms, p95 42-67 ms, 1-3% of frames over 100 ms;
  worst in Big Boss fights (p95 67, ~30 hitches a fight). In one run the slow-phone switch turned on mid-run at the
  Golemancer from a burst of hitches (median still 11).
- **Grangerer's phone** (Play app 1.42.229, 394x759): **about 17 fps everywhere**. Median 58 ms from the first fight to
  the last, p95 200-325 ms, worst 400-760 ms; a quarter of all frames over 100 ms in Floor 3. The gentler effects were
  on the whole run and did not help. This matches his flicker/redraw complaint (Dec 14). Phone model unknown.
- **p-8rn0** (itch demo in a phone browser, 360x780): starts fine (median 17, p95 33) and **gets worse during the run**:
  p95 ~160 ms by the third fight, median 25-33 and p95 170-200 ms on Floor 2, up to 18% of frames over 100 ms. The
  slow-phone switch never turned on: it only judges the first few rolls and had already called the phone fast.
- **Kat's S10:** no frame data yet; her latest records are on 1.42.222 (frame timing starts at 1.42.228).
- **Built in 1.42.247:** the slow-phone switch is judged again at every fight's end (median over 28 ms or >5% of
  frames over 100 ms). Profiled at Grangerer-like speed (Chromium CPU slowed 12x, 394x759): the **dice roll** was the
  worst part (3D cubes, 3-4 rebuilt die faces per die, 32 fading shade layers: median ~110 ms a frame, 15-25 frames over
  100 ms a roll, even with gentler effects). A flat drop on slow phones: median ~50 ms (the idle screen's level), 0-1
  frames over 100 ms. Turn playback: median ~50 ms, spikes from the redraws; the layout reads (placeVs, fitFoeRule,
  fitFoChips) only take the blame for layout that happens anyway (stubbing them changed nothing), and dropping every
  :has() rule made no measurable difference. Headless throttled timing is noisy run to run: trust only 2x effects.

## Real first runs: how new players start (Nov 25, 2026; run records of 7 newcomers since Nov 13)
- **The guided first fight works when followed:** four newcomers played it through (3-9 dice paths from the first
  turn; the Filement Bunny down in 1-2 turns, no health lost or 2).
- **Skipping it is the biggest warning sign:** two skipped within seconds. One then played single-die paths for the
  whole first fight (8 turns, 14 of 20 health lost) and lost the run on Floor 1; across 7 runs their paths grew only
  slowly (2-3 dice by run 2, 5-7 by run 6), 0 wins. The other quit with 0 turns played.
- **The Skill is used:** almost every newcomer converts a die most turns (class_ability events).
- **Restarts at Base Camp** (runs abandoned within a minute, 0 turns) are common and look like re-picking class or
  origin, not quitting.
- Devices: newcomers mostly on phones (360-436 px wide); two on desktops shared one mid-run each.
- Proposed fix (not decided): a one-time "chain the dice" nudge for tutorial skippers (see TODO).

## Weekly players
- **Nov 21, 2026 (baseline):** itch API: 80 views all time (published Oct 24). The API gives views only, not browser plays; plays still come from the itch dashboard. Strangers who shared a run, all time: 1.
- **Nov 26, 2026:** itch API: 89 views all time (+9 in the week). Shared runs from non-testers, Nov 19-26: 15 runs from 5 new players (all first-time devices; Play app builds 1.42.149-1.42.164): one 0 for 7 (deaths on Floors 1-2, the Rogue Golemancer twice), one 2 wins in 5 runs (49-minute wins), one quit at the first fight, one stopped mid-Floor 2 (Rogue Technician), one beat the Golemancer and is mid-run on Floor 2. Strangers all time: 6 (below the ~10 for a funnel run). None has played a build with the wind-up or chain tips yet (they reach Play with Friday's upload).
- **Dec 3, 2026:** itch API: 157 views all time (+68 in the week, after the r/WebGames post on Nov 30; itch dashboard Nov 30-Dec 1: 23 browser plays from 36 views). Shared runs from non-testers, Nov 26-Dec 3: 29 runs from 19 players (16 new on the itch demo, 3 on the Play app); 13 demo clears (7 players cleared on their first run); 5 players came back for 2-4 runs (one unlocked the Alchemist and the Ranger in the demo); 6 left within ~5 minutes (fights 1-2). Funnel: the turn-by-turn read is study A above (records read from Drive by hand; funnel.py needs them downloaded).
- **Dec 11, 2026 (play-data read, 1.42.204-1.42.206):** no new newcomers since Dec 10, but both recent strangers came back. **p-8ycq** (desktop, the first stranger on the share-ask build) played 6 more runs over Dec 10-11 (about 2 hours in all): demo clears on runs 2 and 6; deaths on Floor 2 to the Necrorancher, the Bellicose Biomancer and the Fungal Flayer; 6 Back Pocket saves. They used the Armsmaster's Skill 11 times in run 1, but as Ranger pressed Fetch **once in 37 turns** across two runs: the reason for automatic Fetch (1.42.208). **p-8rn0** (phone, 360x780, playing since Dec 1) cleared the demo twice more as Arcanist and Alchemist (Alchemist Skill used 11 times) on a phone whose frame time is 167-192 ms (5-6 frames a second; slow-device mode kicks in): the game stays playable even there. No Floor 1 deaths in these runs.
- **Dec 10, 2026:** itch API: 223 views all time (+66 in the week; posts: r/roguelites Dec 1, DestroyMyGame Dec 9). Shared runs from non-testers, Dec 3-10: 25 runs from 16 players (13 new, all itch demo; plus Dylan's device, 5 runs, 3 wins); 3 demo clears (2 by returning players); 8 of 13 newcomers left in Floor 1 within ~4 min (builds before 1.42.203, the old question point). Only one stranger has played since the share question moved to after fight 2 (1.42.203, Dec 7): p-8ycq (desktop, 1.42.204) said yes at the start of fight 3, then played 15 more minutes: Elite doors twice, a Back Pocket save at 0 HP, beat the Floor 1 boss at 7 HP, won the first Floor 2 fight and stopped. Note: players who leave before the question now send nothing at all, so the first-minute leak can only be seen in itch's plays count.
- **Dec 13, 2026 (play-data read, records since Dec 12):** itch API: 241 views all time (+18 since Dec 10). Six records, two from new strangers, both itch demo 1.42.206 on Dec 12, 13:30-15:03 UTC (US morning, the day of the Sharing Saturday comment and the Play launch): **p-uoix** (phone 411x865) and **p-15z3** (desktop 1920x1080) each cleared the demo on their first run as Dwarf Armsmaster (32-34 min, Skill used 16 and 32 times, both said yes to the share question after fight 2); p-15z3 needed a Back Pocket save on Floor 2 (Ditched Heist). Returning: **p-8rn0** (360x780, run 6) cleared the demo again as Gnome Ranger in 13 min and pressed Fetch **0 times in 33 turns** (1.42.206, before automatic Fetch), slow-device mode again (median frame 184 ms). p-8ycq sent nothing new. The rest is Kat (a depth 2 Floor 3 defeat on 1.42.188, a new run on 1.42.206) and Nick. **No records at all after Dec 12 15:03 UTC**, so nothing yet from Play launch players (the Play build asks the same share question; installs come from Play Console).
- **Dec 14, 2026:** Dylan's device is confirmed as **p-ymq0yc74cp82** (the record carries his name; 360x699, Play app). On 1.42.210 he won a depth 6 run as Halfling Ranger in 42 minutes, and **automatic Fetch fired 45 times in 81 turns** (vs 1 press in 37 turns for p-8ycq before 1.42.208). He reports flicker on every animation on this older phone (Reduce Motion fixes most of it); the record has no slow_device event, so it is a drawing glitch, not slowness (TODO 0e).
- **Dec 17, 2026:** itch API: 254 views all time (+31 since Dec 10, +13 since Dec 13). Shared runs from non-testers, Dec 10-17: 30 runs from 7 players. Strangers: p-8ycq (7 runs Dec 10-11), p-8rn0 (3), p-uoix and p-15z3 (1 each, demo clears, Dec 12), and one new one, **p-fna11vq479hl** (itch demo 1.42.213, 395x769, Dec 17 03:33-03:52 UTC): run 1 died to the Rogue Golemancer on Floor 1 after 6.5 min; came straight back and **cleared the demo on run 2** (Gnome Armsmaster, 17 min, Elite doors twice, Train at both camps, Goldman's Rube Machine for 2 relics, beat the Necrorancher at 1 HP after a Back Pocket save). Grangerer (p-6d4e, promo code): 13 runs Dec 13-16; lost the first 6 demo runs on Floor 1 (Heating Elemental 3x, Grosteque Grafter, Rogue Golemancer), then **won 7 full runs in a row** after the code (depth up to 9, Knuckleduster, Engineer). Dylan: 4 wins (Play app). **No unknown Play-app device has sent a record yet**, although Play Console counts ~30 acquisitions: Play players either stop before fight 2 (where the share question appears) or say no. Strangers all time are well past 10; the funnel was read by hand on Dec 3 (study A), so funnel.py was not re-run.
- **Dec 24, 2026:** itch API: 269 views all time (+15 since Dec 17). Shared runs from non-testers, Dec 17-24: 10 runs from 6 players. Grangerer (p-6d4e): 4 more wins (depth 11 to 17, now on 1.42.229). Returning: p-8rn0 (run 7, Gnome Alchemist, 1.42.232, mid-Floor 2 at the Rusty Golem after 12 min) and p-lihz (back after 3 weeks, run 6 on 1.42.245, sent at the first Camp). New strangers (corrected the same day from the full records): **p-qkw3** (475x661, Play app 1.42.210) **beat** the Grosteque Grafter on their first run (9 min, 7 boss turns, 16/20 health left) and stopped at the unlock screen (Floor 1 was the free part then); they came back Dec 20 on 1.42.212 and stopped after 2 turns of the first fight; **p-dink** (650x1085, itch demo 1.42.229): won 5 fights in 8 min and left right after the Leper Con-Trap with 8/20 health, the boss next; **p-4tw9** (384x748, Play app 1.42.233): won 3 fights cleanly (4-9 dice paths) and left on the 3-choice loot window after the first Elite, about 5 minutes after its last tap. Four 0-minute runs on 436x653 (Dec 21-22, minutes after each Play upload) are Google's pre-launch test devices, not players (same size as the Nov 24 and Nov 28 ones). None of this week's three died: one was stopped by the old Floor 1 paywall, two left mid-Floor 1 while winning.
- **Dec 31, 2026:** itch API: 281 views all time (+12 since Dec 24). Shared runs from non-testers, Dec 24-31: 5 runs from 3 players, plus 5 Play test devices (436x653, 0-3 min on Floor 1, one per upload Dec 26-28). Returning: **p-8rn0** (run 7, Gnome Alchemist, 1.42.232, died on Floor 2 to the Necrorancher after 15 min); **p-ol45** (601x889 tablet, 1.42.247: run 2 left at the Untamed Unicrows, then died to the Floor 1 boss Grosteque Grafter on 10 min, started run 3 and stopped at camp); **p-z2bi** (720x1112, run 1 on 1.42.247), last seen leaving at the Healthy Hearth shrine, came back and **cleared the demo** (Necrorancher, 32 min, 16 rooms). New: **p-f1b5km4gv88n** (432x918, demo build 1.42.263, Dec 31 17:44-18:11 UTC): the new first game end to end, guided fight, both medals, then **cleared the demo on run 1** in 17.5 active minutes and 19 turns (paths of 4-14 dice, average ~10; best turn 29 on the Bellicose Biomancer; fell to 6/20 after the Fungal Flayer), answered the share question. Expert-level paths for a first run; Jeremy confirmed it was not him, so it is a real stranger on the itch demo (1.42.263 reached Playgama only at 18:00): the first stranger to play the new first game end to end, and a first-run demo clear. Nick (p-w637) 6 runs, 4 wins.
- **Dec 31, p-ol45's Floor 1 boss loss, turn by turn** (run 2, Play app 1.42.247, before the curated first game): reached the Grosteque Grafter (42 HP) on 9/20 health and lost in 5 turns, dealing 7 net damage (42 -> 38 -> 38 -> healed to 42 by Harvest -> 38 -> 35). Paths were not short (8, 4, 5, 8, 8 dice). The tray was: of 4 loot dice, only the first (Tarot Deck) was equipped; Claymore, Acid Potion and Mining Mines all went to the Back Pocket. So at the boss the tray was still 15 starter dice with 5-7 blanks, and an 8-die path made of Hit 1s and Maneuvers dealt about 4. Turn 1's 4 damage went into Grafted Plate's shield. Pruning hit for 5 on turns 1 and 4 (on top of the boss's 1 each turn); the skull warning was on for turns 3 and 4, with no way out at 1 health. The Pocket did save them once (1 -> 5 health). Health was lost before the boss to Feral Pet Rock (17 -> 9 over 5 turns of 1-7 dice). Takeaway: here the loss came from keeping loot in the Pocket, not from short paths. Since 1.42.261 the first game's Equip window picks the Suggested die at once, but runs 2+ still open on the old choice. Contrast: p-f1b5 (the Dec 31 first-run demo clear) equipped all 9 loot dice, each replacing a starter Attack or Maneuver Die I.
- **Dec 31, Pocket picks across all strangers' shared runs** (70 runs from 41 players that reached a loot window; testers and Play test devices left out): 31 of 434 loot dice (7%) went to the Back Pocket instead of replacing a tray die. 14 of 41 players did it at least once, and only 4 did it with half or more of their loot (p-15z3 6 of 11, p-ol45 4 of 6, p-z2bi 1 of 2, p-sh8r 1 of 1). Of the 42 runs that reached the Floor 1 boss: 0 pocketed on Floor 1, 30 of 31 cleared it; 1 pocketed, 8 of 8; 2 or more pocketed, 1 of 3 (p-15z3 pocketed all 6 and still cleared the demo; p-ol45 and p-fna1 died to the boss). Verdict: pocketing loot is rare and mostly harmless; heavy pocketing may hurt but 3 runs is too few to act on. No change; watch it in later reads.

## Outside look: what a new player may chafe against (Nov 27, 2026, build 1.42.173)
A fresh phone (390x844, nothing saved, the real flick and guided fight) played from the title through the first fight,
loot and equip, plus the camp, shrine, foe-rule and boss screens, read as a stranger would. With the play data so far.
1. **Rolling takes a gesture every turn.** The lid must be flicked or double-tapped before each turn's dice (about 50
   times a run). Charming at first; the Settings switch to turn it off is hard to find. Options: a single tap opens the
   lid, or the first tap on the covered tray opens it.
2. **The guided fight ends turn 1 with a red "1 SHORT!"** The planned path deals 6 to the 7-health Bunny (on purpose,
   so turn 2 can teach the lid and the next move), but the red tag reads as a mistake right when the bubble says "tap Go".
3. **Skip tutorial sits in every guided bubble.** The players who skipped did worst (single-die paths for whole fights).
   Option: skipping asks once ("The first fight teaches paths in about a minute. Skip anyway?").
4. **Many words in the first ten minutes:** Sidestep, Leap, Pivot, Boost, Combo, H.O.T., D.O.T., Nullify, Fumble, Reroll,
   Block, Shield, Minion, Skill zone, Pocket / Back Pocket, Relic, Wanted, Overkill, Exact!. Most get a one-time tip
   when they first matter, but the first loot screen already shows Nullify, Reroll and H.O.T. with no explanation, and
   the three small pips on each loot die (3 copies unlock it as a starting die) say nothing.
5. **Every loot pick asks which die to give up.** Good depth, but a decision per fight; Suggest helps.
6. **A new player can spend the Daily Dungeon's one scored try on their very first run** (it sits on the title next to
   New Run).
7. **After the first run the setup screen shows seven locks** (two origins, five classes). Fine as goals; worth
   watching that it reads as "more to earn", not "most is closed".
8. Small: the guided bubbles cover the hero's name and health on phones; the first bubble calls the cream Maneuver dice
   "white".
Not a problem: turn playback (about 2.7 s for a 3-die path), the door and loot-chest taps (feel like rewards), the
guided fight itself when followed.

## Interaction fuzzing (Nov 27, 2026; tools/tests/fuzz_ui.js and tools/bugsearch.js)
- `fuzz_ui.js` plays real runs on a phone with random taps (dice, buttons, menus, doors, loot, camp), double taps, taps
  during playback, reloads mid-turn and phone/PC resizes, checking after every action: the dice drawn tappable match the
  rules, the path is legal, the next-move rings match the reachable dice, health in range, one pop-up at a time, no
  NaN/undefined on screen, no stuck playback, no script errors. About 9,000 actions so far (WEBKIT=1 for the iPhone path).
- Found and fixed: game pop-ups (Victory chest, equip, shrine/relic choices) opened behind a menu opened during the last
  hit; they now wait for the menu to close. A one-off case of missing rings (not reproducible): the rings are now drawn
  synchronously as well as on the next frame.
- `bugsearch.js` (QUICK=1 FLICK=1, 24 games): clean apart from a back gear item crossing the left edge during the big-hit
  screen shake (7 px for half a second, clipped by the arch anyway; not a bug).

## Speed check, build 1.42.181-182 (Dec 2, 2026; Reddit: "a bit laggy on mobile" on itch)
Chromium 395x769 at 2x, CPU slowed 6x, a Floor 1 fight. **Idle:** the first ~5 s of a room keep the main thread ~30% busy (the
room-in, door burst and dust intro animations); after that ~6% (torches, motes, idle sway, chest glow: CSS animations, no DOM
changes). **Path tap to painted frame:** 60-180 ms (Oct 31: 45-52 ms, measured more simply), about two thirds of it style
recalculation of the ~530-node fight; pausing every animation roughly halves the style time, removing the 61 `:has()` rules
changes little. The next-move ring layer (Nov 27) measured every die twice per tap, forcing two full style + layout passes:
since 1.42.182 the boxes are measured once per tray (script per 4 taps 209 -> 148 ms). **Turn playback:** frames p50 16.7 ms,
p95 100-117 ms (Oct 31: 50 ms), a few at 130-250 ms. Next levers if a device report points here: fewer simultaneous idle
animations on slow devices (or under Reduced motion), and a lighter per-die playback redraw.

## Real players' first runs, Nov 24 - Dec 1 (study A, Dec 2, 2026)
Sources: the Runs sheet (every shared run) and the full records of the early leavers (turn by turn). 21 stranger devices:
8 on the Play app (Nov 24-29), 13 on the itch demo (Nov 30-Dec 1, after the r/WebGames post). Caveats: only players who said
yes to sharing are here; a live copy is sent when a room starts and at most every 4 minutes, so "left" means "no room start
4+ minutes after the last copy", i.e. within ~5 minutes; everyone started as Dwarf Armsmaster (the quick start).

**The guided first fight is understood.** Every itch newcomer who took a turn won it in one turn with a long path (4-7 dice,
Hit-Hit-Combo plus more), several Exact! kills, 17-32 s from the fight opening to Go. Equip after the first loot: 13-31 s.
Turn pace in the first free fights: 10-35 s a turn, the same for players who stayed and players who left.

**Where players are lost:**
| Group | Players | What happened |
|---|---|---|
| itch, gone within ~5 min | 4 of 13 | won the guided fight, equipped the loot, entered fight 2, got the "Guild asks" share pop-up 4-6 s in (said yes), and nothing after; 3 of the 4 records end at that exact point |
| itch, left on Floor 1 after 5-8 min | 2 of 13 | one mid-fight; one took the Elite door at 8/20 health, won at 2 health and stopped at the camp |
| itch, reached Floor 2 | 7 of 13 | 5 cleared the demo on their first run (16-28 min), 1 lost on Floor 2 and cleared it on runs 2-4, 2 more started a second run |
| Play, left in the guided fight at 0 turns | 3 of 8 | 2 of the 3 on 436x653 screens, where the bottom dice row was below the screen edge (fixed in 1.42.181) |
| Play, played on | 5 of 8 | 1 lost all 9 runs (Floor 1 boss twice), 1 won 2 of 3, 2 reached Floor 2, 1 left early |

**Read:** comprehension of the first turn is not the problem; the first unguided minute is. Once a player is past fight 2,
most finish the demo. Fight 2 is where three things land at once: the first fight without the guide, a pop-up (the share
ask fires as soon as the screen is clear), and on short phones a tray that didn't fit. Small sample (4 leavers), so these
are leads, not proof.

**Suggestions:** (1) ship the short-screen fit (1.42.181). (2) Move the share ask out of fight 2: after the first camp or
the first fight it ends (a natural pause), never as a fight opens. (3) ~~The fork screen could warn about Elites at low health~~: study D (below) says no, Elites pay off even for beginners. (4) Make quit points measurable: also send the live copy when a fight ends
(still at most one a minute), so the next read can say which turn a player stopped on.

## Elite doors for beginners (study D, Dec 2, 2026, build 1.42.182)
Study A saw a newcomer take the Elite door at 8/20 health and limp to camp at 2. Does a beginner lose by taking Elites?
Beginner-like bot (study_maneuver.js, skill 20, playerLike/questAware/intentAware/tokens off: 5-6 dice paths and ~5 damage
a turn on Floor 1, close to the newcomers' records), Dwarf Armsmaster (the quick start), 400 full runs per door policy.
New knob: `fork:'smart'` takes the Elite only at `smartAt` (0.6) of max health or more.

| Door policy | Died on Floor 1 | Cleared Floors 1-2 (the demo) | Won the run |
|---|---|---|---|
| Always Elite | 12.0% | 57.8% | 45% |
| Always the other door | 7.5% | 51.5% | 31% |
| Elite only at 60%+ health | 9.5% | 54.0% | 34% |

Elites cost a beginner about 4.5 points of Floor 1 deaths (z ~2.2) but repay it on Floor 2 and beyond (+14 points of wins,
z ~4): the third loot choice compounds. Avoiding Elites at low health lands in between on everything. **Don't steer players
away from Elite doors**; if anything, the fork screen could say what an Elite pays ("Pick 1 of 3 loot dice" already does).
The Floor 1 newcomer wall stays the boss (Nov 25 study: the Rogue Golemancer kills 8.8% of novices; the wind-up tip since
1.42.171 can't be measured by a bot, only by play data). Re-running that boss study would repeat it, so it wasn't.

## Maneuver I and difficulty, round 1 (Dec 6, 2026, build 1.42.191)
study_maneuver.js, 4 classes x 4 origins, 40 runs each = 640 runs per cell. Regular profile at depth 0 (r0), expert
bot at internal depth 7 (x7), expert at depth 0 (x0, only the first cells: it wins 96-99% whatever we try).
"Close wins" = won runs where some fight dropped the hero to 25% HP or less.

| Cell | r0 win | r0 deaths F1/F2/F3 | r0 close wins | x7 win |
|---|---|---|---|---|
| Today | 82% | 1/7/11% | 56% | 74% |
| Maneuver I: one blank -> Pivot | 87% | 0/5/7% | 52% | 77% |
| Maneuver I: both blanks -> Pivot | 86% | 0/7/7% | 52% | 77% |
| Maneuver I: one blank -> Block 1 | 87% | 0/6/7% | 42% | 82% |
| Maneuver I: blanks -> Pivot + Block 1 | 89% | 0/5/6% | 42% | 82% |
| All foes +15% HP | 71% (Armsmaster 51%) | 2/15/12% | 64% | |
| Elite/Deadly +25% HP | 76% | 1/12/12% | 61% | |
| Elite/Deadly +1 damage per hit | 76% | 2/14/8% | 67% | |
| +1 damage per hit on Floor 1 | 74% | **8**/10/8% | 78% | |
| Bosses +20% HP | 75% | 1/13/11% | 66% | |
| +15% HP and Elite/Deadly +1 damage | 60% | 4/24/12% | 74% | |

Read: a Block face on Maneuver I helps experts most (x7 +8 points); Pivot alone helps regular players but barely
experts. +1 damage on Floor 1 kills 8% of regular runs on Floor 1 (the onboarding floor): rejected. All +15% HP hits the
Armsmaster hardest (51%). The expert bot at depth 0 is not a difficulty target (99% today); depth is its difficulty.

## Maneuver I and difficulty, round 2; Faerie Fire cap; Monk (Dec 6, 2026, build 1.42.191)
Same harness and profiles as round 1. PB = Maneuver I blanks -> Pivot + Block 1; BL = one blank -> Block 1.
Today: r0 82%, x7 74% (classes r0 arca 88 / arms 79 / dung 84 / guar 77; x7 68 / 71 / 73 / 83).

| Combo (640 runs per cell) | r0 win | r0 deaths F1/F2/F3 | x7 win | x7 deaths F1/F2/F3 | weakest class r0 / x7 |
|---|---|---|---|---|---|
| PB + Floors 2-3 foes +15% HP | 81% | 0/8/10% | 80% | 0/11/8% | arms 76 / arms 76 |
| PB + all foes +10% HP | 85% | 1/8/7% | 79% | 2/12/7% | guar 80 / dung 74 |
| PB + all foes +15% HP | 81% | 1/10/9% | 73% | 3/15/8% | arms 77 / arca 66 |
| PB + Elite/Deadly +25% HP + bosses +20% | 78% | 1/12/9% | 70% | **4**/17/9% | arms 66 / arms 64 |
| BL + Floors 2-3 foes +15% HP | 78% | 0/8/14% | 72% | 0/17/10% | arms 68 / arms 67 |

Read: the Maneuver buff helps experts more than +15% HP hurts them, so PB needs HP on every floor to stay as hard.
BL + Floors 2-3 +15% HP is the only combo harder for both bots that leaves Floor 1 alone; Armsmaster pays most.

Faerie Fire cap (Pixie with glimmer_dust forced, 4 classes x 80 runs): cap 2 / 4 / 6 / none = r0 85 / 88 / 88 / 87%,
x7 82 / 83 / 86 / 82%. Above 4 the cap barely matters (paths rarely hold more than 4 Dodge/Leap/Pivot), so a high cap is
safe and only adds fun.

Monk prototype (patchJs: no zone ability; 4 origins x 80 runs). Flurry A = +max(0, basic dice in path - 2) damage on the
last damaging step; Flurry B = +floor(basic dice / 2); "free Train" = Train doesn't use the camp fire.

| Monk | r0 win | x7 win | x7 deaths F1/F2 |
|---|---|---|---|
| no passive | 71% | 35% | 25/35% |
| Flurry A | 78% | 53% | 9/30% |
| Flurry B | 82% | 57% | 7/28% |
| Flurry A + free Train | 87% | 65% | 6/21% |
| Flurry B + free Train | 85% | 60% | 9/22% |
| Flurry A + free Train + PB Maneuver I | 90% | 88% | 0/6% |

Read: Flurry A + free Train is the only combo inside the class range on both bots (r0 87 = top, x7 65 = just under
Arcanist 68). The PB row isn't a Monk-only option (PB would change every class).

### Round 3 (Dec 7, build 1.42.193): Pivot on Maneuver I; Monk loot-to-upgrade
16 class/origin cells x 40 runs per variant (n=640), r0 = regular bot, x7 = depth 7 bot.

| Maneuver I variant | r0 win | x7 win | Floor 2/3 deaths r0 |
|---|---|---|---|
| base (current faces) | 82% | 73% | 8/10% |
| blank -> Pivot | 84% | 76% | 7/8% |
| Pivot + Floors 2-3 enemy HP +10% | 77% | 71% | 12/11% |
| Pivot + Floors 2-3 enemy HP +15% | 74% | 67% | 12/14% |
| Block1 + Floors 2-3 enemy HP +15% | 79% | 73% | 9/12% |

Read: Pivot alone is worth about as much as Block1 was in round 1 (+2-3 points, biggest for Armsmaster 72->84).
Pivot + 10% is the only package that makes Maneuver I better AND the game harder on both bots; close-wins rise
to 60% (r0). +15% overshoots (Arcanist x7 59).

Monk (Flurry A + free Train), n=320 per variant, always converting every loot die:

| Variant | r0 | x7 |
|---|---|---|
| keep loot (mkAt) | 86% | 65% |
| loot -> upgrade one basic die | 2% | 0% |
| loot -> upgrade two basic dice | 71% | 29% |

Read: a loot die is worth far more than one or two levels. The one-die row is so low (80% die on Floor 2) that the
patch may also be hurting the bot; treat it as "much worse", not an exact number. As an optional choice it can't
hurt a player who ignores it, but it would almost never be the right pick.

### Freeze and Thaw (Dec 7, build 1.42.195)
Does Freeze lock enemies? Option B "Thaw": an enemy frozen on its last turn can't be frozen on its next one. 4 classes x
4 origins x 40 runs (n=640) per row; the Gorget rows give every run Glacial Gorget (two Freeze faces) at the start (n=320).
The bot doesn't see Thaw, so it sometimes spends a Freeze on a thawing enemy (a player would see the chip).

| Rules | Win | Enemy turns frozen | Boss turns frozen | Fights with 2+ frozen turns in a row | 3+ in a row |
|---|---|---|---|---|---|
| r0 current | 81% | 17.7% | 23.8% | 7.4% | 1.9% |
| r0 Thaw | 76% | 14.0% | 18.2% | 0 | 0 |
| x7 current | 67% | 19.8% | 26.2% | 7.1% | 1.7% |
| x7 Thaw | 66% | 15.7% | 20.1% | 0 | 0 |
| r0 Gorget, current | 95% | 34.9% | 37.9% | 16.0% | 3.9% |
| r0 Gorget, Thaw | 95% | 28.8% | 30.0% | 0 | 0 |

Read: Freeze is common (about 1 enemy turn in 6 is skipped) but full locks are rare because fights are short; with a
two-Freeze die 1 fight in 6 has back-to-back freezes. Thaw removes chains completely and costs 0-5 points of win rate
(part of that is the bot wasting Freezes). Freeze dice stay strong (Gorget runs win 95% either way).

## Knuckleduster confirming study (Dec 7, 2026, build 1.42.199)
80 runs per origin, both bots, shipped rules (Flurry +1 per plain Attack/Maneuver die past the first two; Dedication).

| Bot | Dwarf | Gnome | Halfling | Pixie | All |
|---|---|---|---|---|---|
| Regular | 75% | 85% | 91% | 80% | **83%** |
| Depth 7 | 76% | 71% | 74% | 71% | **73%** |

The class average on this build (Pivot + Floors 2-3 HP study) is 77% regular / 71% Depth 7, and the classes span about 78-87% / 55-84%. The Knuckleduster sits near the top of that range but inside it, so no change is needed. (The 1.42.191 prototype ran 87% / 65%; the harder Floors 2-3 since then pulled the regular bot down.)

## Loop census (Dec 7, 2026, build 1.42.200)
Looking for the next "Freeze lock": a per-turn trace of every fight (foe health and Shield, player health and Block,
Minions on the tray, path damage, Freeze, Nullify, healing, Block), all ten classes x 2 origins, both bots, 40 runs per
cell (1,600 runs; 12,007 regular-bot and 10,878 Depth-7 fights). A streak = the same thing 3+ turns in a row.

| Pattern | Regular 3+ | Depth 7 3+ | Longest | Notes |
|---|---|---|---|---|
| Foe loses no health over a round | 0.0% | 0.0% | 4 / 6 | no foe-side lock anywhere |
| Foe Shield up at your turn | 3.6% | 2.0% | 8 / 6 | Eelagator Escapee 42%, Half-life Host 40%, Ditched Heist 37%: slows, never stalls |
| 6+ Minions on the tray | 0.0% | 0.2% | 8 / 10 | Self-Replicating Forge, Myceleus at Depth 7 (Swarming) |
| Path deals 0 damage | 0.0% | 0.0% | 5 / 7 | |
| You lose no health over a round | 10.5% | 6.5% | 12 / 13 | boss build-up turns (Extruzeon, Ergot, Toadtaur, The Punished) |
| Freeze landed | 0.0% | 0.0% | 1 | Thaw works: never twice in a row |
| Nullify used | 2.7% | 1.7% | 6 / 8 | Extruzeon fights; tokens + faces |
| Healing path | 7.8% | 8.5% | 10 / 8 | Necrorancher, The Punished, Extruzeon |

Fights: median 3 turns, p90 6/5, p99 9/8. One outlier: a 28-turn Ergot Eruption fight (Field Medic, Floor 3) where the
foe healed from 37 back to 97. Foe H.O.T. **stacks without a cap** (each turn adds its `hot`, the pool only drains 1 a
turn: Ergot +3/turn grows its heal by 2 a turn, ~20-25 a turn by turn 15). It only bites when a fight drags: a foe
out-heals a round by 8+ in 0.5% of Ergot fights and 2.2% of Rogue Technician fights, and Ergot's death rate is 1.4%.
A soft enrage, not a lock. Option if testers ever meet it: cap a foe's H.O.T. pool (e.g. at 3x its `hot`).
Also seen: Whence Wolf kills the Depth-7 bot in 10.9% of its fights (the deadliest regular foe at Depth 7).

## Real players since the share-ask move, Dec 2-7 (play-data read, Dec 7, 2026, builds 1.42.180-1.42.198)
Sources: the Runs sheet (rows since Dec 2) and the full records of 13 new itch-demo devices plus the regular testers.
No new Play-app device shared a run in this window (the closed testers who play are the known ones). Only players who
said yes are here; their first copy is sent the moment they say yes, so nothing before the question is ever seen.

- **The one-minute exit is still at the Guild question.** 5 of 13 newcomers said yes (after the guided fight and the
  first loot, ~55-78 s into the run) and sent nothing more: 4 left within 15 s of answering (no leave copy), 1 sixteen
  seconds later. Moving the question onto the closed door (1.42.183) did not move this point. 4 of the 5 had just won the
  guided fight with a 3-8 die path, so it is not confusion. Either the question itself prompts the exit, or it is simply
  the first pause where itch browsers leave anyway; the data can't tell these apart.
- **The rest play on:** 4 left during Floor 1 after 4-16 minutes (one right after beating the Floor 1 boss), 1 was
  25 minutes in on Floor 2, 1 cleared the demo on the first run (70 min), 1 lost on Floor 2 and retried. No newcomer
  died on Floor 1 in this window (the Rogue Golemancer was beaten by the one who met it).
- **Paths and tutorial skippers:** both guide skippers chained at once (4; then 5, 5, 7, 10). The chain tip fired once
  (a 1-die Go) and the next path was 6 dice. One old-build player (1.42.180) made seven 1-die moves in the guided fight.
- **Skills:** 3 of 4 Armsmaster newcomers with 10+ turns used the Skill (9/17, 32/40, 11/23 turns); one never did (0/11).
- **Regulars:** Nick (ax42) won 8 of 10 (up to Depth 9, with four of the unlockable classes); his other 2 were Depth 8
  Halfling Armsmaster runs abandoned early. Dylan's device won 3 in a row, then abandoned 2 runs within 3 turns.

**Read:** the funnel's one clear leak is the first minute, and the only visible marker is our own question. Cheapest test:
ask at the end of fight 2 instead (a win, a natural pause), and compare how many itch plays per day send a record and
where the first copy lands. Everything after the first minute looks healthy for a small sample.

**Dec 15 morning read.** 4 run records since Dec 14 afternoon, all likely family/testers: p-w6370fam34ib (411x822, Play app, runs 32-34; probably Nick on a new install after his code: depth 20 Field Medic win, depth 1 Dwarf Dungeoneer win, Gnome Arcanist in progress) and p-a704dhp41m1u (360x722, Play app 1.42.206, run 13; probably Kat). Nick's Dec 15 run is on 1.42.212, so Google approved the production update. itch: 247 views (241 on Dec 13). No new strangers.

**New installs coloured (Dec 15, Jeremy).** Play-app reinstalls after the launch got new IDs; added to the sheet's colour rules and legend: Kat p-a704dhp41m1u (360x722, run # continues from 13, yellow), Nick p-w6370fam34ib (411x822, run # continues from 29, green), Dylan p-5oohyc1v41s7 (360x699, same phone size as p-ymq0, runs 1-2 on Dec 14, orange). p-6d4es4517xk3 (394x759): 7 runs that hit the Floor 1 paywall ("demo") Dec 13-14, then full-run wins from 3:21 AM Dec 14 on; Jeremy: probably Grangerer (promo code DM'd Dec 13, codes live from 10 PM; matches his "Floor 1 is too short" and full-run feedback). Coloured teal, legend X1, marked est. My morning note calling p-a704 "probably Kat" and p-w637 "probably Nick" stands.

## Boost chains: multiply vs add vs cap x10 (Dec 16, 2026, build 1.42.213)

Why: Grangerer (Arcanist) hit 900 and 1440 damage with 4-5 dice (Boost 9 x Boost 5 x Boost 4 into a Combo), then 10 the next turn, and called it spiky. Boost multiplies Boost (`boostMult *= val` in computePathEffects / computePathSteps). Tested three rules: **mul** (current: x9, x5, x4 = x180), **add** (chained Boosts add: x18), **cap** (multiply, total capped at x10). 8,640 bot runs: study_maneuver.js, 4 core classes x 4 origins x 60 runs per cell, profiles r0 (regular-player bot), x0 (expert, depth 0), x7 (expert, internal depth 7). The rule was patched in with `patchJs` on a snapshot build.

| rule | profile | win % | one-turn kills F1/F2/F3 | boss one-turn | turn damage p50/p90/p99/max | turns with 3+ Boosts chained |
|---|---|---|---|---|---|---|
| mul | regular | 75 | 21/2/2 % | 0.2% | 12/29/62/1,093 | 0.5% |
| add | regular | 75 | 21/2/1 % | 0.2% | 12/28/52/195 | 0.4% |
| cap | regular | 75 | 21/2/2 % | 0.3% | 12/29/53/172 | 0.3% |
| mul | expert d0 | 98 | 35/8/12 % | 2.1% | 16/43/147/14,407 | 1.7% |
| add | expert d0 | 97 | 38/6/9 % | 0.5% | 17/41/80/207 | 1.6% |
| cap | expert d0 | 98 | 37/7/8 % | 0.7% | 17/42/83/238 | 0.7% |
| mul | expert d7 | 67 | 28/4/9 % | 1.5% | 15/39/119/43,207 | 1.4% |
| add | expert d7 | 63 | 27/2/4 % | 0.3% | 15/37/71/223 | 0.9% |
| cap | expert d7 | 65 | 29/3/4 % | 0.3% | 16/38/78/229 | 0.5% |

Arcanist alone (Boost +1): the same shape, stronger tail. Expert d0: boss one-turn 3.6% (mul) vs 0.6-0.8%; Floor 3 one-turn kills 19% vs 9-12%; top 1% of turns 218 vs 88-90. Expert d7 win 62% mul vs 60% add/cap.

Read:
- **Win rates barely move** (0-4 points, within noise for regular play). Damage taken per fight is the same. Multiplying chains is not what wins runs.
- **What multiply buys is the tail:** about 1 turn in 70 (expert) or 1 in 300 (regular) does 100+ damage, and bosses die in one turn 3-7x as often (still only 1.5-3.6% of boss fights). The maxima (14k, 43k) are silly numbers, not a balance problem: the fight ends either way.
- Regular players rarely chain 3 Boosts (0.5% of turns), so Grangerer's 1,440 is a rare jackpot that a skilled Arcanist can aim for, as he did.
- Balance philosophy (Oct 13) accepts over-strong player combos, so nothing here needs fixing on balance grounds. It is a feel call: keep the jackpot (multiply), or tame the tail while keeping two-Boost chains as they are (**cap x10** changes the common case least: x2 x3 = x6 either way; only 3+ chains and big Boost faces are capped). Add is the bigger change (x2 x3 = x5).
- Jeremy's call (TODO 0f point 2). Recommendation: keep multiply, or cap x10 if the 5-digit numbers bother him.

## Bug hunts after the flicker fix (Dec 16, 2026, build 1.42.213)

Since 1.42.212 every redraw of a fight updates the screen in place (no full rebuild), so three hunts:
- **Long fights don't grow.** One 150-turn fight with real drawing: DOM nodes and event listeners stay in a band (about 960-1,550 nodes, 134-228 listeners), the heap creeps ~6 KB a turn (the run's own history). Four whole runs back to back: heap ~12 MB after each, no climb.
- **Monster art on room entry is not slow any more.** Web build over http (as the app loads it), CPU slowed 6x: the monster's picture finishes loading behind the closed door (~0.25-0.55 s after it is inserted) and is on screen ~0.1 s after the door tap; main-thread busy time after a tap is ~0.5-0.7 s in total. Grangerer's "up to 5 seconds for an enemy to load in" fits the old ~33 pictures re-inserted per redraw that 1.42.212 removed; no preloading needed. Ask him to confirm.
- **In-place vs full rebuild under random play** (new `tools/tests/test_fuzzredraw.js`, check.js `fuzzredraw`): the same seeded runs played twice (every redraw a full rebuild / in place) with random path taps, undo, Go, class Skills, Swap/Reroll faces, every token, random relics and low HP. 16 seeds x 260 actions, all 8 classes: 198 fights, ~9,800 screens, 0 mismatches. Three differences turned out to be by design and are skipped by the test: the killed foe's fall (`enc-death`) stays on while the loot chest and equip window draw over the same fight (the foe stays down; a full rebuild stood it up again; the loot/equip buttons are outside that column and stay tappable); ground shadows and the room floor are measured from live layout (they follow the idle sway, 0.4-3.4 px either way, the same before the fix); the newest path-trail segment can be mid draw-in.

**Dec 18: real-player win rate by Depth, 1.42.195+ (since the last balance change: Maneuver I Pivot, Floors 2-3 +10% HP).**
From the Play Data sheet's Runs tab (finished runs only; in-progress and Play Floor 1 paywall rows left out; run numbers
have no gaps, so no unsent losses are hiding).
- Regulars (Nick on both installs, Grangerer, Dylan, Kat): **33 full runs, 33 wins, 0 losses.** Nick 18-0, Grangerer 9-0,
  Dylan 4-0, Kat 2-0. By Depth: 0: 15 wins; 1-4: 3; 5-9: 6; 10-14: 6; 15-19: 3 (Nick d15, d17, d19).
- At Depth 7+ humans are 12-0; the Depth 7 expert bot wins ~71-73%. Skilled humans beat the bot clearly, so bot win rates
  understate how easy high Depth is for people.
- Grangerer climbs about 2 Depth per win (0, 1, 3, 5, 7, 9, 11, 13) and has not lost. Nick mixes Depth 0 runs (9 of his 18)
  with a climb to 19. Highest Depth is 28.
- Newcomers on the demo (Depth 0): 7 clears, 4 losses (36% lost), all 4 to Floor 1-2 bosses or a Floor 2 foe (Necrorancher,
  Bellicose Biomancer, Fungal Flayer, Rogue Golemancer). The early game does bite; it stops biting once a player has learned it.
- Last regular losses: Nick d7 (Extractnid Matriarch, 1.42.145, Nov 17) and an old tester at d1 (Myceleus, 1.42.188).

**Dec 18: close calls in deep human wins (full run records from Drive, 6 of the 12 wins at Depth 11+).**
Lowest health in the run (share of max) and where:
| Run | Low point | Where | Final boss |
|---|---|---|---|
| Nick d19 Halfling Field Medic | 4/18 (22%) | Floor 3 final boss | 12 turns, the real fight of the run (89 turns total) |
| Nick d17 Gnome Alchemist | 8/28 (29%) | Floor 2 Transposer Kitty | 6 turns, never below 31/33 |
| Nick d15 Dwarf Dungeoneer | 6/18 (33%) | Floor 2 Whence Wolf | 8 turns, down to 8/15 |
| Nick d12 Dwarf Knuckleduster | 13/43 (30%) | Floor 3 final boss | 7 turns; never below 85% before it |
| Grangerer d13 Gnome Engineer | 11/28 (39%) | Floor 2 Rogue Technician | killed in 1 turn (1,728 damage on 274 HP) |
| Grangerer d11 Dwarf Arcanist | 8/18 (44%) | Floor 1 boss | killed in 4 turns (720 in one turn on 264 HP) |
- Only 1 of 6 is a close win (<=25%). Most lows are 30-45% and come early (Floor 1 boss, Floor 2 elites) before the build
  comes together; Floor 3 is mostly comfortable, and two final bosses died to one Boost-chain turn (x3-x8 Boosts
  multiplied). Depth's penalties are flat (more foe HP, less healing, fewer shrines), so they bite early and fade once
  the build scales. Max health often climbs well past 18 (28, 33, 43-46) through shrines.

**Dec 18: Boost rule study, round 2** (tools/balance/bg_boost2.py + agg_boost2.py; expert bot that favours Boost loot,
Arcanist/Engineer/Armsmaster/Dungeoneer, gnome, 400 runs per row; Depth 7 and Depth 13 settings). Rules: mul (today,
Boosts multiply), add (x2 then x3 = x5), cap (multiply, at most x10), and both without boosted heals/H.O.T. (noheal).
| Rule | Win d7 / d13 | Boss one-turn kills d7 / d13 | Turn damage p99 / max (d7) | Heal max (d7) | Final boss turns d13 |
|---|---|---|---|---|---|
| mul | 56% / 18% | 2.8% / 1.1% | 149 / 2595 | 128 | 5 |
| add | 52% / 19% | 0.7% / 0.0% | 76 / 199 | 44 | 7 |
| cap x10 | 50% / 16% | 0.2% / 0.2% | 81 / 196 | 30 | 7 |
| mul, no boosted heals | 48% / 18% | 3.5% / 0.9% | 150 / 64812 | (other sources) | 6 |
| cap, no boosted heals | 50% / 15% | 0.1% / 0.5% | 82 / 200 | 21 | 6 |
- add and cap both remove the one-turn boss kills and the thousands-damage tails for a few points of bot win rate at
  Depth 7 and nothing measurable at Depth 13. Dropping boosted heals alone does not touch damage tails.
- The bot is far weaker than skilled humans (they are 12-0 at Depth 7+), so pick by the tails, not by bot win rate.
- A bot that hunts Boost dice wins less than the plain bot at d13 (18% vs 26%): Boost loot is not a trap for the bot,
  but the plain-bot build is safer; the human Boost chains come from planning the bot does not do.

**Dec 18: Boost rules round 3, no boosted heals + diminishing returns** (tools/balance/bg_boost3.py + agg_boost3.py, build
1.42.215, same Boost-hunting expert bot, 400 runs per row). All rules but "today" drop Boost from Heal/H.O.T. Diminishing
rules: half (after the first Boost each adds half its bonus), sqrt (full up to x4, then 2*sqrt: x9->6, x16->8, x36->12,
x180->27), log (full up to x3, then 3*(1+ln(M/3)): x27->9.6, x180->15).
| Rule | Win d7 / d13 | Boss fights lost F1/F2/F3 (d7) | Boss one-turn kills d7 | Final boss turns d7 / d13 | Turn dmg p99 / max (d7) |
|---|---|---|---|---|---|
| today | 65% / 32% | 3/15/3% | 3% | 4 / 6 | 208 / 6088 |
| no boosted heals (mul) | 64% / 28% | 3/16/4% | 3% | 4 / 5 | 209 / 24300 |
| add | 57% / 19% | 2/17/8% | 0% | 6 / 7 | 81 / 206 |
| cap x10 | 61% / 18% | 3/18/8% | 1% | 5 / 6 | 93 / 183 |
| half | 56% / 24% | 5/18/5% | 1% | 5 / 6 | 103 / 3246 |
| sqrt | 60% / 16% | 2/16/6% | 0% | 5 / 7 | 92 / 308 |
| log | 54% / 20% | 3/20/10% | 0% | 5 / 7 | 80 / 170 |
- Dropping boosted heals alone costs ~1-4 win points. Every limit on the chain costs ~4-11 more at Depth 7, mostly at
  the Floor 2 and Floor 3 bosses; one-turn boss kills fall from 3% to 0-1% and final bosses last 1-2 turns longer.
- Boss by boss (about 100 fights each, so +-4 points of noise): no boss becomes an outlier under any rule. The Necrorancher
  (17-21% lost at d7, 35% under log) and Ceramic Golem (15-20%) stay the hardest; Floor 1 bosses stay at 1-7%.
- sqrt keeps the chain growing (x36 still shows x12) with no wall, kills the thousands-damage turns (max 308) and
  costs about as much as the cap. half keeps rare jackpots (max 3246). log is the harshest.
- Bot quirk: the Leech heal still multiplied in the turn steps (the patch covered only Heal/H.O.T.), so "heal max" in the
  raw tables comes from Leech; a real rule change should decide Leech too.
- Win rates are higher than round 2 (d7 56% -> 65%): the bosses now drop next-floor loot and the relic buffs landed in 1.42.215.

**Dec 18-19: a relic room per floor, and the "highest Boost only" rule** (tools/balance/bg_relicroom.py + agg_relicroom.py,
build 1.42.215, plain expert bot, gnome Arcanist/Engineer/Armsmaster/Dungeoneer, 400 runs per row). The relic room
(pick one of three relics) takes route slot 5 on every floor and counts as that stretch's shrine. Boost rules: today;
sqrt (no boosted heals, full up to x4 then 2*sqrt); max (no boosted heals, Boosts in a row don't stack, the highest counts).
| Rule | Room | Win d0 / d7 / d13 | Boss fights lost F1/F2/F3 at d7 | Relics per run (d7) | Loot offers per run (d7) |
|---|---|---|---|---|---|
| today | as now | 98% / 70% / 34% | 2/11/3% | 1.6 | 12.9 |
| today | relic room | 100% / 81% / 38% | 0/8/1% | 3.6 | 12.0 |
| sqrt | as now | 99% / 68% / 28% | 2/13/3% | 1.6 | 13.0 |
| sqrt | relic room | 98% / 76% / 34% | 2/12/2% | 3.5 | 11.8 |
| max | as now | 98% / 68% / 25% | 2/12/5% | 1.5 | 13.1 |
| max | relic room | 98% / 74% / 32% | 1/11/4% | 3.5 | 11.7 |
- The relic room makes runs EASIER, not harder: +6 to +11 win points at Depth 7, +4 to +7 at Depth 13. It trades about
  one loot pick per floor (and one fight, so less damage taken) for about 2 more relics per run; relics outvalue the loot.
- With the plain bot, sqrt and max cost only 2 points at Depth 7 and 6-9 at Depth 13. Both remove one-turn boss kills
  (2% -> 0%) and add a turn to the final boss (5 -> 6 at d7, 6 -> 7 at d13). max is the harshest at Depth 13 without the
  relic room (25%), mostly at the Floor 2 bosses (22% of fights lost vs 13%).
- **Exact version (Dec 19, Jeremy):** each floor's first fight in a Standard slot (room 2, else room 5) becomes the relic
  room and shrine rolls stay as they are, so every floor loses exactly one fight and its loot (bg_relicroom.py, room
  'rrx'; compare with the "as now" rows above, same build and bot):
  | Rule | Win d0 / d7 / d13 | Boss fights lost F1/F2/F3 at d7 | Relics per run (d7) | Loot offers per run (d7) | Fights per run (d7) |
  |---|---|---|---|---|---|
  | today | 100% / 87% / 44% | 0/6/2% | 4.3 (was 1.6) | 11.5 (was 12.9) | 11.6 (was 13.2) |
  | sqrt | 100% / 86% / 39% | 1/6/2% | 4.3 | 11.4 | 11.5 |
  | max | 99% / 87% / 37% | 1/4/3% | 4.3 | 11.6 | 11.7 |
  Easier still: +17 win points at Depth 7 and +10 at Depth 13 under today's rule. Losing a fight costs a loot pick but
  also a fight's damage, and ~2.7 more relics per run outweigh both. Under a relic room the Boost rule hardly matters at
  Depth 7 (86-87%); at Depth 13 sqrt/max cost 5-7 points.

**Dec 19: Depth that grows by floor + "highest Boost only"** (tools/balance/bg_depthgrow.py + agg_depthgrow.py, build
1.42.215, plain expert bot, gnome x4 classes, the game's own Depth presets, 400 runs per row). Growth multiplies Depth's
foe Health bonus (Tougher Scuffs; Dread on Elite/Deadly foes, cap included) by floor; Depth 0 is unchanged.
| Rule | Growth by floor | Win d7 / d13 / d19 | Deaths F1/F2/F3 at d7 | Boss fights lost F1/F2/F3 at d7 | Final boss turns d7 / d13 / d19 |
|---|---|---|---|---|---|
| today | flat | 71% / 34% / 21% | 2/19/8% | 2/7/3% | 5 / 6 / 7 |
| highest Boost only | flat | 58% / 24% / 19% | 4/28/10% | 4/12/6% | 7 / 7 / 8 |
| highest Boost only | x1 / 1.5 / 2 | 50% / 21% / 12% | 2/36/12% | 2/16/10% | 8 / 9 / 10 |
| highest Boost only | x1 / 1.75 / 2.5 | 48% / 16% / 9% | 3/34/15% | 3/13/9% | 8 / 10 / 10 |
- At the real presets "highest Boost only" costs more than in the earlier studies (-13 points at d7), as these presets
  lean on foe Health (Tougher Scuffs 2, Dread 1), which long Boost chains used to melt.
- Growth adds the losses on Floors 2 and 3; Floor 1 deaths stay at 2-4% at d7, so the early game is untouched.
- The bot is far weaker than skilled players (humans 12-0 at Depth 7+), so for them these settings should turn "never
  lose" into "sometimes lose". x1 / 1.5 / 2 is the gentler curve; the steeper one mostly hurts Depth 13+.

## Difficulty curve, old vs new rules (Dec 19, 2026; tools/balance/bg_curve.py + agg_curve.py)
Plain expert bot, gnome, four starting classes, 200 runs per point, the game's own Depth presets. Old = 1.42.215 (Boosts chain, boosted heals, flat Depth), new = 1.42.216 (last Boost counts, no boosted heals, Depth health bonus x1 / x1.75 / x2.5 by floor).

| Depth | Win old | Win new | Deaths F1/F2/F3 old | new | Final boss turns old -> new |
|---|---|---|---|---|---|
| 0 | 98% | 95% | 0/2/1 | 0/3/3 | 4 -> 5 |
| 3 | 91% | 77% | 1/7/2 | 0/15/8 | 5 -> 7 |
| 7 | 65% | 41% | 6/21/9 | 6/34/21 | 5 -> 8 |
| 11 | 50% | 24% | 16/26/9 | 15/48/13 | 5 -> 8 |
| 15 | 36% | 17% | 32/25/8 | 33/40/11 | 7 -> 11 |
| 19 | 21% | 7% | 31/39/10 | 37/48/9 | 6.5 -> 7.5 |

14-26 points off every Depth past 0; Floor 1 deaths unchanged, Floor 2 deaths up about half, Floor 3 doubled at Depths 3-7; steepest step Depth 3 -> 7. Humans were 12-0 at Depth 7+ on the old rules, so watch play data for real losses at Depth 7-11. Chart: https://claude.ai/artifact/NoEeQyg7edLVEXdf6Qftkx

## Turn replay: humans vs the study bot on the same trays (Dec 19, 2026; tools/balance/replay_turns.js)
29 runs by the three strongest players (Nick on two devices, Grangerer; 1.42.196-212, Depths 0-19, 28 won), 1,402 turns. Each logged turn
was rebuilt on 1.42.215 (the chaining rules they played): tray faces after Skills/Swaps/Rerolls, foe and its Health, player Health, Block,
relics held. Every logged path was legal on the rebuilt tray. Not logged, so set to zero: foe Shield/D.O.T./H.O.T., quests already done,
boss phase, Boost tokens (the foe's own D.O.T. is why next turn's Health drop is 5.6 higher than the path's damage on average).

| Per turn | Human | Bot skill 60 | 200 | 600 | 1500 (study default) |
|---|---|---|---|---|---|
| Damage | 30.4 | 21.2 | 29.4 | 30.6 | ~34 |
| Path length | 10.0 | 10.2 | 10.7 | 11.0 | 11.3 |
| Maneuvers used | 1.4 | 2.0 | 2.1 | 2.2 | 2.2 |
| Block | 3.0 | 2.3 | 3.1 | 2.6 | 2.6 |
| Bot's own score of the path | 36.5 | 31.3 | 38.6 | 45.4 | ~49 |
- Path for path, humans play like the bot at skill ~150-600, not better: they pick the same path 2-3% of the time and the bot scores
  its own path higher on 3 turns in 4. Humans walk shorter paths with fewer Maneuvers and take a little more Block (most on Floor 3 and bosses: 4.3 vs 3.4).
- Missed kills: on 403 turns the tray held a kill with plain damage; humans took it 86% of the time (bot 95%+). The missed kills were long
  (median 12 dice, 2.4 Maneuvers vs the human path's 1.5), and on those turns humans had taken 7.6 Block instead.
- Reweighting the bot's score (Block, D.O.T., heal, kill bonus, overkill) barely changes how often the human path wins (22% -> 27% at best),
  so humans don't value things differently; they just don't search as far, and lean a little defensive.
- So the humans' much better win rates (12-0 at Depth 7+ on the old rules vs the bot's 65% at Depth 7) do NOT come from paths. They
  come from the layers this replay keeps fixed: the tray they prepare (Skills, Swaps, Rerolls are already in the logged faces), tokens,
  loot/relic/camp/fork choices. Next calibration step: copy human run choices (loot picks, camp, forks) into the bot, not its path search.

## Run-choice replay: humans vs the study bot's choices (Dec 19, 2026)

`tools/balance/replay_choices.js` read the same 29 human runs (Nick x2, Grangerer; 1.42.196-212) and compared each run choice with the bot's rule.

- **Loot picks** (390 with a real choice): bot agrees 52%. Heal faces are 13% of the faces humans pick, 5% of the bot's. Boost die offered against non-Boost: humans take it 53%, bot 63%.
- **Which tray die loot replaces** (429): bot agrees 40% (both mostly drop Maneuver I and Attack I; humans drop Attack I and Maneuver II more often).
- **Relics** (99): bot agrees 39%. Human pick rate when offered: Echo Chime 73%, Combonatorics 72%, Bloodletter 67%, Banner 64%, Flask 64% ... Dodger Cloak 17%. Never picked: Tincture, Spite Thorns, Grave Tally, Leaper Spurs, Kettle.
- **Camp** (140): Train 76%. Bot rule (rest at <=60% health) agrees 79%.
- **Forks** (174): harder door 69% (F1 60%, F2 69%, F3 78%); the bot always took the harder door.
- **Tray use**: Skill on 35% of turns; 5.2 Rerolls and 3.5 Swaps a run.

Then `bg_choices.py` (Depth 7, gnome, 1.42.216, 200 runs per class) gave the bot each human habit (new knobs in study_maneuver.js: `faceW`, `relicPref`):

| Variant | Win | Arcanist | Armsmaster | Dungeoneer | Engineer | Deaths F1/F2/F3 |
|---|---|---|---|---|---|---|
| bot as is | 42% | 40 | 36 | 45 | 48 | 3/39/16 |
| human relic prefs | 40% | 40 | 32 | 38 | 48 | 3/41/17 |
| values heal loot (heal 2, H.O.T. 2.2, leech 3) | **71%** | 70 | 66 | 70 | 76 | 1/13/15 |
| smart fork (harder door at >=60% health) | 47% | 50 | 42 | 38 | 59 | 2/28/22 |
| all three | 72% | 67 | 64 | 74 | 82 | 2/11/16 |

- **The human edge is mostly sustain.** Valuing heal faces in loot takes the bot from 42% to 71% and cuts Floor 2 deaths by two thirds. Relic taste changes nothing measurable; the fork habit is worth ~5 points.
- **Calibration:** future studies that want a player-like bot should run with the heal `faceW` above (plus `fork:'smart'`). Old studies with the default weights under-rate players by ~30 points at Depth 7, and over-rate how deadly Floor 2 is.
- Design read: healing dice are the strongest loot choice by a wide margin, and the bot's weights undervalued them. Not a bug (players found it; sustain is fun), but worth watching if Depth difficulty is tuned from bot numbers.
- Dec 19: the study bot now values healing loot like players do by default (Depth 7 bot win 42% -> 71%); older bot win rates read ~30 points low.

## Depth growth rerun with the heal-loving bot (Dec 19, 2026)
Same as "Depth that grows by floor" above (bg_depthgrow.py on 1.42.215 with rules patched in, gnome x4 classes, 400 runs per row), now with the default heal-loving bot; plus the shipped 1.42.216 rules (bg_curve.py, last Boost counts + growth x1/1.75/2.5).

| Rule | Growth | Win d7 / d13 / d19 (old bot) | new bot | Deaths F1/F2/F3 at d7, new bot | Final boss turns d7/d13/d19 |
|---|---|---|---|---|---|
| chaining (1.42.215) | flat | 71 / 34 / 21% | **87 / 55 / 26%** | 2/7/4% | 6 / 7 / 7 |
| highest Boost only | flat | 58 / 24 / 19% | 86 / 48 / 19% | 2/8/3% | 7 / 8 / 8 |
| highest Boost only | x1 / 1.5 / 2 | 50 / 21 / 12% | 80 / 35 / 18% | 0/9/11% | 9 / 9 / 9 |
| highest Boost only | x1 / 1.75 / 2.5 | 48 / 16 / 9% | 70 / 34 / 13% | 3/14/12% | 9 / 10 / 10 |
| **shipped 1.42.216** (last Boost) | x1 / 1.75 / 2.5 | (41% d7 in the curve study) | **70 / 32 / 14%** | 3/14/13% | 9 / 10 / 10 |

- The player-like bot wins 15-30 points more everywhere, most at Depth 7-13. The shipped rules take it from 87% to 70% at Depth 7, 55% to 32% at 13, 26% to 14% at 19.
- "Last Boost" and "highest Boost" land within 2 points of each other at every Depth.
- At Depth 7 the Boost rule alone costs almost nothing for this bot (87 -> 86%); the growth does the work (-16). At Depth 13+ both matter.
- Depth 13+ losses start on Floor 1 (19-33% of runs die there at d13/d19 under every rule): the growth doesn't touch Floor 1, so the jump from d11 to d13 is the base presets. Lowest Health in a run hits 8% (median) at d13+: nearly every win is a close call.
- Humans were 12-0 at Depth 7+ under the old rules and beat even this bot; 70% at Depth 7 for the bot fits "sometimes lose" for them.

## Difficulty curve with the heal-loving bot (Dec 19, 2026; bg_curve.py, 200 runs per point; d7/d13/d19 from the rerun above, 400)
| Depth | 0 | 3 | 7 | 11 | 13 | 15 | 19 |
|---|---|---|---|---|---|---|---|
| Old rules (1.42.215) | 100% | 95% | 87% | 66% | 55% | 46% | 26% |
| New rules (1.42.216) | 100% | 92% | 70% | 49% | 32% | 28% | 14% |
| Deaths F1/F2/F3, new | 0/0/0 | 0/4/4 | 3/14/13 | 13/24/14 | 25/28/15 | 26/36/10 | 32/43/11 |
Steepest step on the new rules: Depth 11 -> 13. From Depth 11 on a quarter of runs end on Floor 1 under both rule sets (Depth presets, not growth). Chart updated: https://claude.ai/artifact/NoEeQyg7edLVEXdf6Qftkx

## Boss rule-breakers (Dec 19, 2026; tools/balance/boss_rules_patch.js + bg_bossrules.py, study-only patch on 1.42.216)
Heal-loving bot, gnome x4 classes, 800 runs per row at Depth 7 and 13. Share of boss fights lost, base -> rules (round 1) -> round 2.
Extruzeon has no new rule and still moved 21-34% at d13: per-boss differences under ~5 points at d7 / ~10 at d13 are chance.

| Boss, rule | d7 lost | d13 lost | Verdict |
|---|---|---|---|
| Rogue Golemancer, Load-Bearing (half damage while a Minion stands; each Minion cleared deals 2) | 2 -> 4 -> 1% | 9 -> 7 -> 12% | safe |
| Grosteque Grafter, Grafted Limbs (round 1 removed its moves: Pruning came every turn; round 2 turns them into a do-nothing "Limp") | 2 -> 4 -> 1% | 5 -> 11 -> 5% | safe in round 2 |
| The Necrorancher, Herd Mentality (each Minion cleared deals 1) | 2 -> 3 -> 4% | 3 -> 8 -> 3% | safe |
| Ceramic Golem, Brittle (double damage the turn after Shatterpour drops its Shield) | 5 -> 2 -> 0.4% | 3 -> 5 -> 5% | safe, 1 turn shorter |
| Toadtaur Wizard, Blink (r1: half before the first Maneuver; r2: x0.75 before, x1.25 after) | 3 -> 13 -> 9% | 9 -> 18 -> 10% | r1 too strong; r2 +5 at d7, fights not longer |
| Myceleus, Rot Clock (an edge die rots blank each turn; r1 max 4, r2 max 2) | 7 -> 24 -> 14% | 8 -> 33 -> 20% | too strong both rounds |

Win d7 72% -> 64% (r1) -> 68% (r2); d13 34% -> 29% -> 31%. Losing dice outright (Rot Clock) is the strongest lever in the game: even 2 blank dice add 6-11 points of boss losses.

Round 3 (all eight rules on: round 2's five without Rot Clock, plus three new). Win d7 72% (base 72%), d13 35% (base 34%).
| Boss, rule | d7 lost base -> r3 | d13 lost base -> r3 | Fight turns d7 |
|---|---|---|---|
| Myceleus, Spore Bloom (heals 1 per Minion on your tray at its turn) | 7 -> 7% | 8 -> 4% | 9.2 -> 9.5 |
| Heating Elemental, Exothermic (D.O.T. on it and its own H.O.T. tick double) | 1 -> 1% | 7 -> 4% | 4.1 -> 4.0 |
| Bellicose Biomancer, Mutation (x1.5 from one face type, Hit -> Combo -> D.O.T., each turn) | 3 -> 3% | 9 -> 4% | 5.9 -> 5.0 |
| Toadtaur, Blink x0.75/x1.25 (same rule as round 2) | 3 -> 4% | 9 -> 9% | 9.3 -> 9.2 |
All three new rules are safe; Blink's +5 at d7 in round 2 was mostly chance (+1 here).

### Load-Bearing newcomer check (Dec 19)
Weak bot (skill 60), Depth 0, gnome x 4 classes, Floor 1 boss forced to the Rogue Golemancer, 600 runs each, 1.42.218 with the rule vs the rule removed: Golemancer fights lost 0.0% -> 0.2%, 3.5 -> 3.3 turns, median lowest health 11 both. Even this weak bot doesn't model newcomers (it never dies on Floor 1), so the real-player data (Golemancer kills ~3x as many new players) is still the thing to watch after release.

### Stalls, Frenzy and boss roadblocks (Dec 19, 1.42.218 with all nine boss rules)
Bot, every class (origin rotating) x 4 play styles x Depth 0 / 7, 40 runs a cell (4,000 runs; 400 more with a study-only
Frenzy). Styles: default (heal-loving), aggro (damage x1.5, defence x0.4, old loot weights), weak (skill 60), turtle
(damage x0.3, defence x3, every Block point valued, loot weighted to Block/heal/H.O.T.). New bot knobs dmgW/defW/turtle.
- **Endless fights happen only to a player who refuses to attack.** Default/aggro/weak: no run hit the 400-turn cap;
  longest fight 43 turns; boss fights reach turn 15 in 0-3.4% (weak, Depth 7), regular fights in 0-0.4%. Turtle: 11
  (Depth 0) and 18 (Depth 7) of 400 runs hit the cap, sitting at full health for 300+ turns. The stalled foes are almost
  all regular: Rogue Technician 26 (Zero-Sum: Block heals it), Extractnid Matriarch 9, Self-Replicating Forge 7,
  Bio-Mutant Escape 5, others 1-2; one boss (Toadtaur, 324 turns).
- **Frenzy at boss turn 15** (+1 damage per boss damage act per turn past 14, stacking; boss heals and H.O.T. halved):
  turtle boss fights max 324 -> 42 turns (Depth 0), 107 -> 42 (Depth 7); win rate 82 -> 81%, 32 -> 33%; boss fights lost
  2.3 -> 2.6%, 10.8 -> 11.5%. It doesn't touch normal play (reached in <=3.4% of boss fights) and doesn't end the stalls
  on regular foes (TIMEOUT 11 -> 11, 18 -> 19).
- **No boss is a hard roadblock for a class.** Boss fights lost by class (both depths, all styles): floor bosses 0-6% for
  every class; Extruzeon 10-24%, Myceleus 3-16%, Toadtaur 2-13%. Only flag (over 2x the boss average and >=8%): Medic vs
  Toadtaur 13.4% (67 fights; average 6.5%), weak evidence.
- **By style the walls are the final bosses at Depth 7:** Extruzeon lost 17.5% default, 38-43% aggro/weak/turtle;
  Myceleus 8.6% default, 43-48% aggro/turtle; Toadtaur 2.8% default, 15-34% others. Aggro (little defence) also loses
  21-24% to the Necrorancher and the Ceramic Golem. At Depth 0 no boss takes more than 12% of any style's fights (turtle
  vs Myceleus); default and weak lose under 1% everywhere.
- Big-boss deaths are attrition, not one-shots (median 8 turns, biggest hit ~10 of 16 health for default). Rare 26-31
  hits from Myceleus/Toadtaur when a turtle lets Minions pile up (dmgPerMinion).

### Maneuvers keep a Boost; no player H.O.T. cap (Dec 19, 1.42.218)
Bot, 10 classes x default/weak x Depth 0/7, 400 runs a row, snapshot builds of 1.42.218: as is; a Sidestep/Leap/Pivot
passes a pending Boost on to the next die (instead of wasting it); PLAYER_HOT_CAP 6 -> none.

| row | win as is / Maneuvers keep Boost / no H.O.T. cap | Maneuvers a turn (as is -> keep Boost) |
|---|---|---|
| default, Depth 0 | 100 / 100 / 100% | 1.80 -> 1.86 |
| default, Depth 7 | 75 / 76 / 76% | 1.60 -> 1.66 |
| weak, Depth 0 | 98 / 98 / 97% | 1.64 -> 1.66 |
| weak, Depth 7 | 51 / 54 / 56% | 1.44 -> 1.48 |

- **Maneuvers keep a Boost** is safe and small: win within noise (+0-3 points), the bot routes through ~3% more
  Maneuvers, fights ~2% shorter. Its value is feel (a Boost is no longer thrown away by a Maneuver), not balance.
- **No H.O.T. cap** is safe for win rate (+0-5 points, the most for the weak bot at Depth 7) and damage taken per fight
  is unchanged. The cap cut 6-11 H.O.T. a run (of ~47-57 gained). Without it stacks reach 26-29 at Depth 0 and 44-50 at
  Depth 7 (the biggest stack in 400 runs), i.e. a rare long heal-over-time streak: an over-strong player piece, which
  the balance philosophy allows.
- **A cap of 9** (same runs, PLAYER_HOT_CAP 9): win 100 / 74 / 98 / 58% (rows as above; all within noise of as is
  and of no cap), damage taken per fight the same. It loses 3-7 H.O.T. a run to the cap (as is 6-11) and the stack
  never shows two digits. It keeps most of no-cap's gain (+5 H.O.T. a run vs +9) without the 44-50 stacks.

## Play data read, Dec 16-20 (Dec 20, 2026; sheet up to date with Drive, last record Dec 19 2:53 PM PT)
16 run records since Dec 16, all on 1.42.206-1.42.213. **No one has played 1.42.216 or later yet** (Play players are on
1.42.212 until Google approves the update; the playtest site had it from Dec 19), so the Boost change, Depth growing by
floor, the boss rules and the H.O.T. cap have no real data.
- **Regulars, 12 finished runs, 12 wins:** Nick 6 (Depth 0 x4, Depth 21 Dwarf Knuckleduster: new personal best past 19),
  Grangerer 5 (climb 9, 0, 11, 13, 15: still unbeaten, ~2 Depth per win), Kat 2 (Depth 0 Ranger, Arcanist). Kat has a
  Depth 1 Gnome Ranger run in progress on Floor 2 (Necrorancher, 24 turns). Regulars are now 45-0 since 1.42.195.
- **Newcomers, 2:** p-fna1 (395x769, 1.42.213) lost run 1 to the Rogue Golemancer, then cleared the demo on run 2
  (beat the Necrorancher, 17 min). p-qkw3 (475x661, 1.42.210) played the demo to the Grosteque Grafter (9 min).
- **itch:** 258 views (247 on Dec 15): +11 in five days, no new strangers beyond the two above.
- **Read:** the old rules were too easy for regulars (45-0, Grangerer at Depth 15 and climbing, Nick at 21), which is
  what 1.42.216's Boost change and Depth growth aimed at. Next read: once Play testers are on 1.42.219, check Grangerer's
  and Nick's first runs at their usual Depths (first losses?), turn damage tails (no more 700+ turns), boss fight length
  with the new rules, and Floor 1 newcomer deaths (the Golemancer's Load-Bearing rule).


## Relic, loot dice and fairness census (Dec 20, 2026; tools/balance/bg_health.py + agg_health.py on 1.42.220)
Expert study bot, Depth 7, relic shrines declined, one forced piece per run. Baseline (no relic, no forced loot; the
four standard origin/class pairs plus every class with each origin that has its own relics): Guard 68%, Armsmaster 57%,
Dungeoneer 70%, Arcanist 59%, average 64%. Relics 240 runs each (noise about +-6), loot dice 160 each (one Attack I
swapped for the die from the start; noise about +-8). Fairness: 2 bots (regular REG profile, expert) x Depth 0/7/13,
480 runs each; per fight the study now records the biggest one-turn health drop (`maxDrop`).
- **Relics, strongest:** Scavenger's Acumen +23 (Armsmaster +34, Arcanist +31), Mycorrhizal Bond +15, Nature's Thorns
  +14, Minus-One Mantra +13 (Arcanist +32), Exponential Decay +10. Strong player pieces are allowed; Scavenger's
  Acumen is the one far outlier.
- **Relics, weak:** Inductive Step -8 (Guard/Armsmaster/Dungeoneer -11 to -14; only Arcanist gains) is the one relic
  that clearly hurts. Bloodthirst -4 and FTLeporter -3 lean negative. About ten more sit at -1 to +4 (Prime Edge, Power
  Word: Safe, Compound Interest, Terminal Velocity, Percolation Theory, Equal and Opposite, Bisection Method, Giant
  Killer, Klein Bottle, Need Before Greed): harmless but close to dead.
- **Loot by tier (median change vs an Attack I):** Alloy +2, Gilded +8, Magic +13: the tiers step up as they should.
  Tops: Greathammer +7 (Alloy), Thorned Bulwark +15 and Portable RNGenerator +14 (Gilded), Glacial Gorget +23, Exile
  Elixir +22, Aloo'Minium Armor +21, Measurably Lucky Test Tube +20 (Magic). Below an Attack I: Greataxe and Blunderbuss
  -7, Acid Potion -6, Lance and Tarot Deck -5 (Alloy); Winged Boots -5, Poison Sword -2, Maximum Capacitor -1 (Gilded);
  Warp Crossbow 0 (Magic, the weakest Magic die by 5 points). Arcanist gains most from nearly every defensive die.
- **Win rates:** expert 100 / 71 / 41% at Depth 0 / 7 / 13; regular 85 / 27 / 5%.
- **Fairness, the one outlier: Extruzeon.** Its worst one-turn hit is 100% of max health at Depth 7 and 13 (both bots).
  Expert Depth 7: spike (one turn >= 40% of max health) in 33% of its fights, 15 deaths after entering at >= 60%
  health; regular Depth 7: kills 59%, spike in 55%. Likely cause: Layer by Layer's growth (+2 a hit after Meltdown)
  stacked under Atomic Pull's 9. No other foe one-shots; next worst are Self-Replicating Forge (healthy deaths 11-16 at
  Depth 7), Anti-Euclidean Space (worst hit 94-100%, spikes 28-43%) and Toadtaur Wizard (81-88%). Whence Wolf and
  Illegal Operation kill often on Floor 2 but almost never from full health: hard, not unfair.
- **Suggested next:** a study of Extruzeon fixes (cap Layer by Layer, or Meltdown grows +1); a look at Inductive Step
  and the weak Alloy weapons (Greataxe, Blunderbuss); Scavenger's Acumen stays unless it feels too strong in play.

## Extruzeon fix study (Dec 20, 2026; tools/balance/bg_extru.py + agg_extru.py on 1.42.220, study-only patches)
Every run meets the chosen Big Boss on Floor 3 (forceBoss); 120 runs per cell (4 classes x 30), expert and regular
bot, Depth 0/7/13. Variants: as is (attack +1 a hit, Meltdown +2 a hit, Atomic Pull 9); Meltdown +1; layers capped
at +6; Atomic Pull 6; Toadtaur Wizard and Myceleus unchanged as the yardstick. Numbers are for the boss fight itself:
death rate / healthy deaths (entered at >=60% health) / spike fights (one turn >= 40% of max health).

| Bot, Depth | As is | Meltdown +1 | Cap +6 | Pull 6 | Toadtaur | Myceleus |
|---|---|---|---|---|---|---|
| Expert, 7 | 10 / 7 / 26% | 6 / 6 / 23% | 4 / 4 / 21% | 11 / 8 / 20% | 4 / 3 / 15% | 10 / 9 / 17% |
| Expert, 13 | 50 / 50 / 62% | 35 / 31 / 50% | 13 / 9 / 23% | 27 / 27 / 38% | 10 / 10 / 23% | 9 / 9 / 14% |
| Regular, 7 | 51 / 38 / 55% | 54 / 50 / 48% | 21 / 19 / 40% | 52 / 50 / 46% | 25 / 17 / 21% | 26 / 17 / 13% |
| Regular, 13 | 71 / 71 / 79% (14 met) | 87 / 73 / 60% | 0 / 0 / 0% (7 met) | 86 / 79 / 79% | 44 / 44 / 56% | 33 / 33 / 0% |

- Run win rate, expert Depth 13: as is 24%, Meltdown +1 28%, cap 47%, Pull 6 34%, Toadtaur 46%, Myceleus 32%.
- **Read:** the layers are the problem, not Atomic Pull or Meltdown's rate: only the cap brings Extruzeon in line with
  the other two Big Bosses (expert Depth 13 deaths 50% -> 13%, Toadtaur 10%). Meltdown +1 and Pull 6 only delay the
  stack. At Depth 0 every version is easy (expert 99-100%). The cap makes the fight about 1.5 turns longer at Depth 13.

## Loot/relic buff study + Attack Die I study (Dec 20, 2026; tools/balance/bg_buff.py, bg_atk.py, agg_buff.py on 1.42.222)
Expert bot, Depth 7, the four standard pairs, 480 runs per cell (4 x 120), relic shrines declined (relicLock) unless
noted. Loot replaces one starting Attack I (forceLoot). Baseline (no loot, no relic) wins 67.7%; with shrines open
79.8%. Differences under about 6 points are noise.

| Cell | Win vs baseline |
|---|---|
| Greataxe as is / buffed (blank -> Hit 1) | -0.2 / -0.2 |
| Blunderbuss as is / buffed (Fumble 1 -> Hit 1) | -0.6 / +1.5 |
| Acid Potion as is / buffed (blank -> D.O.T. 1) | -1.9 / -1.3 |
| Winged Boots as is / buffed (Nullify -> Block 2) | +0.4 / **+9.0** |
| Warp Crossbow as is / buffed (blank -> Hit 2) | **+8.3** / +9.6 |
| Hungry Blade / Pivot Compass relic | -3.5 / -2.7 |
| Shrine Bell (vs shrines open) | -2.1 |
| Attack I nerfed (Combo 1 -> blank) | **-30.8** (floor reached 2.85 -> 2.09) |
| Maneuver dice turned into Attack dice | -0.2 |
| Both (nerf + Maneuver -> Attack) | -39.4 |
| Greataxe / Blunderbuss replacing a Maneuver I instead | -0.8 / +1.0 |

- **No dead loot or relics:** with 3x the runs nothing lands clearly below "nothing"; the census's weak list was noise.
  The Alloy weapons are worth about one Attack I. Warp Crossbow is strong as is (needs no buff).
- **Winged Boots** is the one buff that clearly helps (Nullify -> Block 2 takes it from even to strong).
- **Train sets are not why loot looks weak:** replacing a Maneuver I instead of an Attack I changes nothing.
- **Nerfing Attack I is far too big a lever:** Combo 1 alone is worth ~31 points of win rate. With the nerf, Maneuver
  dice are worth ~9 points more than (weak) Attack dice; normally Maneuver and Attack are even (as in Nov 8).

## Play data read, Dec 20-22 (Dec 23, 2026; the Runs sheet plus five full run records, builds 1.42.222-1.42.233)
- **The 436x653 "newcomers" are almost certainly Google's automatic app testing.** All 7 devices of that size (Nov 24, Nov 28 x2,
  Dec 21 x2, Dec 22 x2) are Play-app builds with a new ID each time and 0 turns; the four in December arrived 9-25 minutes after an
  upload finished. Leave them out of newcomer counts. Study A (Dec 2) counted some of them, so its "3 of 8 Play players left at 0 turns" is too high.
- **The new rules bite at high Depth (one run so far):** Grangerer's Depth 17 win (1.42.229) took 73 turns, sat at 1 Health through three
  Floor 2 fights, fell to 0 at the Floor 2 boss and was saved by the Back Pocket. Best turn 75 damage (his record under the old rules: 4,210).
- **Regulars still win at Depth 0** (Nick x2, Jeremy). No new stranger has finished a run on 1.42.216 or later yet.
- **Speed:** on Nick's phone the typical (median) frame per fight went from 25-42 ms (1.42.229) to 11-17 ms (1.42.232), which fits the relic-chain
  fix in 1.42.230 (different class and relics, so not a clean test). Grangerer's phone was at 50-58 ms on 1.42.229: check his next run.
- **After a demo clear:** of 13 strangers who cleared the itch demo (Nov 30 - Dec 17), 7 have no later run on record.
- Since the share question moved to after fight 2 (1.42.203), anyone who quits before that is invisible.

## Slow-phone profile (Dec 27, tools/perf/slowphone.js)
- Setup: 360x722 phone, CPU slowed 6x, bot taps real dice for 3 fights. Real phones flagged slow mostly run at 60 fps and are flagged for freezes, not a low frame rate.
- Biggest cost: the face-off fitters (placeVs, fitFoeRule, fitFoChips, decorateArch, lockQuestSign) measured and wrote on every redraw, every beat of a turn and every die tap. Turning them off entirely cut main-thread time by a quarter and long freezes (>100 ms) in turn playback by about 60%, which shows the size of the cost.
- Fix (commit 41c4c00): a fingerprint of the face-off layout. Fitting runs twice when it changes and is skipped after that. A skipped fit puts its last results back. The figures' idle sway is no longer wiped and restarted by every in-place redraw.
- Measured gain is smaller than the stub test: about 20% fewer playback freezes over 100 ms per turn (old 3.1, new 2.4-2.5), with main-thread time per turn unchanged (about 9.3 s at 6x). The bot doesn't play the same turns twice even with a seed, so these numbers are noisy.
- Second pass (commit 8a8d630): the path line keeps each die's centre and the chest art keeps its reading until something actually moves (ResizeObserver, window, body classes, the tray's shake ending). New check `trail` holds the line on the dice. It also fixes an old slip: a path tapped while the tray still shook stayed a few px off the dice until the next tap.
- Measure the web build (dist/web, art as files, what the apps and the tester site run), not the single file: there every redraw also re-reads the pictures written into the markup, which hides the gains.
- Web build, old vs both passes, per turn of playback: freezes >100 ms 2.4 -> 1.6-1.7, >50 ms 7.9 -> 5.2-6.0, worst frame 250 -> 167-183 ms, average frame 24.9 -> 22.0-22.5 ms. Main-thread time per turn about the same (9 s at 6x): the work left is the browser's style and layer passes after each beat's page changes (an idle fight runs only 9 animations on 40 layers).

## Social clip watch time (Dec 27, 2026; Buffer post metrics, Dec 12-27)
- TikTok gives every post about the same first test group (76-121 views, median ~97) and none has been pushed past it. Instagram 18-131, YouTube Shorts down to 3-15 since Dec 19.
- Average watch time on TikTok is 1.35-3.6 s on every clip, whatever its length (8 s boss clips or 18 s lessons). Likes 0-3, almost no comments or shares.
- Cause found: every clip from tools/media/boss_clips.js and clip.js opens on the closed chest lid (bottom half of the screen is a brown box) for 1.0-1.7 s, and the puzzle clips for 1.65 s. The dice appear right when viewers leave.
- Fix: `python3 tools/media/trim_lid.py OUT clip.mp4 ...` cuts each clip where the lid has cleared. All queued posts were swapped to trimmed copies on Dec 27. Run it on every new clip before upload.
- To watch: average watch time and views on the trimmed posts (from Dec 28 on IG/TikTok, Dec 30 on YouTube) against the ~1.8 s / ~97 views baseline above.

- **Dec 29, first lid-trimmed clip (Myceleus, posted Dec 28):** Instagram 17 views, 4.07 s average watch (old clips 2.0-2.65 s); TikTok 75 views, 1.83 s (old 1.4-1.8 s; Buffer last read TikTok 3.5 h after posting). Opening on the dice looks better on Instagram, flat on TikTok; one clip, small numbers. Lesson 6 did not post (Buffer YouTube limit). Read again after the Dec 30-Jan 2 trimmed clips.
## Play data read, Dec 23-27 (Dec 28, 2026; Runs sheet + three full records)
- **Strangers: 5 real ones** (the 436x653 Google test devices left out again: four more, each 9-25 min after an upload). All on
  1.42.232-1.42.247, so none had the set first game, the no-healer first fight or the short-path hint (1.42.251).
  - p-8rn0 (360x780, run 7): Gnome Alchemist, lost at the Floor 2 boss (Necrorancher) after 15 min. A returning player.
  - p-ol45 (601x889 tablet, run 2): 13 turns on United Separatists, mostly one-die paths (often the Heal die at full health),
    then nearly died to Feral Pet Rock (Back Pocket save). The case 1.42.251 was made for.
  - p-4tw9 (384x748, run 1): played well (7-9 die paths, won the Elite in 2 turns), then left at the 3-die loot window.
  - p-z2bi (720x1112, run 1): won the guided fight and the Viscous Orb, picked the Healthy Hearth shrine, answered the share
    question there and never came back.
  - p-lihz (395x769, run 6): 0 turns at camp.
- **Two first-run players left at a choice screen** (loot after the Elite, the shrine), not in a fight. Too few to act on; watch
  whether 1.42.251+ first runs also stop at the first shrine or first 3-way loot.
- **itch:** 274 views all time (+5 since Dec 24). Play and the short clips are where new players come from.

## Playables/portal load time (Dec 28, 2026; 1.42.254, Playwright, 4 Mbps down, 150 ms latency, no compression)
- Title after **5.0 s**, everything loaded at 6.1 s. Before the title: index.html 481 KB (120 KB of it the three fonts),
  game.js 1.13 MB, playgama-bridge.js 413 KB, plus YouTube's game_api script (a blocking request on every host).
- Compressed (gzip -9) those three are 166 + 377 + 116 KB = 0.66 MB, so a host that compresses gets the title in about 2 s.
  Not worth minifying game.js for the ~0.2 s it would save. Art (4.5 MB, 172 files) loads after the title.

## Strangers' first runs, Oct 15 - Dec 27 (Dec 28, 2026; Runs sheet, Run # 1, regulars and 436x653 test devices left out)
About 38 first runs from strangers on record (only players who said yes to the play-data question are on it).
- **Reached the demo's end or Floor 2: ~17.** Most of these are Nov 30 - Dec 12 itch players on the Floors 1-2 demo.
- **Left at the start of fight 2, no turn taken: 7** (3 rooms, 1 turn, ~1 min: qp07, n81o, c0su, va01, vcud, 1au4, cj9y;
  1.42.130-1.42.198). The question was asked right then on those builds; 1.42.203 moved it to after fight 2 (Dec 7).
- **Left in fight 2 or 3 after a few turns: ~8** (Feral Pet Rock, Grafted Grifter, Untamed Unicrows, Unbound Automa, Transposer Lair).
- **Since the move (1.42.203+), 6 first runs:** one Floor 1 loss (Rogue Golemancer), two app Floor-1 clears, and three that
  stopped at or soon after the question (p-dink in room 7, p-4tw9 at the loot after it, p-z2bi at the shrine where it showed).
- Can't separate "the question made them leave" from "we only see what they did up to saying yes": a player who says No
  sends nothing. The Playables build never asks (no outside calls); the CrazyGames build still asks (its rules are on Jeremy's list).

## Health check on 1.42.254 (Dec 28, 2026)
- bugsearch.js with QUICK=1: 54 games (every origin and class, relics, save/resume, fresh-device quick starts), no findings.
- audit_a11y.js: 53 hits, none new. 43 are contrast on the paper Wanted sign and the shrine's Boon note (the known false
  reading: the paper is a pseudo-element); the end-screen Menu button is 4.21:1 (white on slate, just under 4.5);
  tap-size hits are the Wanted sign, the end-screen Details bar and setup tabs partly scrolled out of view.

## Draft Shield relics (Dec 28, 2026)
The to-do idea "1 damage per Shield gained" can't work as written: players never gain Shield, only foes do (14 foes
and 6 boss moves add it). Two drafts built on foe Shield instead, tested on a study copy of 1.42.254 (Armsmaster,
4 origins x 150 runs per cell, relic forced, no other relics; casual-skill bot at Depth 0, expert at internal depth 7):

| Relic | Casual win % | Expert d7 win % | Damage taken per fight vs Shield foes |
|---|---|---|---|
| None | 77.8 | 70.8 | 6.7 / 8.3 |
| **Conservation of Mass**: Shield you break on a foe becomes your Block | 88.2 (+10) | 79.0 (+8) | 4.7 / 6.9 |
| Fracture Mechanics: your damage breaks foe Shield twice as fast | 78.7 (+1) | 72.0 (+1) | 6.6 / 8.4 |
| Nature's Thorns (yardstick) | 85.7 (+8) | 82.3 (+12) | 5.8 / 6.8 |

- Conservation of Mass is in line with Nature's Thorns: a solid normal relic, under the +20 bar for gating (RELIC_TIER).
  It turns the Shield foes (the ones that drag fights out) into the fights where you build Block.
- Fracture Mechanics is dead content (+1): Shield is small next to a full path's damage. Dropped.
- Jeremy dropped both (Dec 28): neither goes in the game.

## First-game walkthrough (Dec 31, 2026)
A script played the first game on a fresh phone (395x769, no automation flags, so every tip, card and pop-up was on) at
real speed: about 3.5 words read per second, 3 s to think per turn, the Suggested loot and relic, the Hearth door, then
the standard door. It took 7.5 minutes to clear Floor 1; a new player will be slower.
- **What it says:** 52 separate messages. About 500 words of lessons (guided fight 103, tips 126, doors 84, New Action
  cards 49, loot help 84, medals 37); the loot and Equip windows add their dice and buttons on top (the Equip window
  is ~100 words, read 6 times). 32 of the messages stop play until tapped.
- **Bug: tips got covered.** A New Action card that was due for the room opened up to 1.7 s after a tip, covered it, and
  the tip still counted as seen. Lost this way: the Leap lesson's tip (0.4 s), the Skill-blank tip (0.4 s) and the
  boss's rule (0.2 s). Fixed (1.42.260): a card claims its room at once, waits if a lesson tip is up, and a tip covered
  within 1.5 s comes back later. Rerun: the Leap tip and the boss rule stayed up their full 9 s.
- **Bug: the Skill card under the fork doors.** The Armsmaster Skill card could open while the fork's two doors were up;
  the doors' layer took the Got it tap. Fixed: it waits for the fork and the Equip window.
- **The Combo card came in fight 4,** three fights after the guided fight taught Combos. Fixed: finishing the guided
  fight counts as having seen it.
- **Fight 2 was crowded:** the door with the goal, the Skill card (48 words), the Leap card and a Skill tip, all before
  the set big turn, at the spot where 7 of 38 strangers left. In the first game the Skill card now waits for fight 3.
- **Stacked but working as built:** the Guild's play-data question opens on top of the Shrine door after fight 2 (both
  wait for a tap); First Blood and Pentagonal Path pop up together on a first-turn win.
- The Minion lesson only comes if the Viscous Orb survives a turn; with the Leap lesson and a loot die it usually dies
  in one, so most first games won't see it.

## First-game Floor 1 and its boss (Dec 31, 2026)
The player-like bot (study_maneuver.js) played the set first-game Floor 1 (guided fight skipped, lessons and big turn
on, random fork doors), 100 runs per cell, 1.42.260:

| Bot | Avg dice per path | Dwarf Armsmaster clears F1 | Gnome Arcanist clears F1 | HP entering boss | Lowest HP in boss fight |
|---|---|---|---|---|---|
| Regular (calibrated profile) | 8.4-8.6 | 100% | 100% | 18 of 20 | 14 |
| New player (search 20, rarely Skill/Swap, mostly random loot) | 7.2-7.9 | 100% | 100% | 17 | 12 |
| Two-die paths (search 4, no Skill/Swap, random loot) | 2.3 | 0% | 4% | 4-6 | 0 |

- The Grosteque Grafter is not a wall: no bot that builds real paths came close to losing to it.
- With two-die paths the whole floor fails (deaths spread over the Golem, the Automa, the Amanitabomination, the boss),
  so the first game stands or falls on whether a player grows their paths: the guided fight, the big turn and the
  short-path nudge. Normal Floor 1 for comparison (new-player bot, random rooms): 98%.
