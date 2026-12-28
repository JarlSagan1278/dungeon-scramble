# Dungeon Scramble — TODO

Updated Dec 20, 2026 (build 1.42.219; item 0 current). Nov 26 (build 1.42.173; Nov 26 shipped: PC hero sheet, touch rewards, chain hint, accessibility and text passes; PC layout prototypes were tried and dropped, see decisions/look_and_feel.md). Nov 24-25 shipped: foe rules (6 + a secret), Daily guard rail, five unlockable
classes with signature objects (Pointer the schnauzer, printer, cauldron, field kit, deck), the Additive Inverse Easter
egg, tiered achievements (35), the Wanted poster pop-up, boss wind-up tip, text audit, idle-work cap, Steam achievement
wiring. Done work lives in `CHANGELOG.md`; decisions in `decisions/` (index: `PROJECT_CONTEXT.md`); study results in
`STUDY_FINDINGS.md`. Release checklist (40 items): Checklist tab of https://claude.ai/artifact/ExGeVZnx3Xe1RZnYnHmxLH

## Now: first players
0. **Grangerer's feedback (Dec 18, docs/playtests/2026-12-18_grangerer.md).** Done in 1.42.215: flicker hunt, quest wording,
   minor relic buffs, boss loot one tier up, loot favours least-seen dice. Done in 1.42.216 (Dec 19): last Boost counts,
   no boosted heals, Depth grows by floor, Compound Interest relic. Done in 1.42.218-219 (Dec 19-20, on Play): all nine bosses
   break a rule, Maneuvers pass a Boost on, swap suggester counts blanks, no "tap to enter", path-tap flashing fix (Kat),
   H.O.T. cap 9. Parked: purples by Floor 3 (no fun fix), Frenzy/enrage (only turtling stalls), price (more data).
   Tray arranging dropped (Jeremy, Dec 20). Open: Kat's phone check of the flashing fix; first real data on 1.42.216+ (STUDY_FINDINGS Dec 20 read).
0. **Reddit (Dec 1): "a bit laggy on mobile" on itch.** Jeremy asked which device and when; follow up once they answer. (Short screens: fixed in 1.42.181.)
0b. **Make the dice read as real cubes (Jeremy, Dec 4):** "increase the salience of the dice themselves... show an isometric
   view of a die to hammer home that they are actually cubes." Places a true 3D cube (CSS 3D, six real faces) could show:
   the **loot chest** (the new die tumbles out and lands showing its rolled face), **holding a die** (the face list becomes a
   cube you can spin to read all six faces), the **lid flick** (dice tumble as cubes for a beat before settling flat in the
   tray), **camp Train** (three cubes knock together into one), the **Back Pocket save** (the pocket die rolls across the
   screen), the **Codex Dice tab** (a slowly turning cube per die), and the **title / itch cover** (one big hero die).
   Cheapest everywhere: a slight bevel on tray dice showing a sliver of side faces. Pick the 2-3 that matter most first.
   **Done: the loot chest tumble (1.42.184), the tray bevel and the Codex cube (1.42.185). Hold stays a plain description (Jeremy). Camp Train and the Pocket save as cubes (1.42.187). No title hero die (Jeremy, Dec 10: the two cubes are enough).**
0c. **Reddit feedback (Dec 13, r/IndieDev, a player who finished Floor 1):** "How does replacing dice work? At no point did I know how many dice I actually have, or what exchanging a 5-side Maneuver die for a 3-side heal die does. Does it increase the odds of empty rolls?" Done in 1.42.213 (Dec 14), approved by Jeremy Dec 13: say "16 dice" on the swap picker; show each die's blank count there (e.g. "3 blank → 4 blank") so a worse-odds swap is visible; a one-line tip on the first swap that the old die goes to the Back Pocket and a blank ends a path.
0d. **Free part of the Play app (Grangerer, Dec 13, after a second run; Dec 16: wait for more data, price too):** "the price point feels too high... floor 1 is too short of a look into the game. If floor 1 is a decent look at all features, then the game is too simple." The itch demo gives Floors 1-2 but the app gives only Floor 1. Open question for Jeremy: make the app's free part Floors 1-2 too (STORE / hasFullGame gate in logic.js). Dec 20 look (play-data sheet): the only stranger paywall data is Grangerer, who ended at the Floor 1 gate 6 times (7-13 min each) before a promo code, and p-qkw3 (9 min, ended there once); Floor 1 takes ~10 min, the Floors 1-2 demo ~17-21 min. Floor 1 never shows Gilded loot, regular foes with rules or the Floor 2 bosses; what regulars pay for in practice is Depth (30+ runs), which stays locked either way. Jeremy chose Floors 1-2 free (built in 1.42.221; live on Play with the updated store listing, Dec 20); next read: unlock_offer vs unlock events and Play Console purchases. Also from him: copies of Attack Die I / Maneuver Die I looked like they might be different dice (cleared up after the Codex).
0e. **Flicker on an older phone (Dylan, Discord name JohnnyBoyo, Dec 13; device p-ymq0yc74cp82, 360x699, Play app, confirmed by the record name Dec 14):** "screen flickering on all animations for my older phone, Reduce Motion fixes most of it." A rendering glitch, not slowness: his Dec 14 record (a 42-minute depth 6 win, 81 turns) has no slow_device event (slow-device mode only lowers effects; it never turns on Reduce Motion). Asked for: phone model, Android version, Play app or browser, which animations flicker most. Then try that WebView version (or the same Chrome version) and look at compositing-heavy effects (filter/drop-shadow animations, many layered transforms). Same message: balance feels great, the Freeze change makes it more strategic, automatic Ranger Fetch works.
0f. **Grangerer's first full run (Reddit DM, Dec 14, Play app with a promo code), six points:**
   1/5. **Flicker** (fixed in 1.42.212; Dec 16 hunts: room-entry art and long fights are fine, fuzzredraw clean) "like it is redrawing the whole scene each time an action is done", and "sometimes up to 5 seconds for an enemy to load in". Second flicker report after Dylan's (0e): top of the next update. Suspect: full `render()` rebuilds (room changes, pop-ups) recreate `<img>` elements on a slow Android WebView, so art blanks and re-decodes. Check with Playwright and CPU throttling (CDP 4-6x): which actions replace the enemy/portrait `<img>` nodes, and how long the enemy art takes to show.
   2/6. **Boost chains feel excessive/spiky** (Dec 16: keep multiply; reversed Dec 19 in 1.42.216: only the last Boost counts, chaining is the Compound Interest relic): 900 damage with 5 dice, 1440 with 4 (Arcanist: Boost 9 x Boost 5 x Boost 4 into a Combo), then 10 damage the next turn. Boost multiplies Boost (`boostMult *= val`, logic.js ~2112), and the Arcanist makes every Boost 1 stronger. Balance philosophy allows over-strong player combos; Jeremy's call whether Boost-into-Boost should add instead of multiply, or be capped.
   3. **Doors open by themselves** though they say "tap to enter" (auto-open since Nov 25, Jeremy's feel audit: ~25 taps saved a run). He wants to tap. Options: drop the "tap to enter" text, or a Settings switch (auto-open on/off), or longer wait.
   4. **Tray "deck building":** a new run places dice at random and there is no way to arrange the tray; replacing basic Attack/Maneuver dice is always right for ~12 pieces of loot, because it adds consistency. Design note for Jeremy.
1. **Onboarding for tutorial skippers (Nov 25 play-data read, STUDY_FINDINGS "Real first runs: how new players
   start"):** the two newcomers who skipped the guided fight did worst (single-die paths for a whole fight; a quit with
   0 turns). Proposed: a one-time "chain the dice" nudge when a first-runs player presses Go with a one-die path while a
   longer one is on offer. Live since 1.42.173 (Nov 26); watch whether skippers' path lengths grow.
2. **Google Play closed test:** 12 testers opted in since Nov 24 (33 in the group, 22 installs, Nov 28); the 14 days
   finish Dec 8, then apply for production (review up to ~7 days). The Friday workflow uploads new versions. Before that,
   create the `full_game` product (~Dec 5), full_game made and a test purchase worked on Jeremy's phone (Dec 10); restore check passed Dec 13 (a redeemed promo code unlocked on launch: "You have the full dungeon"); in production since Dec 12.
3. **Keep reading the play data** (Dec 7 read in STUDY_FINDINGS: the first-minute exit still lands on the Guild question; no Floor 1 newcomer deaths since Dec 2) (sheet `1W1TyynfdWTlxMqzr7TJOTZKMY6sOPBVPfXVd41kcGSM`; records in Drive folder
   "Dungeon Scramble Play Data (runs)"; `tools/playdata/funnel.py`; `node tools/playdata/replay.js RUN.json [--fights]` prints a run turn by turn with each tray and the path order, Dec 28). Watch: Floor 1 deaths in first runs (the Rogue
   Golemancer; does the 1.42.171 wind-up tip help?), tutorial skips, Skill use, who reaches the class unlocks.
4. **Retune only from real data.** Bot win rates are not human ones (STUDY_FINDINGS).

## Waiting on Jeremy
- **Art to make** (names sheet "Art Needed" tab; `tools/media/art_brief.js` draws the exact-size sheet): the five class
  objects and Pointer's head token (placeholders in the game now), optional Pointer running. Send the
  PNGs and Claude swaps them in.
- **Title art** (2048x2434 canvas `DungeonScramble_TitleArt_canvas.psd`; export full size; keep the logo layer for Steam).
- **Redraw the remaining AI-assisted art** (pixie portraits, the remaining original loot) to shrink the disclosure.
- **Steam:** pay the app fee; with the app ID: Steamworks achievements (list + icons from
  `tools/media/steam_achievements.js`), Steam Cloud, store page (draft `release/steam_page.md`, capsules ready).
- **Design calls:** Dylan's bigger ideas (Perfect Kill reward, a Sniper class, leaderboards): set aside (Dec 10).
- **After the Play release:** the Goblins and Ents origin pack (Dec 6 decision).
- **Dylan's "anv" screenshot** (the Minion tip renders "any" correctly here).

## Next for Claude
- **Steam wiring once there's an app ID:** steam_appid for testing, check achievements fire in the client, Steam Cloud
  for the save, controller glyphs. (Electron app in `steam/`; achievements already reported via steamworks.js.)
- **New classes (1.42.169-1.42.170):** watch unlock timing in real data (Medic at 10 runs is meant to reach strugglers).
  Prototype balance: Medic Heal 1 (85% expert), Ranger 65%, Engineer/Alchemist 85% (STUDY_FINDINGS).
- **Difficulty drift (Nov 23 study):** bots win far more than in October; retune only when real runs show it's too easy.
- **Guild Rank / Daily Dungeon:** watch real use; possible next: class mastery tracks, cosmetic rank rewards.
- **Forks:** watch real `fork_pick` events before tuning (bot: always Elite 50% vs Standard 39%).
- **Hero gear:** per-item settings in assets.js (LOOT_SLOT etc.); class objects sit in front by the wall and the
  left-foot item makes room (`.hero-gear.has-prop`).
- **Room dressing:** no per-floor props (Nov 25, Jeremy: plenty of screen clutter already); his own ivy strands (V3) only if wanted.
- **Performance on slow phones:** idle work capped (Nov 25: no frame loop without a controller, looping decor pauses
  after 20 s idle). What's left is paint of running animations; only if testers report stutter.

## Later
- **Depth 14+ Floor 1 attrition (Nov 25):** 64% of expert-bot runs at Depth 14 end on Floor 1. Jeremy: a heal is the
  wrong fix for the hardest mode; revisit only if real players' data shows it unwinnable.
- **Floor 1 elites +30% health from run 2:** studied Nov 25 (felt, no extra deaths); not done (newcomers struggle).
- **Optional caps, only if play feels unfair:** damage-per-Minion specials count at most 8 Minions; Extruzeon layers max +12.
- **Relic look polish:** a bracelet view in the relic list, sockets that grow with depth.
- **A conversion relic** (e.g. 1 damage per Shield gained).
- **Co-op multiplayer** (lowest priority): https://claude.ai/code/artifact/1a2e8cb1-5527-400c-b4a2-defff09d6323
