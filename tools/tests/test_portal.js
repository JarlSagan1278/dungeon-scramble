// Browser-portal demo (Dec 23, `node build.js --portal`, for CrazyGames): no store or itch addresses in the file, no
// fullscreen switch of our own, no manifest or service worker, under 20 MB; runs inside a frame (also one that blocks
// saving) without outside requests; every main screen fits the small frames portals use; the demo ends without a store button.
// usage: node tools/tests/test_portal.js   (needs dist/portal; prints ok/FAIL lines)
const path = require('path'), fs = require('fs'), http = require('http');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const WEB = path.resolve(__dirname, '../../dist/portal/web');
const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
const serve = h => new Promise(r => { const s = http.createServer(h).listen(0, () => r(s.address().port)); });
(async () => {
  if (!fs.existsSync(WEB)) { ok(true, 'no portal build (dist/portal) to check; run `node build.js --portal`'); return; }
  const files = fs.readdirSync(WEB, { recursive: true }).map(f => path.join(WEB, f)).filter(f => fs.statSync(f).isFile());
  const mb = files.reduce((a, f) => a + fs.statSync(f).size, 0) / 1048576, html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  ok(mb < 20 && files.length < 1500, `size ${mb.toFixed(1)} MB in ${files.length} files (limits 20 MB, 1500)`);
  ok(!/play\.google\.com|apps\.apple\.com|store\.steampowered|dungeonscramble\.itch\.io/.test(html), 'no store or itch address in the file');
  ok(!/rel="manifest"|serviceWorker\.register/.test(html), 'no manifest or service worker');
  const game = await serve((q, s) => { let f = path.join(WEB, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
    fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); }); });
  const browser = await chromium.launch();
  for (const [name, attr] of [['a frame', ''], ['a frame that blocks saving', 'sandbox="allow-scripts"']]) {
    const host = await serve((q, s) => { s.setHeader('Content-Type', 'text/html'); s.end(`<body style="margin:0"><iframe ${attr} src="http://127.0.0.1:${game}/" style="width:1216px;height:684px;border:0"></iframe>`); });
    const p = await browser.newPage({ viewport: { width: 1300, height: 760 } }); const bad = [];
    p.on('pageerror', e => bad.push(e.message)); p.on('request', r => { if (!/^(http:\/\/(127\.0\.0\.1|localhost)|data:|blob:)/.test(r.url())) bad.push(r.url()); });
    await p.goto(`http://localhost:${host}/`); await p.waitForTimeout(1500); const f = p.frames()[1];
    const r = await f.evaluate(async () => { document.getElementById('title-newrun-btn').click(); await new Promise(r => setTimeout(r, 400)); newGame('dwarf', 'guard'); S.guide = null; S.relicChoice = null; S.encounter = drawEncounter('enemy'); S.screen = 'game'; render();
      const i = [...Array(16).keys()].find(k => canSelect(k)); toggleSelect(i); return { path: S.path.length, dice: document.querySelectorAll('#tray > .die').length }; });
    ok(r.path === 1 && r.dice === 16 && !bad.length, `plays inside ${name}, no errors or outside requests ${JSON.stringify([r, bad.slice(0, 3)])}`);
    await p.close();
  }
  { // Dec 31 (Jeremy): portal players are asked about play data only on the end screen, never mid-run
    const p = await browser.newPage({ viewport: { width: 395, height: 769 } }); await p.goto(`http://127.0.0.1:${game}/`); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { localStorage.setItem('dungeonScrambleShareAskTest', '1'); newGame('dwarf', 'guard'); S.guide = null; S.relicChoice = null; S.encounter = drawEncounter('enemy'); S.screen = 'game'; render();
      S.tele.events.push({ e: 'room_win', type: 'Standard' }, { e: 'room_win', type: 'Standard' }); maybeShareAskMidRun();
      return { url: !!PLAYDATA_URL, asked: !!document.querySelector('.share-ask-modal'), end: /share-ask/.test(shareDataAskHTML()) }; });
    ok(!r.asked && (!r.url || r.end), `no mid-run play-data question; the end screen still asks ${JSON.stringify(r)}`); await p.close(); }
  const SCREENS = { title: () => {}, setup: () => document.getElementById('title-newrun-btn').click(),
    fight: () => { newGame('dwarf', 'guard'); S.guide = null; S.relicChoice = null; S.encounter = drawEncounter('enemy'); S.screen = 'game'; render(); },
    camp: () => { newGame('dwarf', 'guard'); S.guide = null; S.relicChoice = null; S.screen = 'camp'; S.routeStep = 4; render(); },
    end: () => { newGame('dwarf', 'guard'); S.guide = null; S.floorIdx = 1; S.screen = 'demoEnd'; render(); } };
  for (const [w, h] of [[821, 462], [907, 510], [1216, 684], [395, 769]]) {
    const out = [];
    for (const k of Object.keys(SCREENS)) {
      const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => out.push(k + ': ' + e.message));
      await p.addInitScript(() => { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); localStorage.setItem('dungeonScramblePC', '1'); });
      await p.goto(`http://127.0.0.1:${game}/`); await p.waitForTimeout(350); await p.evaluate(`(${SCREENS[k]})()`); await p.waitForTimeout(700);
      const r = await p.evaluate(() => ({ pc: pcMode(), full: canFullscreen(), store: !!document.querySelector('.demo-buy-btn'),
        cut: [...document.querySelectorAll('#app button, #tray > .die')].filter(n => { const b = n.getBoundingClientRect(); return b.width && (b.bottom > innerHeight + 2 || b.right > innerWidth + 2 || b.top < -2 || b.left < -2); }).map(n => n.id || n.className).slice(0, 3) }));
      if (r.cut.length || r.full || r.store || r.pc !== (w > h)) out.push([k, r]);
      await p.close();
    }
    ok(!out.length, `${w}x${h}: title, setup, fight, camp and demo end fit${w > h ? ' in the wide layout' : ''}, no fullscreen or store button ${out.length ? JSON.stringify(out) : ''}`);
  }
  await browser.close(); process.exit(0);
})();
