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
      fits: document.documentElement.scrollHeight <= innerHeight + 1, buyNow: !!document.querySelector('.demo-buy-btn'), goal: (document.querySelector('.win-goal') || {}).textContent || '', playLive: PLAY_LIVE, history: (META.runHistory || []).length || null };
    preGameScreen = 'title'; S = null; render();
    out.daily = !!document.getElementById('title-daily-btn') || !!document.querySelector('.title-daily-btn');
    return out;
  });
  ok(/Next goal\d+ more renown for the \w+ rank/.test(r.goal), `a demo clear names the next goal (${r.goal})`);
  ok(r.demo && r.screen === 'demoEnd', `clearing Floor 2 ends the demo (${r.screen})`);
  ok(r.after.runs === r.before.runs + 1, `a demo clear counts as a finished run (runs ${r.before.runs} -> ${r.after.runs})`);
  ok(r.after.enc === r.before.enc + 9, `and adds to the lifetime totals (foes ${r.before.enc} -> ${r.after.enc})`);
  ok(r.fits, 'the demo end screen fits the phone card');
  ok(r.daily, 'the title shows the Daily Dungeon after a first demo clear');
  ok(r.buyNow === r.playLive, `the Google Play button shows only once PLAY_LIVE is on (${r.buyNow}, PLAY_LIVE ${r.playLive})`);
  // Dec 10: with the Play link previewed, the demo end screen still fits both phones and the link goes to the store page
  for (const [w, h] of [[395, 769], [360, 722]]) {
    const p2 = await browser.newPage({ viewport: { width: w, height: h } }); p2.on('pageerror', e => errors.push(e.message));
    await p2.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); localStorage.setItem('dungeonScramblePlayLive', '1'); } catch (e) {} });
    await p2.goto('file://' + FILE); await p2.waitForTimeout(600);
    const q = await p2.evaluate(async () => { newGame('dwarf', 'armsmaster'); S.floorIdx = 1; S.screen = 'demoEnd'; render(); await new Promise(res => setTimeout(res, 300));
      for (let i = 0; i < 20 && document.documentElement.scrollHeight > innerHeight + 1; i++) await new Promise(res => setTimeout(res, 100)); // the card slides up 8 px as it appears (Dec 23: a busy machine measured it mid-slide)
      const a = document.querySelector('.demo-buy-btn'), bx = a && a.getBoundingClientRect();
      return { href: a && a.href, target: a && a.target, inView: !!bx && bx.top >= 0 && bx.bottom <= innerHeight, fits: document.documentElement.scrollHeight <= innerHeight + 1 }; });
    await p2.close();
    ok(q.href === 'https://play.google.com/store/apps/details?id=com.dungeonscramble.game' && q.target === '_blank' && q.inView && q.fits, `${w}x${h}: the Google Play button is in view, opens the store page in a new tab, and the card still fits (${JSON.stringify(q)})`);
  }
  console.log(errors.length ? 'FAIL page errors: ' + errors.join(' | ') : 'ok   no page errors');
  await browser.close();
})();
