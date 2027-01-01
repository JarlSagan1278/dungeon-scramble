# The Second Breakfast (Jan 1, 2027)

Jeremy: "Make another in-universe surprise". The halfling tavern's menu, nailed to a wooden board: "Served between the Camp and the Boss."

- Every dish is a real loot die, shrine or monster with its real art. The chips under a loot die are its real faces, read from src/data.js when the menu is drawn, so they stay right if a die changes.
- Breakfasts: Bonus Breakfast (the halfling house die), Morel Dilemma Stew, Mushroom Cap ("Not food. It is a hat."). Sweets: Cool Whip, Viscous Orb Pudding (its own flavor line), Blood-Drive Treats (costs 3 max HP, as the shrine does). Drinks: Healing, Ironskin and Drafter's Draughts, Unlabelled Mixture. Not Served Here: Straw of the Last Lamia, Pleasant Parasite? (26 picks last season).
- The chalkboard is the camp rule (Rest or Train, with the real 185 / 74 count); the house rules are Minion clearing, pixie illusions and the Back Pocket rule.
- Files: menu.jpg (1080x1350), menu_big.jpg (2160x2700), menu_close.jpg (top left).
- Remake: `node build.js && python3 tools/media/tavern_menu.py` (layout in tools/media/tavern_menu.html, dishes in the .py).
- Jan 1: carries the Deep Kaiju ARG mark (gold seismograph trace) and a canon-only tremor clue; see docs/release/social/arg.md.
