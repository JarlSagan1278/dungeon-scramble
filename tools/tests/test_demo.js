// Free demo ending (Dec 1: a demo clear never counted as a finished run, found in the play data). In the demo build
// (node build.js --demo), clearing Floor 2 ends on the demo screen, counts as a finished run (run count, lifetime
// totals), opens the Daily button on the title, fits the phone card, and Play Again starts a fresh run.
// usage: node tools/tests/test_demo.js   (needs dist/demo from `node build.js --demo`; prints ok/FAIL lines)
const path = require('path'), fs = require('fs');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const FILE = path.resolve(__dirname, '../../dist/demo/dungeon_scramble_demo.html');
const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
(async () => {
  if (!fs.existsSync(FILE)) { ok(true, 'no demo build (dist/demo) to check; run `node build.js --demo`'); return; }
  const browser = await chromium.launch(); const errors = [];
  const page = await browser.newPage({ viewport: { width: 395, height: 769 } }); page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
  await page.goto('file://' + FILE); await page.waitForTimeout(800);
  const r = await page.evaluate(async () => {
    const before = { runs: META.lifetime.runsPlayed || 0, enc: META.lifetime.totalEncountersDefeated || 0 };
    newGame('dwarf', 'armsmaster'); S.stats.encountersDefeated = 9;
    for (let f = 0; f < 2 && S.screen !== 'demoEnd'; f++) {
      for (let g = 0; g < 8 && S.screen !== 'game'; g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
      S.routeStep = S.route.length; advanceRoute(); render();
    }
    await new Promise(res => setTimeout(res, 300));
    const out = { demo: BUILD.demo, screen: S.screen, before, after: { runs: META.lifetime.runsPlayed, enc: META.lifetime.totalEncountersDefeated },
      fits: document.documentElement.scrollHeight <= innerHeight + 1, history: (META.runHistory || []).length || null };
    preGameScreen = 'title'; S = null; render();
    out.daily = !!document.getElementById('title-daily-btn') || !!document.querySelector('.title-daily-btn');
    return out;
  });
  ok(r.demo && r.screen === 'demoEnd', `clearing Floor 2 ends the demo (${r.screen})`);
  ok(r.after.runs === r.before.runs + 1, `a demo clear counts as a finished run (runs ${r.before.runs} -> ${r.after.runs})`);
  ok(r.after.enc === r.before.enc + 9, `and adds to the lifetime totals (foes ${r.before.enc} -> ${r.after.enc})`);
  ok(r.fits, 'the demo end screen fits the phone card');
  ok(r.daily, 'the title shows the Daily Dungeon after a first demo clear');
  console.log(errors.length ? 'FAIL page errors: ' + errors.join(' | ') : 'ok   no page errors');
  await browser.close();
})();
