#!/usr/bin/env node
// Builds the game's website for Cloudflare Pages (Oct 22): dist/site/ = home page, /privacy, /press (+ press/media).
// Deploy (Nov 5): automatic. .github/workflows/site.yml runs this and `wrangler pages deploy dist/site` to the "dungeonscramble"
// Pages project on every push to main that touches the site's sources (needs the CLOUDFLARE_API_TOKEN and
// CLOUDFLARE_ACCOUNT_ID repository secrets). Manual fallback: Cloudflare dashboard -> Workers & Pages -> dungeonscramble ->
// new deployment -> drop dist/site.
// Sources: docs/release/privacy.html, docs/release/presskit.html, docs/release/site_media/ (committed: only the files the
// press kit links; when tools/media remakes them in docs/release/media/, copy the linked ones over).
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), OUT = path.join(R, 'dist', 'site');
// Dec 10: the Google Play link appears everywhere once src/data.js says PLAY_LIVE = true (flipped on launch day;
// DS_PLAY_LIVE=1 node tools/site.js previews it).
const DATA = fs.readFileSync(path.join(R, 'src/data.js'), 'utf8');
const PLAY_LIVE = /const PLAY_LIVE = true/.test(DATA) || process.env.DS_PLAY_LIVE === '1', PLAY_URL = (DATA.match(/const PLAY_URL = '([^']+)'/) || [])[1];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'privacy'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'press'), { recursive: true });
const press = fs.readFileSync(path.join(R, 'docs/release/presskit.html'), 'utf8');
fs.writeFileSync(path.join(OUT, 'privacy', 'index.html'), fs.readFileSync(path.join(R, 'docs/release/privacy.html'), 'utf8').replace(/ ?<span class="ph">[^<]*<\/span>/g, '').replace(/<!--[\s\S]*?-->\n?/g, ''));
// Public pages never show the drafts' [PLACEHOLDER] notes: drop them, and any table row or paragraph left empty.
const scrub = h => h.replace(/<!--[\s\S]*?-->\n?/g, '').replace(/ ?<span class="ph">[^<]*<\/span>/g, '').replace(/<p class="ph">[^<]*<\/p>\n?/g, '')
  .replace(/<tr><th>[^<]*<\/th><td>\s*<\/td><\/tr>\n?/g, '').replace(/<p[^>]*>(\s|&nbsp;)*<\/p>\n?/g, '');
const pressLive = PLAY_LIVE ? press.replace(/<span class="ph">\[GOOGLE PLAY LINK\]<\/span>/, `<a href="${PLAY_URL}">Google Play</a>`) : press;
fs.writeFileSync(path.join(OUT, 'press', 'index.html'), scrub(pressLive));
const MEDIA = path.join(R, 'docs/release/site_media');
let n = 0;
if (fs.existsSync(MEDIA)) {
  fs.mkdirSync(path.join(OUT, 'press', 'media'));
  for (const f of fs.readdirSync(MEDIA)) { fs.copyFileSync(path.join(MEDIA, f), path.join(OUT, 'press', 'media', f)); n++; }
} else console.warn('docs/release/site_media is missing: the press kit has no pictures');
// every picture the press kit links must be there (a missing one would be a broken image on the live site)
const missing = [...new Set((press.match(/media\/[A-Za-z0-9_.-]+/g) || []).map(m => m.slice(6)))].filter(f => !fs.existsSync(path.join(MEDIA, f)));
if (missing.length) { console.error('Press kit links missing media: ' + missing.join(', ')); process.exit(1); }
// Home page: the press kit's look (same <head>, Metamorphous included), a short pitch and the links.
const head = press.slice(0, press.indexOf('</head>')).replace(/<title>[^<]*<\/title>/, '<title>Dungeon Scramble</title>')
  + '<meta name="description" content="A roguelike dungeon crawler: roll a 4x4 tray of dice and trace one path through it to attack, block and heal. Coming to iPhone and Android.">'
  + '<style>.links{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin:26px 0}.links a{background:var(--gold);color:var(--line);text-decoration:none;padding:10px 18px;border-radius:12px;font-weight:bold;box-shadow:0 4px 0 var(--line)}.lead{max-width:640px;margin:0 auto;text-align:center}</style></head>';
const home = `<!doctype html>\n${head.replace(/^<!doctype html>\s*/i, '')}<body><div class="wrap">
<h1>Dungeon Scramble</h1>
<p class="pitch">Roll a 4x4 tray of dice. Draw your path. Every step is an attack, a block or a skill.</p>
<div class="hero"><figure><img src="press/media/crescendo_turn.gif" alt="A six-die path resolves die by die, then the turn total, 17 DAMAGE, slams onto the monster"></figure></div>
<p class="lead">Monsters always show their next move, so every turn is a puzzle you can plan for. Four origins, ten classes, 50+ 6-sided loot dice and 20+ powerful relics to challenge threats like Extruzeon, Co-consul of Waste, and Myceleus, Co-consul of Rot.</p>
<p class="lead"><strong>${PLAY_LIVE ? `Out now on <a href="${PLAY_URL}">Google Play</a> for Android; coming to iPhone and Steam.` : 'Coming to iPhone and Android.'}</strong> The first two floors are free; one purchase unlocks the full dungeon. No ads. <a href="https://dungeonscramble.itch.io/dungeon-scramble">Play the free demo (the first two floors)</a> in your browser on itch.io.</p>
<div class="links">${PLAY_LIVE ? `<a href="${PLAY_URL}">Get it on Google Play</a>` : ''}<a href="https://dungeonscramble.itch.io/dungeon-scramble">Play the demo</a><a href="https://youtu.be/jHe-jtdhSwo">Watch the trailer</a><a href="press/">Press kit</a><a href="privacy/">Privacy policy</a><a href="mailto:contact@dungeonscramble.com">Contact</a></div>
<p class="foot">Made by Jeremy and Katlynn Friedman &middot; contact@dungeonscramble.com</p>
</div></body></html>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), home);
// Dec 12 (social bios): dungeonscramble.com/tiktok, /ig and /yt jump straight to the game (one tap from a bio, not two).
// Each sends its full address as the referrer, so itch's referrer list shows which platform a visit came from. Once
// PLAY_LIVE is on, Android phones go to Google Play and everything else to the free browser demo.
const ITCH = 'https://dungeonscramble.itch.io/dungeon-scramble';
const SHORT = ['tiktok', 'ig', 'yt', 'play']; // Dec 27: /play is the link in shared results and the Daily
for (const k of SHORT) {
  fs.mkdirSync(path.join(OUT, k), { recursive: true });
  const pick = PLAY_LIVE ? `/Android/i.test(navigator.userAgent) ? ${JSON.stringify(PLAY_URL)} : ${JSON.stringify(ITCH)}` : JSON.stringify(ITCH);
  fs.writeFileSync(path.join(OUT, k, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="unsafe-url"><meta name="robots" content="noindex">
<title>Dungeon Scramble</title><noscript><meta http-equiv="refresh" content="0; url=${ITCH}"></noscript>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1a110b;color:#f3e3c3;font:18px Georgia,serif}a{color:#ffd166}</style>
</head><body><p>Opening Dungeon Scramble... <a id="go" href="${ITCH}">tap here</a> if nothing happens.</p>
<script>var u=${pick};document.getElementById('go').href=u;location.replace(u);</script></body></html>
`);
}
console.log(`Built ${OUT}: index.html, privacy/, press/ (${n} media files), short links /${SHORT.join(' /')}`);
