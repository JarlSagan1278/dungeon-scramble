# Print-and-play Floor 1: feasibility (Dec 31, 2026)

Jeremy (Dec 31): "investigate the feasibility of 3" (a free printable Floor 1, for the itch page and board-game
communities). Nothing is built yet. This note is what it would take, from the game's own data (src/data.js).

## Verdict

Doable, and cheaper to make than it sounds. The starting dice are normal six-sided dice, and Floor 1's foes are one line
of stats each, so a printed version needs no custom dice and no new art. The real cost is a paper playtest by Jeremy and
Kat. The digital game keeps the books for you (Combo neighbours, Boost carry, foe turns, Minions), and some of that
needs a simpler paper rule.

## What the game already gives us

| Piece | In the game | On paper |
|---|---|---|
| Starting dice | 8 Attack Die I (1-2 Hit 1, 3 Combo 1, 4-6 blank), 7 Maneuver Die I (1-2 Sidestep, 3-4 Leap, 5 Pivot, 6 blank), 1 origin die | 16 ordinary d6 in two colours (most people own them; about $8 new). Roll, read the face off the die's card. Origin die: a third colour plus its card. |
| Tray | 4x4 grid | One printed sheet with 16 squares. |
| Foes | 12 on Floor 1, health 7-18, one damage number, some with Minions, Shield, healing or D.O.T. | One card each: art, health, "each turn" line, heavy turn every 3rd (elite) or 2nd (deadly) turn. |
| Bosses | 3, each hits for 1 every turn plus a loop of 3 specials (e.g. Rogue Golemancer: Summon Golems, Golem Lemma 7, Brace 4) | One card with the loop as a track; slide a marker each turn. That is close to the Next Turn plaque. |
| Loot | 20 loot dice in Floor 1's pool | One card per die with its 1-6 faces; you roll an ordinary d6 for it. No stickers needed. |
| Route | camp, fight, fight, fight or fork, camp, fight, fight or fork, boss | A strip on the tray sheet. |
| Rules text | 33-page rulebook already generated from the data (tools/gen.js, print_rulebook.js) | Cut to 2 pages. |
| Art | All foe, boss and die art in src/art/ | Same files. The rulebook pipeline already turns HTML into a PDF here. |

## What needs a paper rule (Jeremy's calls)

1. **Combo and Boost math.** It's fine by hand (count touching attack dice, multiply), but people will make mistakes. A
   small reference strip with two worked examples covers it (the puzzle cards already explain it this way).
2. **Minions.** The game drops them on random dice. On paper, roll 2d4 for row and column. Leap clears one it jumps over.
3. **Wanted sign quests** (e.g. "3 Maneuvers: +5"). Optional rule, or leave out of Floor 1.
4. **Shrines (11), traps (4), relics (28), classes (11), Camp Train.** For a first version: one class (Armsmaster),
   no relics, camp = heal or upgrade one die (swap its card for the II card), shrines and traps left out or 3 of each.
5. **Boss rules from December** (Golemancer's half damage while golems are up, and so on). Each is one sentence on
   its card. They fit.
6. **Health and status tracking.** A track along the tray sheet edge with cubes or a paperclip, for your health, the
   foe's health, Block and D.O.T.

## Size of a first version

- 1 tray sheet (grid, route strip, health tracks)
- 2 pages of rules
- 3 pages of cards (16 dice cards incl. upgrades, 12 foes, 3 bosses, 20 loot dice: ~51 cards at 9 per page = 6 pages,
  or about 3 pages if loot is cut to 8)
- Total about 6-9 printed pages, black-and-white friendly.

Making it: about a day of my work to lay out the PDF from data.js (same way as the rulebook), then a round of paper
play and fixes. It stays in sync with the game if the cards are generated from data.js like the rulebook.

## Who it's for and where it goes

- The itch page as a free download next to the browser demo (itch lets a page offer files).
- BoardGameGeek's print-and-play and solo forums, and r/printandplay. These are board-game players, not the
  browser-game crowd we reach now, and "it started as a board game" is a true story they care about.
- It gives away nothing the free demo doesn't already (Floors 1-2 are free).

## Open questions for Jeremy (parked Jan 1, 2027: Jeremy, "the logistics are too much"; not pending)

1. Which class (Armsmaster is the quick-start one)?
2. Keep quests and shrines, or leave them out of version 1?
3. Is the old tabletop manual worth digging out? Some of these paper rules may already exist there.
4. Colour or black and white?
