// Loot tumble clip (Dec 5, for Sharing Saturday / Bluesky): an Overkill fight's last hit, then the chest opens and three
// loot dice tumble out as 3D cubes, land on a face and roll onto their tiles. Phone, release build.
// node build.js --release, then from a scratch dir: node tools/media/clip_tumble.js && python3 tools/media/frames_mk.py cast/tumble clip_tumble 240
// (also writes cast/tumble/still.png: the dice mid-flight, for places that take a still)
const L = require('./lib'); const fs = require('fs');
const DIR = 'cast/tumble';
(async () => {
  const b = await L.chromium.launch();
  fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 395, height: 769 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.addInitScript(() => { try { ['dungeonScrambleRollTest', 'dungeonScrambleTumble'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('dungeonScramblePC', '0'); localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
    document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#symbol-intro{display:none!important}'; document.head.appendChild(s); }); });
  await p.goto('file:///home/user/dungeon-scramble/dist/release/dungeon_scramble.html'); await L.sleep(1500);
  await L.seedMeta(p); await p.evaluate(() => { META.renown = 600; META.lifetime.runsPlayed = 12; META.lootHelpShown = 9; saveMeta(); PREFS.fastTurns = false; render(); });
  await L.startRun(p, 'Pixie', 'Arcanist');
  for (let k = 0; k < 20; k++) {
    await L.midRun(p, { floorIdx: 1, routeStep: 1, loot: [1, 1, 0], relics: 1, hp: [20, 24], upg: 2 });
    if (await p.evaluate(() => S.screen === 'game' && S.encounter && S.encounter.type === 'Enemy' && !S.encounter.rule)) break;
  }
  for (let k = 0; k < 3; k++) { if (await p.locator('#room-callout').count()) { await p.click('#room-callout', { force: true }); await L.sleep(1500); } }
  await p.evaluate(() => { document.querySelectorAll('.coach-overlay, #tip-bubble, .tip-bubble, .src-chip, .relic-hint-chip').forEach(n => n.remove());
    S.encounter.curHealth = 0; S.lootChoice = { options: pickLootNUnused(GILDED, 3), lootName: FLOORS[1].lootName, overkill: true, nearMiss: 0 }; S.lootChoice.fresh = S.lootChoice.options.map(o => o.name); render(); });
  await L.sleep(1200);
  const frames = []; const cdp = await ctx.newCDPSession(p);
  cdp.on('Page.screencastFrame', async f => { const i = frames.length; fs.writeFileSync(`${DIR}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')); frames.push(f.metadata.timestamp); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1, maxWidth: 790, maxHeight: 1538 });
  await L.sleep(700);
  await p.click('.loot-chest-btn', { force: true });
  await L.sleep(1500); await p.screenshot({ path: `${DIR}/still.png` }); // the cubes in the air
  await L.sleep(2600);
  await cdp.send('Page.stopScreencast'); fs.writeFileSync(`${DIR}/times.json`, JSON.stringify(frames));
  console.log('frames', frames.length, 'seconds', (frames[frames.length - 1] - frames[0]).toFixed(1));
  await b.close();
})();
