# Growth studies, Dec 2, 2026: Steam timing and price, creators, the Play listing

Web research on Dec 2. Valve's Steamworks pages and the Play Store could not be opened from this container (their hosts are
blocked here), so Valve facts come from search extracts of those pages and from press coverage that quotes Valve's
Nov 30 post. Check the Steamworks "Upcoming events" page yourself before paying for anything on a date.

## B. Steam: when and at what price

**The February 2027 Next Fest is cancelled.** Valve's Steamworks post "An update on February 2027 Next Fest" (Nov 30, 2026)
cancelled the Feb 22 - Mar 1 edition because of "a substantial increase in games and related content" straining its build
review; registered games were removed and can sign up for June ([Steam News](https://store.steampowered.com/news/group/4145017/view/696530069632320391),
[GGRecon](https://www.ggrecon.com/articles/steam-next-fest-february-2027-cancelled/), [Make Tech Easier](https://maketecheasier.com/valve-cancels-february-next-fest/)).

**The next one is June 14-21, 2027.** Per its Steamworks page as quoted in search: registration closes **April 25, 2027**,
required items are due May 31, and the demo must be publicly playable when the fest begins
([Steamworks June 2027](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/june_2027)). Valve's general
page says the demo should be submitted and approved about **6 weeks before** the fest, i.e. by early May
([Steamworks Next Fest](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest)).

**Rules that shape the plan:**
- The game must be **visible on Steam as Coming Soon when you register**, so the store page has to be up before April 25.
- A game may appear in Next Fest **only once**, and only before release: a game that launches before June can't enter.
- Valve is short of review capacity right now, which argues for submitting the store page and demo early, not in April.

**Why it matters:** Next Fest is the biggest free wishlist event Steam offers an unreleased game. Wishlists turn into
first-week sales at a median of about 0.15x (15,000 sales per 100,000 wishlists) for games with 25,000+ wishlists, and
about 0.10x for games priced above $10 (GameDiscoverCo's 2024-25 data, via
[gamedevreports](https://gamedevreports.substack.com/p/gamediscoverco-the-state-of-steam)). Chris Zukowski's tiers put
first-week conversion near 15% under 5,000 wishlists ([How To Market A Game](https://howtomarketagame.com/2026/10/13/wishlist-inflation-is-real-but-they-are-still-important/)).
In plain numbers: 5,000 wishlists at launch means roughly 500-750 first-week copies.

**Price.** Recent dice roguelikes on Steam sit at $9.99-$14.99 with a 15-20% launch discount: Dice A Million $12.99 (Feb 2026,
34,000 wishlists before launch, [Games Press](https://www.gamespress.com/New-Big-Number-Roguelike-Dice-A-Million-is-Out-Now)),
Rune Dice $14.99 ([Notebookcheck](https://www.notebookcheck.net/Steam-New-roguelite-RPG-lands-with-Very-Positive-reviews-and-launch-discount.1301095.0.html)),
Dicevaders $14.99, Die in the Dungeon ~$15 before sales ([Game Brief](https://www.gamebrief.net/blog/best-indie-roguelites-steam-summer-sale-2026)).
Dungeon Scramble's size (3 floors, 9 classes, 56 loot dice, Daily, Depth) fits **$9.99**; $12.99 is defensible later with
more content. Under $10 also avoids the weaker conversion GameDiscoverCo sees above $10.

**Recommended timeline:**
| When | Step |
|---|---|
| December | Pay the Steam Direct fee; build the Coming Soon page (text drafted in docs/release/steam_page.md; capsule drafts in docs/release/media/steam/) |
| January | Submit the store page for review; go live as Coming Soon (wishlists start counting) |
| Feb - Mar | Steam demo build (the free Floors 1-2, `--steam` + demo); keep posting clips, each linking the Steam page |
| by April 25 | Register for June Next Fest |
| early May | Demo submitted and approved |
| June 14-21 | Next Fest |
| after | Launch (July-September), not before June: a released game can't enter Next Fest |

## C. Creators

Search can't produce a reliable, current list of channels covering small dice roguelikes; the round-2 list in
docs/release/creators.md is still the best one. A better method for round 3: **Streams Charts lists every channel that
streamed a given game** (e.g. [Dice A Million's release stats](https://streamscharts.com/games/dice-a-million/release-stats),
[Dicevaders channels](https://streamscharts.com/channels?game=dicevaders)). Pick 10-15 channels with 50-2,000 average viewers
that played two or more dice games in 2026; those already like the genre and are reachable. Dice A Million's launch week was
led by LIRIK (too big to pitch cold, but it shows the genre gets streamed). Pitch when the Steam page is live, so a creator's
audience has somewhere to click; the clips in docs/release/posts/ go in the email.

## E. The Play listing (for the production launch)

- Google Play matches searches mainly against the **title** (30 characters), then the **short description** (80) and the
  full description; promotional words ("free", "best", "#1") aren't allowed in the title
  ([AppTweak checklist](https://www.apptweak.com/en/aso-resources/google-play-store-aso-checklist), [Play Console store listing](https://play.google.com/console/about/storelistings/)).
- "Dungeon Scramble" alone never matches a search for "dice roguelike", the phrase this game's players type. Options:
  - Title **"Dungeon Scramble: Dice Crawler"** (30) or **"Dungeon Scramble: Dice Rogue"** (28).
  - Short description **"Dice roguelike: roll 16 dice, draw one path. Each step hits, blocks or heals."** (77), which
    puts "dice roguelike" first, where search weighs it most. Current draft: "Roll a 4x4 tray of dice, trace one path, and
    smash through the dungeon." (71; no "roguelike").
- The feature video should show real play and the core idea within 10 seconds: **howto.mp4** does exactly that.
- Play Console offers store-listing experiments (A/B tests of icon, text and screenshots); worth one test of the short
  description once production is live and installs come in.
