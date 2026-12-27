// Back to the title without a reload (Dec 26, backToTitle in render.js): Menu on an end screen, Settings > Main Menu,
// Abandon Run, Play Again and the Daily button all stay on the same page. After each, the page must look like a fresh
// load (the same layers on <body>, the same body classes, the same title or setup screen), a saved run must still
// continue, and the next run must play to its end without errors. Several runs in a row, random classes.
// usage: node tools/tests/test_menu.js   (needs dist/dungeon_scramble.html; prints ok/FAIL lines)
const path = require('path'), fs = require('fs');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const FILE = 'file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html');
const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
const sim = fs.readFileSync(path.join(__dirname, '..', 'sim.js'), 'utf8'), i = sim.indexOf('const TICK_FN');
const TICK_FN = eval('(' + sim.slice(sim.indexOf('=>', i) - 3, sim.indexOf('\n};', i) + 2) + ')');
const PAGE = () => ({
  body: [...document.body.children].filter(n => n.id !== 'pc-hover').map(n => n.tagName + '#' + n.id + '.' + [...n.classList].sort().join('.')).join(' '),
  cls: [...document.body.classList].filter(c => c !== 'calm').sort().join(' '),
  ids: [...document.querySelectorAll('#app [id]')].map(n => n.id).join(' '), screen: S ? S.screen : preGameScreen, nav: performance.getEntriesByType('navigation').length,
  started: window.__started });
(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 395, height: 769 } }), p = await ctx.newPage(), bad = [];
  p.on('pageerror', e => bad.push(e.message));
  try {
    await p.goto(FILE); await p.waitForTimeout(1200); await p.evaluate(() => { window.__started = performance.timeOrigin; });
    const fresh = await p.evaluate(PAGE);
    await p.evaluate(() => { META.lifetime.victories = 3; saveMeta(); });
    const toEndMenu = async () => { // as a player would: answer the end screen's windows (keep a die), then Menu
      for (let k = 0; k < 6 && !(await p.$('#end-menu-btn')); k++) { await p.waitForTimeout(700);
        await p.evaluate(() => { document.querySelectorAll('.modal-overlay, .rank-cert, .end-moment, #room-callout, #room-callout-scrim').forEach(n => n.remove()); const c = document.querySelector('#carryover-list .swap-item'); if (c) c.click(); }); }
      await p.evaluate(() => document.querySelectorAll('.modal-overlay, .rank-cert, .end-moment, #room-callout, #room-callout-scrim').forEach(n => n.remove())); };
    const play = async (n) => { for (let k = 0; k < n; k++) { const t = await p.evaluate(TICK_FN); if (t.done) return t.result; } return 'mid'; };
    const CLS = [['dwarf', 'armsmaster'], ['gnome', 'guard'], ['pixie', 'arcanist'], ['halfling', 'dungeoneer']];
    let same = 0, ends = 0;
    for (let r = 0; r < 4; r++) {
      await p.evaluate(([o, k]) => newGame(o, k), CLS[r]); const res = await play(4000); if (res !== 'mid') ends++;
      await toEndMenu();
      await p.click('#end-menu-btn', { force: true });
      const now = await p.evaluate(PAGE);
      const q = await ctx.newPage(); await q.goto(FILE); await q.waitForTimeout(1200); const ref = await q.evaluate(PAGE); await q.close(); // a fresh load with the same progress
      if (now.body === ref.body && now.cls === ref.cls && now.ids === ref.ids && now.screen === 'title' && now.started === fresh.started) same++;
      else console.log('   differs after run ' + (r + 1) + ': ' + JSON.stringify({ ref, now }).slice(0, 900));
    }
    ok(ends === 4 && same === 4, `Menu after ${ends} finished runs: the same page, back on a title like a fresh load (${same}/4)`);
    // Settings > Main Menu mid-run: saved, title offers Continue, Continue picks it up
    await p.evaluate(() => { newGame('dwarf', 'guard'); S.guide = null; render(); }); await p.waitForTimeout(900);
    const mid = await p.evaluate(async () => { const before = S.screen === 'game' && S.floorIdx; openSettingsModal(); await new Promise(r => setTimeoutRaw(r, 300));
      document.getElementById('settings-menu-btn').click(); await new Promise(r => setTimeoutRaw(r, 900));
      const cont = document.getElementById('title-continue-btn'); const t = { s: S, cont: !!cont }; if (cont) cont.click(); await new Promise(r => setTimeoutRaw(r, 900));
      return { atTitle: t.s === null, cont: t.cont, back: !!S && S.origin.id === 'dwarf' && S.klass.id === 'guard' && !/gameover|victory/.test(S.screen), started: window.__started }; });
    ok(mid.atTitle && mid.cont && mid.back && mid.started, `Settings > Main Menu keeps the run: Continue resumes it ${JSON.stringify(mid)}`);
    // Abandon Run: no save left, title without Continue
    const ab = await p.evaluate(async () => { openSettingsModal(); await new Promise(r => setTimeoutRaw(r, 300)); document.getElementById('settings-restart-btn').click();
      await new Promise(r => setTimeoutRaw(r, 300)); document.getElementById('confirm-restart-go').click(); await new Promise(r => setTimeoutRaw(r, 900));
      return { s: S, save: hasSave(), cont: !!document.getElementById('title-continue-btn'), started: window.__started }; });
    ok(ab.s === null && !ab.save && !ab.cont && ab.started, `Abandon Run lands on the title with no saved run ${JSON.stringify(ab)}`);
    // Play Again with an origin opens setup with it chosen; Enter the Dungeon starts that origin
    const pa = await p.evaluate(async () => { playAgain('gnome'); await new Promise(r => setTimeoutRaw(r, 700)); const st = !!document.getElementById('start-btn');
      document.getElementById('start-btn').click(); await new Promise(r => setTimeoutRaw(r, 700)); return { st, origin: S && S.origin.id, started: window.__started }; });
    ok(pa.st && pa.origin === 'gnome' && pa.started, `Play Again opens setup with the origin chosen ${JSON.stringify(pa)}`);
    const last = await play(4000); await toEndMenu();
    const d = await p.evaluate(async () => { backToTitle(); await new Promise(r => setTimeoutRaw(r, 300)); playAgain('daily'); await new Promise(r => setTimeoutRaw(r, 900));
      return { daily: !!(S && S.daily), started: window.__started }; });
    ok(last !== 'mid' && d.daily && d.started, `the next run plays to its end, then the Daily button starts the Daily ${JSON.stringify([last, d])}`);
    ok(!bad.length, `no errors through ${4 + 3} runs on one page ${JSON.stringify(bad.slice(0, 3))}`);
  } finally { await browser.close(); }
})().catch(e => { ok(false, 'menu check threw: ' + (e && e.stack || e)); });
