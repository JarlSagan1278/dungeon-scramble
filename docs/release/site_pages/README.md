# Site toys (Jan 2, 2027; Jeremy: "Finish both pages")
Built by tools/site.js into dist/site, linked from the home page and listed in the sitemap. They go live with the next
push to main that touches them (site.yml).
- who.html -> dungeonscramble.com/who/: "Which adventurer are you?" Six questions pick an origin and one of the four
  starting classes (all 16 results reachable). The result card: portrait, zone on a tray, starting die faces, Copy my
  result, "Play this hero, free" (/play/: Google Play on Android, the demo elsewhere) and which origin and class to pick.
  Link preview: site_media/og_who.jpg.
- census.html -> dungeonscramble.com/census/: the Dungeon Census. Guess first, then bars with the real numbers.
  Numbers come from docs/release/census.json. To refresh: download the run records from the Drive folder
  "Dungeon Scramble Play Data (runs)" into a folder, `python3 tools/playdata/census.py <folder>`, rebuild the preview
  card (site_media/og_census.jpg shows the top three foes), commit, push to main with Jeremy's OK.
