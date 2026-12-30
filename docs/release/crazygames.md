# CrazyGames submission (Dec 23, 2026, build 1.42.240)

**Submissions are closed to new developers until Jan 10, 2027** (their notice, Jeremy's screenshot Dec 23). Drafts can be made
now. Until a developer is established (3 games reviewed, 30% accepted): one game in review or Basic Launch at a time, and 3
rejections in a row mean a 14-day wait. So: send one good build, not a quick one.

## Files
- `node build.js --portal`, then zip `dist/portal/web` (index.html at the root). About 6 MB, 173 files.
- `node tools/media/portal_covers.js` -> cover_landscape_1920x1080, cover_portrait_800x1200, cover_square_800x800.
- check.js `portal` holds the build to the rules below.

## What this build leaves out, and why (docs.crazygames.com, read through search; the site is blocked from the container)
- No Google Play button and no itch links: app-store links are never allowed in the game. **The Google Play address goes in the
  store-link fields of their Developer Portal instead.**
- No fullscreen switch or F11: they supply their own.
- No service worker or manifest. Wide layout from 800 px (960 elsewhere), since their frames can be small.
- One link to dungeonscramble.com, in Settings > Credits (a developer website is allowed in the menus).
- Shared runs and run cards say dungeonscramble.com. Play data from here is marked `portal`.

## Steps for Jeremy
1. Now: make the developer account and a draft, upload the zip and the covers, paste the text below, and play it in their preview.
2. On the form: engine HTML5; desktop and mobile; orientation landscape on desktop, portrait on phones, if it lets you pick both.
3. Read these two on their site first, since search couldn't settle them:
   - **AI-assisted art.** Two outside guides say their rules don't mention it (Sept 2026). If the form asks, answer yes:
     some art began as AI images and was repainted by hand.
   - **Play data.** The game asks "may we keep a record of your runs?" and sends nothing without a yes. If their rules want
     something else, Claude can switch the question off in this build.
4. Jan 10 or later: rebuild from the newest version, upload, Submit.
5. No CrazyGames SDK needed yet (Dec 30 check of docs.crazygames.com: optional for Basic Launch, required only if they pick it for Full Launch; Claude adds it then).

## Text to paste
**Title:** Dungeon Scramble

**Short description:**
> Roll 16 dice, draw one path through them, and fight your way down the dungeon. Each die you step on hits, blocks or heals, in order.

**Description:**
> Dungeon Scramble is a turn-based dice roguelike. My wife and I designed it as a board game first.
>
> Each turn you roll 16 dice into a 4x4 tray and draw one path through them. Each die you step on hits, blocks or heals, in order, so the order matters. Monsters show their next move, so you can decide whether to go for the kill or block.
>
> Between fights you pick up new dice and relics, visit shrines, and rest or train at camp. You fall back on the spare dice in your Pocket if you run out of health.
>
> This version has the first two floors, with six bosses that each follow their own rule. There's also a Daily Dungeon that's the same for everyone.

**Controls:**
> Mouse or touch: tap dice to draw a path, then Go. Hold or point at a die to see its faces.
> Keyboard: 1234 / QWER / ASDF / ZXCV pick dice, Enter is Go, Backspace is Clear. Arrow keys and Space work too.

**Tags:** roguelike, dice, turn-based, strategy, puzzle, dungeon

## After it's live
Basic Launch ends after at least 7 days and 500 plays. Read their numbers and the `portal` runs in the play data then.
