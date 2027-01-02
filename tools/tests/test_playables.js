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
  window.__yt = { saves: [], ready: 0, first: 0, pause: [], resume: [], audioCb: [], audio: true, ads: [], adFail: false, scores: [] };
  window.ytgame = {
    system: { getLanguage: () => Promise.resolve('en'), isAudioEnabled: () => __yt.audio, onAudioEnabledChange: f => __yt.audioCb.push(f), onPause: f => __yt.pause.push(f), onResume: f => __yt.resume.push(f) },
    game: { loadData: () => Promise.resolve(cloud ? JSON.stringify({ ds_save: JSON.stringify(cloud) }) : ''), saveData: d => { __yt.saves.push(d); return Promise.resolve(); },
      gameReady: () => { __yt.ready++; }, firstFrameReady: () => { __yt.first++; } },
    ads: { requestInterstitialAd: () => new Promise((res, rej) => { __yt.ads.push({ at: Date.now(), quiet: null, screen: null });
        setTimeout(() => { const a = __yt.ads[__yt.ads.length - 1]; a.quiet = window.PLATFORM_QUIET; a.screen = (typeof S !== 'undefined' && S) ? S.screen : 'title'; }, 200);
        setTimeout(() => __yt.adFail ? rej(new Error('no fill')) : res(), 400); }), requestRewardedAd: () => Promise.resolve(false) },
    engagement: { sendScore: s => { __yt.scores.push(s && s.value); return Promise.resolve(); }, openYTContent: () => Promise.resolve() } };
};
(async () => {
  if (!fs.existsSync(WEB)) { ok(true, 'no Playables build (dist/playables) to check; run `node build.js --playables`'); return; }
  const files = fs.readdirSync(WEB, { recursive: true }).map(f => path.join(WEB, f)).filter(f => fs.statSync(f).isFile());
  { const c = JSON.parse(fs.readFileSync(path.join(WEB, 'playgama-bridge-config.json'), 'utf8')), ix = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
    ok(!('minimumDelayBetweenInterstitial' in c.advertisement) && !/AD_GAP|AD_FIRST/.test(ix) && /setGameLoadingProgress/.test(ix) && /gameVersion = GAME_VER/.test(ix), 'ads paced by Bridge alone; loading progress and game version sent'); }
  const mb = files.reduce((a, f) => a + fs.statSync(f).size, 0) / 1048576, game = fs.readFileSync(path.join(WEB, 'game.js'), 'utf8');
  ok(mb < 30, `size ${mb.toFixed(1)} MB in ${files.length} files (YouTube's limit for the first load: 30 MB)`);
  ok(/playables:true/.test(game) && !/script\.google\.com/.test(game) && !/play\.google\.com|dungeonscramble\.itch\.io/.test(game), 'built as Playables: no play-data address, store or itch links');
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(WEB, p);
    if (p === '/playgama-bridge-config.json') { const c = JSON.parse(fs.readFileSync(f, 'utf8')); c.advertisement.minimumDelayBetweenInterstitial = 0; c.advertisement.initialInterstitialDelay = 0; s.writeHead(200, { 'Content-Type': 'application/json' }); return s.end(JSON.stringify(c)); }
    fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const URL0 = `http://localhost:${srv.address().port}/?platform_id=youtube`;
  const sim = fs.readFileSync(path.join(__dirname, '..', 'sim.js'), 'utf8'), i = sim.indexOf('const TICK_FN'), TICK_FN = eval('(' + sim.slice(sim.indexOf('=>', i) - 3, sim.indexOf('\n};', i) + 2) + ')');
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 395, height: 769 } });
    await ctx.addInitScript(FAKE_YT, { dungeonScramblePrefs_v1: JSON.stringify({ music: false, sound: true, cloudMark: 1 }) });
    const p = await ctx.newPage(), bad = [];
    p.on('pageerror', e => bad.push(e.message)); p.on('request', r => { if (!/^(http:\/\/(127\.0\.0\.1|localhost)|data:|blob:)/.test(r.url())) bad.push(r.url()); });
    let gameJs = 0; p.on('request', r => { if (/\/game\.js(\?|$)/.test(r.url())) gameJs++; });
    await p.goto(URL0); await p.waitForFunction(() => window.__yt && __yt.ready > 0 && document.getElementById('title-newrun-btn'), null, { timeout: 20000 });
    const boot = await p.evaluate(() => ({ id: bridge.platform.id, ready: __yt.ready, first: __yt.first, prefs: JSON.parse(localStorage.getItem('dungeonScramblePrefs_v1') || '{}').cloudMark }));
    await p.evaluate(() => { window.__pgEv = []; const de = DSPlatform.event; DSPlatform.event = (n, d) => { __pgEv.push([n, d]); return de(n, d); }; }); // what the game hands the wrapper (Bridge won't let its send be replaced on YouTube)
    ok(boot.id === 'youtube' && boot.ready === 1 && boot.first === 1, `starts through Bridge on YouTube, first frame and ready sent once ${JSON.stringify(boot)}`);
    ok(boot.prefs === 1, 'progress comes from the YouTube save');
    ok(gameJs === 1 && await p.evaluate(() => typeof render === 'function'), `game.js is downloaded once (the progress download runs; ${gameJs} requests)`);
    { // Dec 30: a failed first download is tried again (Playgama logged one failed game.js load, Dec 27)
      const cf = await browser.newContext({ viewport: { width: 395, height: 769 } }); await cf.addInitScript(FAKE_YT, {});
      let n = 0; await cf.route(/\/game\.js(\?|$)/, r => (++n === 1 ? r.abort() : r.continue()));
      const pf = await cf.newPage(), badf = []; pf.on('pageerror', e => badf.push(e.message));
      const up = await pf.goto(URL0).then(() => pf.waitForFunction(() => window.__yt && __yt.ready > 0 && document.getElementById('title-newrun-btn'), null, { timeout: 20000 })).then(() => true, () => false);
      ok(up && n === 2 && !badf.length, `a failed game.js download is tried once more and the title shows (${n} requests) ${badf.join(' | ')}`); await cf.close(); }
    { // Jan 2: a slow SDK no longer holds up the download, and the game still waits for the save before it starts
      const cs = await browser.newContext({ viewport: { width: 395, height: 769 } }); await cs.addInitScript(FAKE_YT, { dungeonScramblePrefs_v1: JSON.stringify({ music: false, cloudMark: 7 }) });
      await cs.addInitScript(() => { const l = ytgame.game.loadData; ytgame.game.loadData = () => new Promise(r => setTimeout(() => { window.__saveAt = performance.now(); r(l()); }, 2500)); });
      const ps = await cs.newPage(); await ps.goto(URL0); await ps.waitForFunction(() => window.__yt && __yt.ready > 0 && document.getElementById('title-newrun-btn'), null, { timeout: 20000 });
      const t = await ps.evaluate(() => { const g = performance.getEntriesByType('resource').filter(r => /game\.js/.test(r.name)); return { asked: Math.round(g[0].startTime), n: g.length, save: Math.round(window.__saveAt), mark: JSON.parse(localStorage.getItem('dungeonScramblePrefs_v1') || '{}').cloudMark }; });
      ok(t.n === 1 && t.asked < t.save - 1000 && t.mark === 7, `a slow save doesn't hold up the download, and is still in place when the game starts ${JSON.stringify(t)}`); await cs.close(); }
    { // Jan 2 (Jeremy: "Use my cover art"): the cover with a filling bar shows while the game loads, and goes when the title is up; no SDK logo.
      // Also: a page in a background tab draws no frames (requestAnimationFrame never fires, so these waits poll by timer), and the site still hears the game is ready.
      const cl = await browser.newContext({ viewport: { width: 395, height: 769 } }); await cl.addInitScript(FAKE_YT, {});
      await cl.addInitScript(() => { window.requestAnimationFrame = () => 0; });
      let go; const hold = new Promise(r => go = r); await cl.route(/\/game\.js(\?|$)/, async r => { await hold; r.continue(); });
      const pl = await cl.newPage(), badl = []; pl.on('pageerror', e => badl.push(e.message));
      await pl.goto(URL0.replace('youtube', 'mock'), { waitUntil: 'commit' });
      const seen = await pl.waitForFunction(() => { const i = document.querySelector('#ds-load img'); return i && i.complete && i.naturalWidth > 0 && document.querySelector('#ds-load .b i'); }, null, { polling: 100, timeout: 8000 }).then(() => true, () => false);
      await pl.waitForTimeout(300); const logo = await pl.evaluate(() => !!document.querySelector('[class*="pg-loader"], .fullscreen, [class*="ring-loading"]')); go();
      const gone = await pl.waitForFunction(() => document.getElementById('title-newrun-btn') && !document.getElementById('ds-load'), null, { polling: 100, timeout: 15000 }).then(() => true, () => false);
      const full = await pl.waitForFunction(() => { const i = document.querySelector('.title-cover-art'); return i && /\/art\//.test(i.src) && i.naturalWidth > 600; }, null, { polling: 100, timeout: 8000 }).then(() => true, () => false);
      ok(seen && !logo && gone && full && !badl.length, `the cover shows while loading, then the title with the full cover ${JSON.stringify({ seen, logo, gone, full })} ${badl.join(' | ')}`);
      const ph = await cl.newPage(); await ph.goto(URL0); const told = await ph.waitForFunction(() => window.__yt && __yt.ready === 1, null, { polling: 100, timeout: 15000 }).then(() => true, () => false);
      ok(told, 'ready is sent even when the page draws no frames (a background tab)'); await cl.close(); }
    await p.evaluate(() => newGame('dwarf', 'armsmaster'));
    for (let k = 0; k < 80; k++) { await p.evaluate(TICK_FN); if (k > 4 && await p.evaluate(() => S.screen === 'game' && !!localStorage.getItem('dungeonScrambleSave_v1'))) break; }
    await p.waitForTimeout(6500);
    const blob = await p.evaluate(() => { const s = __yt.saves[__yt.saves.length - 1]; try { return JSON.parse(JSON.parse(s).ds_save); } catch (e) { return null; } });
    ok(blob && blob.dungeonScrambleSave_v1 && blob.dungeonScramblePrefs_v1 && !Object.keys(blob).some(k => /Telemetry|UploadQueue|TelePlayer/.test(k)), `the run is saved to YouTube, without the play-data log (${blob ? Object.keys(blob).length : 0} keys)`);
    const q = await p.evaluate(async () => { const w = () => new Promise(r => setTimeoutRaw(r, 150)); const o = [];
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
    { // Dec 30: the run's funnel reaches Playgama's telemetry, with bounded names and values only
      const ev = await p.evaluate(() => __pgEv), has = (n, id) => ev.some(e => e[0] === n && e[1].step_id === id);
      const names = new Set(['progression_started', 'progression_completed', 'progression_failed', 'tutorial_completed']);
      const tidy = ev.every(e => names.has(e[0]) && JSON.stringify(e[1]).length < 160 && Object.values(e[1]).every(v => ['string', 'number', 'boolean'].includes(typeof v)));
      ok(has('progression_started', 'run') && has('progression_started', 'first_move') && has('progression_started', 'fight') && ev.every(e => e[1].step_id !== 'fight' || e[0] !== 'progression_completed' || (typeof e[1].turns === 'number' && typeof e[1].minute === 'number' && e[1].avg_path > 0 && typeof e[1].short_turns === 'number')) && (has('progression_completed', 'fight') || has('progression_failed', 'fight')) && ev.some(e => e[1].step_id === 'run' && e[0] !== 'progression_started') && tidy && await p.evaluate(() => !!(bridge.isInitialized && bridge.analytics && bridge.analytics.send)),
        `a played run sends its funnel to Playgama (${ev.length} events: ${[...new Set(ev.map(e => e[0] + ':' + e[1].step_id))].join(', ')})`); }
    const end = await p.evaluate(() => ({ screen: S.screen, card: !!document.getElementById('save-run-card-btn'), links: [...document.querySelectorAll('a[href^="http"]')].length }));
    ok(/gameover|victory/.test(end.screen) && !end.card && !end.links, `end screen has no share/save-picture button or outside links ${JSON.stringify(end)}`);
    // Dec 27: between-run ads; Dec 29: Bridge paces them (Playgama's required step 7: no time limits of our own). Menu on an
    // end screen asks for one, quiet while it plays, and lands on the title after it; a failed ad still goes on; Main Menu
    // mid-run shows none. The test serves Bridge's config with no gap so every request reaches the stand-in.
    const clean = () => p.evaluate(() => document.querySelectorAll('.modal-overlay, .rank-cert, .end-moment, #room-callout, #room-callout-scrim').forEach(n => n.remove()));
    const toMenu = async () => { for (let k = 0; k < 8 && !(await p.$('#end-menu-btn')); k++) { await p.waitForTimeout(700); await clean(); await p.evaluate(() => { const c = document.querySelector('#carryover-list .swap-item'); if (c) c.click(); }); } await clean(); };
    const endRun = async () => { await p.evaluate(() => { newGame('gnome', 'guard'); S.guide = null; S.encounter = drawEncounter('enemy'); S.backPocket = []; S.health = 0; onPlayerDefeated(); }); await toMenu(); };
    const menu = async () => { await p.click('#end-menu-btn', { force: true }); const mid = await p.evaluate(() => S && S.screen); await p.waitForTimeout(900);
      return { mid, after: await p.evaluate(() => S ? S.screen : 'title'), ads: await p.evaluate(() => __yt.ads.length) }; };
    await toMenu(); const a1 = await menu(), ad1 = await p.evaluate(() => __yt.ads[0]);
    ok(a1.ads === 1 && /gameover|victory/.test(a1.mid) && ad1 && ad1.quiet === true && a1.after === 'title' && await p.evaluate(() => !PLATFORM_QUIET),
      `Menu after a run shows one ad, quiet while it plays, then the title with sound back ${JSON.stringify([a1, ad1])}`);
    await endRun(); const a2 = await menu();
    ok(a2.ads === 2 && a2.after === 'title', `the next run's end asks again (no gap of our own) ${JSON.stringify(a2)}`);
    await p.evaluate(() => { __yt.adFail = true; }); await endRun(); const a3 = await menu();
    ok(a3.ads === 3 && a3.after === 'title', `an ad that fails still goes on to the title ${JSON.stringify(a3)}`);
    await p.evaluate(() => { __yt.adFail = false; newGame('dwarf', 'guard'); }); await p.waitForTimeout(300);
    const mm = await p.evaluate(async () => { openSettingsModal(); await new Promise(r => setTimeoutRaw(r, 300)); document.getElementById('settings-menu-btn').click(); await new Promise(r => setTimeoutRaw(r, 900)); return { ads: __yt.ads.length, s: S }; });
    ok(mm.ads === 3 && mm.s === null, `Main Menu in the middle of a run shows no ad ${JSON.stringify(mm)}`);
    // Daily leaderboard: a scored Daily posts one number to YouTube; a practice try posts nothing
    const dl = await p.evaluate(async () => { localStorage.removeItem('dungeonScrambleSave_v1'); playAgain('daily'); await new Promise(r => setTimeoutRaw(r, 900));
      const scored = !!(S && S.daily && !S.daily.practice); S.guide = null; S.encounter = drawEncounter('enemy'); S.backPocket = []; S.health = 0; onPlayerDefeated(); await new Promise(r => setTimeoutRaw(r, 600));
      const one = __yt.scores.slice(), exp = dailyPoints(META.daily[dailyToday().key]);
      backToTitleNow(); playAgain('daily'); await new Promise(r => setTimeoutRaw(r, 900)); const practice = !!(S && S.daily && S.daily.practice);
      S.guide = null; S.encounter = drawEncounter('enemy'); S.backPocket = []; S.health = 0; onPlayerDefeated(); await new Promise(r => setTimeoutRaw(r, 600));
      return { scored, one, exp, practice, after: __yt.scores.length }; });
    ok(dl.scored && dl.one.length === 1 && dl.one[0] === dl.exp && dl.practice && dl.after === 1, `a scored Daily posts its points to YouTube's leaderboard once, practice posts none ${JSON.stringify(dl)}`);
    ok(!bad.length, `no errors or outside requests ${JSON.stringify(bad.slice(0, 3))}`);
    const ctx2 = await browser.newContext({ viewport: { width: 395, height: 769 } });
    await ctx2.addInitScript(FAKE_YT, blob); const p2 = await ctx2.newPage(), bad2 = []; p2.on('pageerror', e => bad2.push(e.message));
    await p2.goto(URL0); await p2.waitForFunction(() => window.__yt && __yt.ready > 0, null, { timeout: 20000 });
    const cont = await p2.$('#title-continue-btn'); if (cont) { await cont.click(); await p2.waitForTimeout(1500); }
    const sc = await p2.evaluate(() => S.screen);
    ok(cont && sc === 'game' && !bad2.length, `a fresh device continues the run from the YouTube save ${JSON.stringify([!!cont, sc, bad2.slice(0, 2)])}`);
  } finally { await browser.close(); srv.close(); }
})().catch(e => { ok(false, 'playables check threw: ' + (e && e.stack || e)); });
