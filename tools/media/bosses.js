// Boss-rule promo set (Dec 20, Jeremy: "make some promotional material with the new boss mechanics").
// node build.js --release && node tools/media/bosses.js [noshot]
//   -> docs/release/media/bosses/: shot_<n>.png (raw phone shots), slide_00.png (cover, 3x3) + slide_01..09.png (one boss
//      rule each), all 1080x1350 (4:5 carousel), and bosses_16x9.png (1920x1080 grid for itch / X / Bluesky).
// The shots are real fights: each boss is set up mid-fight, a path is drawn that shows the rule's counter chip, and the
// rule's stamp is shown. Fonts are taken from the game's own build so the slides use Metamorphous / Alegreya.
const L = require('./lib'); const fs = require('fs'); const path = require('path');
const OUT = path.join(L.OUT, 'bosses'); fs.mkdirSync(OUT, { recursive: true });
const ROOT = '/home/user/dungeon-scramble/';
// [boss name, floorIdx, setup js, counter chip regex, stamp text, rule name, headline, line]
const B = [
  ['Rogue Golemancer', 0, 'placePendingMinions(3)', /Minions: half/, 'Golem down!', 'Load-Bearing',
    'Its Golems hold it up.', 'Half damage while any Minion stands. Every one you clear hits it for 2.'],
  ['Heating Elemental', 0, 'S.encounter.curDOT=3', null, 'Exothermic! \u00d72', 'Exothermic',
    'It runs hot.', 'Every D.O.T. and H.O.T. on it ticks twice. Burn it down before it heals up.'],
  ['Grosteque Grafter', 0, '', null, 'Graft torn off!', 'Grafted Limbs',
    'Cut it down to size.', 'At 2/3 and 1/3 health a graft falls off, and one of its moves goes with it.'],
  ['The Necrorancher', 1, 'placePendingMinions(3)', /Cleared/, 'Herd hurt!', 'Herd Mentality',
    'The herd is part of it.', 'Every Minion you clear off your Tray hurts the Necrorancher too.'],
  ['Bellicose Biomancer', 1, '', /Mutated/, 'Mutated! \u00d71.5', 'Mutation',
    'A new weakness every turn.', 'Hit, then Combo, then D.O.T. deal \u00d71.5. The plaque shows what\u2019s next.'],
  ['Ceramic Golem', 1, 'S.encounter._brittle=true', /Brittle/, 'Brittle! \u00d72', 'Brittle',
    'Wait for the crack.', 'When its Shatterpour drops its Shield, your next path deals double.'],
  ['Extruzeon, Co-consul of Waste', 2, 'S.encounter.layers=5;S.encounter.phase=2', null, null, 'Layer by Layer',
    'It prints itself thicker.', 'Every hit adds a layer: its attack grows each turn and never shrinks.'],
  ['Toadtaur Wizard, Assistant to the Co-consul', 2, '', /Blink/, null, 'Blink',
    'It blinks away from a straight attack.', 'Lead with a Maneuver: dice after it deal \u00d71.25, dice before it \u00d70.75.'],
  ['Myceleus, Co-consul of Rot', 2, 'placePendingMinions(3)', null, 'Spore Bloom +3', 'Spore Bloom',
    'Starve the mushrooms.', 'At its turn it heals 1 for every Minion still on your Tray.'],
];
const CROP = { top: 52, bottom: 484 }; // CSS px of the 395x769 phone: the room, plaque and counter

(async () => {
  const browser = await L.chromium.launch();
  if (process.argv[2] !== 'noshot') {
    const { ctx, p } = await L.openPage(browser);
    await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {} });
    await p.reload(); await L.sleep(1500);
    for (let n = 0; n < B.length; n++) {
      const [name, fl, setup, want, stamp] = B[n];
      const info = await p.evaluate(async ({ name, fl, setup, want, stamp }) => {
        document.querySelectorAll('.modal-overlay,#tip-bubble,#tip-ring').forEach(x => x.remove());
        META.lifetime.victories = 3; META.coachSeen = { armsmaster: 1, guard: 1, dungeoneer: 1, arcanist: 1, medic: 1, trickster: 1 };
        newGame('dwarf', 'armsmaster'); S.guide = null;
        for (let g = 0; g < 10 && !(S.screen === 'game' && S.encounter); g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
        S.transitioning = false; S.newRoomFx = false; S.needRoll = false; S.floorIdx = fl;
        S.maxHealth = 26; S.health = 21;
        const all = [...FLOOR1_BOSSES, ...FLOOR2_BOSSES, ...BIG_BOSSES]; const tpl = all.find(x => x.name === name);
        const op = window.pickUnused; window.pickUnused = () => tpl; S.encounter = drawEncounter('boss'); window.pickUnused = op;
        S.encounter.curHealth = Math.round(S.encounter.maxHealth * 0.78);
        if (setup) eval(setup);
        render(); document.querySelectorAll('#room-callout,#room-callout-scrim,.toast,.tip-bubble,#tip-bubble,#tip-ring,#symbol-intro,#floor-card').forEach(x => x.remove());
        let chip = '';
        const re = want ? new RegExp(want) : null;
        for (let tries = 0; tries < 600; tries++) { // a path of 3-5 dice that does damage (and shows the rule's chip)
          clearPathAll(); render();
          const len = 3 + Math.floor(Math.random() * 3);
          for (let s = 0; s < len; s++) { const l = [...Array(16).keys()].filter(i => canSelect(i) && !S.path.includes(i) && !trayActFaceAt(i) && !S.tray[i].minion); if (!l.length) break; toggleSelect(l[Math.floor(Math.random() * l.length)]); }
          const c = document.querySelector('.path-counter-float'), dmg = computePathEffects(S.path).totalDamage;
          if (c && S.path.length >= 3 && dmg >= 3 && (!re || re.test(c.innerHTML))) { chip = c.textContent.replace(/\s+/g, ' ').trim(); break; }
          if (tries % 25 === 24) { try { scrambleTray(false); S.needRoll = false; render(); } catch (e) {} }
        }
        await new Promise(r => setTimeout(r, 900));
        document.querySelectorAll('#floor-card,.toast,#tip-bubble,#tip-ring').forEach(x => x.remove());
        if (stamp) showFoeRuleCallout(stamp, 'e');
        await new Promise(r => setTimeout(r, 700));
        const pl = document.querySelector('.foe-rule'); return { plaque: pl ? pl.textContent.trim() : '(none)', chip };
      }, { name, fl, setup, want: want && want.source, stamp });
      await p.screenshot({ path: path.join(OUT, `shot_${n + 1}.png`), clip: { x: 0, y: CROP.top, width: 395, height: CROP.bottom - CROP.top } });
      console.log(n + 1, name, '|', info.plaque, '|', info.chip);
    }
    await ctx.close();
  }

  // fonts from the game build
  const html = fs.readFileSync(ROOT + 'dist/release/dungeon_scramble.html', 'utf8');
  const fonts = (html.match(/@font-face\{[^}]*\}/g) || []).filter(f => /Metamorphous|Alegreya/.test(f)).join('\n');
  const b64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  const logo = b64(ROOT + 'art/cover/logo_trimmed_860.png');
  const shots = B.map((_, n) => b64(path.join(OUT, `shot_${n + 1}.png`)));
  const base = `${fonts}
    html,body{margin:0;overflow:hidden}
    body{background:radial-gradient(ellipse at 50% 42%,#4a3222 0%,#2b1d14 58%,#1a110b 100%);position:relative;font-family:'Alegreya',Georgia,serif;color:#f1e2c4}
    .frame{border:7px solid #d4af52;border-radius:30px;overflow:hidden;box-shadow:0 0 0 6px #120b07,0 22px 60px rgba(0,0,0,.6);background:#120b07}
    .frame img{display:block;width:100%}
    .pill{position:absolute;background:#d4af52;color:#1e140d;font-weight:800;padding:10px 24px;border-radius:999px;border:5px solid #120b07;transform:rotate(-4deg);font-family:'Alegreya',serif}
    .disp{font-family:'Metamorphous',Georgia,serif}`;
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  const snap = async (file, w, h, body, css) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><head><style>${base}${css}</style></head><body style="width:${w}px;height:${h}px">${body}</body></html>`);
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, file) });
  };
  // cover: 3x3 of the bosses
  await snap('slide_00.png', 1080, 1350, `
    <img class="logo" src="${logo}"><div class="h disp">9 bosses. 9 broken rules.</div>
    <div class="grid">${shots.map((s, n) => `<div class="cell"><div class="frame"><img src="${s}"></div><span class="disp">${B[n][5]}</span></div>`).join('')}</div>
    <div class="sub">Every boss now bends the rules of the dice. Read the plaque, then plan your path.</div>`, `
    .logo{position:absolute;left:50%;top:22px;transform:translateX(-50%);width:420px}
    .h{position:absolute;top:222px;width:100%;text-align:center;font-size:58px;color:#f3d57a;text-shadow:0 4px 0 #120b07}
    .grid{position:absolute;left:60px;right:60px;top:318px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px 26px}
    .cell{display:flex;flex-direction:column;align-items:center;gap:6px}
    .cell .frame{border-width:5px;border-radius:18px;box-shadow:0 0 0 4px #120b07,0 10px 26px rgba(0,0,0,.55);width:100%}
    .cell .frame img{height:236px;object-fit:cover;object-position:50% 0}
    .cell span{font-size:25px;color:#f1e2c4;text-shadow:0 3px 0 #120b07}
    .sub{position:absolute;bottom:34px;left:70px;right:70px;text-align:center;font-size:31px;line-height:1.25;color:#e9d7b3;text-wrap:balance}`);
  // one slide per boss
  for (let n = 0; n < B.length; n++) {
    const [name, , , , , rule, head, line] = B[n];
    const nm = name.split(',')[0];
    await snap(`slide_${String(n + 1).padStart(2, '0')}.png`, 1080, 1350, `
      <div class="top"><div class="lab">BOSS RULE ${n + 1} / 9 &middot; ${nm}</div><div class="rule disp">${rule}</div><div class="head">${head}</div></div>
      <div class="frame shot"><img src="${shots[n]}"></div>
      <div class="line">${line}</div>
      <img class="mini" src="${logo}">`, `
      .top{position:absolute;top:34px;left:60px;right:60px;text-align:center}
      .lab{font-size:27px;letter-spacing:.12em;color:#d4af52;font-weight:700}
      .rule{font-size:84px;line-height:1.05;color:#f3d57a;text-shadow:0 5px 0 #120b07;margin-top:4px}
      .head{font-size:40px;font-style:italic;color:#f1e2c4;margin-top:2px}
      .shot{position:absolute;left:50%;top:252px;transform:translateX(-50%);width:800px}
      .line{position:absolute;left:80px;right:200px;top:1168px;text-align:center;font-size:36px;line-height:1.22;color:#f1e2c4;text-wrap:balance}
      .mini{position:absolute;right:34px;bottom:14px;width:150px;opacity:.95}`);
  }
  // 16:9 grid
  await snap('bosses_16x9.png', 1920, 1080, `
    <div class="left"><img class="logo" src="${logo}"><div class="h disp">9 bosses.<br>9 broken rules.</div><div class="sub">Every boss bends the rules of the dice. Read the plaque, then plan your path.</div><div class="pill">Free demo</div></div>
    <div class="grid">${shots.map((s, n) => `<div class="cell"><div class="frame"><img src="${s}"></div><span class="disp">${B[n][5]}</span></div>`).join('')}</div>`, `
    .left{position:absolute;left:60px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:22px;text-align:center}
    .logo{width:500px}
    .h{font-size:64px;line-height:1.1;color:#f3d57a;text-shadow:0 4px 0 #120b07}
    .sub{font-size:32px;line-height:1.25;color:#e9d7b3;text-wrap:balance}
    .left .pill{position:static;font-size:34px}
    .grid{position:absolute;left:680px;right:50px;top:40px;bottom:40px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:14px 22px}
    .cell{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:0}
    .cell .frame{border-width:5px;border-radius:16px;box-shadow:0 0 0 4px #120b07,0 8px 20px rgba(0,0,0,.5);width:100%;flex:1;min-height:0}
    .cell .frame img{height:100%;object-fit:cover;object-position:50% 0}
    .cell span{font-size:24px;text-shadow:0 3px 0 #120b07}`);
  await browser.close();
})();
