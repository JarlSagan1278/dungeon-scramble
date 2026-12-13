# Steam launch checklist (Dec 13, 2026)

Everything on our side is ready to the point where Steam needs an app ID. Order matters: Steam makes a new developer
account wait before a game can be released, and a store page must be live ("Coming Soon") for at least 2 weeks before
release. Check Steamworks' own help for the current waiting periods; they change.

## Ready now (checked Dec 13 on 1.42.211)
- **Store page text:** `steam_page.md` (short and long description, tags, genres, features, requirements, content survey, AI disclosure). Counts recounted from the built game.
- **Capsule images:** `node tools/media/steam_capsules.js` -> docs/release/media/steam/ (all 9 sizes). The big ones (main capsule, library hero, library logo) come out soft because the cover art is only 860 px wide. The library logo should be the title lettering on a transparent background, not a crop of the cover.
- **Screenshots:** docs/release/media/steam/screenshots/, seven at 1920x1080: path firing, boss hit, boss next move, planning a path, picking a door, camp, loot. Steam needs at least 5.
- **Trailer:** docs/release/media/trailer.mp4 (37 s, 1920x1080, with sound). Steam takes the MP4 upload directly.
- **Achievements:** `steam_achievements.md` (36 on Steam) and earned/locked icons in docs/release/media/steam/achievements/.
- **Builds:** `node build.js --steam` (full) and `--steam --demo` (Floors 1-2). Both start, run a fight with no errors, use the PC layout, show no itch or Google Play links, and their Settings Fullscreen and Quit reach the desktop window. The Windows and Linux app folders come from Actions > Steam build (tick "demo" for the demo).

## Jeremy: in order
1. **Steamworks account:** partner.steamgames.com. Sign up with the Dungeon Scramble Steam account, accept the agreement, fill in bank and tax details (US tax interview, W-9). Identity checks can take a few days.
2. **Pay the $100 app fee** for Dungeon Scramble. It comes back after $1,000 of sales. You get an **app ID**; send it to me.
3. **Demo:** in Steamworks, add a demo app to the game (no fee). You get a second app ID; send it too.
4. **Store page** (Store Page Admin): paste the text from `steam_page.md`, upload the capsules, screenshots and trailer, set the tags, fill in the content survey including the AI disclosure, then submit the page for review. Review takes a few days. Once approved, publish it as "Coming Soon" so people can wishlist.
5. **Price:** decide $7.99 (the plan from Oct) or closer to the $4.99 Google Play price. Steam takes 30%.
6. **Achievements:** enter the 36 from `steam_achievements.md` with their icons (I can walk you through it; it's slow but simple).
7. **Builds:** download the two folders from the Steam build workflow and upload them as depots (Windows, Linux) with SteamPipe. I'll write the exact steps once there is an app ID.
8. **Release review:** Steam checks the build before release. After that, pick a release date at least 2 weeks after the page went public.

## Me: once there is an app ID
- `steam_appid.txt` for testing; check that achievements unlock in the Steam client.
- Steam Cloud for the save folder (Auto-Cloud settings) and turn on the "Steam Cloud" feature on the page.
- A "Get the full game" button on the Steam demo's end screen pointing at the Steam store page (it has none now: Steam builds never link to itch or Google Play).
- Controller: check the PC layout on a Steam Deck (or the Deck verification report) before ticking "Full controller support"; until then "Partial".
- Steam Next Fest: the demo can enter a Next Fest once the store page is public; dates are listed in Steamworks.

## Open art to-dos that matter more on Steam (PC players look closer)
- Full-size title art and the transparent title lettering (the PSD) for sharp capsules and the library logo.
- Stand-in shrine art, 4 magic dice without art, class-object placeholders (from the Dec 12 review).
