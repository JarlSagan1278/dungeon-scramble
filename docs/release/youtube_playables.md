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
  - **Between-run ads (Dec 27, 1.42.250):** leaving an end screen asks Bridge for one interstitial (`window.DSPlatform.betweenRuns`,
    hook in render.js `backToTitle`). Dec 29 (Jeremy): no timing of our own any more; Bridge keeps each
    platform's gap (60 s by default, plus any first-ad delay the platform sets), as Playgama's required step 7 asks; never mid-run
    (Main Menu or Abandon during a run show none); quiet while it plays; a failed ad, or one that never starts within 2.5 s,
    goes straight on. Bridge's own error pop-up is off. Dec 29: the boot script also reports loading progress
    (`setGameLoadingProgress` 10 -> 90 while game.js downloads, 100 when it runs) and sets `bridge.gameVersion` so the
    Playgama console's error list shows which build an error came from. No rewarded ads and no banners (YouTube has none).
  - **Daily leaderboard (Dec 27):** a scored Daily try (not practice, not given up) posts `dailyPoints` (logic.js: 1,000 per
    fight won, 5,000 for reaching the end, plus 999 minus turns for runs that reach it) to Bridge leaderboard `daily`,
    YouTube's one native leaderboard (`ytgame.engagement.sendScore`). YouTube's board is per game, not per day: as far as
    the SDK shows, it ranks each player's scores across all days, so it reads as "best Daily score", not today's.
- Bridge SDK 2.5.3 is vendored in tools/playables/vendor (npm @playgama/bridge, LGPL v3, unmodified).
- check.js `playables` plays it with a stand-in for YouTube's SDK: start, ready signal, save both ways, quiet, no outside
  requests, and a run saved mid-fight continuing on a fresh device.

## What I could not check
Google's Playables pages and Playgama's wiki are blocked from the container, so these come from the SDK's own code and
Playgama's site as search shows it. Read them in the Playgama developer cabinet before submitting:
- Playgama's ad rules (the build shows between-run interstitials only; see above) and whether they want rewarded ads too.
- Whether the demo's end ("Floor 3 and the Big Bosses wait in the full game") is fine with no link.
- **AI-assisted art.** If asked, answer yes: some art began as AI images and was repainted by hand.
- (Dec 26, 1.42.249: Menu and Play Again no longer reload the page.)

## Steps for Jeremy
1. Make an account at developer.playgama.com.
2. Add a game, upload the zip, add the covers (the CrazyGames ones from `node tools/media/portal_covers.js` should fit;
   portrait is required for YouTube).
3. Pick YouTube Playables (and any other sites you like; the same build runs on Playgama's own site).
4. Paste the description from crazygames.md ("Text to paste"). Submit, and send Claude any review notes.

## Status
- Dec 27, 2026: Playgama checked Dungeon Scramble and put it in the New section on playgama.com: https://playgama.com/game/op7ydukdybnd4x (the old link leads there too). Live, check passed. It stays live 30 days, plus 30 with each update or boost. To get into the full catalog it still has to meet its target numbers (see Playgama's email).
- Dec 27, 2026: Jeremy uploaded 1.42.252 as an update (adds 30 days).

## Playgama distribution (read from the developer console's own text, Dec 27)
- Distribution starts only once the game is in the main Playgama catalog: Playgama publishes on playgama.com first, then on the partner sites that fit, and adds more if early results are strong. It never publishes where the game is already live.
- To get into the catalog the game must meet its qualification targets within 30 days (they depend on the game's category: average play time over the last 200 qualifying plays, D1 retention, interstitial/rewarded ads per play; checked overnight). Each update or boost adds 30 days; a game that meets them stays with no time limit.
- In the game form: "I agree that Playgama may distribute my game on any partner platform" and "I want to exclude specific platforms". Exclude Crazy Games (we submit there ourselves on Jan 10) and Google Play (our own app).
- Partner list in the console: Yandex, VK, OK.ru, VK Play, Crazy Games, Game Distribution, GamePix, Lagged, Y8, MSN, GameSnacks, Facebook, Discord, Telegram mini apps, YouTube, TikTok, Reddit, Huawei, Xiaomi, Samsung, JioGames, Amazon Appstore, Microsoft Store, Google Play, and others.
- Every developer gets one free boost: on the game's page, Use free boost. It needs all three covers (square, portrait, landscape) and runs ads made from them on Playgama, which brings real players toward the targets.
- Dec 27, 2026: Jeremy started the free boost.

- 2026-12-30: 1.42.254 (Bridge paces ads, loading progress, gameVersion) uploaded as archive cmy9qvnsb00klj80hlojeg42l,
  Playgama QA (agent mode, on the same build served locally: the archive's games.playgama.net host is blocked here)
  complete and passed, 55/55, no issues; published to the qualification page (release cmy9rn1im03ewjw0hmun9neg7).
  Known small gap: sound keeps playing for ~0.5 s while an ad loads (quiet only once it opens).

- 2026-12-30 (1.42.255): the build sends a run funnel to Playgama's telemetry through `bridge.analytics.send` (`portalFunnel` in logic.js, `DSPlatform.event` in tools/playables/web.js): `progression_started` (step_id run, first_move), `progression_completed`/`progression_failed` (step_id fight with floor and step_index; step_id run with outcome), `tutorial_completed`. Why: Dec 26-30 had 54 sessions, 40 reached the title (game_ready) and only 11 stayed 30 s after it, with no way to tell where they stopped. Read it with get_game_telemetry_analytics, then get_game_telemetry_event_analytics per event. No performance_sample yet.
- 2026-12-30: 1.42.255 uploaded to Playgama as archive cmy9wfys50ffqj80h9cwdijv8 (unpacked, Bridge check PASSED). Not published yet: waits on Jeremy's QA and publish answers.
- 2026-12-30: Playgama QA (agent mode, local copy of the same 1.42.255 build) complete and passed, 55/55, no issues. Pause check note: the pause came as a room opened, so its opening animation finished in the first ~2 s, then the frame held still.
- 2026-12-30 17:10 UTC: 1.42.255 published on Playgama (release cmyae4h8y01m7mp0i70498ysj, PUBLISHED). First funnel read scheduled for Dec 31.
- 2026-12-30 (1.42.256): Dec 30 telemetry showed 23 sessions start loading and only 13 reach game_ready. The wrapper fetched game.js by XHR for the progress bar and then again by a script tag (no cache headers locally, so twice). It now runs the XHR text as an inline script with `//# sourceURL=game.js` (falls back to the script tag if a page rule refuses inline code). Throttled Pixel 5 (4x CPU): title 6.4 s -> 4.4 s at 1.5 Mbps, 3.3 s -> 2.2 s at 4 Mbps. Next possible win: the 404 KB title cover JPEG (re-encoding it at q80 saves ~140 KB; Jeremy's art, so asked first).
- 2026-12-30: 1.42.256 uploaded to Playgama as archive cmyaokmpl0wnnmz0h99pwop9e (unpacked, Bridge check PASSED). Not published: waits on Jeremy's QA and publish answers.
- 2026-12-30: Playgama QA (agent mode, local copy of the same 1.42.256 build) complete and passed, 55/55, no issues. This run's guided fight took two turns (lid roll between); the pause came as a room opened and its opening animations played out for a few seconds before the frame held still.
- 2026-12-30 22:50 UTC: 1.42.256 published on Playgama (release cmyaqa14m0320ko0hf84avtuu, PUBLISHED). The Dec 31 funnel read should also compare core_initialization_started vs platform_message_game_ready for sessions after this time.
- 2026-12-30 (1.42.257, branch only): Playgama's error log had one failed game.js load (Dec 27, one player, never reached the game). The wrapper now retries the download once after 1.5 s (and the script-tag fallback once, as game.js?r=1); test_playables aborts the first request and checks the title still shows. Not uploaded yet: held to ship with whatever the Dec 31 funnel read turns up, so Jeremy answers QA/publish once.
- CrazyGames note: their docs say the SDK is optional for Basic Launch (needed only for Full Launch), so the portal build can go in as it is on Jan 10.
- 2026-12-31 (1.42.258, branch only): funnel adds progression_started fight/shrine/loot and progression_completed loot/shrine, with floor, step_index, minute, guided (+ turns on fight results, options on loot). Includes 1.42.257's retry. Upload with the Dec 31 read's findings, then ask Jeremy about QA and publishing.
- 2026-12-31 (1.42.259, branch only): adds the first game's set big turn, New die, door goal and mid-run medals (portalFunnel unchanged). Upload this one (not 1.42.258) after the Dec 31 read.
- 2026-12-31 (1.42.262): fight results in the funnel carry avg_path (dice per path) and short_turns (turns of 1-2 dice). Bots: ~7+ clears Floor 1, ~2 fails it.
- 2026-12-31 (funnel read, Dec 30-31): 30 sessions started loading, 15 reached the title (game_ready), 9 played 30 s, 5 played 60 s, no errors. Every 30 s/60 s session was before 17:10 UTC Dec 30, i.e. on the build before the funnel. On 1.42.256 (live 22:50): 7 sessions started loading, 2 reached the title, none played 30 s, so no funnel events came in (0 custom events; the SDK's analytics.send does queue them). Too few players to judge the loading fix; loading is still where half leave. Uploaded 1.42.263 (archive cmybtb3yo0htql60hrp5bi8bx, check PASSED); QA and publishing wait for Jeremy.
- 2026-12-31: QA Tool (agent mode, local copy of the uploaded 1.42.263 build, since *.games.playgama.net is blocked here): complete, passed, no issues, nothing pending. Notes: SDK version check passed but says "outdated" (vendored Bridge 2.5.3); size 2.0 MB. Publishing waits for Jeremy's separate yes.
- 2026-12-31 18:00 UTC: Jeremy OK'd; 1.42.263 published to the qualification page (release cmybvd7hu0m8ql60hr1zx8vms, PUBLISHED 18:00:28). Update note: more help in the first run (a lesson per Floor 1 fight, Equip picks the Suggested die, mid-run medals).
- 2026-12-31 (1.42.264): the build had Bridge's loading screen off for every platform (disableLoadingLogo since 1.42.248), so on a 1.5 Mbps phone Playgama players saw ~7 s of a blank dark page with only the gear icon before the title. The config now turns it back on for platform id `playgama` only (`platforms.playgama.disableLoadingLogo: false`; YouTube keeps its own loader): a Playgama logo from ~2 s that fills with our progress. Title about 0.5-1 s later than without it (the logo fades out). The QA tool reports platform `qa_tool`, so the override only shows on playgama.ai itself.
- 2026-12-31 19:05 UTC: 1.42.264 uploaded (archive cmybxk4cx14r8nx0hxqo3byw9, build check PASSED). QA and publishing wait for Jeremy.
- 2026-12-31 (Jeremy: yes): QA on 1.42.264 (local QA link, same steps as 1.42.263): complete, passed, no issues; all 68 checks passed or not applicable. Publishing waits for Jeremy.
- 2026-12-31 19:57 UTC (Jeremy: "Publish 1.42.264"): published to the qualification page (release cmybzjino19d2nx0haxlxe62j, PUBLISHED). The Jan 2 funnel read now compares sessions after 20:00 Dec 31 with the 1.42.263 numbers.
- 2027-01-02 (loading looked into; Jeremy: "Look into the plagama loading issue"). Sessions that started loading / reached game_ready: Dec 27 41/30, Dec 28-29 12/9, Dec 30 23/13, Dec 31-Jan 2 14/7 (since 1.42.264: 7/4). All: 90/59. No errors apart from the Dec 27 failed download. 1 of the last 7 who reached the title played 30 s. Small numbers.
  - Found: (1) game.js was only asked for after Playgama's SDK and the save answered, so a slow SDK delayed the title by its whole time; (2) Bridge's loading logo (on since 1.42.264) covers the finished title ~1.5 s, and Bridge only records game_ready once it has gone, so people leaving in that time count as never reaching the title. Until Jan 2 00:00 UTC Bridge used a longer holiday loader on Playgama (code date, finale 2.1 s instead of 0.4 s).
  - 1.42.267 (branch only, not uploaded): game.js downloads beside the SDK, then the cover; code still waits for the save. Pixel 5 emulation, stand-in SDK, 1.42.266 -> 1.42.267, time until New Run can be tapped: quick SDK 2.7 -> 2.5 s (20 Mbps), 4.1 -> 3.4 (4 Mbps), 6.6 -> 5.9 (1.5 Mbps); slow SDK (about 3.6 s of answers) 5.5 -> 5.6, 7.0 -> 6.5, 9.6 -> 7.7. The real SDK's speed is unknown (playgama.com can't be reached from here).
  - New custom event `loading_step` (step_id sdk_ready / code_ready / title, seconds since the page opened): read it with get_game_telemetry_event_analytics. A session with core_initialization_started and no sdk_ready left before the SDK answered.
- 2027-01-02 (1.42.268, branch only, not uploaded; Jeremy: "Use my cover art"): Bridge's logo is off everywhere; `#ds-load` in tools/playables/web.js shows a 37 KB copy of the cover (tools/cover_small.webp since 1.42.269; redraw it if the cover changes) with a bar, before the game's styles and with the SDK script deferred. The small copy stands in on the title until the full cover is here. game_ready no longer needs drawn frames (background tabs). Same timing set-up as above, first picture on screen / New Run tappable: quick SDK 0.1 / 1.0 s (20 Mbps), 0.2 / 1.9 (4 Mbps), 0.4 / 4.3 (1.5 Mbps); slow SDK 0.1 / 4.3, 0.2 / 5.2, 0.4 / 6.3. 1.42.266 was 2.7, 4.1, 6.6, 5.5, 7.0, 9.6 to New Run, with the logo first seen at 0.3-2.0 s.
- 2027-01-02 (Jeremy: "Run Playgama QA"): 1.42.268 uploaded as archive cmydxhhkx6qppnx0hodcsg0ca (build check PASSED). QA Tool (agent mode, local copy of the same build, since *.games.playgama.net is blocked here): complete, passed, 55/55, no issues, nothing pending. SDK version check passes but still says "outdated" (vendored 2.5.3). Loading picture also checked inside the tool with game.js held back 2.5 s. Not published: waits for Jeremy's separate yes.
- 2027-01-02 04:41 UTC (Jeremy: "Publish 1.42.268"): 1.42.268 published on the Playgama qualification page (release cmydxozgb45csl60hj618w8nh, PUBLISHED; content check still PASSED). Funnel read moved to Jan 6 and now looks at loading_step.
