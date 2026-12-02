// Short phone screens (Dec 2): below 720 px of height the card is zoomed to fit (applyShortFit, render.js). On the fight
// at 375x553 (iPhone SE + Safari bars), 436x653 and 360x640 the whole tray and Go are on screen and nothing scrolls; at
// 395x769 nothing is zoomed. usage: node build.js && node tools/tests/test_shortfit.js
process.env.DS_STYLEDUMP = '1'; // borrow the screen setups without running the picture check
const { INIT, HELP, URL_ } = require('./test_screens.js'); delete process.env.DS_STYLEDUMP;
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
(async () => {
  const b = await chromium.launch(); const errors = [];
  for (const [w, h] of [[375, 553], [436, 653], [360, 640], [395, 769]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(INIT); await p.goto(URL_); await p.waitForTimeout(300); await p.evaluate(HELP);
    await p.evaluate(() => { __fight(); render(); }); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect();
      return { sh: document.documentElement.scrollHeight, tray: Math.round(r('tray').bottom), go: Math.round(r('resolve-btn').bottom), z: document.querySelector('.wrap').style.zoom || '1' }; });
    ok(m.tray <= h && m.go <= h && m.sh <= h + 1 && (h >= 720 ? m.z === '1' : +m.z < 1), `${w}x${h}: tray and Go on screen, no scroll (tray ends ${m.tray}, page ${m.sh}, zoom ${m.z})`);
    await p.close();
  }
  console.log(errors.length ? 'FAIL page errors: ' + errors.join(' | ') : 'ok   no page errors');
  await b.close();
})();
