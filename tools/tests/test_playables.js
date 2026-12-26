// YouTube Playables build (Dec 26, `node build.js --playables`): with a stand-in for YouTube's SDK (window.ytgame), the game
// starts through Playgama's Bridge, says it is ready once, takes its progress from the YouTube save, sends changes back
// (without the play-data log), goes quiet while paused or muted, makes no outside requests, and a run saved mid-fight
// comes back as Continue on a fresh device. Also: no outside links, share or save-picture buttons in the build.
// usage: node tools/tests/test_playables.js   (needs dist/playables; prints ok/FAIL lines)
const path = require('path'), fs = require('fs'), http = require('http');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const WEB = path.resolve(__dirname, '../../dist/playables/web');
const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const FAKE_YT = cloud => {
  window.__yt = { saves: [], ready: 0, first: 0, pause: [], resume: [], audioCb: [], audio: true };
  window.ytgame = {
    system: { getLanguage: () => Promise.resolve('en'), isAudioEnabled: () => __yt.audio, onAudioEnabledChange: f => __yt.audioCb.push(f), onPause: f => __yt.pause.push(f), onResume: f => __yt.resume.push(f) },
    game: { loadData: () => Promise.resolve(cloud ? JSON.stringify({ ds_save: JSON.stringify(cloud) }) : ''), saveData: d => { __yt.saves.push(d); return Promise.resolve(); },
      gameReady: () => { __yt.ready++; }, firstFrameReady: () => { __yt.first++; } },
    ads: {}, engagement: { sendScore: () => Promise.resolve(), openYTContent: () => Promise.resolve() } };
};
(async () => {
  if (!fs.existsSync(WEB)) { ok(true, 'no Playables build (dist/playables) to check; run `node build.js --playables`'); return; }
  const files = fs.readdirSync(WEB, { recursive: true }).map(f => path.join(WEB, f)).filter(f => fs.statSync(f).isFile());
  const mb = files.reduce((a, f) => a + fs.statSync(f).size, 0) / 1048576, game = fs.readFileSync(path.join(WEB, 'game.js'), 'utf8');
  ok(mb < 30, `size ${mb.toFixed(1)} MB in ${files.length} files (YouTube's limit for the first load: 30 MB)`);
  ok(/playables:true/.test(game) && !/script\.google\.com/.test(game) && !/play\.google\.com|dungeonscramble\.itch\.io/.test(game), 'built as Playables: no play-data address, store or itch links');
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(WEB, p);
    fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const URL0 = `http://localhost:${srv.address().port}/?platform_id=youtube`;
  const sim = fs.readFileSync(path.join(__dirname, '..', 'sim.js'), 'utf8'), i = sim.indexOf('const TICK_FN'), TICK_FN = eval('(' + sim.slice(sim.indexOf('=>', i) - 3, sim.indexOf('\n};', i) + 2) + ')');
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 395, height: 769 } });
    await ctx.addInitScript(FAKE_YT, { dungeonScramblePrefs_v1: JSON.stringify({ music: false, sound: true, cloudMark: 1 }) });
    const p = await ctx.newPage(), bad = [];
    p.on('pageerror', e => bad.push(e.message)); p.on('request', r => { if (!/^(http:\/\/(127\.0\.0\.1|localhost)|data:|blob:)/.test(r.url())) bad.push(r.url()); });
    await p.goto(URL0); await p.waitForFunction(() => window.__yt && __yt.ready > 0 && document.getElementById('title-newrun-btn'), null, { timeout: 20000 });
    const boot = await p.evaluate(() => ({ id: bridge.platform.id, ready: __yt.ready, first: __yt.first, prefs: JSON.parse(localStorage.getItem('dungeonScramblePrefs_v1') || '{}').cloudMark }));
    ok(boot.id === 'youtube' && boot.ready === 1 && boot.first === 1, `starts through Bridge on YouTube, first frame and ready sent once ${JSON.stringify(boot)}`);
    ok(boot.prefs === 1, 'progress comes from the YouTube save');
    await p.evaluate(() => newGame('dwarf', 'armsmaster'));
    for (let k = 0; k < 80; k++) { await p.evaluate(TICK_FN); if (k > 4 && await p.evaluate(() => S.screen === 'game' && !!localStorage.getItem('dungeonScrambleSave_v1'))) break; }
    await p.waitForTimeout(6500);
    const blob = await p.evaluate(() => { const s = __yt.saves[__yt.saves.length - 1]; try { return JSON.parse(JSON.parse(s).ds_save); } catch (e) { return null; } });
    ok(blob && blob.dungeonScrambleSave_v1 && blob.dungeonScramblePrefs_v1 && !Object.keys(blob).some(k => /Telemetry|UploadQueue|TelePlayer/.test(k)), `the run is saved to YouTube, without the play-data log (${blob ? Object.keys(blob).length : 0} keys)`);
    const q = await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 150)); const o = [];
      __yt.pause.forEach(f => f()); await w(); o.push(PLATFORM_QUIET && getAudioCtx() === null && musicWanted() === null);
      __yt.resume.forEach(f => f()); await w(); o.push(!PLATFORM_QUIET);
      __yt.audio = false; __yt.audioCb.forEach(f => f(false)); await w(); o.push(PLATFORM_QUIET);
      __yt.audio = true; __yt.audioCb.forEach(f => f(true)); await w(); o.push(!PLATFORM_QUIET); return o; });
    ok(q.every(Boolean), `quiet while paused or muted, sound back after ${JSON.stringify(q)}`);
    const ui = await p.evaluate(() => { openSettingsModal(); const r = { backup: !!document.getElementById('settings-backup-btn'), links: [...document.querySelectorAll('a[href^="http"]')].map(a => a.href) };
      document.querySelectorAll('.modal-overlay, .settings-overlay').forEach(o => o.remove()); return r; });
    ok(!ui.backup && !ui.links.length, `Settings has no backup code or outside links ${JSON.stringify(ui)}`);
    for (let k = 0; k < 3000; k++) { const t = await p.evaluate(TICK_FN); if (t.done) break; }
    await p.waitForTimeout(400);
    const end = await p.evaluate(() => ({ screen: S.screen, card: !!document.getElementById('save-run-card-btn'), links: [...document.querySelectorAll('a[href^="http"]')].length }));
    ok(/gameover|victory/.test(end.screen) && !end.card && !end.links, `end screen has no share/save-picture button or outside links ${JSON.stringify(end)}`);
    ok(!bad.length, `no errors or outside requests ${JSON.stringify(bad.slice(0, 3))}`);
    const ctx2 = await browser.newContext({ viewport: { width: 395, height: 769 } });
    await ctx2.addInitScript(FAKE_YT, blob); const p2 = await ctx2.newPage(), bad2 = []; p2.on('pageerror', e => bad2.push(e.message));
    await p2.goto(URL0); await p2.waitForFunction(() => window.__yt && __yt.ready > 0, null, { timeout: 20000 });
    const cont = await p2.$('#title-continue-btn'); if (cont) { await cont.click(); await p2.waitForTimeout(1500); }
    const sc = await p2.evaluate(() => S.screen);
    ok(cont && sc === 'game' && !bad2.length, `a fresh device continues the run from the YouTube save ${JSON.stringify([!!cont, sc, bad2.slice(0, 2)])}`);
  } finally { await browser.close(); srv.close(); }
})().catch(e => { ok(false, 'playables check threw: ' + (e && e.stack || e)); });
