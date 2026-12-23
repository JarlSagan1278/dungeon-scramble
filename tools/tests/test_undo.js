// Clear, Reroll, Print, tokens and the Daily do what they say (Dec 22 review): each line was a bug that crashed nothing.
// usage: node tools/tests/test_undo.js   (prints ok/FAIL lines)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
(async () => {
  const browser = await chromium.launch(); const p = await browser.newPage({ viewport: { width: 395, height: 769 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
  await p.goto('file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html')); await p.waitForTimeout(500);
  const out = await p.evaluate(() => {
    const out = [], ok = (c, m, i) => out.push((c ? 'ok   ' : 'FAIL ') + m + (c ? '' : ' ' + JSON.stringify(i)));
    const fight = k => { META.lifetime.victories = 3; newGame('dwarf', k); S.guide = null; S.relicChoice = null; S.routeStep = 1; S.route[1] = 'enc'; advanceRoute(); S.screen = 'game';
      S.encounter = clone(FLOOR1_ENEMIES.find(e => e.name === 'Filament Bunny')); Object.assign(S.encounter, { curHealth: 30, maxHealth: 30, curDOT: 0, curHOT: 0, curShield: 0, minionsSpawned: 0, quests: [], questsDone: [] }); initEnemyTurnState(S.encounter); S.newRoomFx = null; render(); };
    const cover = i => { const c = S.tray[i]; c.coveredDie = c.die; c.minion = true; S.encounter.minionsSpawned++; return c; };
    const mins = () => S.tray.map((c, i) => c.minion ? i : -1).filter(i => i >= 0);
    { fight('guard'); const c = cover(6); useClassAbility(6); S.swapTokens = 1; armTrayAct('swap', null, true); trayActTap(6); trayActTap(0); clearPathAll();
      ok(c.minion && S.tray[6] === c && mins().length === 1, 'Skill a covered die, swap it, Clear: the Minion is back on that die', mins()); }
    { fight('guard'); cover(6); useClassAbility(6); saveGame(); loadGame(); clearPathAll(); ok(mins().join() === '6', 'Skill a covered die, close and Continue, Clear: the Minion is back', mins()); }
    { fight('guard'); const c = cover(6); useClassAbility(6); applyNullify(); clearPathAll(); ok(!mins().length && c.blank, 'Skill a covered die, Nullify token, Clear: the Minion stays gone', mins()); }
    { fight('guard'); cover(0); applyNullify(); S.rerollTokens = 1; armTrayAct('reroll', null, true); trayActTap(0); ok(S.rerollTokens === 0 && getFaceForIdx(0).type !== 'blank', 'Reroll on a die blanked by a cleared Minion gives a face', getFaceForIdx(0)); }
    { fight('engineer'); S.tray[0].forcedFace = { type: 'hit', value: 3, printed: true, kept: true }; useClassAbility(0); trayActTap(4); const f = getFaceForIdx(4);
      ok(f.type === 'hit' && f.value === 3 && f.printed && !f.kept, 'Print copies the face you see on a printed die', f); }
    { fight('engineer'); S.tray[0].forcedFace = { type: 'hit', value: 3, printed: true, kept: true }; const i = 1; S.tray[i].faceIdx = S.tray[i].die.faces.findIndex(f => f.type !== 'blank'); useClassAbility(i); trayActTap(0); clearPathAll();
      const f = getFaceForIdx(0); ok(f.type === 'hit' && f.value === 3 && f.kept, 'Print over an earlier print, Clear: the earlier print is back', f); }
    { fight('guard'); S.tray[6].forcedFace = { type: 'pivot', fromAct: true }; S.tray[6].actUsed = true; useClassAbility(6); clearPathAll(); ok(getFaceForIdx(6).type === 'pivot', 'Skill on a used Reroll die, Clear: it is a Pivot again', getFaceForIdx(6)); }
    { fight('guard'); S.freezeTokens = 2; S.freezeNext = false; for (let k = 0; k < 2; k++) { openTokensModal(); const b = [...document.querySelectorAll('#use-freeze-token')].pop(); b.click(); } ok(S.freezeTokens === 1 && S.freezeNext, 'a second Freeze token on the same turn is not spent', S.freezeTokens); }
    { fight('armsmaster'); for (let i = 0; i < 3; i++) S.tray[i].forcedFace = { type: 'pivot', fromAct: true }; S.path = [0, 1, 2]; startTurnTransition(); ok(S.stats.pathMan === 3, 'one-path feats count the faces as played', S.stats.pathMan); clearTimeout(S._pendingTimeout); }
    { const was = [META.renown, META.relicsFound], wo = META.lifetime.victoriesByOrigin, look = pr => { META.daily = {}; startDaily(pr); return JSON.stringify([S.tray.map(c => c.die.name), S.route, S.maxHealth, S.health, S.rerollTokens, S.swapTokens, S.relicChoice, S.relics]); };
      META.relicsFound = RELICS.map(r => r.id); META.renown = 0; META.lifetime.victoriesByOrigin = {}; const fresh = look(false), freshP = look(true); META.renown = 99999; META.lifetime.victoriesByOrigin = { dwarf: 3, gnome: 3, halfling: 3, pixie: 3 }; const top = look(false), topP = look(true); newGame('dwarf', 'guard');
      ok(fresh === top && freshP === topP, 'the Daily starts the same for a new player and a top-rank one with every signature relic', [fresh, top]); ok(S.maxHealth === 26 && S.rerollTokens === 1 && S.swapTokens === 1 && !!S.relicChoice && S.relics.includes(originRelicFor('dwarf').id), 'a normal run after it still gets its rank gifts and signature relic', [S.maxHealth, S.rerollTokens, S.swapTokens]);
      [META.renown, META.relicsFound] = was; META.lifetime.victoriesByOrigin = wo; META.daily = {}; }
    { saveCarryoverDie(MAGIC[0]); startDaily(true); ok(!S.tray.some(c => c.die.name === MAGIC[0].name) && !!localStorage.getItem(CARRYOVER_KEY), 'the Daily leaves your kept die for your next own run');
      S.routeStep = 1; advanceRoute(); const during = RNG !== Math.random; newGame('dwarf', 'guard'); ok(during && RNG === Math.random && S.tray.some(c => c.die.name === MAGIC[0].name), 'after a Daily, a normal run rolls freely and gets the kept die'); }
    // Dec 23: a Daily's one scored try ends when you give it up, and closing the game at a shrine doesn't change its offers
    { META.daily = {}; startDaily(false); S.screen = 'camp'; saveGame(); const k = dailyToday().key, pk = peekSave().daily; S = null; abandonSavedRunTelemetry(); const free = RNG === Math.random, r = dailyResult(k); clearSave(); S = null; startDaily(false); const again = !!(S && S.daily), earns = dailiesPlayed().length + dailyStreak();
      startDaily(true); saveGame(); META.daily = {}; abandonSavedRunTelemetry(); ok(pk === k && r && r.outcome === 'abandoned' && free && !again && !earns && !dailyResult(k) && /Gave up on Floor 1/.test(dailyShareText(r)), 'giving up the Daily uses its one scored try and earns nothing; giving up a practice run does not', [pk, r, again]); META.daily = {}; clearSave(); }
    { const cards = FLOORS.flatMap(f => f.shrines).filter(c => c.effect && c.effect.type === 'relicChoice'), diff = [];
      cards.forEach((c, i) => { startDaily(true); S.floorIdx = i % 3; S.routeStep = 2; S.encounter = clone(c); S.screen = 'shrine'; saveGame(); applyShrineBoon(S.encounter); const a1 = S.relicChoice.options.join(); loadGame(); applyShrineBoon(S.encounter); if (!S.relicChoice || S.relicChoice.options.join() !== a1) diff.push([c.name, a1, S.relicChoice && S.relicChoice.options.join()]); });
      ok(cards.length > 0 && !diff.length, `a Daily shrine offers the same relics after closing the game there (${cards.length} shrines)`, diff[0]); clearSave(); S = null; newGame('dwarf', 'guard'); }
    // Dec 23: Ranger and Engineer
    { fight('ranger'); S.tray.forEach(c => c.forcedFace = { type: 'blank' }); S.tray[1].forcedFace = { type: 'leap' }; S.tray[5].forcedFace = { type: 'heal', value: 1 }; S.tray[9].forcedFace = { type: 'hit', value: 1 }; S.petIdx = 5; const m = cover(3); delete m.forcedFace; const p = [1].concat(petFetchSteps([1])), far = computePathSteps(p).some(x => x.leapClearIdx != null);
      const m2 = cover(5); delete m2.forcedFace; ok(p.length > 1 && !far && computePathSteps([1, 9])[1].leapClearIdx === 5, 'a fetched die after a Leap clears no Minion; a real Leap over one still does', [p, far]); }
    { const z = [0, 4], act = (t, i) => { S.tray[i].die = { name: 'T ' + t, cat: 'loot', faces: Array(6).fill({ type: t }) }; S.tray[i].faceIdx = 0; delete S.tray[i].forcedFace; }, print = (t, to) => { act(t, 7); useClassAbility(7); trayActTap(to); };
      fight('engineer'); print('swap', 0); const ready = trayActFaceAt(0) === 'swap', d0 = S.tray[0].die.name; toggleSelect(0); toggleSelect(15); const moved = S.tray[15].die.name === d0 && S.tray[15].forcedFace.type === 'pivot'; clearPathAll();
      const cleared = S.tray[0].die.name === d0 && !S.tray[0].forcedFace && !S.classAbilityUsed;
      print('swap', 0); toggleSelect(0); toggleSelect(15); endTurn(); const back = S.tray[15].forcedFace, next = trayActFaceAt(15) === 'swap'; toggleSelect(15); toggleSelect(14); clearPathAll(); const kept = S.tray[15].forcedFace;
      ok(ready && moved && cleared && back.type === 'swap' && back.kept && next && kept && kept.type === 'swap', 'a printed Swap works, Clear undoes it, and it is back next turn', [ready, moved, cleared, back, next, kept]);
      fight('engineer'); print('reroll', 4); toggleSelect(4); toggleSelect(10); clearPathAll(); const spent = S.classAbilityUsed && trayActFaceAt(4) === null; endTurn(); ok(spent && !S.classAbilityUsed && trayActFaceAt(4) === 'reroll', 'a printed Reroll is final: Clear gives back neither it nor the Print', [spent, S.tray[4].forcedFace]);
      fight('engineer'); S.tray[4].forcedFace = { type: 'hit', value: 3, printed: true, kept: true }; cover(4); const shut = !canSelect(4) && !attackNeighborIndices(5).includes(4); clearMinionAt(4); ok(shut && getFaceForIdx(4).type === 'hit', 'a Minion covers a printed die like any other; the print is there again once it is gone', [shut, S.tray[4].forcedFace]); }
    { fight('guard'); S.newBoonDice = ['Rapier']; saveGame(); loadGame(); ok((S.newBoonDice || [])[0] === 'Rapier', 'a die that became a Starting Boon is still announced at the end after Continue', S.newBoonDice); clearSave(); }
    // Dec 23: Equal and Opposite can kill a foe with its own hit: it stays dead and does nothing more that turn
    { const bad = [], foes = (fight('guard'), FLOORS).flatMap(f => [...f.enemies, ...f.traps, ...(f.bosses || [])]).concat(BIG_BOSSES).filter(x => x.type !== 'Shrine'); let kills = 0;
      for (const src of foes) for (let t = 0; t < 6; t++) { const e = S.encounter = clone(src); S.relics = ['spite_thorns']; e.maxHealth = e.health; e.curHealth = 1; e.curDOT = e.curHOT = e.curShield = 0; initEnemyTurnState(e); if (e.kit) e.specialIdx = t; else e.turnsActed = t;
        S.maxHealth = S.health = 60; S.playerBlock = 99; S.playerDOT = 0; S._pendingMinions = 0; let hits = 0; const o = dealEncounterDamage; dealEncounterDamage = (x, n) => { if (x.curHealth <= 0) hits++; return o(x, n); }; runEncounterAction(); dealEncounterDamage = o;
        const first = e.kit ? bossKitNow(e).each[0] : null; if (e.curHealth <= 0) kills++; if (hits || (S.playerBlock < 99 && e.curHealth > 0 && !(first && first.type !== 'dmg'))) bad.push([e.name, t, hits, e.curHealth]); }
      ok(kills > 50 && !bad.length, `a foe killed by its own Blocked hit stays dead and stops there (${kills} checked)`, bad.slice(0, 4)); }
    // Dec 23, third hunt: Union Dues, names, shortcuts, the phone's Back button
    { const all = FLOORS.flatMap(f => f.shrines), at = (n, hp) => { document.querySelectorAll('.modal-overlay').forEach(x => x.remove()); S.relicChoice = S.shrineChoice = S.lootChoice = S.pendingLootDie = S.shrineResult = null; S.encounter = clone(all.find(x => x.name === n)); S.screen = 'shrine'; S.maxHealth = 40; S.health = hp; applyShrineBoon(S.encounter); };
      const pick = l => chooseShrineOption(S.shrineChoice.options.find(x => x.label === l)); newGame('dwarf', 'guard', null, '', { dues: 1 }); S.guide = null;
      at('Blood-Drive Treats', 15); pick('Walk away'); const walk = S.health; at('Half-Empty Fountain', 15); const before = S.health; pick('Heal 20'); const heal = S.health; at('Alchemists Stone', 15); const plain = S.health;
      ok(walk === 15 && before === 15 && heal === 33 && plain === 23, 'Union Dues: 2 Health for a boon, nothing for walking away', [walk, before, heal, plain]);
      const stuck = []; let left = 0;
      for (const [n, role] of [['Department Spore', 'relic-choice'], ['Half-Full Fountain', 'shrine-choice'], ['Alchemists Stone', null], ['Enchanted Anvil', 'loot'], ['Scrying Spheroid', 'swap']]) {
        if (!role) continue; at(n, 15); if (role === 'loot') pick('Forge a new die'); render(); phoneBack(() => left++);
        if (!document.querySelector(`[data-overlay-role="${role}"]:not(.modal-closing)`) || !document.getElementById('settings-x-btn')) stuck.push(n); }
      document.querySelectorAll('.modal-overlay').forEach(x => x.remove()); ok(!stuck.length && !left, "the phone's Back keeps a choice you have to answer and opens Settings over it", stuck);
      S.relicChoice = S.shrineChoice = S.lootChoice = S.pendingLootDie = null; }
    { fight('guard'); S.screen = 'game'; document.querySelectorAll('.modal-overlay, #room-callout').forEach(x => x.remove()); render(); S.path = []; const e = new KeyboardEvent('keydown', { key: 'r', ctrlKey: true, bubbles: true, cancelable: true }); document.dispatchEvent(e);
      ok(!e.defaultPrevented && !S.path.length, 'Ctrl+R in a fight is left to the browser', S.path); }
    { localStorage.setItem(RUN_HISTORY_KEY, JSON.stringify([{ date: 1, charName: '<b>Al', origin: 'Dwarf', klass: 'Guard', outcome: 'defeat', floorReached: 1 }])); ok(runHistoryHTML().includes('&lt;b>Al') && !runHistoryHTML().includes('<b>Al'), 'a hero name with < in it shows as typed in Run History'); }
    { localStorage.setItem(UNLOCK_KEY, 'yes'); const code = exportProgressCode(), inside = atob(code.slice(4)).includes(UNLOCK_KEY); importProgressCode(code); const kept = localStorage.getItem(UNLOCK_KEY) === 'yes'; localStorage.removeItem(UNLOCK_KEY);
      const o = JSON.parse(atob(code.slice(4))); o.keys[UNLOCK_KEY] = 'yes'; importProgressCode(btoa(JSON.stringify(o))); ok(!inside && kept && !localStorage.getItem(UNLOCK_KEY), 'a backup code neither carries the purchase nor removes it', [inside, kept]); }
    { localStorage.setItem(HEROES_KEY, '[{"origin":"dwarf"}]'); saveSeen({ dice: new Set(['Rapier']), relics: new Set() }); resetAllProgress(); SAVES_CLOSED = true; saveGame(); saveMeta();
      ok(!localStorage.getItem(HEROES_KEY) && !localStorage.getItem(SEEN_KEY) && !hasSave() && !localStorage.getItem(META_KEY), 'Reset Progress clears the Hall of Heroes and NEW! tags, and nothing is written back', Object.keys(localStorage)); SAVES_CLOSED = false; }
    return out;
  });
  console.log(out.join('\n')); if (errors.length) console.log('FAIL page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close();
})();
