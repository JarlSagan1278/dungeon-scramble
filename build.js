#!/usr/bin/env node
/**
 * Build script: reassembles the modular src/ files into a single
 * self-contained, distributable HTML file (dist/dungeon_scramble.html)
 * that the user can download and double-click to open — no server,
 * no build step needed on their end.
 */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
// Build flavours (Oct 21, release prep): default = tester build in dist/ (as before);
// --release = public/store build in dist/release/ (no Debug unlock); --demo = free Floors 1-2 build in dist/demo/ (Nov 8: was Floor 1 only).
const APP = process.argv.includes('--app'); // Oct 26: the store app (release + Floor 1 free, one purchase unlocks the rest) in dist/app/
const STEAM = process.argv.includes('--steam'); // Nov 24: the Steam desktop build (release, full game, desktop wrapper in steam/) in dist/steam/
const PLAYABLES = process.argv.includes('--playables'); // Dec 26: YouTube Playables through Playgama's Bridge SDK: the portal demo, plus YouTube's save, pause and mute, no outside calls or links; in dist/playables/
const PORTAL = PLAYABLES || process.argv.includes('--portal'); // Dec 23: the free demo for browser-game portals (CrazyGames): no store or itch links, no fullscreen button of our own, no manifest or service worker; in dist/portal/
const DEMO = PORTAL || process.argv.includes('--demo');
const RELEASE = DEMO || APP || STEAM || process.argv.includes('--release');
const DIST_DIR = path.join(__dirname, 'dist', PLAYABLES ? 'playables' : PORTAL ? 'portal' : STEAM && DEMO ? 'steam_demo' : DEMO ? 'demo' : APP ? 'app' : STEAM ? 'steam' : RELEASE ? 'release' : ''); // Dec 3: --steam --demo = the Steam demo (Floors 1-2 in the desktop app) in dist/steam_demo/
const OUT = path.join(DIST_DIR, DEMO ? 'dungeon_scramble_demo.html' : 'dungeon_scramble.html');

function read(name) {
  return fs.readFileSync(path.join(SRC, name), 'utf8').replace(/\r\n/g, '\n'); // Dec 3: Windows checkouts have CRLF line ends (the demo's line matches failed on the Steam build runner)
}

const head = read('_head.html').replace('<title>Dungeon Scramble</title>', DEMO && !PORTAL ? '<title>Dungeon Scramble (Free Demo)</title>' : '<title>Dungeon Scramble</title>');
// Comments are for us, not the player: strip them from the shipped CSS (no string in styles.css contains "/*").
const styles = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n[ \t]*(?=\n)/g, '').replace(/\n{2,}/g, '\n');
const body = read('_body.html');
let data = read('data.js').replace('var BUILD = { demo:false, release:false, app:false, steam:false, portal:false, playables:false };', `var BUILD = { demo:${DEMO}, release:${RELEASE}, app:${APP}, steam:${STEAM}, portal:${PORTAL}, playables:${PLAYABLES} };`);
if (RELEASE && !/var BUILD = \{ demo:(true|false), release:true, app:(true|false), steam:(true|false), portal:(true|false), playables:(true|false) \}/.test(data)) throw new Error('build flags line not found in data.js');
// LOGO_IMG is only used by the rulebook (tools/gen.js reads src/assets.js itself), so the game builds leave it out.
// Nov 12: the pictures are files in src/art/; assets.js holds "art:<path>" references that inlineArt() turns back into data: URLs.
// Portals forbid app-store links and promoting other platforms: the addresses are not even in that file (Dec 23).
const noStores = t => PORTAL ? t.replace(/https:\/\/play\.google\.com\/[^'"`\s]*|https:\/\/dungeonscramble\.itch\.io\/dungeon-scramble/g, 'https://dungeonscramble.com').replace(/dungeonscramble\.itch\.io\/dungeon-scramble/g, 'dungeonscramble.com') : t;
data = noStores(data);
const { inlineArt } = require('./tools/art/inline.js');
let assets = inlineArt(read('assets.js')).replace(/^const LOGO_IMG = "[^"]*";\n/m, '');
// Demo build (Oct 21; Floors 1-2 since Nov 8): the free file must not be the whole game. Floor 3 (its enemies, traps, shrines,
// the Big Bosses and their boss kits) are emptied out of the data, and their pictures are dropped from the art.
let DEMO_STRIPPED = [];
if (DEMO) {
  const vm = require('vm');
  const LISTS = ['FLOOR3_ENEMIES', 'FLOOR3_TRAPS', 'FLOOR3_SHRINES', 'BIG_BOSSES'];
  const names = vm.runInNewContext(data + `\n;[${LISTS.map(l => '...' + l).join(',')}].map(e => e.name)`, { console });
  const keep = new Set(vm.runInNewContext(data + '\n;[...FLOOR1_ENEMIES,...FLOOR1_TRAPS,...FLOOR1_SHRINES,...FLOOR1_BOSSES,...FLOOR2_ENEMIES,...FLOOR2_TRAPS,...FLOOR2_SHRINES,...FLOOR2_BOSSES].map(e => e.name)', { console }));
  DEMO_STRIPPED = names.filter(n => !keep.has(n));
  for (const l of LISTS) {
    const re = new RegExp('^const ' + l + ' = \\[\\n[\\s\\S]*?\\n\\];', 'm');
    if (!re.test(data)) throw new Error('demo: could not find ' + l);
    data = data.replace(re, 'const ' + l + ' = [];');
  }
  // boss kits of the removed bosses: drop each "'Name': {" ... matching "}," entry
  for (const n of DEMO_STRIPPED) {
    const keys = [`'${n.replace(/'/g, "\\'")}':`, `"${n}":`];
    for (const k of keys) {
      let i = data.indexOf(k, data.indexOf('const BOSS_KITS'));
      if (i < 0 || i > data.indexOf('\n};', data.indexOf('const BOSS_KITS'))) continue;
      let j = data.indexOf('{', i), depth = 0;
      for (; j < data.length; j++) { if (data[j] === '{') depth++; else if (data[j] === '}' && --depth === 0) break; }
      let end = j + 1; if (data[end] === ',') end++;
      data = data.slice(0, i) + data.slice(end);
    }
  }
  let dropped = 0;
  for (const n of DEMO_STRIPPED) {
    for (const k of [`'${n.replace(/'/g, "\\'")}': "data:`, `"${n}": "data:`]) {
      const i = assets.indexOf(k); if (i < 0) continue;
      const v = i + k.length - 'data:'.length, e = assets.indexOf('"', v);
      assets = assets.slice(0, v) + assets.slice(e); dropped++;
    }
  }
  console.log(`Demo: removed ${DEMO_STRIPPED.length} Floor 3 encounters (${dropped} pictures).`);
}
const logic = noStores(read('logic.js')).replace(PLAYABLES ? /'https:\/\/script\.google\.com\/[^']*'/ : /^\b$/, "''"); // Dec 26: the Playables file doesn't even carry the play-data address
const depth = read('depth.js');
const render = noStores(read('render.js'));
const music = read('music.js');
const main = read('main.js');

const scriptParts = [data, assets, logic, depth, render, music, main].join('\n');

const html = [
  head,
  '<style>',
  styles,
  '</style>',
  '</head>',
  body,
  '<script>',
  scriptParts,
  '</script>',
  '</body>',
  '</html>',
  ''
].join('\n');

fs.mkdirSync(DIST_DIR, { recursive: true });
fs.writeFileSync(OUT, html, 'utf8');
console.log(`Built ${OUT} (${(html.length / 1024).toFixed(1)} KB)`);

// ---- Installable web-app build: dist/web/ (upload this whole folder to a host) ----
// Same game, plus manifest + icons + a small offline cache. The single-file build
// above is untouched (no manifest/service worker there).
const VERSION = (data.match(/GAME_VERSION\s*=\s*'([^']+)'/) || [])[1] || 'dev';
// Keep package.json's version in step with GAME_VERSION (single source of truth: src/data.js).
if (!RELEASE) try { const pj = path.join(__dirname, 'package.json'); const j = JSON.parse(fs.readFileSync(pj, 'utf8')); if (j.version !== VERSION && VERSION !== 'dev') { j.version = VERSION; fs.writeFileSync(pj, JSON.stringify(j, null, 2) + '\n'); } } catch (e) {}
const WEB = path.join(DIST_DIR, 'web');
fs.rmSync(WEB, { recursive: true, force: true });
fs.mkdirSync(WEB, { recursive: true });
const PWA_HEAD = [
  '<link rel="manifest" href="manifest.webmanifest" crossorigin="use-credentials">',
  '<meta name="theme-color" content="#130d09">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Dungeon Scramble">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black">',
  '<link rel="apple-touch-icon" href="apple-touch-icon.png">',
  '<link rel="icon" type="image/png" sizes="48x48" href="favicon-48.png">',
  '</head>'
].join('\n');
const PWA_REG = `<script>
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
}
</script>
</body>`;
// Web build only: pull the embedded base64 art out into real files (dist/web/art/<hash>.png|jpg|webp) and point the
// game at them. ~25% smaller than base64-in-HTML, loads faster, and the service worker pre-caches them for offline.
const crypto = require('crypto');
const ART_DIR = path.join(WEB, 'art'); fs.mkdirSync(ART_DIR, { recursive: true });
const ART_FILES = new Set();
const webAssets = assets.replace(/(["'])data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+\/=]+)\1/g, (m, q, type, b64) => {
  const buf = Buffer.from(b64, 'base64');
  const name = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12) + (type === 'png' ? '.png' : type === 'webp' ? '.webp' : '.jpg');
  if (!ART_FILES.has(name)) { fs.writeFileSync(path.join(ART_DIR, name), buf); ART_FILES.add(name); }
  return '"art/' + name + '"';
});
const webScriptParts = [data, webAssets, logic, depth, render, music, main].join('\n'); // music added Oct 17 (was missing from the web build since 1.39.5)
const webBase = html.replace(scriptParts, () => webScriptParts);
const webHtml = (STEAM || PORTAL) ? webBase : webBase.replace('</head>', PWA_HEAD).replace('</body>', PWA_REG); // the Steam app loads files from disk: no manifest or service worker
// Jan 2: web pages open on the title cover while the rest downloads (tools/loading.js). Not in the store app or on Steam (files on the device).
const { withLoader, UNVEIL } = require('./tools/loading.js');
const pageHtml = STEAM || APP || PLAYABLES ? webHtml : (h => { const i = h.lastIndexOf('</script>', h.indexOf(webScriptParts) + webScriptParts.length + 12) + 9; return withLoader(h.slice(0, i) + `\n<script>${UNVEIL}\ndsUnveil(window.setTimeoutRaw || setTimeout);</script>` + h.slice(i), true); })(webHtml);
fs.writeFileSync(path.join(WEB, 'index.html'), pageHtml, 'utf8');
if (PLAYABLES) { require('./tools/playables/web.js')(WEB, webHtml, webScriptParts, logic); process.exit(0); } // Dec 26: index.html loads YouTube's save first, then game.js
if (PORTAL) { console.log(`Built ${WEB}/ (portal demo: index.html + art/)`); process.exit(0); } // a portal page has its own icon and hosting
const ICONS = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-48.png'];
ICONS.forEach(f => fs.copyFileSync(path.join(SRC, 'pwa', f), path.join(WEB, f)));
fs.writeFileSync(path.join(WEB, 'manifest.webmanifest'), JSON.stringify({
  name: 'Dungeon Scramble', short_name: 'Dungeon Scramble',
  description: 'A dice-drafting dungeon crawler.',
  start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
  background_color: '#130d09', theme_color: '#130d09',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 2), 'utf8');
const SW = `// Dungeon Scramble service worker -- cache name is stamped with the game version.
const CACHE = 'ds-${STEAM && DEMO ? 'steamdemo-' : DEMO ? 'demo-' : APP ? 'app-' : STEAM ? 'steam-' : ''}${VERSION}';
const FILES = ['./', 'index.html', 'manifest.webmanifest'].concat(${JSON.stringify(ICONS)}).concat(${JSON.stringify([...ART_FILES].map(f => 'art/' + f))});
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && /[/]art[/][0-9a-f]{12}[.](png|jpg|webp)$/.test(url.pathname)) {
    // Art files are content-hashed (never change under the same name): cache first, instant on every launch.
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })));
  } else if (url.origin === location.origin) {
    // Game files: network first (so testers get new builds), cache when offline.
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })
      .catch(() => caches.match(req).then(m => m || caches.match('index.html'))));
  }
});
`;
fs.writeFileSync(path.join(WEB, 'sw.js'), SW, 'utf8');
console.log(`Built ${WEB}/ (installable web app, cache ds-${VERSION})`);
