// Short boss videos for socials (Dec 20, Jeremy: "maybe some shorter boss videos for socials"). One real turn per boss
// where its rule shows: lid flick, the path is drawn (the counter shows the rule's chip), Go, the dice fire, the stamp or
// the boss's own turn, then the next roll. Framed 1080x1920 (Reels / Shorts / TikTok) with a one-line caption on top,
// written to docs/release/voice.md. Music: the game's own fight music with drums (social_music.js), -14 LUFS, faded out at the end.
// node build.js --release && node tools/media/boss_clips.js [1,4,9]  -> docs/release/media/bosses/clips/<n>_<rule>.mp4
const L = require('./lib'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const OUT = path.join(L.OUT, 'bosses', 'clips'); fs.mkdirSync(OUT, { recursive: true });
const CAST = path.join(L.OUT, 'bosses', 'cast');
const ROOT = '/home/user/dungeon-scramble/';
// [file, boss, floorIdx, setup js (before the path search), chip regex the path must show, after-search js (gets d = path damage), caption]
const C = [
  ['1_loadbearing', 'Rogue Golemancer', 0, 'placePendingMinions(3)', /Cleared/, '', 'Half damage while the golems are up. Clear them first.'],
  ['2_exothermic', 'Heating Elemental', 0, 'S.encounter.curDOT=3', null, '', 'Poison ticks twice on this one. So does its healing.'],
  ['3_grafted', 'Grosteque Grafter', 0, '', null, 'const e=S.encounter; e.curHealth=Math.min(e.maxHealth, Math.ceil(e.maxHealth*2/3)+Math.max(1,d-3));', 'Knock off a third of its health and it loses a move.'],
  ['4_herd', 'The Necrorancher', 1, 'placePendingMinions(3)', /Cleared/, '', 'Every Minion you clear hurts it too.'],
  ['5_mutation', 'Bellicose Biomancer', 1, '', /Mutated/, '', 'Its weak spot moves every turn.'],
  ['6_brittle', 'Ceramic Golem', 1, 'S.encounter._brittle=true', /Brittle/, '', 'Wait for the Shield to break, then hit it with everything.'],
  ['7_layers', 'Extruzeon, Co-consul of Waste', 2, 'S.encounter.layers=3', null, '', 'It gets stronger every time it hits you.'],
  ['8_blink', 'Toadtaur Wizard, Assistant to the Co-consul', 2, '', /Blink ×1.25/, '', 'Lead with a Maneuver or your hits get weaker.'],
  ['9_bloom', 'Myceleus, Co-consul of Rot', 2, 'placePendingMinions(6);window.__maxD=3', null, '', 'It heals off the Minions left on your Tray.'],
];
const only = (process.argv[2] || '').split(',').filter(Boolean).map(Number);

(async () => {
  const b = await L.chromium.launch();
  const html = fs.readFileSync(ROOT + 'dist/release/dungeon_scramble.html', 'utf8');
  const fonts = (html.match(/@font-face\{[^}]*\}/g) || []).filter(f => /Metamorphous|Alegreya/.test(f)).join('\n');
  const logo = 'data:image/png;base64,' + fs.readFileSync(ROOT + 'art/cover/logo_trimmed_860.png').toString('base64');
  for (const [n, c] of C.entries()) {
    if (only.length && !only.includes(n + 1)) continue;
    const [file, name, fl, setup, want, after, caption] = c;
    const dir = path.join(CAST, file); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 395, height: 769 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('pageerror', e => console.log('PAGEERR', e.message));
    await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleRollTest', '1'); localStorage.setItem('dungeonScramblePC', '0'); localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#symbol-intro,#tip-bubble,#tip-ring,#floor-card{display:none!important}'; document.head.appendChild(s); }); });
    await p.goto('file://' + ROOT + 'dist/release/dungeon_scramble.html'); await L.sleep(1500);
    let found = null;
    for (let attempt = 0; attempt < 6 && !found; attempt++) {
      found = await p.evaluate(async ({ name, fl, setup, want, after }) => {
        document.querySelectorAll('.modal-overlay').forEach(x => x.remove());
        META.lifetime.victories = 3; META.coachSeen = { armsmaster: 1, guard: 1, dungeoneer: 1, arcanist: 1, medic: 1, trickster: 1 };
        PREFS.fastTurns = true;
        newGame('dwarf', 'armsmaster'); S.guide = null;
        for (let g = 0; g < 10 && !(S.screen === 'game' && S.encounter); g++) { if (S.screen === 'camp') campLeave(); else advanceRoute(); }
        S.transitioning = false; S.newRoomFx = false; S.needRoll = false; S.floorIdx = fl; S.maxHealth = 26; S.health = 22;
        const all = [...FLOOR1_BOSSES, ...FLOOR2_BOSSES, ...BIG_BOSSES]; const tpl = all.find(x => x.name === name);
        const op = window.pickUnused; window.pickUnused = () => tpl; S.encounter = drawEncounter('boss'); window.pickUnused = op;
        S.encounter.curHealth = Math.round(S.encounter.maxHealth * 0.8); window.__maxD = 0;
        if (typeof TIPS_SEEN !== 'undefined') TIPS_SEEN.add('rule_' + S.encounter.rule);
        if (setup) eval(setup);
        render(); document.querySelectorAll('#room-callout,#room-callout-scrim,.toast').forEach(x => x.remove());
        const re = want ? new RegExp(want) : null;
        const R = render, RP = renderPathOnly; render = () => {}; renderPathOnly = () => {};
        let best = null;
        try {
          for (let tries = 0; tries < 1500; tries++) { // the strongest 4-6 die path (readable damage, not a kill) that shows the rule's chip
            clearPathAll();
            const len = 4 + Math.floor(Math.random() * 3);
            for (let s = 0; s < len; s++) { const l = [...Array(16).keys()].filter(i => canSelect(i) && !S.path.includes(i) && !trayActFaceAt(i) && !S.tray[i].minion && currentFace(S.tray[i]).type !== 'blank'); if (!l.length) break; toggleSelect(l[Math.floor(Math.random() * l.length)]); }
            const ef = computePathEffects(S.path), d = ef.totalDamage;
            if (S.path.length < 4 || d < Math.min(4, window.__maxD || 4) || d > (window.__maxD || 36) || d >= S.encounter.curHealth || (best && d <= best.d)) continue;
            if (re) { renderPathOnly = RP; RP(); renderPathOnly = () => {}; const cEl = document.querySelector('.path-counter-float'); if (!cEl || !re.test(cEl.textContent)) continue; }
            best = { path: S.path.slice(), d };
          }
        } finally { render = R; renderPathOnly = RP; }
        clearPathAll(); render();
        if (!best) return null;
        { const d = best.d; if (after) eval(after); }
        render(); return best;
      }, { name, fl, setup, want: want && want.source, after });
    }
    if (!found) { console.log(file, 'NO PATH'); await ctx.close(); continue; }
    await p.evaluate(() => { S.needRoll = true; S.justScrambled = false; render(); document.querySelectorAll('#room-callout,#room-callout-scrim,.toast').forEach(x => x.remove()); });
    await L.sleep(700);
    const frames = []; const cdp = await ctx.newCDPSession(p);
    cdp.on('Page.screencastFrame', async f => { const i = frames.length; fs.writeFileSync(`${dir}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')); frames.push(f.metadata.timestamp); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1, maxWidth: 790, maxHeight: 1538 });
    await L.sleep(700);
    const lid = await p.locator('#chest-lid').boundingBox();
    if (lid) { const x = lid.x + lid.width / 2, y = lid.y + lid.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 6; k++) { await p.mouse.move(x + k * 3, y - k * 22); await L.sleep(12); } await p.mouse.up(); }
    else await p.evaluate(() => { if (S.needRoll) scrambleRoll(0, -1); });
    await L.sleep(800);
    for (const i of found.path) { await L.tapDie(p, i); await L.sleep(300); }
    await L.sleep(700);
    await p.click('#resolve-btn', { force: true });
    const t0 = Date.now(); await L.sleep(600);
    while (Date.now() - t0 < 12000) { if (await p.evaluate(() => !S.transitioning && (S.needRoll || S.screen !== 'game'))) break; await L.sleep(60); }
    await L.sleep(1200);
    await cdp.send('Page.stopScreencast'); fs.writeFileSync(`${dir}/times.json`, JSON.stringify(frames));
    await ctx.close();

    // caption frame (1080x1920) with a hole for the phone video
    const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    const nm = name.split(',')[0];
    await pg.setContent(`<html><head><style>${fonts}
      html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#4a3222 0%,#2b1d14 60%,#1a110b 100%);font-family:'Alegreya',Georgia,serif}
      .nm{position:absolute;top:44px;left:60px;right:60px;text-align:center;font:700 40px 'Alegreya',serif;color:#d4af52}
      .cap{position:absolute;top:100px;left:60px;right:60px;text-align:center;font:400 54px/1.15 'Metamorphous',Georgia,serif;color:#f3d57a;text-shadow:0 4px 0 #120b07;text-wrap:balance}
      .ph{position:absolute;left:125px;top:262px;width:830px;height:1616px;border:7px solid #d4af52;border-radius:30px;box-shadow:0 0 0 6px #120b07,0 22px 60px rgba(0,0,0,.6);box-sizing:border-box}
    </style></head><body><div class="nm">${nm}</div><div class="cap">${caption}</div><div class="ph"></div></body></html>`);
    await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
    await pg.screenshot({ path: path.join(dir, 'frame.png') }); await pg.close();

    // join: screencast frames at their real times -> 30 fps, scaled into the frame's hole
    const t = JSON.parse(fs.readFileSync(`${dir}/times.json`));
    const lines = t.map((x, i) => `file '${dir}/f${String(i).padStart(4, '0')}.jpg'\nduration ${((i + 1 < t.length ? t[i + 1] : x + 0.8) - x).toFixed(4)}\n`);
    fs.writeFileSync(`${dir}/list.txt`, lines.join('') + `file '${dir}/f${String(t.length - 1).padStart(4, '0')}.jpg'\n`);
    const mp4 = path.join(OUT, file + '.mp4');
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-loop', '1', '-i', path.join(dir, 'frame.png'), '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`,
      '-filter_complex', '[1:v]fps=30,scale=816:1602:flags=lanczos[v];[0:v][v]overlay=132:269:shortest=1,format=yuv420p',
      '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', '-r', '30', mp4]);
    { // music bed: rendered once per run, trimmed to the clip, loudness-normalised for phone feeds
      const bed = path.join(CAST, 'bed.wav');
      if (!fs.existsSync(bed) || !global.__bedDone) { execFileSync('node', [path.join(__dirname, 'social_music.js'), '12', bed, 'act']); global.__bedDone = true; }
      const d0 = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString().trim(), tmp = mp4 + '.tmp.mp4';
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', mp4, '-i', bed, '-filter_complex', `[1:a]atrim=0:${d0},loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:d=0.15,afade=t=out:st=${Math.max(0, d0 - 0.8)}:d=0.8[a]`,
        '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-shortest', '-movflags', '+faststart', tmp]);
      fs.renameSync(tmp, mp4);
    }
    const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString().trim();
    console.log(file, 'dmg', found.d, 'len', found.path.length, 'sec', (+dur).toFixed(1), Math.round(fs.statSync(mp4).size / 1024) + 'KB');
  }
  await b.close();
})();
