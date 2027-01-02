// Browser path puzzle export (Jan 2, 2027): plants each card puzzle (docs/release/social/puzzle_cards.json, the same list
// and order as the posted cards, puzzle_cards.js) in the release build, records every die (face, value, colour), and
// checks tools/web/puzzle_rules.js against the game's canSelect + computePathEffects on EVERY legal path. Any mismatch
// fails. Writes docs/release/puzzle_site/puzzles.json and icons.json.
// usage: node build.js --release && node tools/web/puzzle_export.js
const fs = require('fs'), path = require('path'); const L = require('../media/lib');
const R = path.resolve(__dirname, '../..'), OUT = path.join(R, 'docs/release/puzzle_site');
const PLANT = fs.readFileSync(path.join(R, 'tools/media/clips.js'), 'utf8').match(/const PLANT = (\(plan\) => \{[\s\S]*?\n\};)/)[1].replace(/;\s*$/, '');
const ALL = JSON.parse(fs.readFileSync(path.join(R, 'docs/release/social/puzzle_cards.json'), 'utf8')).filter(z => !z.path.some(i => /^(leech|dot|freeze|nullify)$/.test(z.plan[i][1])));
const RULES = fs.readFileSync(path.join(__dirname, 'puzzle_rules.js'), 'utf8');
(async () => {
  const b = await L.chromium.launch(); const ctx = await b.newContext({ viewport: { width: 395, height: 769 } }); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleRollTest', '1'); localStorage.setItem('dungeonScramblePC', '0'); localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
  await p.goto('file://' + path.join(R, 'dist/release/dungeon_scramble.html')); await L.sleep(1500);
  await L.seedMeta(p); await p.evaluate(() => { META.lifetime.runsPlayed = 12; saveMeta(); render(); });
  await L.startRun(p, 'Dwarf', 'Armsmaster');
  for (let k = 0; k < 30; k++) { await L.midRun(p, { floorIdx: 0, routeStep: 1, loot: [0, 0, 0], relics: 0, hp: [20, 20], upg: 0 });
    if (await p.evaluate(() => S.screen === 'game' && S.encounter && S.encounter.type === 'Enemy' && !S.encounter.rule)) break; }
  await p.evaluate(RULES);
  const icons = await p.evaluate(() => ICON_SVG);
  const out = [];
  for (let n = 1; n <= ALL.length; n++) { const z = ALL[n - 1];
    const r = await p.evaluate(({ z, src }) => { scrambleTray(true); S.needRoll = false; S.tray.forEach(c => { c.minion = false; c.coveredDie = null; });
      const plan = z.plan.map(([i, t, v]) => [i, t, v, z.dice && z.dice[i]]); (new Function('plan', '(' + src + ')(plan)'))(plan); S.classAbilityUsed = true;
      if ((S.relics && S.relics.length) || S.pendingFreeBoost) return { err: 'relic or free Boost in play' };
      const tray = S.tray.map((c, i) => { const f = getFaceForIdx(i); return { type: f.type, value: f.value || 0, cat: c.die.cat, name: c.die.name }; });
      let paths = 0, bad = [], best = 0, hits = 0; const target = (() => { S.path = z.path.slice(); const d = computePathEffects(S.path).totalDamage; S.path = []; return d; })();
      const walk = pa => { for (let j = 0; j < 16; j++) { S.path = pa; const real = canSelect(j), mine = PuzzleRules.canStep(tray, pa, j);
          if (real !== mine) { if (bad.length < 5) bad.push(['move', pa.slice(), j, real, mine]); continue; }
          if (!real) continue; const np = pa.concat(j); S.path = np; const d = computePathEffects(np).totalDamage, m = PuzzleRules.damage(tray, np); paths++;
          if (d !== m && bad.length < 5) bad.push(['dmg', np, d, m]); if (d > best) best = d; if (d === target) hits++; walk(np); } };
      walk([]); S.path = [];
      return { tray, target, paths, bad, best, hits, foe: S.encounter.name }; }, { z, src: PLANT });
    if (r.err || r.bad.length) { console.log('puzzle', n, 'FAIL', r.err || JSON.stringify(r.bad)); process.exitCode = 1; continue; }
    out.push({ n, foe: r.foe, target: r.target, tray: r.tray, answer: z.path, paths: r.paths, exact: r.hits, best: r.best });
    console.log(`puzzle ${n}: ${r.foe} ${r.target}, ${r.paths} paths all match, ${r.hits} deal exactly ${r.target}, best ${r.best}`); }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'puzzles.json'), JSON.stringify(out));
  fs.writeFileSync(path.join(OUT, 'icons.json'), JSON.stringify(icons));
  await b.close(); })();
