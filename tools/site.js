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
// Dec 27: link previews. Shared results link to /play, so a pasted link in Discord, iMessage, Reddit or a text shows the
// picture (site_media/og_card.jpg, cut from the Steam main capsule) and a line instead of a bare address. Crawlers don't
// run scripts, so the short-link pages carry the tags too.
const SITE = 'https://dungeonscramble.com';
const DESC = PLAY_LIVE
  ? 'A turn-based dice roguelike: roll 16 dice into a 4x4 tray and draw one path. Each die you step on hits, blocks or heals, in order. Out now on Google Play, free demo in the browser.'
  : 'A turn-based dice roguelike: roll 16 dice into a 4x4 tray and draw one path. Each die you step on hits, blocks or heals, in order. Free demo in the browser.';
const esc = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const ogTags = (url, title, o = {}) => { const d = o.desc || DESC, im = o.imgUrl || (SITE + '/press/media/' + (o.img || 'og_card.jpg')); return `<meta name="description" content="${esc(d)}"><link rel="canonical" href="${o.canonical || url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Dungeon Scramble"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${im}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(o.alt || 'Dungeon Scramble: the four heroes in front of the dungeon')}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${im}">`; };
fs.writeFileSync(path.join(OUT, 'press', 'index.html'), scrub(pressLive).replace('</head>', ogTags(SITE + '/press/', 'Dungeon Scramble press kit') + '\n</head>'));
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/who/', '/census/', '/press/', '/privacy/'].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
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
  + ogTags(SITE + '/', 'Dungeon Scramble: a dice roguelike')
  + '<style>.links{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin:26px 0}.links a{background:var(--gold);color:var(--line);text-decoration:none;padding:10px 18px;border-radius:12px;font-weight:bold;box-shadow:0 4px 0 var(--line)}.lead{max-width:640px;margin:0 auto;text-align:center}</style></head>';
const home = `<!doctype html>\n${head.replace(/^<!doctype html>\s*/i, '')}<body><div class="wrap">
<h1>Dungeon Scramble</h1>
<p class="pitch">Roll a 4x4 tray of dice. Draw your path. Every step is an attack, a block or a skill.</p>
<div class="hero"><figure><img src="press/media/crescendo_turn.gif" alt="A six-die path resolves die by die, then the turn total, 17 DAMAGE, slams onto the monster"></figure></div>
<p class="lead">Monsters always show their next move, so every turn is a puzzle you can plan for. Four origins, ten classes, 50+ 6-sided loot dice and 20+ powerful relics to challenge threats like Extruzeon, Co-consul of Waste, and Myceleus, Co-consul of Rot.</p>
<p class="lead"><strong>${PLAY_LIVE ? `Out now on <a href="${PLAY_URL}">Google Play</a> for Android; coming to iPhone and Steam.` : 'Coming to iPhone and Android.'}</strong> The first two floors are free; one purchase unlocks the full dungeon. No ads. <a href="https://dungeonscramble.itch.io/dungeon-scramble">Play the free demo (the first two floors)</a> in your browser on itch.io.</p>
<div class="links">${PLAY_LIVE ? `<a href="${PLAY_URL}">Get it on Google Play</a>` : ''}<a href="https://dungeonscramble.itch.io/dungeon-scramble">Play the demo</a><a href="https://youtu.be/jHe-jtdhSwo">Watch the trailer</a><a href="who/">Which adventurer are you?</a><a href="census/">Dungeon Census</a><a href="press/">Press kit</a><a href="privacy/">Privacy policy</a><a href="mailto:contact@dungeonscramble.com">Contact</a></div>
<p class="foot">Made by Jeremy and Katlynn Friedman &middot; contact@dungeonscramble.com</p>
</div></body></html>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), home);
// Dec 12 (social bios): dungeonscramble.com/tiktok, /ig, /yt and /bsky (Dec 29) jump straight to the game (one tap from a bio, not two).
// Each sends its full address as the referrer, so itch's referrer list shows which platform a visit came from. Once
// PLAY_LIVE is on, Android phones go to Google Play and everything else to the free browser demo.
const ITCH = 'https://dungeonscramble.itch.io/dungeon-scramble';
const SHORT = ['tiktok', 'ig', 'yt', 'play', 'bsky']; // Dec 27: /play is the link in shared results and the Daily
for (const k of SHORT) {
  fs.mkdirSync(path.join(OUT, k), { recursive: true });
  const pick = PLAY_LIVE ? `/Android/i.test(navigator.userAgent) ? ${JSON.stringify(PLAY_URL)} : ${JSON.stringify(ITCH)}` : JSON.stringify(ITCH);
  fs.writeFileSync(path.join(OUT, k, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="unsafe-url"><meta name="robots" content="noindex">
<title>Dungeon Scramble</title>${ogTags(SITE + '/', 'Dungeon Scramble: a dice roguelike')}<noscript><meta http-equiv="refresh" content="0; url=${ITCH}"></noscript>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1a110b;color:#f3e3c3;font:18px Georgia,serif}a{color:#ffd166}</style>
</head><body><p>Opening Dungeon Scramble... <a id="go" href="${ITCH}">tap here</a> if nothing happens.</p>
<script>var u=${pick};document.getElementById('go').href=u;location.replace(u);</script></body></html>
`);
}
// Jan 1, 2027: the hidden Deep Kaiju archive (docs/release/social/arg.md). The phrase THE GROUND BELOW IS STILL
// LISTENING, typed as an address, opens it. Never linked, never in the sitemap, noindex; robots.txt is left alone so it
// doesn't point at it. Source docs/release/arg_archive.html, pictures docs/release/arg_site/.
const ARG_SLUG = 'the-ground-below-is-still-listening', ARG_SRC = path.join(R, 'docs/release/arg_archive.html'), ARG_IMG = path.join(R, 'docs/release/arg_site');
// Jan 1, 2027 (Jeremy: "Keep it off main"): the archive is only built when ARG_LIVE is true (flip it when the hunt starts;
// DS_ARG_LIVE=1 node tools/site.js builds it for a look). Until then a push to main deploys nothing of it.
const ARG_LIVE = false;
if ((ARG_LIVE || process.env.DS_ARG_LIVE === '1') && fs.existsSync(ARG_SRC)) {
  const dir = path.join(OUT, ARG_SLUG); fs.mkdirSync(dir, { recursive: true });
  const fonts = (press.match(/@font-face\{[^}]*\}/g) || []).join('');
  const body = fs.readFileSync(ARG_SRC, 'utf8').replace(/<!--[\s\S]*?-->\s*/, '');
  const imgs = [...body.matchAll(/src="(doc_\d\.webp)"/g)].map(m => m[1]);
  for (const f of imgs) { if (!fs.existsSync(path.join(ARG_IMG, f))) { console.error('Archive picture missing: ' + f); process.exit(1); } fs.copyFileSync(path.join(ARG_IMG, f), path.join(dir, f)); }
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer">
<title>Sealed file</title><style>${fonts}
:root{--bg:#1a110b;--ink:#f3e3c3;--gold:#e9b44c;--line:#000}
html{background:#1a110b} body{margin:0;background:radial-gradient(ellipse 120% 900px at 50% 0,#3a2818,#1a110b) no-repeat #1a110b;color:var(--ink);font:18px/1.55 Georgia,'Times New Roman',serif}
.wrap{max-width:720px;margin:0 auto;padding:32px max(16px,env(safe-area-inset-right)) 60px max(16px,env(safe-area-inset-left))}
h1,h2{font-family:Metamorphous,Georgia,serif;font-weight:400;color:var(--gold);line-height:1.15}
h1{font-size:clamp(40px,10vw,68px);text-align:center;margin:4px 0 10px;text-shadow:0 4px 0 var(--line)}
h2{font-size:26px;margin:0 0 2px}
.file{text-align:center;font-style:italic;letter-spacing:2px;text-transform:uppercase;font-size:13px;opacity:.75;margin:0}
.lead{text-align:center;max-width:560px;margin:0 auto 34px}
section{margin:0 0 44px} .mark{font-style:italic;opacity:.75;margin:0 0 10px;font-size:15px}
img{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
details{margin-top:10px;background:rgba(255,240,210,.06);border:2px solid rgba(233,180,76,.35);border-radius:10px;padding:8px 14px}
summary{cursor:pointer;color:var(--gold)} details p{margin:8px 0}
.code{text-align:center;border:3px solid var(--gold);border-radius:16px;padding:26px 20px;background:rgba(0,0,0,.25)}
.code svg{display:block;margin:0 auto 10px}
.word{font:400 clamp(34px,9vw,52px) Metamorphous,Georgia,serif;letter-spacing:4px;color:var(--gold);margin:10px 0;user-select:all}
a{color:var(--gold)}
</style></head><body>${body}</body></html>
`);
  const alt = path.join(OUT, ARG_SLUG.replace(/-/g, '')); fs.mkdirSync(alt, { recursive: true });
  fs.writeFileSync(path.join(alt, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta http-equiv="refresh" content="0; url=/${ARG_SLUG}/"><title>Sealed file</title><a href="/${ARG_SLUG}/">Open</a>`);
  console.log(`Built the hidden archive /${ARG_SLUG}/ (${imgs.length} pictures)`);
}
// Jan 2, 2027: the browser path puzzle at /puzzle/ (docs/release/puzzle_site/page.html; data from tools/web/puzzle_export.js,
// checked against the real game). Public and linkable, but not in the sitemap until Jeremy wants it found by search.
{ const PZ = path.join(R, 'docs/release/puzzle_site');
  const PUZZLE_LIVE = false; // Jan 2: a mock-up for Jeremy; stays off the site until he OKs it (DS_PUZZLE_LIVE=1 builds it to look at)
  if ((PUZZLE_LIVE || process.env.DS_PUZZLE_LIVE === '1') && fs.existsSync(path.join(PZ, 'page.html')) && fs.existsSync(path.join(PZ, 'puzzles.json'))) {
    const dir = path.join(OUT, 'puzzle'); fs.mkdirSync(dir, { recursive: true });
    const fonts = (press.match(/@font-face\{[^}]*\}/g) || []).join('');
    const foes = {}; for (const f of ['Wooden Golem', 'Filament Bunny']) foes[f] = 'data:image/webp;base64,' + fs.readFileSync(path.join(R, 'src/art/MONSTER_ART', f.replace(/ /g, '_') + '.webp')).toString('base64');
    const data = JSON.parse(fs.readFileSync(path.join(PZ, 'puzzles.json'), 'utf8')).map(z => ({ n: z.n, foe: z.foe, target: z.target, tray: z.tray }));
    const icons = JSON.parse(fs.readFileSync(path.join(PZ, 'icons.json'), 'utf8')), used = new Set(data.flatMap(z => z.tray.map(c => c.type)));
    const ic = {}; for (const k of used) if (icons[k]) ic[k] = icons[k];
    const body = fs.readFileSync(path.join(PZ, 'page.html'), 'utf8').replace(/<!--[\s\S]*?-->\s*/, '')
      .replace('/*DATA*/[]', JSON.stringify(data)).replace('/*ICONS*/{}', JSON.stringify(ic)).replace('/*FOES*/{}', JSON.stringify(foes))
      .replace('/*RULES*/', fs.readFileSync(path.join(R, 'tools/web/puzzle_rules.js'), 'utf8'));
    const css = fs.readFileSync(path.join(PZ, 'page.css'), 'utf8');
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Dungeon Scramble Path Puzzle</title>
<meta name="description" content="One path through a tray of dice has to deal exactly the foe's health. A free puzzle from Dungeon Scramble, a dice roguelike.">
${ogTags(SITE + '/puzzle/', 'Dungeon Scramble Path Puzzle')}<style>${fonts}${css}</style></head><body>${body}</body></html>
`);
    console.log(`Built /puzzle/ (${data.length} puzzles)`); } }
// Jan 2, 2027 (Jeremy: "Finish both pages"): two small toys that point at the demo. /who/ is the "Which adventurer are you?"
// quiz (docs/release/site_pages/who.html), /census/ the Dungeon Census (census.html + docs/release/census.json from
// tools/playdata/census.py). Both use the press kit's fonts and copy their pictures into their own art/ folder.
{ const SP = path.join(R, 'docs/release/site_pages'), fonts = (press.match(/@font-face\{[^}]*\}/g) || []).join('');
  const page = (dir, title, o, body) => { fs.mkdirSync(path.join(OUT, dir), { recursive: true });
    fs.writeFileSync(path.join(OUT, dir, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${title}</title>
${ogTags(SITE + '/' + dir + '/', title, o)}<style>${fonts}</style></head><body>${body.replace(/<!--[\s\S]*?-->\s*/, '')}</body></html>
`); };
  const art = (dir, rel, as) => { fs.mkdirSync(path.join(OUT, dir, 'art'), { recursive: true }); const src = path.join(R, 'src/art', rel); if (!fs.existsSync(src)) throw new Error('missing art ' + rel); fs.copyFileSync(src, path.join(OUT, dir, 'art', as)); return 'art/' + as; };
  // the quiz: three portraits per origin
  page('who', 'Which Dungeon Scramble adventurer are you?', { desc: 'Six quick questions pick your origin and class in Dungeon Scramble, a dice roguelike. Then play that hero free in your browser.', img: 'og_who.jpg', alt: 'The four Dungeon Scramble heroes: a dwarf, a gnome, a halfling and a pixie' },
    fs.readFileSync(path.join(SP, 'who.html'), 'utf8').replace('/*ICONS*/{}', fs.readFileSync(path.join(R, 'docs/release/puzzle_site/icons.json'), 'utf8')));
  for (const o of ['DWARF', 'GNOME', 'HALFLING', 'PIXIE']) for (let i = 0; i < 3; i++) art('who', `${o}_PORTRAITS/${i}.webp`, `${o}_PORTRAITS_${i}.webp`);
  // Jan 2: one page per result (/who/<origin>-<class>/), so a pasted result link previews that hero's card
  // (docs/release/site_pages/who_og/, tools/media/who_cards.js) and the quiz opens with "Someone you know got ...".
  const WHO = fs.readFileSync(path.join(SP, 'who.html'), 'utf8').replace('/*ICONS*/{}', fs.readFileSync(path.join(R, 'docs/release/puzzle_site/icons.json'), 'utf8'));
  const OG = path.join(SP, 'who_og'); fs.mkdirSync(path.join(OUT, 'who', 'og'), { recursive: true });
  const ON = { dwarf: 'Dwarf', gnome: 'Gnome', halfling: 'Halfling', pixie: 'Pixie' }, CN = { armsmaster: 'Armsmaster', guard: 'Guard', dungeoneer: 'Dungeoneer', arcanist: 'Arcanist' };
  let nres = 0; for (const o in ON) for (const c in CN) { const f = `${o}-${c}.jpg`; if (!fs.existsSync(path.join(OG, f))) throw new Error('missing result card ' + f + ' (node tools/media/who_cards.js)');
    fs.copyFileSync(path.join(OG, f), path.join(OUT, 'who', 'og', f));
    page(`who/${o}-${c}`, `I'm a ${ON[o]} ${CN[c]}. Which Dungeon Scramble adventurer are you?`, { desc: 'Six quick questions pick your origin and class in Dungeon Scramble, a dice roguelike. Then play that hero free.', imgUrl: `${SITE}/who/og/${f}`, canonical: SITE + '/who/', alt: `${ON[o]} ${CN[c]}, a Dungeon Scramble hero` },
      WHO.replace('FRIEND = /*FRIEND*/null', `FRIEND = ${JSON.stringify([o, c])}`)); nres++; }
  if (nres !== 16) throw new Error('expected 16 result pages');
  // the census: art for every name it shows
  const C = JSON.parse(fs.readFileSync(path.join(R, 'docs/release/census.json'), 'utf8')), A = {};
  const file = n => n.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '.webp';
  C.downs.forEach(([n]) => { if (fs.existsSync(path.join(R, 'src/art/MONSTER_ART', file(n)))) A[n] = art('census', 'MONSTER_ART/' + file(n), file(n)); });
  C.loot.forEach(([n]) => { if (fs.existsSync(path.join(R, 'src/art/LOOT_ART', file(n)))) A[n] = art('census', 'LOOT_ART/' + file(n), 'loot_' + file(n)); });
  C.origins.forEach(([n]) => { A[n] = art('census', n.toUpperCase() + '_PORTRAITS/0.webp', n + '.webp'); });
  page('census', 'Dungeon Census', { desc: `What Dungeon Scramble players did in our first ${C.weeks} weeks: ${C.runs} runs, ${C.bosses} bosses beaten. Guess first, then see the real numbers.`, img: 'og_census.jpg', alt: 'Dungeon Census: which foe takes down the most heroes?' },
    fs.readFileSync(path.join(SP, 'census.html'), 'utf8').replace('/*CENSUS*/{}', JSON.stringify(C)).replace('/*ART*/{}', JSON.stringify(A)));
  console.log('Built /who/ (16 result pages) and /census/'); }
console.log(`Built ${OUT}: index.html, privacy/, press/ (${n} media files), short links /${SHORT.join(' /')}`);
