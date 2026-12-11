# iPhone app (App Store), prepared Dec 11, 2026

**Goal:** have the iPhone version ready, so the day the Apple Developer account ($99 a year) is paid it's a one-day job.

## Done (no Apple account needed)
- `app/ios/` is the Capacitor iPhone project (same app id `com.dungeonscramble.game`, same web build as Android:
  `node build.js --app && node tools/app/prepare.js && cd app && npx cap sync ios`). iPhone only (iPads run it in
  iPhone mode), portrait only, iOS 15+, version and build number follow the game (1.42.208 / 1042208).
- Same plugins as Android: purchases (`@capgo/native-purchases`, StoreKit on iPhone, product `full_game`), the rating
  sheet, the back button plugin (harmless on iPhone).
- The unlock screen names the App Store and the Apple Account instead of Google on iPhone (`storeName()` in logic.js;
  test_unlock checks it).
- Icon: the app icon, full-bleed 1024 (iOS rounds it); launch screen: icon on the dark brown (`tools/app/icons.py`).
- `.github/workflows/ios.yml` builds it on GitHub's Mac servers for the iPhone simulator, starts it and saves
  screenshots (Actions > iPhone app > the run > Artifacts: ios-screens). Runs on pushes that touch app/ios.

## Jeremy, when it's time (after enough Play sales)
1. **Apple Developer Program** ($99/yr): developer.apple.com/programs, enroll as an individual (needs an Apple Account
   with two-factor auth; approval is usually a day or two).
2. **App Store Connect > Agreements, Tax and Banking:** accept the Paid Apps agreement, add bank and tax info
   (purchases don't work until this is done). Join the **App Store Small Business Program** (Apple's cut 15% instead of 30%).
3. **Create the app:** My Apps > + > New App: iOS, name "Dungeon Scramble", bundle id com.dungeonscramble.game, SKU dungeon-scramble.
4. **In-app purchase:** the app > Monetization > In-App Purchases > + : type **Non-Consumable**, reference name Full
   Dungeon, product id **full_game**, price $4.99 (tier), display name and description from the Play listing, review
   screenshot (the unlock card).
5. **App Store Connect API key** (Users and Access > Integrations > App Store Connect API > +, role App Manager):
   download the .p8 once. Add repo secrets ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 (the file's text). Claude then adds
   the signed archive + TestFlight upload to ios.yml (signing is automatic with the API key).
6. **Listing:** text from play_production_listing.md; screenshots at 6.9" (1320x2868; Claude makes them with
   tools/media/shots.js); privacy answers: Data Not Collected except "Gameplay content / usage data, not linked to you"
   for the opt-in play data; age rating questionnaire (cartoon fantasy violence, infrequent); support URL
   dungeonscramble.com, privacy URL dungeonscramble.com/privacy.
7. **TestFlight** on your phone first (the test purchase is free in the sandbox), then Submit for Review (often 1-2 days).
