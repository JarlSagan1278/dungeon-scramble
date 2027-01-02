// The loading picture (Jan 2, tools/loading.js) on the web builds: the small cover shows before the game's code has arrived,
// leaves once the title is up, and the full cover follows; also when the game's code throws (it must never stay over the page);
// a phone and a wide window; not in the single-file build or the store app.
// usage: node tools/tests/test_loading.js   (needs dist/web, dist/demo/web, dist/portal/web; prints ok/FAIL lines)
const path = require('path'), fs = require('fs'), http = require('http');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const DIST = path.resolve(__dirname, '../../dist'), SHOTS = process.env.SHOTS;
const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const builds = ['web', 'demo/web', 'portal/web'].filter(b => fs.existsSync(path.join(DIST, b, 'index.html')));
  ok(!/id="ds-load"/.test(fs.readFileSync(path.join(DIST, 'dungeon_scramble.html'), 'utf8')) && !(fs.existsSync(path.join(DIST, 'app/web/index.html')) && /id="ds-load"/.test(fs.readFileSync(path.join(DIST, 'app/web/index.html'), 'utf8'))), 'the single file and the store app open without it');
  const browser = await chromium.launch();
  await Promise.all(builds.flatMap(b => [[395, 769], [1280, 720]].map(async ([w, h]) => {
    const root = path.join(DIST, b); let hold; const held = new Promise(r => hold = r), broken = b === 'web' && w === 395;
    const srv = http.createServer(async (q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(root, p);
      if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); const d = fs.readFileSync(f);
      if (p !== '/index.html') return s.end(d); // the page: everything up to the game's code, then wait
      const t = d.toString('utf8'), i = t.indexOf('<script>', t.indexOf('id="ds-load"')); s.write(t.slice(0, i)); await held; s.end(t.slice(i)); }).listen(0);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }), p = await ctx.newPage(), bad = [];
    p.on('pageerror', e => bad.push(e.message)); await p.route(u => u.hostname !== 'localhost', r => r.abort());
    await p.goto(`http://localhost:${srv.address().port}/?pc=${w > 900 ? 1 : 0}`, { waitUntil: 'commit' });
    const seen = await p.waitForFunction(() => { const i = document.querySelector('#ds-load img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 }).then(() => true, () => false);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${b.replace('/web', '')}_${w}_1.png`) });
    hold();
    const gone = await p.waitForFunction(() => document.getElementById('title-newrun-btn') && !document.getElementById('ds-load'), null, { timeout: 15000 }).then(() => true, () => false);
    const full = await p.waitForFunction(() => { const i = document.querySelector('.title-cover-art'); return i && /art[/]/.test(i.src) && i.naturalWidth > 600; }, null, { timeout: 8000 }).then(() => true, () => false);
    if (SHOTS) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(SHOTS, `${b.replace('/web', '')}_${w}_2.png`) }); }
    ok(seen && gone && full && !bad.length, `${b} ${w}x${h}: cover first, then the title with the full cover ${JSON.stringify({ seen, gone, full })} ${bad.join(' | ')}`);
    if (broken) { const q = await ctx.newPage(); await q.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('test: storage blocked'); } }); Object.defineProperty(window, 'S', { get() { throw new Error('test'); }, configurable: false }); });
      await q.goto(`http://localhost:${srv.address().port}/`); await q.waitForTimeout(900); ok(await q.evaluate(() => !document.getElementById('ds-load')), 'it leaves even if the game fails to start'); }
    await ctx.close(); srv.close();
  })));
  await browser.close();
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
