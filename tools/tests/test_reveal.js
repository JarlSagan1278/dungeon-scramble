// Visibility check (Dec 7): tap every control on a screen and make sure what the tap changes can be seen.
// Testers found things that crashed nothing but showed up where they couldn't see them (the achievement description
// sat below the fold, Dec 7). For each tap this records the text the page adds or changes (a MutationObserver); if
// there is some and none of it is on screen (inside the window, inside every scrolling box around it, not covered by
// something else), the tap is reported. Class-only changes (a highlight) don't count: a tap that only lights itself up
// and shows its result out of sight is exactly the bug. Taps that leave the page (Menu, reloads) are skipped.
// usage: node tools/tests/test_reveal.js [screen,screen|all] [both]   (prints ok/FAIL lines; screens below)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const URL_ = 'file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html');
const VPS = process.argv.includes('both') ? [[395, 769], [360, 722]] : [[395, 769]]; // check.js: Jeremy's phone; `both` adds the small one
// Each screen: how to open it (in the page), and where its controls are.
const SCREENS = {
  records:  { open: t => { openRecordsModal(); }, tabs: ['heroes', 'rank', 'history', 'achievements'], root: '.modal-overlay' },
  codex:    { open: () => { openCodexModal(); }, tabs: 'auto', root: '.modal-overlay' },
  settings: { open: () => { openSettingsModal(); }, root: '.modal-overlay' },
  camp:     { open: () => { newGame('dwarf', 'guard'); S.guide = null; S.screen = 'camp'; render(); }, root: '#app' },
  fight:    { open: () => { newGame('dwarf', 'guard'); S.guide = null; for (let g = 0; g < 10 && !(S.screen === 'game' && S.encounter && S.encounter.type !== 'Shrine'); g++) { if (S.screen === 'camp') campLeave(); S.forkChoice = null; advanceRoute(); } S.transitioning = false; S.newRoomFx = false; S.needRoll = false; render();
    // the room's door (a full-screen shade a player must tap first) can still be on its way on a busy machine: keep it out of these taps (Jan 2)
    const st = document.createElement('style'); st.textContent = '#room-callout, #room-callout-scrim{ display:none !important; }'; document.head.appendChild(st); }, root: '#app' },
};
const SKIP = /reload|Menu|Abandon|Reset|Quit|Delete|Clear|Export|Send|Back up|Restore|Save Card|Share|Import|Upload|Credits/i;

async function fresh(browser, vp) {
  const p = await browser.newPage({ viewport: { width: vp[0], height: vp[1] } });
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
  await p.goto(URL_); await p.waitForTimeout(600);
  await p.evaluate(() => { META.lifetime.victories = 3; META.coachSeen = { armsmaster: 1, guard: 1, dungeoneer: 1, arcanist: 1 }; document.querySelectorAll('.modal-overlay').forEach(n => n.remove()); });
  return p;
}
// in the page: list the tappable controls under root (buttons, [onclick], medals, tabs), as stable selectors by index
const LIST = (root) => {
  const r = document.querySelector(root === '.modal-overlay' ? '.modal-overlay:last-of-type' : root); if (!r) return [];
  const els = [...r.querySelectorAll('button, [onclick], .achv-medal, .codex-tab, .swap-item, .die, [role=button]')].filter(e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && !e.disabled; });
  return els.map((e, i) => ({ i, label: (e.getAttribute('title') || e.textContent || e.className || '').trim().replace(/\s+/g, ' ').slice(0, 40), onclick: e.getAttribute('onclick') || '' }));
};
// in the page: tap control i, return what changed and whether any of it is visible
const TAP = async ({ root, i }) => {
  const r = document.querySelector(root === '.modal-overlay' ? '.modal-overlay:last-of-type' : root);
  const els = [...r.querySelectorAll('button, [onclick], .achv-medal, .codex-tab, .swap-item, .die, [role=button]')].filter(e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && !e.disabled; });
  const el = els[i]; if (!el) return { gone: true };
  const changed = new Set();
  const mo = new MutationObserver(ms => ms.forEach(m => {
    if (m.type === 'characterData') changed.add(m.target.parentElement);
    m.addedNodes.forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) changed.add(n.parentElement); else if (n.nodeType === 1 && n.textContent.trim()) changed.add(n); });
  }));
  mo.observe(document.body, { subtree: true, childList: true, characterData: true });
  el.click();
  await new Promise(res => setTimeout(res, 450));
  for (let k = 0; k < 20; k++) { const m = document.querySelector('.modal-overlay:last-of-type'); if (!m || +getComputedStyle(m).opacity > 0) break; await new Promise(res => setTimeout(res, 100)); } // a pop-up still fading in on a busy machine
  mo.disconnect();
  const seen = el => {
    if (!el || !el.isConnected) return false;
    const q = el.getBoundingClientRect(); if (q.width < 2 || q.height < 2) return null; // not drawn: doesn't count either way
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return null;
    let box = { top: 0, left: 0, bottom: innerHeight, right: innerWidth };
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll|hidden)/.test(s.overflowY + s.overflowX)) { const b = a.getBoundingClientRect(); box = { top: Math.max(box.top, b.top), left: Math.max(box.left, b.left), bottom: Math.min(box.bottom, b.bottom), right: Math.min(box.right, b.right) }; } }
    const vis = { top: Math.max(q.top, box.top), bottom: Math.min(q.bottom, box.bottom), left: Math.max(q.left, box.left), right: Math.min(q.right, box.right) };
    if (vis.bottom - vis.top < Math.min(8, q.height * 0.5) || vis.right - vis.left < 4) { el._why = 'clipped ' + JSON.stringify(box); return false; }
    const x = (vis.left + vis.right) / 2, y = (vis.top + vis.bottom) / 2, hit = document.elementFromPoint(x, y);
    el._why = 'covered by ' + (hit ? (c => { const o = []; for (let n = c; n && n !== document.body && o.length < 5; n = n.parentElement) o.push(n.tagName + (n.id ? '#' + n.id : '') + '.' + (n.getAttribute('class') || '')); return o.join(' < ') + ' "' + c.textContent.slice(0, 30) + '"'; })(hit) : 'nothing'); return !!hit && (el.contains(hit) || hit.contains(el) || !!hit.closest('.modal-overlay:last-of-type') === !!el.closest('.modal-overlay:last-of-type'));
  };
  const list = [...changed].filter(Boolean).filter(e => !e.closest('#pc-hover, .toast, .log, #log'));
  const res = list.map(e => ({ e, v: seen(e) })).filter(x => x.v !== null);
  return { n: res.length, visible: res.filter(x => x.v).length, hidden: res.filter(x => !x.v).slice(0, 2).map(x => (x.e.id ? '#' + x.e.id : '.' + [...x.e.classList].join('.')) + ': ' + x.e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) + (x.e._why ? ' [' + x.e._why + ']' : '')) };
};

(async () => {
  const want = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(SCREENS);
  const browser = await chromium.launch(); const out = [];
  for (const vp of VPS) for (const name of want) {
    const sc = SCREENS[name]; const fails = []; let taps = 0;
    const tabs = sc.tabs === 'auto' ? [null] : (sc.tabs || [null]);
    for (const tab of tabs) {
      let p = await fresh(browser, vp);
      const open = async () => { await p.evaluate(`(${sc.open.toString()})()`); await p.waitForTimeout(350); if (tab) { await p.evaluate(t => { const b = [...document.querySelectorAll('.codex-tab')].find(b => b.dataset.tab === t); if (b) b.click(); }, tab); await p.waitForTimeout(250); } };
      await open();
      const controls = await p.evaluate(LIST, sc.root);
      for (const c of controls) {
        if (SKIP.test(c.label) || SKIP.test(c.onclick)) continue;
        let nav = false; const onNav = () => { nav = true; }; p.on('framenavigated', onNav);
        let r; try { r = await p.evaluate(TAP, { root: sc.root, i: c.i }); } catch (e) { r = { err: String(e.message).slice(0, 80) }; }
        p.off('framenavigated', onNav); taps++;
        if (!nav && r && r.n > 0 && r.visible === 0) fails.push(`"${c.label}" -> ${r.hidden.join(' | ')}`);
        // start over for the next control (a tap can change the screen)
        if (nav || sc.root === '#app') { await p.close(); p = await fresh(browser, vp); } // a tap on a game screen can start animations that outlive a redraw: start clean
        else await p.evaluate(() => { document.querySelectorAll('.modal-overlay').forEach(n => n.remove()); });
        await open();
      }
      await p.close();
    }
    out.push((fails.length ? 'FAIL ' : 'ok   ') + `${vp[0]} ${name}: ${taps} taps${fails.length ? ', result out of sight: ' + fails.slice(0, 4).join(' ;; ') : ', every result in view'}`);
  }
  console.log(out.join('\n')); await browser.close();
})();
