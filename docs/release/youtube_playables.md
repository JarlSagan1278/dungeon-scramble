# YouTube Playables through Playgama (Dec 26, 2026, build 1.42.248)

Jeremy (Dec 26): "Build both" (this and the Play listing test). Playables are games people play inside YouTube. Playgama
publishes HTML5 games there (and to other sites) from one upload; their SDK, Bridge, has to be in the game.

## Files
- `node build.js --playables` -> `dist/playables/web/` (index.html, game.js, playgama-bridge.js, playgama-bridge-config.json,
  art/). Zip that folder with index.html at the root. About 6.1 MB, 176 files (YouTube's first-load limit is 30 MB).
- It is the portal demo (Floors 1-2, no store or itch links) plus:
  - **Saves go through YouTube.** At start the YouTube save is copied into the game's storage before the game reads it;
    every change is sent back (a second after it, batched by Bridge to one write per 5 s, at once on pause). Same keys as
    Settings > Back Up Progress; the play-data log stays on the device.
  - **Quiet while YouTube pauses or mutes the game** (`PLATFORM_QUIET`).
  - **No outside calls or links:** no play-data question or uploads (the address isn't in the file), no dungeonscramble.com
    link in Credits, no Share/Save Card button, no backup code (it needs the clipboard), the finished Daily button
    doesn't share.
  - YouTube's SDK (`https://www.youtube.com/game_api/v1`) is loaded only on YouTube's own game host.
- Bridge SDK 2.5.3 is vendored in tools/playables/vendor (npm @playgama/bridge, LGPL v3, unmodified).
- check.js `playables` plays it with a stand-in for YouTube's SDK: start, ready signal, save both ways, quiet, no outside
  requests, and a run saved mid-fight continuing on a fresh device.

## What I could not check
Google's Playables pages and Playgama's wiki are blocked from the container, so these come from the SDK's own code and
Playgama's site as search shows it. Read them in the Playgama developer cabinet before submitting:
- Whether a game with **no ads** is accepted (Bridge supports ads; we call none).
- Whether the demo's end ("Floor 3 and the Big Bosses wait in the full game") is fine with no link.
- **AI-assisted art.** If asked, answer yes: some art began as AI images and was repainted by hand.
- The Menu button reloads the page (`location.reload()`); if their review flags it, Claude can make it go back to the title
  without a reload.

## Steps for Jeremy
1. Make an account at developer.playgama.com.
2. Add a game, upload the zip, add the covers (the CrazyGames ones from `node tools/media/portal_covers.js` should fit;
   portrait is required for YouTube).
3. Pick YouTube Playables (and any other sites you like; the same build runs on Playgama's own site).
4. Paste the description from crazygames.md ("Text to paste"). Submit, and send Claude any review notes.
