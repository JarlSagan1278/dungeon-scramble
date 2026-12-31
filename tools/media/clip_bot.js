// "Watch the bot think" clip (Dec 31, Jeremy: make the bot clip). A real Floor 1 fight with a planted puzzle tray
// (docs/release/social/puzzle_cards.json); the game's own path search (canSelect + computePathEffects, the same walk the
// balance bot and puzzle_find.js use) tries every path, and each new best one is drawn on the tray as it's found, with
// a running count; then the best path is played for the kill. Real numbers only.
// usage (from a scratch dir): node build.js --release && node tools/media/clip_bot.js [puzzle=17]
//   && python3 tools/media/frames_mk.py cast/clips/bot clip_bot 240
const L = require('./lib'); const fs = require('fs'), path = require('path');
const N = +(process.argv[2] || 17);
const Z = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../docs/release/social/puzzle_cards.json'), 'utf8')).filter(z => !z.path.some(i => /^(leech|dot|freeze|nullify)$/.test(z.plan[i][1])))[N - 1];
const SRC = fs.readFileSync(path.resolve(__dirname, 'clips.js'), 'utf8');
const PLANT = SRC.match(/const PLANT = (\(plan\) => \{[\s\S]*?\n\});/)[1];
const CSS = SRC.match(/const CSS = `([\s\S]*?)`;/)[1] + `
  #bot-meter{ position:fixed; left:50%; top:112px; transform:translateX(-50%); z-index:100000; width:max-content; text-align:center;
    background:#24170e; color:#f3e3c3; border:3px solid #0c0705; border-radius:12px; box-shadow:0 4px 0 #0c0705; font:700 18px/1.25 'Alegreya', Georgia, serif; padding:6px 14px; }
  #bot-meter b{ color:#ffd45a; font-size:22px; } .fo-quests-float{ display:none !important; }`;
(async () => {
  const b = await L.chromium.launch(); const DIR = 'cast/clips/bot'; fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 395, height: 769 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleRollTest', '1'); localStorage.setItem('dungeonScramblePC', '0'); localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
    document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#symbol-intro{display:none!important}'; document.head.appendChild(s); }); });
  await p.goto('file:///home/user/dungeon-scramble/dist/release/dungeon_scramble.html'); await L.sleep(1500);
  await L.seedMeta(p); await p.evaluate(() => { META.lifetime.runsPlayed = 12; saveMeta(); PREFS.fastTurns = false; render(); });
  await L.startRun(p, 'Dwarf', 'Armsmaster');
  for (let k = 0; k < 30; k++) { await L.midRun(p, { floorIdx: 0, routeStep: 1, loot: [0, 0, 0], relics: 0, hp: [20, 20], upg: 0 });
    if (await p.evaluate(() => S.screen === 'game' && S.encounter && S.encounter.type === 'Enemy' && !S.encounter.rule)) break; }
  for (let k = 0; k < 3; k++) { if (await p.locator('#room-callout').count()) { await p.click('#room-callout', { force: true }); await L.sleep(1500); } }
  // plant the tray, then walk every path the way the bot does and keep each new best (in the order the walk finds them)
  const run = await p.evaluate(({ z, src }) => { scrambleTray(true); S.needRoll = false; S.tray.forEach(c => { c.minion = false; c.coveredDie = null; });
    (new Function('plan', '(' + src + ')(plan)'))(z.plan.map(([i, t, v]) => [i, t, v, z.dice && z.dice[i]]));
    S.classAbilityUsed = true; S.encounter.quests = []; S.encounter.questsDone = [];
    const bests = [], samples = []; let n = 0, best = -1;
    const dfs = () => { if (S.path.length) { n++; const d = computePathEffects(S.path).totalDamage;
        if (d > best) { best = d; bests.push({ n, d, path: S.path.slice() }); } else if (n % 97 === 0) samples.push({ n, d, path: S.path.slice() }); }
      for (let i = 0; i < 16; i++) if (canSelect(i)) { S.path.push(i); dfs(); S.path.pop(); } };
    S.path = []; dfs(); S.path = [];
    S.encounter.maxHealth = Math.max(S.encounter.maxHealth, best); S.encounter.curHealth = best; render();
    return { total: n, best, bests, samples, foe: S.encounter.name }; }, { z: Z, src: PLANT });
  console.log('foe', run.foe, 'paths', run.total, 'best', run.best, 'improvements', run.bests.length, run.bests.map(x => x.d).join(','));
  await p.evaluate(css => { document.querySelectorAll('.coach-overlay, #tip-bubble, .tip-bubble, .src-chip, .relic-hint-chip').forEach(n => n.remove());
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    window.__cap = t => { let c = document.getElementById('howto-cap'); if (c) c.remove(); if (!t) return; c = document.createElement('div'); c.id = 'howto-cap'; c.textContent = t; document.body.appendChild(c); };
    window.__meter = h => { let c = document.getElementById('bot-meter'); if (!h) { if (c) c.remove(); return; } if (!c) { c = document.createElement('div'); c.id = 'bot-meter'; document.body.appendChild(c); } c.innerHTML = h; };
    window.__show = pth => { S.path = pth.slice(); renderPathOnly(); };
    window.__end = html => { const d = document.createElement('div'); d.id = 'howto-end'; d.innerHTML = html; document.body.appendChild(d); }; }, CSS);
  await L.sleep(900);
  const frames = [], ev = []; const cdp = await ctx.newCDPSession(p);
  cdp.on('Page.screencastFrame', async f => { const i = frames.length; fs.writeFileSync(`${DIR}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')); frames.push(f.metadata.timestamp); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1, maxWidth: 790, maxHeight: 1538 });
  await L.sleep(300); const T0 = Date.now() / 1000; const mark = t => ev.push([t, +(Date.now() / 1000 - T0).toFixed(2)]);
  const cap = t => p.evaluate(t => window.__cap(t), t); const meter = h => p.evaluate(h => window.__meter(h), h); const show = x => p.evaluate(x => window.__show(x), x);
  const fmt = n => n.toLocaleString('en-US');
  await cap('Our balance bot tries every path'); mark('hook'); await L.sleep(700);
  // each new best, with a few of the paths tried between them flashing past
  const B = run.bests.filter(x => x.d > 0);
  for (let k = 0; k < B.length; k++) { const x = B[k];
    const between = run.samples.filter(s => s.n < x.n && s.n > (k ? B[k - 1].n : 0)).slice(-3);
    for (const s of between) { await show(s.path); await meter(`Paths tried: <b>${fmt(s.n)}</b> &middot; best so far: <b>${k ? B[k - 1].d : 0}</b>`); await L.sleep(110); }
    await show(x.path); await meter(`Paths tried: <b>${fmt(x.n)}</b> &middot; best so far: <b>${x.d}</b>`); mark('best ' + x.d); await L.sleep(k < 3 ? 380 : 520); }
  const tail = run.samples.filter(s => s.n > B[B.length - 1].n); const step = Math.max(1, Math.floor(tail.length / 8));
  for (let k = 0; k < tail.length; k += step) { await show(tail[k].path); await meter(`Paths tried: <b>${fmt(tail[k].n)}</b> &middot; best so far: <b>${run.best}</b>`); await L.sleep(110); }
  await meter(`Paths tried: <b>${fmt(run.total)}</b> &middot; best: <b>${run.best}</b>`); mark('done');
  await p.evaluate(() => { S.path = []; renderPathOnly(); }); await cap(`${fmt(run.total)} paths. One kills it.`); await L.sleep(1300);
  await cap('It plays the best one'); for (const i of B[B.length - 1].path) { await L.tapDie(p, i); await L.sleep(300); } mark('best drawn'); await L.sleep(600); await cap('');
  await meter(''); await p.click('#resolve-btn', { force: true }); mark('go');
  const t1 = Date.now(); while (Date.now() - t1 < 12000) { if (await p.evaluate(() => S.encounter && S.encounter.curHealth <= 0)) break; await L.sleep(60); }
  mark('down'); // the kill is logged before the hp bar drains: wait for the knockout on screen
  const t2 = Date.now(); while (Date.now() - t2 < 8000) { if (await p.evaluate(() => !S.transitioning)) break; await L.sleep(60); } mark('settled'); await L.sleep(900);
  await p.evaluate(h => window.__end(h), `<b>The bot tries ${fmt(run.total)}.<br>You get one turn.</b><span>Dungeon Scramble &middot; free to try, link in bio</span>`); mark('end card'); await L.sleep(2400);
  await cdp.send('Page.stopScreencast'); fs.writeFileSync(`${DIR}/times.json`, JSON.stringify(frames)); fs.writeFileSync(`${DIR}/events.json`, JSON.stringify(ev));
  console.log('frames', frames.length, 'seconds', (frames[frames.length - 1] - frames[0]).toFixed(1), JSON.stringify(ev));
  await ctx.close(); await b.close(); })();
