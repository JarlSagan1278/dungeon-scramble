// The skull warning tells the truth (Dec 22): plays random turns (every class, foe, relic mix, Minions, Shield, statuses)
// and compares playerLethalRisk() at Go with whether that turn really kills you. Missed = the game said nothing and you
// died; false = it warned and you lived. Quests are off: the warning doesn't promise quest rewards. Equal and Opposite may
// kill the foe with your Block before your D.O.T. ticks; the warning stays on then (safe side), so it isn't counted as false.
// The Next Turn plaque's number (pathOutlook) is held to the same rule: what it says you'll lose is what the hit takes.
// usage: node tools/tests/test_lethal.js [turns] [old build path to compare]
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const N = (require.main === module && +process.argv[2]) || 3000;
const FILE = path.resolve((require.main === module && process.argv[3]) || path.resolve(__dirname, '../../dist/dungeon_scramble.html'));
(async () => {
  const browser = await chromium.launch(); const p = await browser.newPage({ viewport: { width: 395, height: 769 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
  await p.goto('file://' + FILE); await p.waitForTimeout(500);
  const res = await p.evaluate((N) => {
    const draw = render; render = () => {}; saveGame = () => {}; showToast = () => {}; // rules only
    const foes = [].concat(...FLOORS.map(f => [].concat(f.enemies, f.traps, f.bosses || [])), BIG_BOSSES).filter(e => e.type !== 'Shrine');
    const classes = CLASSES.filter(c => !c.debug), loot = [].concat(ALLOY, GILDED, MAGIC), R = n => Math.floor(Math.random() * n);
    const out = { turns: 0, died: 0, missed: [], falseAlarm: [], hits: 0, wrongHit: [] };
    META.lifetime.victories = 3;
    newGame('dwarf', 'guard');
    const base = S;
    for (let t = 0; t < N; t++) {
      S = Object.assign({}, base, { klass: classes[t % classes.length], guide: null, relicChoice: null, lootChoice: null, screen: 'game', path: [], swapLog: [], trayAct: null, _reveals: [], _abilityReveal: null,
        _pendingMinions: 0, freezeNext: Math.random() < .08, pendingFreeBoost: 0, backPocket: [], log: [], transitioning: false, fetchArmed: false, petIdx: R(16), needRoll: false, stats: Object.assign({}, base.stats),
        relics: RELICS.filter(() => Math.random() < .12).map(r => r.id), maxHealth: 20 + R(20), playerDOT: R(3) ? 0 : R(8), playerHOT: R(3) ? 0 : R(5), playerBlock: R(2) ? 0 : R(8), floorIdx: R(3) });
      S.health = 1 + R(Math.min(14, S.maxHealth));
      if (!R(4)) S.health = S.maxHealth;
      S.tray = Array.from({ length: 16 }, () => ({ die: clone(R(2) ? loot[R(loot.length)] : BASIC_DICE[R(BASIC_DICE.length)]), faceIdx: R(6), minion: false, coveredDie: null }));
      const e = S.encounter = clone(foes[R(foes.length)]);
      e.maxHealth = e.health; e.curHealth = 1 + R(e.health); e.curDOT = R(3) ? 0 : R(7); e.curHOT = R(4) ? 0 : R(4); e.curShield = R(2) ? 0 : R(12);
      e.quests = []; e.questsDone = []; e.minionsSpawned = 0; e.turnsActed = R(6); e.thaw = !R(8);
      initEnemyTurnState(e); if (e.kit) { e.turnsActed = 0; e.specialIdx = R(6); if (e.kit.phase2 && R(2)) e.phase = 2; }
      if (e.rule === 'brittle') e._brittle = !R(2);
      if (!R(3)) { const k = 1 + R(5); for (let j = 0; j < k; j++) { const c = S.tray[R(16)]; if (!c.minion) { c.coveredDie = c.die; c.minion = true; e.minionsSpawned++; } } }
      const want = R(9);
      while (S.path.length < want) { const o = [...Array(16).keys()].filter(i => canSelect(i) && !S.tray[i].minion); if (!o.length) break; S.path.push(o[R(o.length)]); }
      // a dangerous foe more often than not
      if (R(2) && e.dmg > 0) e.dmg += R(12);
      const o = pathOutlook(), say = o && !o.foeDead ? Math.max(0, (o.pv.dmg||0) - o.block) : null;
      const risk = playerLethalRisk(), snap = { klass: S.klass.id, foe: e.name, rule: e.rule || '', hp: S.health, max: S.maxHealth, block: S.playerBlock, dot: S.playerDOT, hot: S.playerHOT, relics: S.relics.join(), foeHp: e.curHealth, shield: e.curShield, foeDot: e.curDOT, mins: S.tray.filter(c => c.minion).length, path: S.path.map(i => { const f = pathFaceForIdx(i); return f.type + (f.value || ''); }).join(' ') };
      if (S.klass.pet && S.path.length) S.path = S.path.concat(petFetchSteps(S.path));
      let took = null; const oa = runEncounterAction;
      runEncounterAction = () => { const h = S.health; oa(); took = [h, h - S.health]; };
      let died = false; const o1 = onPlayerDefeated, o2 = onEncounterDefeated, o3 = endTurn;
      onPlayerDefeated = () => { died = true; S.screen = 'gameover'; }; onEncounterDefeated = () => {}; endTurn = () => {};
      startTurnTransition(); skipTransition();
      onPlayerDefeated = o1; onEncounterDefeated = o2; endTurn = o3; runEncounterAction = oa;
      if (say != null && took && !(e.curHealth <= 0 && S.relics.includes('spite_thorns'))) { /* reflected to death mid-turn: the rest of its turn never lands */ out.hits++; if (Math.min(say, took[0]) !== took[1] && say !== took[1]) out.wrongHit.push(Object.assign({ say, took }, snap)); }
      out.turns++; if (died) out.died++;
      if (died && !risk) out.missed.push(snap); if (!died && risk && !S.relics.includes('spite_thorns')) out.falseAlarm.push(Object.assign(snap, { risk }));
    }
    render = draw; return out;
  }, N);
  const show = a => a.slice(0, 4).map(x => JSON.stringify(x)).join('\n     ');
  console.log((res.turns === N && res.died > N * .05 ? 'ok   ' : 'FAIL ') + `played ${res.turns} random turns, ${res.died} of them deadly`);
  console.log((res.missed.length ? 'FAIL ' : 'ok   ') + `every deadly turn was warned about (${res.missed.length} missed)` + (res.missed.length ? '\n     ' + show(res.missed) : ''));
  console.log((res.falseAlarm.length ? 'FAIL ' : 'ok   ') + `no warning on a turn you survive (${res.falseAlarm.length} false)` + (res.falseAlarm.length ? '\n     ' + show(res.falseAlarm) : ''));
  console.log((res.wrongHit.length || res.hits < N * .3 ? 'FAIL ' : 'ok   ') + `the Next Turn plaque's number is what the hit takes (${res.hits} hits, ${res.wrongHit.length} wrong)` + (res.wrongHit.length ? '\n     ' + show(res.wrongHit) : ''));
  if (errors.length) console.log('FAIL page errors: ' + errors.slice(0, 3).join(' | '));
  await browser.close();
})();
