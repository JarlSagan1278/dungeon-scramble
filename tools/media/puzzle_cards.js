// Path puzzle cards (Dec 31, Jeremy: still-picture puzzles for posts): each tray in docs/release/social/puzzle_cards.json
// (puzzle_find.js with OUT=...) is planted in a real Floor 1 fight with the foe's health set to the answer, then
// photographed twice: the puzzle, and the answer with the path tapped in. tools/media/puzzle_cards_mk.py makes the 4:5 cards.
// usage: node build.js --release && node tools/media/puzzle_cards.js [first=1] [last=all]
const fs = require('fs'), path = require('path'); const L = require('./lib');
const SRC = path.resolve(__dirname, '../../docs/release/social/puzzle_cards.json'), OUT = L.OUT + 'puzzles/';
const PLANT = require('fs').readFileSync(path.resolve(__dirname, 'clips.js'), 'utf8').match(/const PLANT = (\(plan\) => \{[\s\S]*?\n\};)/)[1].replace(/;\s*$/, '');
const ALL = JSON.parse(fs.readFileSync(SRC, 'utf8')).filter(z => !z.path.some(i => /^(leech|dot|freeze|nullify)$/.test(z.plan[i][1]))); const A = +(process.argv[2] || 1), B = +(process.argv[3] || ALL.length);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await L.chromium.launch();
  for (let n = A; n <= B; n++) { const z = ALL[n - 1];
    const ctx = await b.newContext({ viewport: { width: 395, height: 769 }, deviceScaleFactor: 3 }); const p = await ctx.newPage();
    p.on('pageerror', e => console.log(n, 'PAGEERR', e.message));
    await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleRollTest', '1'); localStorage.setItem('dungeonScramblePC', '0'); localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#symbol-intro,#tip-bubble,.ability-coach,.fo-quests-float{display:none!important}'; document.head.appendChild(s); }); });
    await p.goto('file:///home/user/dungeon-scramble/dist/release/dungeon_scramble.html'); await L.sleep(1500);
    await L.seedMeta(p); await p.evaluate(() => { META.lifetime.runsPlayed = 12; saveMeta(); PREFS.fastTurns = false; render(); });
    await L.startRun(p, 'Dwarf', 'Armsmaster');
    for (let k = 0; k < 30; k++) { await L.midRun(p, { floorIdx: 0, routeStep: 1, loot: [0, 0, 0], relics: 0, hp: [20, 20], upg: 0 });
      if (await p.evaluate(() => S.screen === 'game' && S.encounter && S.encounter.type === 'Enemy' && !S.encounter.rule)) break; }
    for (let k = 0; k < 3; k++) { if (await p.locator('#room-callout').count()) { await p.click('#room-callout', { force: true }); await L.sleep(1500); } }
    const info = await p.evaluate(({ z, src }) => { scrambleTray(true); S.needRoll = false; S.tray.forEach(c => { c.minion = false; c.coveredDie = null; });
      const plan = z.plan.map(([i, t, v]) => [i, t, v, z.dice && z.dice[i]]); (new Function('plan', '(' + src + ')(plan)'))(plan);
      S.classAbilityUsed = true; S.path = z.path.slice(); const d = computePathEffects(S.path).totalDamage; S.path = [];
      S.encounter.maxHealth = Math.max(S.encounter.maxHealth, d); S.encounter.curHealth = d; render(); return { dmg: d, foe: S.encounter.name }; }, { z, src: PLANT });
    await L.sleep(1200); await p.screenshot({ path: OUT + `p${n}_q.png` });
    for (const i of z.path) { await L.tapDie(p, i); await L.sleep(350); } await L.sleep(900);
    const shown = await p.evaluate(() => computePathEffects(S.path).totalDamage);
    const sum = await p.evaluate(() => computePathSteps(S.path).filter(st => st.dmg > 0).map(st => st.dmg));
    const steps = await p.evaluate(() => { const st = computePathSteps(S.path); return S.path.map((i, k) => { const f = pathFaceForIdx(i); const x = st.find(s => s.idx === i) || {}; return { type: f.type, v: f.value || 0, dmg: x.dmg || 0 }; }); });
    const faces = [...new Set(z.plan.map(x => x[1]))];
    await p.screenshot({ path: OUT + `p${n}_a.png` });
    fs.writeFileSync(OUT + `p${n}.json`, JSON.stringify({ n, dmg: info.dmg, foe: info.foe, dice: z.path.length, shown, sum, faces, steps }));
    console.log(`p${n}: ${info.foe} ${info.dmg} hp, answer ${z.path.length} dice shows ${shown}${shown !== z.dmg ? '  MISMATCH ' + z.dmg : ''}`);
    await ctx.close(); }
  await b.close(); })();
