# Deep Kaiju hunt: captions, hints and replies (APPROVED by Jeremy, Jan 2, 2027)

Jeremy approved the wording (Jan 2, 2027: "Approve the captions"). Nothing goes out until he says the hunt starts. Plan:
docs/release/social/arg.md. Clips: docs/release/media/arg/hunt_<n>_*.mp4 (docs/release/posts/arg_documents/README.md).
Voice: docs/release/voice.md.

## Rules for the whole hunt
- Weeks 1-3: each caption is only about the piece itself. Nothing points at the hidden paper. People who pause on their
  own get to feel like they found something.
- Week 4 drops the first hint. After that, hints only go out when the finds stall (ladder below).
- Never post a marked word, the phrase, the address or the code. Confirming a find someone already posted is fine.
- Same days and times as the regular schedule: Instagram + TikTok at 11:15 AM PT, Bluesky at 9:40 AM PT, one clip a
  week. Each clip goes on all three.

## Before week 1
1. Flip `ARG_LIVE = true` in tools/site.js and push to main (the archive page goes live). Needs Jeremy's OK.
2. Check https://dungeonscramble.com/the-ground-below-is-still-listening/ opens on a phone, and the code works in the
   live game (Codex > Bestiary > Have a code?).
3. Upload the six clips to Buffer (no trim_lid.py needed: none of them opens on the dice lid).

## The six posts
IG/TikTok caption = the text, then " First two floors free on Google Play: link in bio", a blank line and the tags.
Bluesky = the text, a blank line and the link line `Free to try: https://dungeonscramble.itch.io/dungeon-scramble
(browser) or Google Play.` (every Bluesky version below is under 300 characters with it).

### Week 1: hunt_1_blueprint.mp4 (document 1 at 0:09)
- IG/TikTok: The Dwarven Doohickie, drawn up as a dwarven patent. It's the die every dwarf starts with: Hit 2, two
  Boosts, a Pivot and two Block 2s. No blank faces.
- Tags: #boardgamedesign #dicegame #roguelike #indiegame #indiedev
- Bluesky: The Dwarven Doohickie as a dwarven patent blueprint. It's the die every dwarf starts with. No blank faces.
  #gamedev #indiegames

### Week 2: hunt_2_path_song.mp4 (document 2 at 0:24)
- IG/TikTok: Every tray is a 4x4 grid, so I gave each square a note and played the paths real players drew. The last
  one is the best turn on the current rules: 12 dice, 29 damage. Sound on.
- Tags: #gamedev #dicegame #roguelike #indiegame #indiedev
- Bluesky: I gave each square of the 4x4 dice tray a note and played the paths real players drew. The last one is the
  best turn on the current rules: 12 dice, 29 damage. Sound on. #gamedev #indiegames

### Week 3: hunt_3_gazette.mp4 (document 3 at 0:09)
- IG/TikTok: The Dungeon Gazette, the monsters' own paper, on our first eight weeks from their side. The numbers are
  real: 886 monsters beaten, 155 of them bosses.
- Tags: #roguelike #indiegame #dicegame #indiedev #worldbuilding
- Bluesky: The Dungeon Gazette, the monsters' own newspaper, on our first eight weeks. Every number is real: 886
  monsters beaten, 155 of them bosses. #indiegames #worldbuilding

### Week 4: hunt_4_tavern_menu.mp4 (document 4 at 0:09). First hint.
- IG/TikTok: The Second Breakfast, the halfling tavern between the camp and the boss. Everything on the menu is a real
  loot die from the game, with its real faces. Also, did anyone pause at 0:09?
- Tags: #roguelike #indiegame #dicegame #indiedev #worldbuilding
- Bluesky: The Second Breakfast, the halfling tavern between the camp and the boss. Every dish is a real loot die,
  with its real faces. Also, did anyone pause at 0:09? #indiegames #worldbuilding
- Pin this comment on IG and TikTok the same day (Bluesky: reply to the post and pin the post to the profile):
  "Found something in one of these clips? Post it here so everyone's finds are in one place."

### Week 5: hunt_5_murmuration.mp4 (document 5 at 0:29)
- IG/TikTok: 2,600 dice flocking like starlings at sunset. They make a dwarf, a rock, a dice tray and the logo. Sound
  on.
- If people have been posting finds, add: "Five papers down, one to go."
- If nobody has, add hint 2 instead: "There's a paper hidden in the last five clips. Each one has a word marked."
- Tags: #gamedev #dicegame #roguelike #indiegame #indiedev
- Bluesky: 2,600 dice flocking like starlings at sunset, making a dwarf, a rock, a dice tray and the logo. Sound on.
  #gamedev #indiegames (plus the same one-line add as above, if it fits under 300)

### Week 6: hunt_6_impression.mp4 (document 6 at 0:08)
- IG/TikTok: My cover art, redrawn with 8,820 dice. That's the last paper. Six papers, six words.
- Tags: #pixelart #dicegame #roguelike #indiegame #indiedev
- Bluesky: My cover art, redrawn with 8,820 dice. That's the last paper. Six papers, six words. #indiegames #pixelart

## Hint ladder (only when the finds stall; one step at a time, as a reply on the newest hunt post)
1. Week 4 caption: "Did anyone pause at 0:09?"
2. Week 5, if nobody has posted a find: "There's a paper hidden in the last five clips. Each one has a word marked."
3. One week after week 6 with no phrase yet: "Six words, in the order the clips went up. Then put them after
   dungeonscramble.com/ with dashes between."
4. Two weeks after week 6, still nothing: "The papers show up around 0:09 in the blueprint, Gazette and menu clips,
   0:24 in the path song, 0:29 in Murmuration and 0:08 in Impression."
5. Last resort (three weeks after): a plain post with document 1 (doc_1.jpg) as the picture: "Here's the first one,
   from the blueprint clip. There are five more."

## Replies
- Someone posts a find: "Good eye." (or "Good eye. That one's from the mine office.") Say which clip it was in if they
  ask. Don't add anything they didn't find.
- Someone guesses the wrong word from a paper: "Close. Look at what's marked on it."
- Someone posts the full phrase or the address in public: "You got it. Maybe keep the last step quiet so other people
  can find it too." Don't delete their comment.
- Someone posts the code: reply "Please don't post the code, let people find it." If it spreads, it's fine: it only
  unlocks one Codex page.
- Someone asks if it's real / what it's for: "It's real. There's a page in the game for whoever gets to the end."

## When it's solved
The play data logs a `secret` event when someone enters the code (META.secrets). Once one shows up, or someone says so:
- Post (all three channels, no video needed on Bluesky): "Someone found the ground below. If you want to try it
  yourself, all six papers are still in the clips." With the Kaiju's Codex page screenshot (blur nothing, it shows no
  code).
- Then leave it alone. The page and the code stay up for good.
