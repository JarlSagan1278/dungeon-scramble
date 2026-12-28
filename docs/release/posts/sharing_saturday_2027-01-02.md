# Sat Jan 2, 2027 · r/RoguelikeDev Sharing Saturday (draft, Dec 28)
Comment in that week's thread. Attach a still (GIFs were rejected in October): `docs/release/media/` frame of the Dungeoneer
wrap or the first-game route; any 16:9 shot works. Read docs/release/voice.md before changing it.

> **Dungeon Scramble** (dice-path roguelike, Android + browser demo) · https://dungeonscramble.com
>
> This week was mostly reading what new players actually did. The game asks after the second fight if it can keep a record of your run, and a few strangers said yes, so I could watch their first fights turn by turn.
>
> - **One-die paths.** Two new players spent whole fights tapping a single die and pressing Go, and one of them kept tapping the Heal die at full health. The first fight could also be United Separatists, which heals, so their 1 damage a turn just got undone. Now a device's first run has a set Floor 1 with no healer early, and if you press Go on a 1 or 2 die path while a 4 die path is open, it stops once and says longer paths hit harder. Press Go again and it sends anyway.
> - **Quitting at a choice, not a fight.** Two first-run players left at a shrine and at a loot pick. The shrine wants you to press and hold, and a quick tap did nothing you could see. Now letting go early shakes the button and says to keep holding. Small thing, but I think "I tapped and nothing happened" loses people.
> - **Our clips opened on a closed chest.** Every social clip started with the tray's lid closed for 1 to 1.7 seconds, and the average watch time was about 2 seconds. So most people saw a wooden lid and left. I wrote a script that finds when the lid stops moving and cuts everything before it, and the new clips open the lid before recording starts.
>
> Next week: watching whether those first runs get further, and a browser-portal launch.
