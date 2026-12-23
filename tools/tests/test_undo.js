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
    return out;
  });
  console.log(out.join('\n')); if (errors.length) console.log('FAIL page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close();
})();
