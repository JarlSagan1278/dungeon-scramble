// The path line must sit on the dice (Dec 27): the trail keeps each die's centre (TRAIL_PTS) instead of measuring the
// tray on every tap and playback beat. This check draws paths and then, after taps, a full turn, a window resize,
// a short phone and the wide PC layout, compares each drawn line's ends with a fresh measure of the dice.
// usage: node tools/tests/test_trail.js
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const CASES = [
  { name: 'phone 395', vp: { width: 395, height: 769 } },
  { name: 'short phone', vp: { width: 360, height: 640 } },
  { name: 'PC', vp: { width: 1400, height: 860 }, pc: true },
];
(async () => {
  const browser = await chromium.launch();
  let fails = 0;
  for (const c of CASES) {
    const page = await browser.newPage({ viewport: c.vp });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(pc => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); if (pc) localStorage.setItem('dungeonScramblePC', '1'); } catch (e) {} }, !!c.pc);
    await page.goto('file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html'));
    const out = await page.evaluate(async () => {
      const res = []; const wait = ms => new Promise(r => setTimeoutRaw(r, ms));
      META.lifetime.victories = 1; META.coachSeen = { armsmaster: 1, guard: 1, dungeoneer: 1, arcanist: 1 };
      // the drawn line ends vs a fresh measure of the path's dice (2 px slack for rounding)
      const off = () => {
        const svg = document.getElementById('path-trail-svg'), tray = document.getElementById('tray');
        if (!S.path || S.path.length < 2) return null;
        if (!svg) return 'no line drawn';
        const segs = [...svg.querySelectorAll('.path-trail-line')];
        if (segs.length !== S.path.length - 1) return `${segs.length} links for ${S.path.length} dice`;
        let worst = 0;
        segs.forEach((el, i) => {
          const a = pathTrailCenterOf(tray, S.path[i]), b = pathTrailCenterOf(tray, S.path[i + 1]);
          let x1, y1, x2, y2;
          if (el.tagName === 'line') { x1 = +el.getAttribute('x1'); y1 = +el.getAttribute('y1'); x2 = +el.getAttribute('x2'); y2 = +el.getAttribute('y2'); }
          else { const m = el.getAttribute('d').match(/M ([-\d.]+),([-\d.]+) Q [-\d.]+,[-\d.]+ ([-\d.]+),([-\d.]+)/); [x1, y1, x2, y2] = m.slice(1).map(Number); }
          worst = Math.max(worst, Math.hypot(x1 - a.x, y1 - a.y), Math.hypot(x2 - b.x, y2 - b.y));
        });
        return worst > 2 ? `line is ${worst.toFixed(1)} px off the dice` : null;
      };
      const tapPath = async n => {
        S.path = []; renderPathOnly();
        for (let k = 0; k < n; k++) { const i = [...Array(16).keys()].find(j => canSelect(j) && !S.path.includes(j)); if (i == null) break;
          const d = document.querySelector(`#tray .die[data-idx="${i}"]`); d.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); d.click(); await wait(30); }
      };
      for (const [o, k] of [['dwarf', 'armsmaster'], ['pixie', 'arcanist']]) {
        newGame(o, k); S.guide = null;
        for (let g = 0; g < 10 && !(S.screen === 'game' && S.encounter && S.encounter.type !== 'Shrine'); g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
        S.transitioning = false; S.needRoll = false; S.newRoomFx = false; S.encounter.curHealth = S.encounter.health = 999; render();
        document.querySelectorAll('.modal-overlay,#symbol-intro,#room-callout,#room-callout-scrim,#floor-card').forEach(n => n.remove());
        await wait(300);
        await tapPath(4); res.push([`${o} taps`, off()]);
        render(); await wait(50); res.push([`${o} redraw`, off()]);
        // a whole turn: playback beats redraw with the path unchanged, then the path clears and the dice roll again
        const p0 = S.path.slice(); endTurnButton(); for (let g = 0; g < 100 && S.transitioning; g++) { await wait(60); if (S.path && S.path.length > 1) { const r = off(); if (r) { res.push([`${o} playback`, r]); break; } } }
        if (S.needRoll) { try { scrambleRoll(0, 1); } catch (e) {} await wait(1500); }
        document.querySelectorAll('.modal-overlay,#room-callout,#room-callout-scrim').forEach(n => n.remove());
        // the new turn's dice roll in; a path tapped while they land must end up on them once they have
        await tapPath(3); await wait(1600); res.push([`${o} next turn`, off()]);
        // the Skill/Pocket bar appearing or the window changing moves the dice
        window.__resize = true;
      }
      return res;
    });
    // a window resize with a path on the tray
    await page.setViewportSize({ width: c.vp.width - 25, height: c.vp.height - 30 }); await page.waitForTimeout(400);
    const after = await page.evaluate(async () => { const wait = ms => new Promise(r => setTimeoutRaw(r, ms)); render(); await wait(80);
      const tray = document.getElementById('tray'); const svg = document.getElementById('path-trail-svg'); if (!S.path || S.path.length < 2) return null;
      const el = svg && svg.querySelector('.path-trail-line'); if (!el) return 'no line drawn';
      const a = pathTrailCenterOf(tray, S.path[0]); const x1 = el.tagName === 'line' ? +el.getAttribute('x1') : +el.getAttribute('d').split(/[ ,]/)[1];
      const y1 = el.tagName === 'line' ? +el.getAttribute('y1') : +el.getAttribute('d').split(/[ ,]/)[2];
      const d = Math.hypot(x1 - a.x, y1 - a.y); return d > 2 ? `line is ${d.toFixed(1)} px off the dice` : null; });
    out.push(['after resize', after]);
    const bad = out.filter(([, r]) => r);
    if (errors.length) bad.push(['page error', errors[0]]);
    if (bad.length) { fails++; console.log(`FAIL ${c.name}: ` + bad.map(([n, r]) => `${n}: ${r}`).join('; ')); }
    else console.log(`ok ${c.name}: ${out.length} moments, the line stays on the dice`);
    await page.close();
  }
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
