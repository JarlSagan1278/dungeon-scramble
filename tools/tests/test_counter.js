// The path counter must tell the truth (Dec 11, Jeremy: "new ways to check for bugs or incorrect interactions").
// Random-but-legal games for every class (random origins, random relic sets, one run with every relic) and, at each Go,
// compares what the counter showed (its number on screen and the heal/block/D.O.T./H.O.T. chips) with what the path
// then actually did, die by die (applyPathStep), and with what the foe actually lost (health + Shield).
// Turns whose path stepped on a Minion-covered die are left out: the real face is hidden on purpose until it resolves.
// usage: node build.js && node tools/tests/test_counter.js [games-per-class=2] [ticks=700]   (prints ok/FAIL lines)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const FILE = path.resolve(__dirname, '../../dist/dungeon_scramble.html');
const GAMES = +(process.argv[2] || 2), TICKS = +(process.argv[3] || 700);
const CLASSES = ['armsmaster', 'guard', 'dungeoneer', 'arcanist', 'medic', 'trickster', 'ranger', 'alchemist', 'engineer', 'knuckleduster'];
const ORIGINS = ['dwarf', 'gnome', 'halfling', 'pixie'];

// Wraps the turn functions once the page has loaded: records the counter at Go, then sums what each die did.
const OBSERVE = () => {
  window.__ct = { turns: [], cur: null };
  const num = v => { const n = parseFloat(String(v || '').replace(/[^\d.\-]/g, '')); return isNaN(n) ? null : n; };
  const oEnd = endTurnButton;
  endTurnButton = function () {
    if (S.encounter && !S.transitioning) {
      try { renderPathOnly(); } catch (e) {}
      const p = computePathEffects(typeof previewPathIdx === 'function' ? previewPathIdx() : S.path), el = document.querySelector('.path-counter-float .pcf-num');
      window.__ct.shown = { path: S.path.slice(), dmg: p.totalDamage, dom: el ? num(el.textContent) : null, block: p.blockGain, heal: p.healGain,
        dot: p.dotToEncounter, hot: p.hotToPlayer, covered: S.path.some(i => S.tray[i] && (S.tray[i].minion || S.tray[i].coveredDie)),
        klass: S.klass.id, relics: (S.relics || []).slice(), rule: S.encounter.rule || null, foe: S.encounter.name };
    }
    return oEnd.apply(this, arguments);
  };
  const oStart = startTurnTransition;
  startTurnTransition = function () {
    const sh = window.__ct.shown; window.__ct.shown = null;
    const e = S.encounter;
    window.__ct.cur = sh ? Object.assign({}, sh, { fullPath: S.path.slice(), fetched: S.path.length - sh.path.length,
      hp0: e.curHealth, sh0: e.curShield || 0, sum: { dmg: 0, block: 0, heal: 0, dot: 0, hot: 0 } }) : null;
    return oStart.apply(this, arguments);
  };
  const oStep = applyPathStep;
  applyPathStep = function (st) {
    const c = window.__ct.cur;
    if (c) { c.sum.dmg += st.dmg || 0; c.sum.block += st.blockGain || 0; c.sum.heal += st.healGain || 0; c.sum.dot += st.dotToEncounter || 0; c.sum.hot += st.hotToPlayer || 0;
      if (st.revealIdx != null) c.covered = true; }
    return oStep.apply(this, arguments);
  };
  const oFin = finishPlayerPath;
  finishPlayerPath = function () {
    const c = window.__ct.cur, e = S.encounter;
    if (c && e) { c.foeLoss = (c.hp0 - e.curHealth) + (c.sh0 - (e.curShield || 0)); window.__ct.turns.push(c); }
    window.__ct.cur = null;
    return oFin.apply(this, arguments);
  };
};

// Random legal play (tools/sim.js's bot, with longer paths so Boost chains, Combos and relic riders come up).
const TICK = () => {
  if (typeof S === 'undefined' || !S) return { done: false };
  if (/^(victory|gameover|demoEnd|unlock)$/.test(S.screen)) return { done: true, result: S.screen };
  if (S.needRoll && S.screen === 'game' && !S.transitioning) { scrambleRoll(0, -1); return { done: false }; }
  if (S.transitioning) { skipTransition(); return { done: false }; }
  const any = a => a[Math.floor(Math.random() * a.length)];
  if (S.lootChoice && S.lootChoice.final) { openFinalChest(); return { done: false }; }
  if (S.lootChoice) { chooseLoot(any(S.lootChoice.options)); return { done: false }; }
  if (S.shrineChoice) { chooseShrineOption(any(S.shrineChoice.options)); return { done: false }; }
  if (S.relicChoice) { chooseRelic(any(S.relicChoice.options)); return { done: false }; }
  if (S.shrineResult) { continueFromShrine(); return { done: false }; }
  if (S.pendingLootDie) { swapInLootDie(Math.floor(Math.random() * 16)); return { done: false }; }
  if (S.screen === 'camp') { if (!S.campRested && Math.random() < 0.7) { campRest(); return { done: false }; } campLeave(); return { done: false }; }
  if (S.forkChoice) { pickForkDoor(Math.random() < 0.5 ? 0 : 1); return { done: false }; }
  if (S.screen === 'shrine') { if (!S.relicChoice && !S.lootChoice && !S.pendingLootDie) applyShrineBoon(S.encounter); return { done: false }; }
  if (S.screen === 'game') {
    if (!S.classAbilityUsed && (S.klass.convertTo || S.klass.skill) && Math.random() < 0.5) {
      useClassAbility(Math.floor(Math.random() * 16)); for (let k = 0; k < 6 && S.trayAct; k++) toggleSelect(Math.floor(Math.random() * 16)); if (S.trayAct) cancelTrayAct(); }
    const maxLen = 1 + Math.floor(Math.random() * 8);
    for (let n = 0; S.path.length < maxLen && n < 30; n++) {
      const legal = []; for (let i = 0; i < 16; i++) if (canSelect(i)) legal.push(i);
      if (!legal.length) break;
      toggleSelect(any(legal)); for (let k = 0; k < 6 && S.trayAct; k++) toggleSelect(Math.floor(Math.random() * 16)); if (S.trayAct) cancelTrayAct();
    }
    endTurnButton(); return { done: false };
  }
  return { done: false };
};

(async () => {
  const browser = await chromium.launch();
  const errors = [], turns = [];
  const plays = [];
  for (const k of CLASSES) for (let g = 0; g < GAMES; g++) plays.push({ k, o: ORIGINS[(CLASSES.indexOf(k) + g) % 4], relics: g === 0 ? 'none' : 'some' });
  plays.push({ k: 'arcanist', o: 'gnome', relics: 'all' }, { k: 'ranger', o: 'dwarf', relics: 'all' }, { k: 'dungeoneer', o: 'pixie', relics: 'all' });
  for (const pl of plays) {
    const page = await browser.newPage({ viewport: { width: 395, height: 769 } });
    page.on('pageerror', e => errors.push(`${pl.k}: ${e.message}`));
    await page.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
    await page.goto('file://' + FILE);
    await page.evaluate(({ k, o, relics }) => {
      META.lifetime.victories = 1; META.lifetime.bestFloorReached = 3; META.achievements['origin_duo'] = { date: Date.now() };
      newGame(o, k);
      const ids = RELICS.map(r => r.id).sort(() => Math.random() - 0.5);
      (relics === 'all' ? ids : relics === 'some' ? ids.slice(0, 2 + Math.floor(Math.random() * 4)) : []).forEach(id => grantRelic(id, { silent: true }));
    }, pl);
    await page.evaluate(OBSERVE);
    for (let t = 0; t < TICKS; t++) { let r; try { r = await page.evaluate(TICK); } catch (e) { errors.push(`${pl.k}: ${e.message}`); break; } if (r.done) break; }
    const got = await page.evaluate(() => window.__ct.turns);
    got.forEach(x => { x.play = `${pl.o}/${pl.k}/${pl.relics}`; turns.push(x); });
    await page.close();
  }
  await browser.close();

  const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
  const seen = turns.filter(t => !t.covered);
  const off = (a, b) => Math.abs((a || 0) - (b || 0)) > 1e-6;
  const show = (list, f) => list.slice(0, 4).map(t => `\n       ${t.play} vs ${t.foe}${t.rule ? ' [' + t.rule + ']' : ''}${t.relics.length ? ' relics ' + t.relics.join(',') : ''}: ${f(t)}`).join('');
  console.log(`${turns.length} turns checked (${turns.length - seen.length} left out: a Minion-covered die in the path)`);
  // 1. the number on screen is the preview's number
  const dom = seen.filter(t => t.dmg > 0 && t.dom != null && off(t.dom, Math.round(t.dmg * 10) / 10));
  ok(!dom.length, `the counter on screen shows the preview's damage (${dom.length} off)` + show(dom, t => `screen ${t.dom}, preview ${t.dmg}`));
  // 2. the preview matches what the path's own dice then did (Fetch turns counted separately)
  const plain = seen.filter(t => !t.fetched);
  for (const [key, name] of [['dmg', 'damage'], ['block', 'Block'], ['heal', 'Heal'], ['dot', 'D.O.T.'], ['hot', 'H.O.T.']]) {
    const bad = plain.filter(t => off(t[key], t.sum[key]));
    ok(!bad.length, `${name} on the counter = ${name} the path dealt (${bad.length} of ${plain.length} turns off)` + show(bad, t => `showed ${t[key]}, did ${t.sum[key]} (path ${t.path.join('-')})`));
  }
  // 3. the damage the dice dealt is what the foe lost (health + Shield)
  const foe = seen.filter(t => off(t.sum.dmg, t.foeLoss));
  ok(!foe.length, `damage dealt = health + Shield the foe lost (${foe.length} off)` + show(foe, t => `dealt ${t.sum.dmg}, foe lost ${t.foeLoss}`));
  // 4. Ranger: Fetch adds dice after Go, which the counter can't show yet
  const fetch = seen.filter(t => t.fetched);
  const fetchOff = fetch.filter(t => off(t.dmg, t.sum.dmg) || off(t.block, t.sum.block) || off(t.heal, t.sum.heal));
  ok(!fetchOff.length, `Ranger Fetch turns: counter = result (${fetchOff.length} of ${fetch.length} turns off)` + show(fetchOff, t => `showed ${t.dmg} dmg/${t.block} block, did ${t.sum.dmg}/${t.sum.block} (+${t.fetched} fetched)`));
  ok(!errors.length, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
})();
