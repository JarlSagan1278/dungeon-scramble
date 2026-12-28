// Player expectations (Dec 7): bugs testers found that crashed nothing -- the game just did something the player didn't
// expect or showed it where they couldn't see it. Each one is a rule here so it can't come back.
//   Train lands in the Tray (Nick, Dec 6) | the suggested Depth is one past that class's best (Dec 6) | every end screen
//   reaches the title (Nick, Dec 6) | Thaw: no Freeze twice in a row, the token waits, a quest Freeze becomes a token
//   (Dec 7) | a tapped achievement's description is on screen without scrolling (Dec 7).
// usage: node tools/tests/test_expect.js   (prints ok/FAIL lines)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const URL_ = 'file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html');
async function page(browser) {
  const p = await browser.newPage({ viewport: { width: 395, height: 769 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message)); p._errors = errors;
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
  await p.goto(URL_); await p.waitForTimeout(500);
  return p;
}
const line = (ok, msg, info) => (ok ? 'ok   ' : 'FAIL ') + msg + (ok ? '' : ' ' + JSON.stringify(info));
(async () => {
  const browser = await chromium.launch(); const out = [];
  // 1. Train: every copy from the Back Pocket, a Maneuver I in the Tray -> the new die replaces it in the Tray
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      META.lifetime.victories = 3; newGame('dwarf', 'guard'); S.guide = null;
      const m1 = () => clone(basic('maneuver', 1));
      S.backPocket = [m1(), m1(), m1()]; S.screen = 'camp'; S.campUpgrades = {}; S.campFireOut = false; S.campChoice = null;
      const before = S.tray.filter(c => c.die.cat === 'maneuver' && c.die.level === 2).length;
      campUpgrade('maneuver', 1);
      return { before, after: S.tray.filter(c => c.die.cat === 'maneuver' && c.die.level === 2).length, fx: S._fuseFx, pocket: S.backPocket.map(d => d.name) };
    });
    out.push(line(r.after === r.before + 1, 'Train from the Back Pocket lands in the Tray', r));
    // ...and with copies in the Tray, it lands in one of their slots
    const r2 = await p.evaluate(() => {
      newGame('dwarf', 'guard'); S.guide = null; S.backPocket = []; S.screen = 'camp'; S.campUpgrades = {}; S.campFireOut = false; S.campChoice = null;
      const before = S.tray.filter(c => c.die.cat === 'attack' && c.die.level === 2).length;
      const ok = canUpgrade('attack', 1); campUpgrade('attack', 1);
      return { ok, before, after: S.tray.filter(c => c.die.cat === 'attack' && c.die.level === 2).length };
    });
    out.push(line(!r2.ok || r2.after === r2.before + 1, 'Train from Tray copies lands in the Tray', r2));
    if (p._errors.length) out.push('FAIL page errors: ' + p._errors.slice(0, 3).join(' | '));
    await p.close();
  }
  // 2. Depth suggestion: one past the class's own best clear; a class with none suggests base Depth
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      DEPTH_BEST.byClass = { guard: { depth: 3 }, armsmaster: { depth: 1 } }; DEPTH_BEST.overall = 3;
      return { guard: suggestedDepthFor('guard'), arms: suggestedDepthFor('armsmaster'), dung: suggestedDepthFor('dungeoneer'), cap: depthLabel(maxSelectableDepth()) };
    });
    out.push(line(r.guard === Math.min(3, r.cap) && r.arms === 1 && r.dung === 0, 'suggested Depth = one past that class\'s best clear', r));
    await p.close();
  }
  // 3. End screens: Menu is on screen (after keeping a die on a defeat) and goes to the title
  for (const kind of ['victory', 'gameover']) {
    const p = await page(browser);
    await p.evaluate((kind) => {
      META.lifetime.victories = 3; newGame('dwarf', 'guard'); S.guide = null;
      if (kind === 'victory') { S.floorIdx = FLOORS.length - 1; S.routeStep = S.route.length; advanceRoute(); render(); }
      else { S.encounter = drawEncounter('enemy'); S.backPocket = []; S.health = 0; onPlayerDefeated(); }
    }, kind);
    await p.waitForTimeout(800);
    await p.evaluate(() => { document.querySelectorAll('.modal-overlay').forEach(n => n.remove()); const k = document.querySelector('#carryover-list .swap-item'); if (k) k.click(); });
    await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelectorAll('.modal-overlay, .rank-cert, .end-moment').forEach(n => n.remove()));
    const r = await p.evaluate(() => { const b = document.getElementById('end-menu-btn'); if (!b) return { found: false, screen: S.screen }; const q = b.getBoundingClientRect(); return { found: true, onScreen: q.width > 0 && q.top >= -1 && q.bottom <= innerHeight + 1 }; });
    let title = false;
    if (r.found) { await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => {}), p.click('#end-menu-btn', { force: true })]); await p.waitForTimeout(800); title = await p.evaluate(() => !!document.getElementById('title-newrun-btn') || !!(typeof S !== 'undefined' && S && S.screen === 'title')); }
    out.push(line(r.found && r.onScreen && title, `${kind} screen: Menu is on screen and goes to the title`, { ...r, title }));
    await p.close();
  }
  // 4. Thaw
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      META.lifetime.victories = 3; newGame('pixie', 'guard'); S.guide = null;
      for (let g = 0; g < 10 && !(S.screen === 'game' && S.encounter && S.encounter.type !== 'Shrine'); g++) { if (S.screen === 'camp') campLeave(); S.forkChoice = null; advanceRoute(); }
      S.transitioning = false; S.newRoomFx = false; S.needRoll = false;
      const e = S.encounter; e.curHealth = e.maxHealth = 999;
      S.freezeNext = true; runEncounterAction();
      const thaw = e.thaw, thawing = foeThawing();
      // a Freeze face resolved on the thawing turn does nothing
      const step = { idx: 0, type: 'freeze', freeze: true, dmg: 0 };
      try { applyPathStep(step); } catch (err) {}
      const faceSet = !!S.freezeNext;
      // a quest Freeze becomes a token
      const tok0 = S.freezeTokens; try { applyQuestReward(e, '1 freeze'); } catch (err) {}
      const tokenGiven = S.freezeTokens === tok0 + 1 && !S.freezeNext;
      S.freezeNext = false; runEncounterAction();
      return { thaw, thawing, faceSet, tokenGiven, after: e.thaw };
    });
    out.push(line(r.thaw && r.thawing && !r.faceSet && r.tokenGiven && r.after === false, 'Thaw: no Freeze on a thawing foe, a quest Freeze becomes a token, it thaws after one turn', r));
    if (p._errors.length) out.push('FAIL page errors: ' + p._errors.slice(0, 3).join(' | '));
    await p.close();
  }
  // 5. Achievements: the tapped medal's description is on screen without scrolling
  {
    const p = await page(browser);
    await p.evaluate(() => { document.querySelectorAll('.modal-overlay').forEach(n => n.remove()); openRecordsModal('achievements'); });
    await p.waitForTimeout(300);
    await p.evaluate(() => { [...document.querySelectorAll('.codex-tab')].find(b => b.dataset.tab === 'achievements').click(); });
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const m = document.querySelectorAll('.achv-medal'); m[0].click(); const d = document.getElementById('achv-detail'), body = d.closest('.codex-body'); const a = d.getBoundingClientRect(), b = body.getBoundingClientRect(); return { text: d.textContent.trim().slice(0, 30), top: Math.round(a.top), bottom: Math.round(a.bottom), boxTop: Math.round(b.top), boxBottom: Math.round(b.bottom) }; });
    out.push(line(r.text && r.top >= r.boxTop - 1 && r.bottom <= r.boxBottom + 1, 'a tapped achievement\'s description shows without scrolling', r));
    await p.close();
  }
  // 6. Tester name (Dec 7): cleaned, kept, sent with every shared run and in the export; clearing it stops sending it
  {
    const p = await page(browser);
    const r = await p.evaluate(async () => {
      const sent = []; const f0 = window.fetch; window.fetch = (u, o) => { sent.push(JSON.parse(o.body)); return Promise.resolve({ text: () => 'ok' }); };
      setShareData(true); const kept = setTesterName('  Kat <script>  ');
      localStorage.setItem(UPLOAD_QUEUE_KEY, JSON.stringify([{ runId: 'r-test1', outcome: 'defeat', events: [] }])); flushRunUploads();
      await new Promise(res => setTimeout(res, 50));
      const exp = buildPlayDataExport().testerName; setTesterName(''); const cleared = getTesterName(), expAfter = buildPlayDataExport().testerName;
      window.fetch = f0; return { kept, sentName: sent[0] && sent[0].name, exp, cleared, expAfter };
    });
    out.push(line(r.kept === 'Kat script' && r.sentName === 'Kat script' && r.exp === 'Kat script' && r.cleared === '' && r.expAfter === undefined, 'tester name: cleaned, sent with shared runs and the export, cleared on empty', r));
    await p.close();
  }
  // 7. Foe H.O.T. cap (Dec 7, loop census): a foe channelling H.O.T. every turn never stores more than 3x one channel
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      META.lifetime.victories = 3; newGame('dwarf', 'guard'); S.guide = null; S.encounter = drawEncounter('enemy');
      const e = S.encounter; e.hot = 3; e.curHOT = 0; let maxPool = 0;
      for (let t = 0; t < 15; t++) { addFoeHot(e, e.hot); maxPool = Math.max(maxPool, e.curHOT); e.curHOT = Math.max(0, e.curHOT - 1); }
      return { maxPool };
    });
    out.push(line(r.maxPool === 9, 'foe H.O.T. stops at 3x one channel (Ergot Eruption: 9)', r));
    await p.close();
  }
  // 8. Title (Dec 7, Jeremy): no runs/victories ratio, only a win streak; a defeat or an abandoned run ends it
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      const L = META.lifetime; L.runsPlayed = 12; L.victories = 5; L.winStreak = 0;
      newGame('dwarf', 'guard'); recordMetaProgress('victory'); newGame('dwarf', 'guard'); recordMetaProgress('victory');
      const two = L.winStreak; S = null; render(); const line = (document.querySelector('.title-rank-line') || {}).textContent || '';
      newGame('dwarf', 'guard'); recordMetaProgress('defeat'); const afterLoss = L.winStreak;
      newGame('dwarf', 'guard'); recordMetaProgress('victory'); finalizeTelemetry('abandoned'); const afterAbandon = L.winStreak;
      return { two, line: line.replace(/\s+/g, ' ').trim(), afterLoss, afterAbandon, best: L.bestWinStreak };
    });
    out.push(line(r.two === 2 && /Win streak 2/.test(r.line) && !/\d+ runs?|victor/i.test(r.line) && r.afterLoss === 0 && r.afterAbandon === 0 && r.best === 2, 'title: a win streak, no runs/victories count; a defeat or abandon ends it', r));
    await p.close();
  }
  // 9. Foe rules (Dec 19: the boss rule-breakers had no first-time tip text, so the tip threw for real players): every foe
  // with a rule has a FOE_RULES entry, and its first lesson shows text (tips are off under webdriver, so checked here)
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      const foes = [].concat(FLOOR1_ENEMIES, FLOOR1_TRAPS, FLOOR1_BOSSES, FLOOR2_ENEMIES, FLOOR2_TRAPS, FLOOR2_BOSSES, FLOOR3_ENEMIES, FLOOR3_TRAPS, BIG_BOSSES, Object.keys(FOE_RULES).map(rule => ({ rule })));
      const bad = []; const seen = new Set();
      foes.forEach(f => { if (!f.rule || seen.has(f.rule)) return; seen.add(f.rule); const fr = FOE_RULES[f.rule];
        const txt = TIP_TEXT['rule_' + f.rule] ? TIP_TEXT['rule_' + f.rule]() : fr && fr.tip;
        if (!fr || !txt || !fr.text || !fr.short) bad.push(f.rule); });
      return { rules: seen.size, bad };
    });
    out.push(line(r.rules >= 15 && !r.bad.length, 'every foe rule has its rule text and a first-time tip', r));
    await p.close();
  }
  // 10. Maneuvers pass a Boost on (Dec 19, Jeremy): Boost x2 -> Leap -> Hit 2 deals 4; Boost x2 -> Heal -> Hit 2 deals 2
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      META.lifetime.victories = 3; newGame('dwarf', 'guard'); S.guide = null; S.encounter = drawEncounter('enemy'); S.encounter.rule = null; S.relics = [];
      const set = (i, f) => { S.tray[i].forcedFace = f; S.tray[i].minion = false; S.tray[i].blank = false; };
      const dmg = faces => { faces.forEach((f, i) => set(i, f)); return computePathEffects(faces.map((f, i) => i)).totalDamage; };
      const B = {type:'boost', value:2}, H = {type:'hit', value:2};
      return { leap: dmg([B, {type:'leap', value:0}, H]), pivot: dmg([B, {type:'pivot', value:0}, {type:'dodge', value:0}, H]),
        heal: dmg([B, {type:'heal', value:1}, H]), plain: dmg([B, H]) };
    });
    out.push(line(r.leap === 4 && r.pivot === 4 && r.plain === 4 && r.heal === 2, 'a Maneuver passes a Boost on; any other face wastes it', r));
    await p.close();
  }
  // Next goal on a win (Dec 23, Jeremy picked A): a missing signature relic, then the next rank, then a locked class, then nothing
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      const L = META.lifetime, all = {dwarf:1, gnome:1, halfling:1, pixie:1}, g = () => winGoalHTML('victory').replace(/<[^>]+>/g, '');
      L.victories = 1; META.renown = 100;
      L.victoriesByOrigin = {dwarf:1}; const relic = g();
      L.victoriesByOrigin = all; const rank = g();
      META.renown = 99999; L.runsPlayed = 0; const klass = g();
      const keep = CLASS_UNLOCKS; Object.keys(keep).forEach(k => { keep[k].ok = () => true; }); const none = g();
      META.renown = 0; const gifts = RANKS.slice(1).every(x => x.short);
      newGame('dwarf', 'guard'); S.guide = null; S.floorIdx = FLOORS.length - 1; S.screen = 'victory'; render();
      const el = document.querySelector('.win-goal'), go = [...document.querySelectorAll('.end-actions button')].pop();
      return { relic, rank, klass, none, gifts, shown: !!el && el.getBoundingClientRect().bottom <= go.getBoundingClientRect().top + 1 };
    });
    out.push(line(/Win as a (Gnome|Halfling|Pixie) to earn its relic/.test(r.relic) && /20 more renown for the Whole rank/.test(r.rank) && /to unlock the /.test(r.klass) && r.none === '' && r.gifts && r.shown, 'a win names the next goal, above Play Again', r));
    await p.close();
  }
  // Camp rows (Dec 23): a combine that can't be done says why in its row, with the same number as the Train button, and adding
  // that many dice of any kind really makes it possible
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      const bad = [], A = () => clone(basic('attack', 1)), M = () => clone(basic('maneuver', 1)), L = () => clone(ALLOY[1]);
      newGame('dwarf', 'guard'); S.guide = null;
      const text = () => ({ train: document.querySelector('#train-btn small').textContent, row: document.querySelector('#upgrade-attack-1 .upg-own').textContent, off: document.getElementById('upgrade-attack-1').disabled });
      for (const mk of [[], [L], [M], [A], [A, L], [L, L]]) {
        S.backPocket = mk.map(f => f()); S.screen = 'camp'; S.routeStep = 4; S.campUpgrades = {}; S.campFireOut = false; S.campChoice = null; render();
        const n = pocketShort('attack', 1), t = text();
        if ((n > 0) === canUpgrade('attack', 1) || t.off !== n > 0) bad.push(['possible', mk.length, n, t]);
        if (n && !t.row.includes(`needs ${n} more in Pocket`)) bad.push(['row', n, t]);
        if (!campFusionsReady() && !t.train.includes(`Needs ${Math.min(n, pocketShort('maneuver', 1))} more`)) bad.push(['train', n, t]);
        for (let i = 0; i < n; i++) { if (canUpgrade('attack', 1)) bad.push(['too many', n]); S.backPocket.push(L()); }
        if (!canUpgrade('attack', 1)) bad.push(['still blocked', n]);
      }
      return bad;
    });
    out.push(line(!r.length, 'a blocked upgrade row says what is missing, the same as Train', r));
    await p.close();
  }
  // Dec 23: the relic a first win with an origin earns gets its own card (after the rank-up, once; a tap closes it), and with
  // Reduced motion on the end screens still shrink to fit (the shrink used to be measured before it had applied)
  {
    const p = await page(browser);
    await p.evaluate(() => { localStorage.setItem('dungeonScrambleMomentTest', '1'); window.win = () => { newGame('dwarf', 'guard'); S.guide = null; S.relicChoice = null; S.floorIdx = 2; S.stats.encountersDefeated = 21; S.stats.bossesDefeated = 3; S.screen = 'victory'; render(); };
      window.cards = async () => { const seen = []; for (let i = 0; i < 4; i++) { await new Promise(r => setTimeout(r, i ? 500 : 1100)); const o = document.querySelector('.moment-overlay'); if (!o) break;
        const c = o.firstElementChild, b = c.getBoundingClientRect(); seen.push([c.className, c.innerText.replace(/\s+/g, ' '), b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth]); (c.querySelector('.relic-badge') || o).click(); } return seen; }; });
    const a = await p.evaluate(async () => { win(); const s = await cards(); return { s, left: document.querySelectorAll('.moment-overlay, .modal-overlay').length }; });
    const b = await p.evaluate(async () => { win(); return await cards(); });
    const last = a.s[a.s.length - 1] || [];
    out.push(line(a.s.length === 2 && /mo-rank/.test(a.s[0][0]) && /mo-relic/.test(last[0]) && /Dwarf relic earned/i.test(last[1]) && /Stronger Infill/.test(last[1]) && last[2] && !a.left && !b.some(x => /mo-relic/.test(x[0])),
      'a first win with an origin shows its relic on a card, once, and a tap closes it', { a, b }));
    const bad = [];
    for (const [w, h] of [[395, 769], [360, 722]]) for (const scr of ['victory', 'gameover']) {
      await p.setViewportSize({ width: w, height: h });
      const r = await p.evaluate(async scr => { localStorage.removeItem('dungeonScrambleMomentTest'); PREFS.reducedMotion = true; document.body.classList.add('reduced-motion');
        newGame('dwarf', 'armsmaster'); S.guide = null; S.relicChoice = null; S.floorIdx = 2; S.encounter = drawEncounter('enemy'); Object.assign(S.stats, { turnsTaken: 31, damageDealt: 412, bestTurn: 42, bestTurnFoe: 'Ceramic Golem' });
        S.stats.bestTurnTray = S.tray.map((c, i) => ({ c: c.die.cat, t: c.die.faces[i % 6].type, v: c.die.faces[i % 6].value || 0 })); S.stats.bestTurnPath = [0, 1, 5, 6].map(i => ({ ...S.stats.bestTurnTray[i], i }));
        S.screen = scr; render(); await new Promise(r => setTimeout(r, 700)); return [!!document.querySelector('.end-screen'), document.documentElement.scrollHeight, innerHeight]; }, scr);
      if (!r[0] || r[1] > r[2] + 1) bad.push([w, scr, r]);
    }
    out.push(line(!bad.length, 'end screens fit with Reduced motion on', bad));
    await p.close();
  }
  // Dec 23: a Daily's shrine relics and loot are the same for a new player and a veteran (a normal run keeps its gated relics),
  // and a locked class shows how far along its goal is, agreeing with when it really opens
  {
    const p = await page(browser);
    const r = await p.evaluate(() => {
      const offers = () => { const o = []; for (let k = 0; k < 6; k++) { S.relics = []; dailyReseed('test-' + k); applyEffectForTest(k); o.push(S.relicChoice.options.join()); S.relicChoice = null;
        dailyReseed('loot-' + k); o.push(pickLootNUnused(FLOORS[k % 3].lootPool, 3).map(d => d.name).join()); } return o; };
      const cards = FLOORS.flatMap(f => f.shrines).filter(s => s.effect && s.effect.type === 'relicChoice');
      const applyEffectForTest = (k = 0) => { S.encounter = clone(cards[k % cards.length]); S.screen = 'game'; runShrineEffect(S.encounter, S.encounter.effect); };
      const as = vet => { META.lifetime.victories = vet ? 9 : 0; DEPTH_BEST.overall = vet ? 9 : 0; META.lootOffers = {}; if (vet) FLOORS.forEach(f => f.lootPool.forEach((d, i) => { META.lootOffers[d.name] = i % 4; })); META.daily = {}; startDaily(true); return offers(); };
      const fresh = as(false), vet = as(true); META.lifetime.victories = 0; DEPTH_BEST.overall = 0;
      newGame('dwarf', 'guard'); let gated = 0; for (let i = 0; i < 60; i++) { S.relics = []; applyEffectForTest(i); gated += S.relicChoice.options.filter(id => RELIC_TIER[id]).length; S.relicChoice = null; }
      return { same: JSON.stringify(fresh) === JSON.stringify(vet), strong: fresh.some(o => o.split(',').some(id => RELIC_TIER[id])), gated, fresh: fresh.slice(0, 2), vet: vet.slice(0, 2) };
    });
    out.push(line(r.same && r.strong && r.gated === 0, 'the Daily offers everyone the same shrine relics and loot; normal runs keep strong relics back', r));
    const c = await p.evaluate(() => {
      const bad = [], K = CLASS_UNLOCKS, rules = [...FLOOR1_ENEMIES, ...FLOOR2_ENEMIES, ...FLOOR3_ENEMIES, ...FLOOR1_TRAPS, ...FLOOR2_TRAPS, ...FLOOR3_TRAPS].filter(e => e.rule);
      const set = { medic: n => { META.lifetime.runsPlayed = n; }, trickster: n => { META.daily = Object.fromEntries([...Array(n)].map((_, i) => ['d' + i, {}])); }, ranger: n => { META.renown = n; },
        alchemist: n => { META.bestiary = Object.fromEntries(rules.slice(0, n).map(e => [e.name, { won: 1 }])); delete META.achievements.rule_breaker; checkAchievements(); }, engineer: n => { DEPTH_BEST.overall = n + 1; }, knuckleduster: n => { META.lifetime.trainings = n; } };
      for (const id of Object.keys(K)) { set[id](0); const of = K[id].at()[1];
        for (const n of [0, of - 1, of]) { set[id](n); const [a, b] = K[id].at(); if (a !== n || b !== of || isClassUnlocked(id) !== n >= of) bad.push([id, n, a, b, isClassUnlocked(id)]);
          if (n < of && !classShowcaseHTML(CLASSES.find(k => k.id === id)).includes('clg-bar')) bad.push([id, 'not shown']); } }
      return bad;
    });
    out.push(line(!c.length, 'a locked class shows its progress, and opens exactly when it is full', c));
    await p.close();
  }
  // Dec 28 (play data: a first-run player left at a shrine): a quick tap on the shrine's Hold button says to keep holding,
  // and a full hold still grants the boon
  {
    const p = await page(browser);
    await p.evaluate(() => { newGame('dwarf', 'guard'); const s = FLOORS[0].shrines.find(x => x.effect && x.effect.type === 'maxHp') || FLOORS[0].shrines[0];
      const o = window.drawRoomCard; window.drawRoomCard = () => s; S.encounter = drawEncounter('enc'); window.drawRoomCard = o;
      S.screen = 'shrine'; S.shrineResult = null; S.newRoomFx = false; render(); try { placeShrineFloat(); } catch (e) {} });
    await p.waitForTimeout(400);
    const b = await p.locator('#shrine-hold-btn').boundingBox();
    const before = await p.textContent('#shrine-hold-btn small');
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(100);
    const tap = await p.evaluate(() => ({ txt: document.querySelector('#shrine-hold-btn small').textContent, result: !!S.shrineResult, screen: S.screen }));
    await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up(); await p.waitForTimeout(600);
    const held = await p.evaluate(() => ({ result: !!S.shrineResult, btn: !!document.querySelector('#shrine-hold-btn') }));
    const r = { before, tap, held, errors: p._errors };
    out.push(line(/receive/.test(before) && /keep holding/.test(tap.txt) && !tap.result && (held.result || !held.btn) && !p._errors.length,
      'a quick tap on a shrine says to keep holding; a full hold grants the boon', r));
    await p.close();
  }
  console.log(out.join('\n')); await browser.close();
})();
