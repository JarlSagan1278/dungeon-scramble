# Boss rules promo (Dec 20, 2026, build 1.42.220)

Pictures in this folder (`bosses/`): `slide_00.jpg` (cover, 3x3) + `slide_01..09.jpg` (one rule each), all 1080x1350 for a
4:5 carousel; `bosses_16x9.jpg` (1920x1080) for itch, X, Bluesky and Reddit. Remake: `node build.js --release && node tools/media/bosses.js`
(PNG originals land in docs/release/media/bosses/, git-ignored). Drafts only: nothing is posted until Jeremy says so.
Steam posts must not link itch (point to dungeonscramble.com instead).

## Reddit (r/IndieDev, r/roguelites, r/incremental_games-style: one picture, the 16:9 grid)

**Title:** Every boss in my dice-path roguelike now breaks one rule of the game. Here are all nine.

My wife and I designed Dungeon Scramble as a board game: roll a 4x4 tray of dice, then draw one path through them like a
word in Boggle. Each die you step on fires its face (Hit, Combo, Leap, Block...), in order.

Playtesters told us the bosses felt like big regular monsters. So this week every boss got a rule that changes how you
plan your path, shown on a plaque under it:

- **Load-Bearing** (Rogue Golemancer): half damage while any Minion stands, and every Minion you clear hits it for 2.
- **Exothermic** (Heating Elemental): every D.O.T. and H.O.T. on it ticks twice.
- **Grafted Limbs** (Grosteque Grafter): at 2/3 and 1/3 health a graft falls off, and a move goes with it.
- **Herd Mentality** (The Necrorancher): every Minion you clear hurts it too.
- **Mutation** (Bellicose Biomancer): a new weakness every turn, Hit, then Combo, then D.O.T.
- **Brittle** (Ceramic Golem): when its Shatterpour drops its Shield, your next path deals double.
- **Layer by Layer** (Extruzeon): every hit adds a layer, so its attack grows and never shrinks.
- **Blink** (Toadtaur Wizard): lead with a Maneuver; dice after it deal x1.25, dice before it x0.75.
- **Spore Bloom** (Myceleus): it heals 1 for every Minion left on your Tray.

The damage counter shows each rule as you draw (e.g. "Minions: half", "Blink x1.25"), so you see the effect before you press Go.

Which one would you want to fight first? Free demo (Floors 1-2) on itch: https://dungeonscramble.itch.io/dungeon-scramble

## itch devlog

**Title:** Nine bosses, nine broken rules

Every boss in Dungeon Scramble now bends one rule of the dice. A plaque under the boss says which, the damage counter
shows it while you draw your path, and the Codex keeps the full text once you've met it.

(the nine bullets above)

Also in this update: Maneuvers pass a Boost on to the next die, the swap suggester counts blank faces, your H.O.T. stacks
to 9, doors no longer say "tap to enter", and drawing a path no longer flashes the screen on some phones.

The demo here covers Floors 1-2, which holds six of the nine bosses (you meet one per floor, so each run is different). The three Co-consuls of Floor 3 are in the full game on Google Play.

## Short social (X / Bluesky / Threads, with bosses_16x9.jpg or the carousel)

9 bosses. 9 broken rules. Every boss in Dungeon Scramble now bends the dice: half damage while its Golems stand, double
damage when its Shield cracks, a new weakness every turn... Read the plaque, then plan your path. Free demo:
https://dungeonscramble.itch.io/dungeon-scramble #indiedev #roguelike #boardgame

## Carousel caption (Instagram / Facebook, the 10 slides)

9 bosses. 9 broken rules. 🎲 Swipe to meet them. Every boss in Dungeon Scramble now bends one rule of the dice; the plaque
under it tells you which. Which one would you fight first? Free demo at the link in bio. #indiegame #roguelike #dicegame
#boardgamedesign #gamedev
