// A path tap must change as little of the screen as it can (Dec 19, Kat saw the scene flash and the chains pop while
// placing a path). A headless browser paints in software, so paint counts can't show what an Android phone repaints;
// this check pins what a tap rebuilds instead:
//   - no full render() on a tap
//   - no element is removed outside the tray, the path strip and the chain layer
//   - the counter, enemy hp bar, quest sign and chain layer are the same elements before and after the tap
//   - adding a step keeps the chain's old segments (only the new one draws in)
//   - the chain layer has no filter or opacity of its own (those repaint the whole layer on every change)
// usage: node tools/tests/test_pathpaint.js
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const webkit of [false, true]) { // iPhone mode swaps changed dice for fresh copies (WEBKIT_REPAINT, Nov 27)
  const page = await browser.newPage({ viewport: { width: 395, height: 769 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(wk => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); if (wk) localStorage.setItem('dungeonScrambleWebkitTest', '1'); } catch (e) {} }, webkit);
  await page.goto('file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html'));
  const out = await page.evaluate(async () => {
    const res = [];
    const wait = ms => new Promise(r => setTimeout(r, ms));
    META.lifetime.victories = 1;
    let renders = 0; const realRender = window.render;
    for (const [o, k] of [['halfling','guard'], ['pixie','arcanist'], ['dwarf','armsmaster'], ['gnome','dungeoneer']]) {
      newGame(o, k);
      for (let g = 0; g < 10 && !(S.screen === 'game' && S.encounter && S.encounter.type !== 'Shrine'); g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
      S.transitioning = false; try { skipTransition(); } catch (e) {} S.newRoomFx = false; render();
      document.querySelectorAll('.modal-overlay,#symbol-intro,#room-callout,#room-callout-scrim').forEach(n => n.remove());
      await wait(50);
      window.render = function () { renders++; return realRender.apply(this, arguments); };
      const allowed = n => !!(n.closest && (n.closest('#tray') || n.closest('#path-strip') || n.closest('#path-trail-svg')));
      const removed = [];
      const mo = new MutationObserver(ms => ms.forEach(m => m.removedNodes.forEach(n => {
        if (n.nodeType !== 1) return;
        // the reach overlay is drawn fresh on purpose (iPhone repaint fix, Nov 27); bits inside the counter and hp bar may change
        if (n.classList && n.classList.contains('reach-layer')) return;
        const t = m.target; if (!t.isConnected) return; // inside a node already taken off (iPhone mode swaps changed dice for fresh copies; that removal is logged with the tray as target)
        if (!(t.closest && (t.closest('#tray') || t.closest('#path-strip') || t.closest('#path-trail-svg') || t.closest('.path-counter-float') || t.closest('.fo-hpwrap') || t.id === 'tray' || t.id === 'path-strip' || t.id === 'path-trail-svg'))) removed.push((t.id || t.className || t.tagName) + ' > ' + (n.id || n.className.baseVal || n.className || n.tagName));
      })));
      mo.observe(document.getElementById('app'), { childList: true, subtree: true });
      const keep = () => ({
        counter: document.querySelector('.tray-float-wrap .path-counter-float'),
        hp: document.querySelector('#enc-panel .fo-enemy .fo-hpwrap'),
        sign: document.querySelector('#enc-panel .fo-quests-float'),
        svg: document.getElementById('path-trail-svg'),
        segs: [...document.querySelectorAll('#path-trail-svg .path-trail-line')],
      });
      let taps = 0, bad = []; renders = 0;
      for (let t = 0; t < 8; t++) {
        const legal = [...Array(16).keys()].filter(i => canSelect(i) && !S.path.includes(i) && !trayActFaceAt(i));
        if (!legal.length) break;
        const before = keep(); const len = S.path.length;
        toggleSelect(legal[Math.floor(Math.random() * legal.length)]);
        await wait(30); taps++;
        const after = keep();
        if (S.path.length !== len + 1) continue;
        ['hp', 'sign', 'svg'].forEach(key => { if (before[key] && after[key] && before[key] !== after[key]) bad.push(`tap ${t + 1}: ${key} was replaced`); });
        if (before.counter && after.counter && before.counter !== after.counter) bad.push(`tap ${t + 1}: counter was replaced`);
        const lost = before.segs.filter(s => !s.isConnected);
        if (lost.length) bad.push(`tap ${t + 1}: ${lost.length} old chain segment(s) removed`);
      }
      mo.disconnect(); window.render = realRender;
      const svg = document.getElementById('path-trail-svg'), cs = svg && getComputedStyle(svg);
      if (!svg) { if (S.path.length >= 2) bad.push('no chain layer after the taps'); }
      else if (cs.filter !== 'none' || cs.opacity !== '1') bad.push(`chain layer has filter=${cs.filter} opacity=${cs.opacity}`);
      if (renders) bad.push(`${renders} full render() call(s)`);
      if (removed.length) bad.push('removed outside the tray: ' + [...new Set(removed)].slice(0, 4).join(', '));
      res.push((bad.length ? 'FAIL ' : 'ok   ') + `${o}/${k}: ${taps} taps` + (bad.length ? ': ' + bad.slice(0, 6).join('; ') : ', nothing outside the tray rebuilt'));
      clearPathAll(); render();
    }
    return res;
  });
  console.log(out.map(l => l.replace(/^(ok   |FAIL )/, '$1' + (webkit ? 'iPhone mode ' : ''))).join('\n'));
  await page.close();
  }
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
})();
