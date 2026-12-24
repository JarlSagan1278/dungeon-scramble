// Fuzzes the in-place fight redraw (patchGameDOM; since Dec 14 it serves every redraw of a fight, not only playback):
// the same seeded run is played twice with the same random actions (path taps, undo, Go, class Skills, Swap / Reroll
// faces, every token, random relics, low HP so Back Pocket saves and deaths happen), once with every redraw a full
// rebuild (DS_NO_FASTPLAY) and once in place. After every redraw and every action the whole screen must match.
// usage: node tools/tests/test_fuzzredraw.js [seeds=4] [actions=150]   (prints ok/FAIL lines; Dec 16: 16 x 260 clean on 1.42.213)
// debugging a mismatch: FROM=n (first seed index), TAGS=a,b (list screens a..b), DUMP=i (both screens to tools/tests/screens/_out/fuzz_*.html),
// ANIMS=1 (each tag lists the foe picture's running animations and box)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const num = (v, d) => (v && /^\d+$/.test(v)) ? +v : d; // check.js passes its own arguments ('quick')
const SEEDS = num(process.argv[2], 4), ACTIONS = num(process.argv[3], 150); // check.js: 4 x 150 (~2 min); a deep hunt: 16 260
const COMBOS = [['dwarf','armsmaster'], ['gnome','guard'], ['pixie','arcanist'], ['halfling','dungeoneer'], ['halfling','ranger'], ['dwarf','medic'], ['gnome','engineer'], ['pixie','alchemist']];
async function play(browser, fast, seed, combo) {
  const page = await browser.newPage({ viewport: { width: 395, height: 769 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript((seed) => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
    let s = seed; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const T0 = performance.now(); performance.now = () => T0; Date.now = () => 1765900000000; }, seed);
  await page.goto('file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html'));
  const r = await page.evaluate(({ fast, combo, seed, ACTIONS, ANIMS }) => {
    window.DS_NO_FASTPLAY = !fast; window.__ANIMS = ANIMS;
    let s = seed; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    let a = seed * 7 + 3; const pick = n => { a = (a * 48271) % 2147483647; return a % n; }; // the fuzzer's own dice
    // enc-death(-boss): the killed foe's fall (onEncounterDefeated) stays on while the loot chest and equip window draw in
    // place over the same fight (the foe stays down behind them; a full rebuild stood it up again). Defeat always ends the fight.
    // the room floor and the figures' ground shadows are placed from measured layout (syncRoomFloor), which follows the
    // figures' idle sway and picture loading, not the markup: compared without their positions
    // and the newest path-trail segment (line and glow) may be mid draw-in (a one-shot stroke animation) when a redraw keeps the trail
    const norm = h => h.replace(/(<div (?:id="room-floor"|class="rf-shadow[^"]*")[^>]*?) style="[^"]*"/g, '$1').replace(/(class="path-trail-(?:line|glow)") style="[^"]*"/g, '$1').replace(/-?\d+(\.\d+)?ms/g, 'ms').replace(/class="([^"]*)"/g, (m, c) => 'class="' + c.trim().split(/\s+/).filter(x => !/^enc-death/.test(x)).sort().join(' ') + '"').replace(/\s+/g, ' ');
    const snaps = [], log = [];
    const anims = () => { const f = document.querySelector('#enc-panel .fo-enemy .fo-fig'); if (!f) return ''; const art = f.querySelector('img,svg,.fo-img') || f; const out = []; for (let n = art; n && n !== f.parentNode; n = n.parentNode) { (n.getAnimations ? n.getAnimations() : []).forEach(a => out.push((n.className && n.className.baseVal !== undefined ? n.className.baseVal : n.className || n.tagName) + ':' + (a.animationName || a.id || 'script'))); const t = getComputedStyle(n).transform; if (t && t !== 'none') out.push((n.className||n.tagName) + ' T=' + t); } const rr = art.getBoundingClientRect(), fr = f.getBoundingClientRect(); out.push('ART top=' + rr.top.toFixed(1) + ' h=' + rr.height.toFixed(1) + ' complete=' + art.complete + ' nh=' + art.naturalHeight + ' FIG top=' + fr.top.toFixed(1) + ' h=' + fr.height.toFixed(1) + ' style=' + (f.getAttribute('style') || '')); return out.join(','); };
    const snap = tag => snaps.push(tag + (window.__ANIMS ? ' {' + anims() + '}' : '') + ' [' + S.screen + (S.lootChoice ? ' loot' : '') + (S.pendingLootDie ? ' equip' : '') + ' ' + (S.encounter ? S.encounter.name + ' ' + S.encounter.curHealth : '') + ']|' + norm(document.getElementById('app').innerHTML));
    const R = window.render; window.render = function () { R.apply(this, arguments); snap('render'); };
    const clean = () => document.querySelectorAll('.modal-overlay,#symbol-intro,#room-callout,#room-callout-scrim,.coach-overlay,#pocket-save').forEach(n => n.remove());
    const settle = () => { let g = 0; while (S.transitioning && g++ < 80) { try { skipTransition(); } catch (e) {} } };
    META.lifetime.victories = 3; META.coachSeen = {}; ['armsmaster','guard','dungeoneer','arcanist','ranger','medic','engineer','alchemist'].forEach(k => META.coachSeen[k] = 1);
    newGame(combo[0], combo[1]); S.guide = null;
    // a few random relics and some of every token
    const ids = RELICS.map(x => x.id); for (let k = 0; k < 3; k++) { try { grantRelic(ids[pick(ids.length)], { silent: true, via: 'fuzz' }); } catch (e) {} }
    S.nullifyTokens = 2; S.freezeTokens = 2; S.swapTokens = 3; S.rerollTokens = 3; S.boostTokenValue = 3; S.boostTokenCharges = 2;
    // two test dice whose faces are Swap / Reroll, so tray actions come up
    const putAct = (kind) => { const i = [...Array(16).keys()].filter(i => !S.tray[i].forcedFace)[pick(10)]; S.tray[i].die = { name: 'Fuzz ' + kind, cat: 'loot', faces: faces([kind, kind, kind, 'Hit 2', 'Hit 2', kind]) }; S.tray[i].faceIdx = 0; };
    putAct('Swap'); putAct('Reroll');
    const toFight = () => { for (let g = 0; g < 60; g++) {
        clean(); settle();
        if (S.screen === 'victory' || S.screen === 'gameover') return false;
        if (S.lootChoice && S.lootChoice.final) { openFinalChest(); continue; }
        if (S.lootChoice) { chooseLoot(S.lootChoice.options[pick(S.lootChoice.options.length)]); continue; }
        if (S.pendingLootDie) { swapInLootDie(pick(16)); continue; }
        if (S.relicChoice) { chooseRelic(S.relicChoice.options[0]); continue; }
        if (S.shrineChoice) { chooseShrineOption(S.shrineChoice.options[0]); continue; }
        if (S.shrineResult) { continueFromShrine(); continue; }
        if (S.forkChoice) { pickForkDoor(pick(2)); continue; }
        if (S.screen === 'camp') { campLeave(); continue; }
        if (S.screen === 'shrine') { applyShrineBoon(S.encounter); continue; }
        if (S.screen === 'game' && S.encounter && S.encounter.type !== 'Shrine') { if (S.newRoomFx) { render(); clean(); S.newRoomFx = false; render(); } return true; /* the room first draws with newRoomFx, as in the game */ }
        try { advanceRoute(); } catch (e) { return false; }
      } return false; };
    const tapDie = i => { const d = document.querySelector(`#tray .die[data-idx="${i}"]`); if (d) d.click(); };
    const useToken = id => { if (typeof openTokensModal !== 'function') return; openTokensModal(); const b = document.getElementById(id); if (b && !b.disabled) b.click(); clean(); render(); };
    let fights = 0, acted = 0, runs = 1;
    if (!toFight()) return { snaps, log, fights, acted };
    fights++;
    for (let t = 0; t < ACTIONS; t++) {
      if (S.screen !== 'game' || !S.encounter || S.lootChoice || S.pendingLootDie || S.newRoomFx) { if (!toFight()) { if (++runs > 6) break; newGame(combo[0], combo[1]); S.guide = null; log.push('newrun'); } fights++; continue; } // a death or a win: a fresh run, so every seed spends its actions
      if (S.needRoll) { try { scrambleRoll(); } catch (e) {} clean(); snap('roll'); }
      const legal = [...Array(16).keys()].filter(i => canSelect(i));
      const opts = ['tap', 'tap', 'tap', 'tap', 'go', 'go', 'render'];
      if (S.path.length) opts.push('undo', 'clear');
      if (document.getElementById('ability-btn') && !S.classAbilityUsed) opts.push('skill');
      if (S.tray.some((c, i) => !c.spent && /Swap|Reroll/.test((c.die.faces[c.faceIdx] || {}).type || '') && !S.path.includes(i))) opts.push('trayact');
      if (S.nullifyTokens || S.freezeTokens || S.swapTokens || S.rerollTokens || S.boostTokenCharges) opts.push('token');
      if (pick(9) === 0) opts.push('hurt');
      const op = opts[pick(opts.length)]; log.push(op); acted++;
      try {
        if (op === 'tap' && legal.length) tapDie(legal[pick(legal.length)]);
        else if (op === 'undo') tapDie(S.path[S.path.length - 1]);
        else if (op === 'clear') { clearPathAll(); render(); }
        else if (op === 'render') render();
        else if (op === 'go') { if (!S.path.length && legal.length) tapDie(legal[pick(legal.length)]); const g = document.getElementById('resolve-btn'); if (g && S.path.length) { g.click(); settle(); clean(); } }
        else if (op === 'skill') { document.getElementById('ability-btn').click(); const l = [...Array(16).keys()]; tapDie(l[pick(16)]); if (abilityArmed) document.getElementById('ability-btn').click(); }
        else if (op === 'trayact') { const src = S.tray.findIndex((c, i) => !c.spent && /Swap|Reroll/.test((c.die.faces[c.faceIdx] || {}).type || '') && !S.path.includes(i)); tapDie(src); tapDie(pick(16)); if (S.trayAct) tapDie(src); }
        else if (op === 'token') { const ids = ['use-nullify-token', 'use-freeze-token', 'use-swap-token', 'use-reroll-token', 'use-boost-token']; useToken(ids[pick(ids.length)]); if (S.trayAct) tapDie(pick(16)); }
        else if (op === 'hurt') { S.health = Math.max(1, Math.round(S.maxHealth * 0.15)); render(); }
      } catch (e) { log.push('THROW ' + op + ': ' + e.message); }
      snap('after ' + op);
    }
    return { snaps, log, fights, acted };
  }, { fast, combo, seed, ACTIONS, ANIMS: !!process.env.ANIMS });
  await page.close();
  return { ...r, errors };
}
(async () => {
  const browser = await chromium.launch(); const out = []; let bad = 0;
  for (let n = +(process.env.FROM || 0); n < SEEDS; n++) {
    const combo = COMBOS[n % COMBOS.length], seed = 9001 + n * 131;
    const A = await play(browser, false, seed, combo), B = await play(browser, true, seed, combo);
    let diffs = A.snaps.length !== B.snaps.length ? 1 : 0, first = '';
    for (let i = 0; i < Math.min(A.snaps.length, B.snaps.length); i++) if (A.snaps[i] !== B.snaps[i]) { diffs++; if (!first) { const x = A.snaps[i], y = B.snaps[i]; let j = 0; while (x[j] === y[j]) j++;
      first = `step ${i} (${x.split('|')[0]}, after: ${A.log.slice(Math.max(0, A.log.length && i ? 0 : 0)).length ? '' : ''}${B.snaps.slice(Math.max(0, i - 8), i + 1).map(z => z.split('|')[0]).join(' > ')}):\n    full …${x.slice(Math.max(0, j - 120), j + 160)}…\n    fast …${y.slice(Math.max(0, j - 120), j + 160)}…`; } }
    const outside = []; for (let i = 0; i < Math.min(A.snaps.length, B.snaps.length); i++) if (A.snaps[i] !== B.snaps[i] && !/ (loot|equip)/.test(A.snaps[i].split('|')[0])) outside.push(i + ': ' + A.snaps[i].split('|')[0]);
    if (outside.length) { const i = +outside[0].split(':')[0], x = A.snaps[i], y = B.snaps[i]; let j = 0; while (x[j] === y[j]) j++; let k = 0; while (k < 400 && x[x.length - 1 - k] === y[y.length - 1 - k]) k++;
      first += '\n    first outside diff:\n    full …' + x.slice(Math.max(0, j - 200), j + 250) + '…\n    fast …' + y.slice(Math.max(0, j - 200), j + 250) + '…'; }
    if (outside.length) first += '\n    outside loot/equip: ' + outside.length + ', first ' + outside.slice(0, 3).join(' ; ');
    if (process.env.TAGS) { const [a0, a1] = process.env.TAGS.split(',').map(Number); for (let i = a0; i <= a1 && i < B.snaps.length; i++) console.log('  ', i, A.snaps[i] === B.snaps[i] ? 'same' : 'DIFF', B.snaps[i].split('|')[0]); }
    if (process.env.DUMP) { require('fs').mkdirSync(path.resolve(__dirname, 'screens/_out'), { recursive: true }); const i = +process.env.DUMP; require('fs').writeFileSync(path.resolve(__dirname, 'screens/_out/fuzz_full.html'), A.snaps[i].replace(/></g, '>\n<')); require('fs').writeFileSync(path.resolve(__dirname, 'screens/_out/fuzz_fast.html'), B.snaps[i].replace(/></g, '>\n<')); console.log('   log', B.log.slice(0, 40).join(' ')); }
    const throws = [...A.log, ...B.log].filter(l => l.startsWith('THROW'));
    const ok = !diffs && !A.errors.length && !B.errors.length && !throws.length && A.log.join() === B.log.join();
    if (!ok) bad++;
    out.push((ok ? 'ok   ' : 'FAIL ') + `${combo.join('/')} seed ${seed}: ${B.acted} actions, ${B.fights} fights, ${B.snaps.length} screens, ${diffs} mismatches` + (first ? '\n    ' + first : '')
      + (A.log.join() !== B.log.join() ? '\n    the two runs took different actions' : '')
      + (throws.length ? '\n    ' + throws.slice(0, 3).join('\n    ') : '') + ((A.errors.length || B.errors.length) ? '\n    page errors: ' + [...A.errors, ...B.errors].slice(0, 3).join(' | ') : ''));
  }
  console.log(out.join('\n'));
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
