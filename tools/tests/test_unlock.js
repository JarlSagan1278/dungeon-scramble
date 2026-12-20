// Store app unlock (Oct 26): in the app build (node build.js --app) clearing Floor 1 without the unlock waits on the
// unlock screen (saved), a purchase carries the same run into Floor 2, and the tester build is never gated.
// Dec 20: the gate moved to after Floor 2 (Floors 1-2 free, like the demo); an old save at the Floor 1 gate plays on.
// usage: node tools/tests/test_unlock.js   (needs dist/app from `node build.js --app`; prints ok/FAIL lines)
const path = require('path'), fs = require('fs');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
(async () => {
  const browser = await chromium.launch(); const errors = [];
  const run = async (file) => {
    const page = await browser.newPage({ viewport: { width: 395, height: 769 } }); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
    await page.goto('file://' + path.resolve(__dirname, '../../dist', file));
    const out = await page.evaluate(async () => {
      newGame('dwarf', 'guard');
      for (let g = 0; g < 8 && S.screen !== 'game'; g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
      S.routeStep = S.route.length; advanceRoute(); render();
      const r = { app: BUILD.app, gate1: S.screen, floor1: S.floorIdx }; // Dec 20: Floor 1 is no longer the gate
      for (let g = 0; g < 8 && S.screen !== 'game'; g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
      S.routeStep = S.route.length; advanceRoute(); render();
      r.gate = S.screen; r.floor = S.floorIdx;
      if (S.screen === 'unlock') {
        r.fits = document.documentElement.scrollHeight <= innerHeight;
        r.saved = (() => { saveGame(); const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.screen; })();
        document.getElementById('unlock-buy-btn').click(); await new Promise(res => setTimeout(res, 900));
        r.after = S.screen; r.afterFloor = S.floorIdx; r.unlocked = hasFullGame();
      }
      return r;
    });
    await page.close(); return out;
  };
  const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
  const t = await run('dungeon_scramble.html');
  ok(!t.app && t.gate !== 'unlock' && t.floor === 2, `tester build is never gated (${JSON.stringify(t)})`);
  if (fs.existsSync(path.resolve(__dirname, '../../dist/app/dungeon_scramble.html'))) {
    const a = await run('app/dungeon_scramble.html');
    ok(a.app && a.gate1 !== 'unlock' && a.floor1 === 1, `app build plays on into Floor 2 for free (${a.gate1}, floor ${a.floor1 + 1})`);
    ok(a.app && a.gate === 'unlock' && a.floor === 1, `app build waits on the unlock screen after Floor 2 (${a.gate})`);
    ok(a.fits && a.saved === 'unlock', `unlock screen fits the card and the run is saved there (${a.fits}, ${a.saved})`);
    ok(a.after !== 'unlock' && a.afterFloor === 2 && a.unlocked, `buying carries the same run into Floor 3 (${a.after}, floor ${a.afterFloor + 1})`);
    // Dec 20: a run saved at the old Floor 1 gate carries on into Floor 2 when it is opened again
    const op = await browser.newPage({ viewport: { width: 395, height: 769 } }); op.on('pageerror', e => errors.push(e.message));
    await op.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
    await op.goto('file://' + path.resolve(__dirname, '../../dist/app/dungeon_scramble.html')); await op.waitForTimeout(400);
    const old = await op.evaluate(() => { newGame('dwarf', 'guard'); S.routeStep = S.route.length; S.floorIdx = 0; S.screen = 'unlock'; render();
      return { screen: S.screen, floor: S.floorIdx, unlocked: hasFullGame() }; });
    await op.close();
    ok(old.screen !== 'unlock' && old.floor === 1 && !old.unlocked, `a run saved at the old Floor 1 gate plays on into Floor 2 (${JSON.stringify(old)})`);
    // Dec 9: Settings > Full Dungeon unlocks without finishing Floor 2 (no store in a browser: free test unlock)
    const page = await browser.newPage({ viewport: { width: 395, height: 769 } }); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
    await page.goto('file://' + path.resolve(__dirname, '../../dist/app/dungeon_scramble.html')); await page.waitForTimeout(500);
    const sp = await page.evaluate(async () => {
      const r = { before: hasFullGame() }; openSettingsModal(); const b = document.getElementById('settings-unlock-btn'); r.btn = !!b; if (!b) return r;
      b.click(); await new Promise(res => setTimeout(res, 500));
      const panel = document.querySelector('.unlock-panel'); r.panel = !!panel;
      const box = panel && panel.closest('.modal').getBoundingClientRect(); r.inView = !!box && box.top >= 0 && box.bottom <= innerHeight;
      document.getElementById('up-buy').click(); await new Promise(res => setTimeout(res, 900));
      r.after = hasFullGame(); r.msg = (document.getElementById('up-msg') || {}).textContent; r.buyGone = !document.getElementById('up-buy');
      return r; });
    await page.close();
    ok(sp.btn && sp.panel && sp.inView && !sp.before && sp.after && sp.buyGone, `Settings > Full Dungeon unlocks without finishing Floor 2 (${JSON.stringify(sp)})`);
    // Dec 10: in the phone app (Play billing present) a store that can't find the product never unlocks for free
    const np = await browser.newPage({ viewport: { width: 395, height: 769 } }); np.on('pageerror', e => errors.push(e.message));
    await np.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} window.__checks = 0;
      window.DSStoreCheck = () => { window.__checks++; return Promise.resolve(false); }; window.DSStoreInfo = { state: 'error', err: 'Product not found' }; });
    await np.goto('file://' + path.resolve(__dirname, '../../dist/app/dungeon_scramble.html')); await np.waitForTimeout(500);
    const nf = await np.evaluate(async () => {
      const r = {}; openSettingsModal(); document.getElementById('settings-unlock-btn').click(); await new Promise(res => setTimeout(res, 400));
     
      document.getElementById('up-buy').click(); await new Promise(res => setTimeout(res, 900));
      r.unlocked = hasFullGame(); r.checks = window.__checks; r.msg = (document.getElementById('up-msg') || {}).textContent;
      r.free = /free test/i.test(document.querySelector('.unlock-panel').textContent); return r; });
    await np.close();
    ok(!nf.unlocked && nf.checks >= 1 && /answering/.test(nf.msg) && !nf.free, `phone app with no product found never unlocks for free (${JSON.stringify(nf)})`);
    // Dec 11: the iPhone app (same web files) names Apple's store, never Google's
    const ip = await browser.newPage({ viewport: { width: 395, height: 769 } }); ip.on('pageerror', e => errors.push(e.message));
    await ip.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
      window.Capacitor = { getPlatform: () => 'ios', isNativePlatform: () => false };
      window.DSStoreCheck = () => Promise.resolve(false); window.DSStoreInfo = { state: 'error', err: 'Product not found' }; });
    await ip.goto('file://' + path.resolve(__dirname, '../../dist/app/dungeon_scramble.html')); await ip.waitForTimeout(500);
    const io = await ip.evaluate(async () => {
      openSettingsModal(); document.getElementById('settings-unlock-btn').click(); await new Promise(res => setTimeout(res, 400));
      document.getElementById('up-buy').click(); await new Promise(res => setTimeout(res, 900));
      return { msg: (document.getElementById('up-msg') || {}).textContent, panel: document.querySelector('.unlock-panel').textContent }; });
    await ip.close();
    ok(/App Store/.test(io.msg) && !/Google/.test(io.msg + io.panel), `iPhone app names the App Store, not Google (${io.msg})`);
    // Dec 10: Google's rating sheet is asked once per moment (first camp after a Floor 2+ boss, first victory), only in the phone app
    const rp = await browser.newPage(); rp.on('pageerror', e => errors.push(e.message));
    await rp.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} window.__asks = 0; window.DSReview = () => { window.__asks++; return Promise.resolve(); }; });
    await rp.goto('file://' + path.resolve(__dirname, '../../dist/app/dungeon_scramble.html')); await rp.waitForTimeout(400);
    const ra = await rp.evaluate(async () => { const a = maybeAskRating('floorBoss'), b = maybeAskRating('floorBoss'), c = maybeAskRating('victory');
      await new Promise(res => setTimeout(res, 1800)); return { a, b, c, asks: window.__asks }; });
    await rp.close();
    ok(ra.a && !ra.b && ra.c && ra.asks === 2, `rating sheet asked once per moment (${JSON.stringify(ra)})`);
    const tb = await browser.newPage(); await tb.goto('file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html')); await tb.waitForTimeout(400);
    const noBtn = await tb.evaluate(() => { openSettingsModal(); return !document.getElementById('settings-unlock-btn'); }); await tb.close();
    ok(noBtn, 'no Full Dungeon button outside the store app');
  } else ok(true, 'no app build (dist/app) to check; run `node build.js --app`');
  console.log(errors.length ? 'PAGE ERRORS: ' + errors.join(' | ') : 'ok   no page errors');
  await browser.close();
})();
