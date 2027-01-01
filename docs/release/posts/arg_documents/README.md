# The six Deep Kaiju documents (Jan 1, 2027)

Pictures of the approved documents (text: docs/release/social/arg_documents.md; plan: docs/release/social/arg.md).
Made by `node build.js && python3 tools/media/documents.py` (tools/media/documents.html). Each is one paper on a dark
desk, with its filing mark at the top and one marked word.

| File | Document | Marked word |
|---|---|---|
| doc_1.jpg | Survey sheet (Mine Office, Lower Workings, Sheet 14) | THE, circled in red |
| doc_2.jpg | Foreman's log (Shaft Nine Log, p. 212) | GROUND, underlined twice |
| doc_3.jpg | Guild notice (Guild Notice No. 88) | BELOW, Guild stamp over it |
| doc_4.jpg | Recruiting handbill (Co-consular Press, Handbill 3) | IS, boxed |
| doc_5.jpg | Peer Review memo (File Δ-31) | STILL, highlighted green |
| doc_6.jpg | Proclamation draft (Draft 5) | LISTENING, circled in the margin note |

doc_<n>_clip.jpg is the same picture centered on a 1080x1920 frame, for the ~8-frame flash inside a clip.
The monster sketches are the game's own art (Extractnid Matriarch, Profane Geometry, Chimeric Sludge, Extruzeon,
Myceleus) in ink. Not posted; the hunt waits until the accounts have followers (Jeremy).

## Clip inserts (Jan 1, 2027)
`python3 tools/media/arg_insert.py all` makes the six hunt clips in docs/release/media/arg/ (git-ignored). Each flashes
its document for exactly 8 frames (about a quarter of a second at 30 fps); the sound is untouched. Each document goes in
the piece that already carries its filing mark, so the hunt posts them in this order, one a week:

| Week | Clip | Document | Flash at |
|---|---|---|---|
| 1 | hunt_1_blueprint.mp4 (15 s pan down the blueprint, silent) | 1 Survey sheet (THE) | 0:09.2 |
| 2 | hunt_2_path_song.mp4 (41 s, sound) | 2 Foreman's log (GROUND) | 0:24.0 |
| 3 | hunt_3_gazette.mp4 (15 s pan down the Gazette, silent) | 3 Guild notice (BELOW) | 0:09.2 |
| 4 | hunt_4_tavern_menu.mp4 (15 s pan down the menu, silent) | 4 Handbill (IS) | 0:09.2 |
| 5 | hunt_5_murmuration.mp4 (39 s, sound) | 5 Peer Review memo (STILL) | 0:29.3 |
| 6 | hunt_6_impression.mp4 (12 s, silent) | 6 Proclamation draft (LISTENING) | 0:08.6 |

Four of the six flash near 0:09, so the plan's week-4 hint "Did anyone pause at 0:09?" fits the menu clip as is.
Any other clip: `python3 tools/media/arg_insert.py insert IN.mp4 N SECONDS OUT.mp4`.
