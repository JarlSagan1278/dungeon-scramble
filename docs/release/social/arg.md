# The Deep Kaiju ARG (plan, Dec 12, 2026)

Approved by Jeremy Dec 12: hidden frames in the clips, a hidden page on dungeonscramble.com, reward = a Codex page
about the Deep Kaiju. Story: the Kaiju's emergence and disappearance, plus a separatist recruiting flier.
Everything below marked DRAFT is wording for Jeremy to approve; nothing is canon until he does.

## How it works
- From week 3, each clip hides one document for ~8 frames (about a third of a second), late in the clip so the
  cover and the hook stay clean. Pausing shows it; nothing in the caption points to it at first.
- Each document has one word marked (stamped, circled or underlined). Six documents give a six-word phrase.
- Week 4's caption drops the first hint ("Did anyone pause at 0:09?"). The pinned comment is where finds collect.
- The phrase, typed as a dungeonscramble.com address (e.g. dungeonscramble.com/<phrase-with-dashes>), opens the hidden
  archive page: all six documents in full, plus one more that is only there, and an in-game code.
- The code goes into the game (new: Settings > Enter a code) and unlocks the Codex page "The Deep Kaiju".
  The code check ships in a normal release before the hunt ends; the page text stays hidden until unlocked.

## The six documents (DRAFT)
1. **Survey sheet, Lower Workings** (dwarven mining office). Depth readings in a column, each deeper and warmer than the
   last; the final line is marked "STOP DIGGING" in a different hand. Marked word: from Jeremy.
2. **Foreman's log, last page.** Short entries about the shaft getting warm and the rock "humming", ending mid-line.
3. **Guild field notice.** Survivors report creatures rising with each rock layer: crystals, slimes, spiders, things
   with too many angles. Do not enter below Floor 1.
4. **Separatist recruiting flier.** "Scorned by the Peer Review? Squeezed by the Union? The deep keeps no one's rules.
   Join the Co-consuls." Signed by Extruzeon and Myceleus; the company-scrip and Peer Review grudges in the small print.
5. **Peer Review memo, CLASSIFIED.** The gnomes measured the creature as it left. Where it went and why: Jeremy's call.
6. **Guild proclamation draft** with the perks for anyone who helps reclaim the dungeon, dated just after the Kaiju left.
- Archive-only extra: one more page hinting at what comes next (Jeremy's choice; the pixies' unnamed horror would also
  tease the tower).

## Built (1.42.209, Dec 12)
- Codex > Bestiary ends with a "Have a code?" button (kept out of Settings so the Settings card doesn't grow on
  Jeremy's phone). The code **AFTERSHOCK** (any case, spaces ignored; draft, Jeremy can change it) adds a "From the Deep"
  section with The Deep Kaiju page (seismograph picture, canon-only text, ends "The ground below is still listening.").
- Only a hash of the code is in the game (SECRET_CODES, logic.js; secretHash). Kept in META.secrets; play data logs
  `secret`. To change the code: node -e with secretHash from logic.js, replace the number.
- Still to build when the hunt starts: the six documents, the hidden site page, the clip inserts.

## Answered Dec 12
- Where the Kaiju went: not even the gnomes know (memo 5 records that it left and that they could not follow it).
- Start: week 3 at the earliest, but only once the accounts have some followers; nothing gets built before then.

## Phrase: THE GROUND BELOW IS STILL LISTENING (Jeremy, Dec 12)

## Phrase drafts (Jeremy picked the third)
- WHAT LEFT US LEFT A REMAINDER (math pun; "remainder" = the monsters it left behind)
- AND NOBODY SAW WHERE IT WENT
- THE GROUND BELOW IS STILL LISTENING
- THE DEEP REMEMBERS WHAT WE DUG
- IT WENT WHERE NO MAP GOES

## Open questions for Jeremy (older)
- Why did the Kaiju leave, and where did it go? (Back down, somewhere else on the continent, asleep, or unknown even to
  the gnomes?)
- The six-word phrase.
- What the Codex page says (I can draft it from the answers).
- Start date: week 3 (from Dec 22) is the earliest.

## Build list (once the drafts are approved)
- Document art: drawn in the game's style as HTML pages and photographed (tools/media), then inserted into the clips by
  frames_mk.py at a set time.
- Hidden page: tools/site.js, a page that is not linked anywhere (and not in the sitemap).
- In-game: a code box in Settings plus the Codex page; covered by a check.js test.

## Jan 1, 2027: the surprise pieces carry the Kaiju's mark (Jeremy: "make these all tie in to our ARG")
The shared mark is the gold seismograph trace from the Kaiju's Codex page (KAIJU_PIC, render.js). Only canon is used:
the calamity rose and left, the ground is still listening, plastone, the Eternal Hot-Pot. No phrase words, no code, no
draft document text, so nothing here gives the hunt away or makes anything canon early.
- Gazette: weather "dice, with tremors"; classified "Tremor Notice" (the mine office needle twitched again; the Guild
  says the calamity left for good).
- Tavern menu: house rule "The Hot-Pot": kept going for generations; if it rattles, that is the ground, not the stew.
- Blueprint: red pencil note with the trace, "Bench test below Floor 3: the needle would not settle. It is not the die."
  Material is now printed plastone (canon).
- Impression: the trace under the clip's end caption.
- Path song and Murmuration: the last 2 s are a tremor (screen shake, deep rumble) and the trace draws itself.
- Jan 1 (Jeremy: "Keep words in documents"): the phrase words stay in the six documents only. These pieces carry
  the mark and the tremor clues, never a phrase word or the code.
- Jan 1: full drafts of the six documents with filing marks (and where each mark is planted) are in docs/release/social/arg_documents.md, waiting for Jeremy's approval.
- Jan 1: Jeremy approved the six documents as written; filing marks planted in the six pieces (Gazette notice lost its "left for good" line to fit).
- Jan 1: the six document pictures are drawn (docs/release/posts/arg_documents/, tools/media/documents.py).
- Jan 1: the hidden archive page is built (docs/release/arg_archive.html, tools/site.js): /the-ground-below-is-still-listening/,
  plus /thegroundbelowisstilllistening/ forwarding to it. All six documents as pictures with a "Read it" text under each,
  document 7 (approved Jan 1, archive-only: a Guild dispatch from halfling country, the Hot-Pots rattled, the pixies shut their tower
  and say "It is not the ground we are worried about"), and the code AFTERSHOCK with where to enter it. noindex, not in the
  sitemap, not linked. It goes live with the next push to main that touches it (site.yml), so that push waits on Jeremy.
  A wrong guess shows the home page (Pages has no 404 page).
- Jan 1 (Jeremy: "Keep it off main"): tools/site.js builds the archive only when ARG_LIVE = true (DS_ARG_LIVE=1 for a look), so other pushes to main can't put it live. Flip it when the hunt starts.
- Jan 1: clip inserts built (tools/media/arg_insert.py, table in docs/release/posts/arg_documents/README.md). Six hunt clips, one per document, each the piece that carries its filing mark; 8-frame flash. Not posted; the hunt waits for followers.
- Jan 2: hunt captions, hint ladder, replies and the solved post drafted in docs/release/social/arg_captions.md (DRAFT).
- Jan 2: Jeremy approved the captions, hints and replies. Everything for the hunt is ready; it starts when Jeremy says (accounts need followers first).
