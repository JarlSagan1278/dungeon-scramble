// Puzzle Friday finder (Dec 12, Jeremy: weekly "Can you find the kill?" clips). Rolls real trays, walks every legal path
// (the game's own canSelect and computePathEffects, no Skill, no Swap/Reroll), and keeps trays where ONE path deals the
// most damage, using 5+ dice, clearly ahead of the next best. The foe's health is set to that number, so there is one
// clean answer. Writes docs/release/social/puzzles.json, which clips.js reads as puzzle1, puzzle2, ...
// usage: node build.js --release && node tools/media/puzzle_find.js [count=6] [trays=400]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const COUNT = +(process.argv[2] || 6), TRAYS = +(process.argv[3] || 400), MIN = +(process.env.MIN || 8);
const OUT = process.env.OUT || path.resolve(__dirname, '../../docs/release/social/puzzles.json'); // Dec 29: OUT=file to look at new finds without replacing puzzles.json
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('file://' + path.resolve(__dirname, '../../dist/release/dungeon_scramble.html')); await p.waitForTimeout(800);
  p.on('console', m => console.log('page:', m.text()));
  const found = await p.evaluate(({ COUNT, TRAYS, MIN }) => {
    META.lifetime.victories = 1; newGame('dwarf', 'armsmaster');
    const kit = () => { S.tray.forEach(c => { if (c.die.cat === 'attack' || c.die.cat === 'maneuver') c.die = Object.assign({}, basic(c.die.cat, 2)); });
      pickN(S.tray.map((c, i) => i).filter(i => S.tray[i].die.cat !== 'origin'), 3).forEach((i, k) => { S.tray[i].die = pickN(k < 2 ? GILDED : ALLOY, 1)[0]; }); }; // mid-run dice: upgraded basics + 3 loot dice
    const out = []; const why = {}; const no = k => { why[k] = (why[k] || 0) + 1; };
    for (let t = 0; t < TRAYS && out.length < COUNT * 3; t++) {
      if (t % 10 === 0) kit(); scrambleTray(true); S.path = []; S.classAbilityUsed = true; S.pendingFreeBoost = 0;
      S.tray.forEach(c => { c.minion = false; c.coveredDie = null; c.spent = false; });
      const faces = S.tray.map(c => currentFace(c));
      if (faces.some(f => /^(swap|reroll|fumble)$/.test(f.type))) { no('swap'); continue; }
      const best = [], all = []; let nodes = 0;
      const dfs = () => {
        if (++nodes > 150000) return;
        if (S.path.length) { const d = computePathEffects(S.path).totalDamage; all.push(d); best.push([d, S.path.slice()]); }
        for (let i = 0; i < 16; i++) if (canSelect(i)) { S.path.push(i); dfs(); S.path.pop(); }
      };
      dfs(); S.path = [];
      if (nodes > 150000) { no('big'); continue; }
      best.sort((x, y) => y[0] - x[0] || x[1].length - y[1].length);
      const top = best[0][0], ties = best.filter(x => x[0] === top), second = (best.find(x => x[0] < top) || [0])[0];
      // one answer (paths that are the same dice in another order count once), 5+ dice, a real gap to the runner-up
      const core = pth => computePathSteps(pth).filter(st => st.dmg > 0 || st.type === 'boost').map(st => st.idx).sort((a, c) => a - c).join(','); // the dice that make the damage
      const uniq = new Set(ties.map(x => core(x[1])));
      if (uniq.size !== 1) { no('ties'); continue; } if (ties[0][1].length < 5) { no('short'); continue; } if (ties[0][1].length > 8) { no('long'); continue; } if (top < MIN) { no('low:' + top); continue; } if (top - second < 1) { no('gap'); continue; }
      out.push({ dmg: top, second, paths: best.length, path: ties[0][1],
        plan: faces.map((f, i) => [i, f.type, f.value == null ? null : f.value]), dice: S.tray.map(c => c.die.name) });
    }
    console.log(JSON.stringify(why)); return out;
  }, { COUNT, TRAYS, MIN });
  await b.close();
  // the hardest-looking first: many possible paths, small gap to the runner-up
  found.sort((a, c) => (c.paths / (c.dmg - c.second)) - (a.paths / (a.dmg - a.second)));
  const pick = found.slice(0, COUNT).sort((a, c) => a.path.length - c.path.length || c.dmg - a.dmg); // easiest to read first
  fs.writeFileSync(OUT, JSON.stringify(pick, null, 1));
  pick.forEach((x, k) => console.log(`puzzle${k + 1}: ${x.dmg} damage with ${x.path.length} dice (next best ${x.second}, ${x.paths} paths possible) path ${x.path.join('-')}`));
  console.log(`${found.length} candidates, wrote ${pick.length} to ${OUT}`);
})();
