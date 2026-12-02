// How to play in ~18 s (Dec 2, Jeremy: "do 1": a Reddit reader couldn't read the idea from the clip). One real turn on a
// phone with a planned tray, captions pinned over the room step by step: roll, draw one path, each die acts in order,
// Boost doubles the next, Block soaks the next hit, the total shows before Go, then the foe falls and the tagline.
// node build.js --release, then from a scratch dir: node tools/media/howto.js && python3 tools/media/frames_mk.py cast/howto howto
// -> docs/release/media/howto.mp4 (790x1538) + howto.gif
const L = require('./lib'); const fs = require('fs');
const DIR = 'cast/howto';
// the planned path, row-major tray indices: Hit 2, Hit 2, Combo 2 (grows with the Hits beside it), Boost, Hit 2 (doubled), Block 2
const PLAN = [[12, 'hit', 2], [13, 'hit', 2], [9, 'combo', 2], [10, 'boost', null], [11, 'hit', 2], [15, 'block', 2]];
const CAPS = [
  ['Each turn, roll 16 dice', 1700],
  ['Draw ONE path through them', 0],
  ['Each die you step on acts, in order', 0],
  ['Boost doubles the next die', 0],
  ['Block soaks the foe’s next hit', 0],
  ['The total shows before you commit', 1500],
];
(async () => {
  const b = await L.chromium.launch();
  fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 395, height: 769 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleRollTest', '1'); localStorage.setItem('dungeonScramblePC', '0'); localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
    document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#symbol-intro{display:none!important}'; document.head.appendChild(s); }); });
  await p.goto('file:///home/user/dungeon-scramble/dist/release/dungeon_scramble.html'); await L.sleep(1500);
  await L.seedMeta(p); await p.evaluate(() => { META.renown = 600; META.lifetime.runsPlayed = 12; saveMeta(); PREFS.fastTurns = false; render(); });
  await L.startRun(p, 'Dwarf', 'Armsmaster');
  for (let k = 0; k < 20; k++) {
    await L.midRun(p, { floorIdx: 0, routeStep: 1, loot: [0, 0, 0], relics: 0, hp: [20, 20], upg: 0 });
    if (await p.evaluate(() => S.screen === 'game' && S.encounter && S.encounter.type === 'Enemy' && !S.encounter.rule)) break;
  }
  // plant the planned faces, then size the foe so the path is exactly lethal
  const dmg = await p.evaluate((PLAN) => {
    scrambleTray(true); // roll first (it re-rolls every face), then plant the plan over it
    const all = [...BASIC_DICE, ...ALLOY, ...GILDED, ...ORIGINS.flatMap(o => o.dice || [])].filter(d => d && d.faces);
    PLAN.forEach(([i, type, v]) => { const d = all.find(d => d.faces.some(f => f.type === type && (v == null || f.value === v)));
      if (!d) throw new Error('no die with ' + type + ' ' + v); const c = S.tray[i]; c.die = d; c.faceIdx = d.faces.findIndex(f => f.type === type && (v == null || f.value === v)); c.blank = false; c.minion = false; c.spent = false; });
    S.tray.forEach((c, i) => { if (!PLAN.some(x => x[0] === i) && currentFace(c).type === 'blank') { const d = BASIC_DICE[0]; c.die = d; c.faceIdx = 0; c.blank = false; } }); // fewer blanks: a busier, clearer tray
    const e = computePathEffects(PLAN.map(x => x[0])); const enc = S.encounter;
    enc.maxHealth = Math.max(enc.maxHealth, e.totalDamage); enc.curHealth = e.totalDamage; S.health = 20;
    S.needRoll = true; render(); return e.totalDamage;
  }, PLAN);
  console.log('path damage', dmg);
  for (let k = 0; k < 3; k++) { if (await p.locator('#room-callout').count()) { await p.click('#room-callout', { force: true }); await L.sleep(1500); } }
  await p.evaluate(() => { document.querySelectorAll('.coach-overlay, #tip-bubble, .tip-bubble, .src-chip, .relic-hint-chip').forEach(n => n.remove());
    const st = document.createElement('style'); st.textContent = `
      #howto-cap{ position:fixed; left:50%; top:58px; transform:translateX(-50%); z-index:100000; width:max-content; max-width:360px; text-align:center;
        background:#fff1d6; color:#2a1608; border:3px solid #0c0705; border-radius:14px; box-shadow:0 5px 0 #0c0705, 0 10px 24px rgba(0,0,0,.55);
        font:700 23px/1.2 'Alegreya', Georgia, serif; padding:9px 16px 10px; pointer-events:none; }
      #howto-cap.pop{ animation:howto-pop .32s cubic-bezier(.2,1.6,.4,1) both; }
      @keyframes howto-pop{ from{ transform:translateX(-50%) scale(.6) rotate(-3deg); opacity:0; } to{ transform:translateX(-50%) scale(1) rotate(0); opacity:1; } }
      #howto-end{ position:fixed; inset:0; z-index:100001; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px;
        background:rgba(12,7,5,.97); animation:howto-fade .45s ease both; text-align:center; }
      #howto-end b{ font:400 38px/1.15 'Metamorphous', serif; color:#ffd75e; -webkit-text-stroke:1.5px #0c0705; paint-order:stroke fill; text-shadow:0 4px 0 #0c0705; padding:0 18px; }
      #howto-end span{ font:700 19px 'Alegreya', Georgia, serif; color:#fff1d6; }
      @keyframes howto-fade{ from{ opacity:0; } to{ opacity:1; } }`;
    document.head.appendChild(st);
    window.__cap = (t) => { let c = document.getElementById('howto-cap'); if (c) c.remove(); if (!t) return; c = document.createElement('div'); c.id = 'howto-cap'; c.className = 'pop'; c.textContent = t; document.body.appendChild(c); };
    window.__end = () => { const d = document.createElement('div'); d.id = 'howto-end'; d.innerHTML = '<b>Draw one path.<br>Every step counts.</b><span>Dungeon Scramble · free demo on itch.io</span>'; document.body.appendChild(d); };
  });
  await L.sleep(700);
  // record
  const frames = []; const cdp = await ctx.newCDPSession(p);
  cdp.on('Page.screencastFrame', async f => { const i = frames.length; fs.writeFileSync(`${DIR}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')); frames.push(f.metadata.timestamp); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1, maxWidth: 790, maxHeight: 1538 });
  await L.sleep(300);
  const cap = t => p.evaluate(t => window.__cap(t), t);
  await cap(CAPS[0][0]); await L.sleep(900);
  const lid = await p.locator('#chest-lid').boundingBox();
  if (lid) { const x = lid.x + lid.width / 2, y = lid.y + lid.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 6; k++) { await p.mouse.move(x + k * 3, y - k * 22); await L.sleep(12); } await p.mouse.up(); }
  await L.sleep(1300);
  // taps, each caption on the step it explains
  const capAt = { 0: 1, 2: 2, 3: 3, 5: 4 };
  for (const [k, [i]] of PLAN.entries()) {
    if (capAt[k] != null) { await cap(CAPS[capAt[k]][0]); await L.sleep(k === 0 ? 900 : 700); }
    await L.tapDie(p, i); await L.sleep(k === 4 ? 1100 : 650);
  }
  await L.sleep(500); await cap(CAPS[5][0]); await L.sleep(CAPS[5][1]);
  await cap('Go!'); await L.sleep(350); await cap('');
  await p.click('#resolve-btn', { force: true });
  let downAt = null; const t0 = Date.now();
  while (Date.now() - t0 < 9000) { if (await p.evaluate(() => S.encounter && S.encounter.curHealth <= 0)) { downAt = Date.now(); break; } await L.sleep(50); }
  await L.sleep(900); await p.evaluate(() => window.__end()); await L.sleep(2200);
  await cdp.send('Page.stopScreencast'); fs.writeFileSync(`${DIR}/times.json`, JSON.stringify(frames));
  console.log('frames', frames.length, 'seconds', (frames[frames.length - 1] - frames[0]).toFixed(1), 'foe down', !!downAt);
  await b.close();
})();
