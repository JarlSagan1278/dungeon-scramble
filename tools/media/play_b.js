// Google Play listing experiment, variant B (Dec 26): a new first phone screenshot, a real Rogue Golemancer fight with its
// rule plaque, Minions on the Tray and a path drawn (the counter shows "Minions: half"), framed like play.js at 1080x1920.
// node build.js --release && node tools/media/play_b.js   -> docs/release/media/play_b_1_boss_rule.png (+ the raw shot)
const L = require('./lib'); const fs = require('fs'); const path = require('path');
const CAP = 'Every boss has its own rule', SUB = 'The Rogue Golemancer takes half damage while its Minions are up';
(async () => {
  const browser = await L.chromium.launch();
  const { ctx, p } = await L.openPage(browser);
  await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
  await p.reload(); await L.sleep(1500);
  const info = await p.evaluate(async () => {
    document.querySelectorAll('.modal-overlay,#tip-bubble,#tip-ring').forEach(x => x.remove());
    META.lifetime.victories = 3; META.coachSeen = { armsmaster: 1, guard: 1, dungeoneer: 1, arcanist: 1, medic: 1, trickster: 1 };
    newGame('dwarf', 'armsmaster'); S.guide = null;
    for (let g = 0; g < 10 && !(S.screen === 'game' && S.encounter); g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
    S.transitioning = false; S.newRoomFx = false; S.needRoll = false; S.floorIdx = 0; S.routeStep = 6; S.maxHealth = 26; S.health = 21;
    const tpl = FLOOR1_BOSSES.find(x => x.name === 'Rogue Golemancer');
    const op = window.pickUnused; window.pickUnused = () => tpl; S.encounter = drawEncounter('boss'); window.pickUnused = op;
    S.encounter.curHealth = Math.round(S.encounter.maxHealth * 0.78);
    placePendingMinions(3);
    render(); document.querySelectorAll('#room-callout,#room-callout-scrim,.toast,.tip-bubble,#tip-bubble,#tip-ring,#symbol-intro,#floor-card').forEach(x => x.remove());
    let chip = '', best = null;
    for (let tries = 0; tries < 900; tries++) { // a 4-5 die path that clears a Minion or hits hard, with the rule's chip on the counter
      clearPathAll(); render();
      const len = 4 + Math.floor(Math.random() * 2);
      for (let s = 0; s < len; s++) { const l = [...Array(16).keys()].filter(i => canSelect(i) && !S.path.includes(i) && !trayActFaceAt(i) && !S.tray[i].minion); if (!l.length) break; toggleSelect(l[Math.floor(Math.random() * l.length)]); }
      const c = document.querySelector('.path-counter-float'), dmg = computePathEffects(S.path).totalDamage;
      if (c && S.path.length >= 4 && /Minions: half/.test(c.innerHTML) && dmg >= 3 && (!best || dmg > best.dmg)) best = { path: S.path.slice(), dmg, chip: c.textContent.replace(/\s+/g, ' ').trim() };
      if (best && tries > 300) break;
      if (tries % 30 === 29) { try { scrambleTray(false); S.needRoll = false; render(); } catch (e) {} }
    }
    if (best) { clearPathAll(); render(); best.path.forEach(i => toggleSelect(i)); chip = best.chip; }
    await new Promise(r => setTimeout(r, 1200));
    document.querySelectorAll('#floor-card,.toast,#tip-bubble,#tip-ring').forEach(x => x.remove());
    const pl = document.querySelector('.foe-rule');
    return { plaque: pl ? pl.textContent.trim() : '(none)', chip, minions: S.tray.filter(c => c.minion).length };
  });
  console.log('shot:', JSON.stringify(info));
  const raw = path.join(L.OUT, 'play_b_raw.png');
  await p.screenshot({ path: raw }); await ctx.close();
  const html = fs.readFileSync('/home/user/dungeon-scramble/dist/release/dungeon_scramble.html', 'utf8');
  const ff = (html.match(/@font-face\s*\{[^}]*\}/g) || []).join('\n');
  const BG = 'radial-gradient(ellipse at 50% 30%,#4a3222 0%,#2b1d14 60%,#1e140d 100%)';
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.setContent(`<html><head><style>${ff}
  html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:${BG}}
  body{display:flex;flex-direction:column;align-items:center}
  h1{font-family:'Metamorphous',serif;color:#d4af52;font-weight:400;font-size:78px;line-height:1.05;text-align:center;margin:84px 50px 0;text-shadow:0 5px 0 #120b07}
  p{font-family:'Alegreya',Georgia,serif;color:#f1e2c4;font-size:40px;line-height:1.2;margin:20px 70px 0;text-align:center}
  .shot{margin-top:48px;border:8px solid #d4af52;border-radius:44px;overflow:hidden;box-shadow:0 0 0 6px #120b07,0 24px 60px rgba(0,0,0,.6);height:1460px}
  .shot img{display:block;height:1460px;width:auto}</style></head><body><h1>${CAP}</h1><p>${SUB}</p><div class="shot"><img src="data:image/png;base64,${fs.readFileSync(raw).toString('base64')}"></div></body></html>`);
  await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(L.OUT, 'play_b_1_boss_rule.png') });
  console.log('wrote', path.join(L.OUT, 'play_b_1_boss_rule.png'));
  await browser.close();
})();
