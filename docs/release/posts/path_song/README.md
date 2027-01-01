# Path song (Jan 1, 2027)

Jeremy: "surprise me again with some multimedia". A 39 s vertical clip (1080x1920, with sound) that plays the tray as an instrument.

- Each die is a note. Row = pitch band (top row highest), column = a step up a D minor pentatonic scale, so any path sounds fine.
- Each die colour is its own instrument: Attack a plucked string, Maneuver a soft flute-like tone, Magic an FM bell, Origin a marimba, Alloy a short metal tick, Gilded a shimmering bell. A Boost face slides up into its note, Combo adds a fifth, Leap jumps an octave, Block drops one, blanks and Minions thud.
- The story: one real turn played slowly ("Every die is a note."), three more ("Every path is a tune."), 36 more getting faster over a heartbeat ("These are real turns from our players."), then all 3,084 at once as the path web ("All 3,084 of them."). Silence. Then the 8,192 turn on Extruzeon plays slowly into one big chord ("The biggest one so far:" / "8,192 damage in one turn"). End card: logo, "What does your path sound like?", "Free demo in your browser and on Google Play."
- All trays and paths are real: turns.json holds 40 turns (8-11 dice, 3+ die colours, no blanks or Minions on the path) picked at random (seed 7) from the Dec 2026 run records, and the 8,192 turn with its full tray (run r-mxpxwlejnp3q). The rest of the web is docs/release/posts/path_web/paths.json. The sound is made in the page with Web Audio (no samples), rendered offline so it lines up with the picture.
- Remake: `node build.js && node tools/media/path_song.js` -> docs/release/media/clip_path_song.mp4 and path_song.wav (git-ignored). `--still` (with `AT=1.2,20`) writes a few frames to look at.
