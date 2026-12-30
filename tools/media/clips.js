// Five short vertical clips, one idea each (Dec 2, Jeremy: "do 2, along with a script I can read over the footage").
// Real play on a phone with planned dice: pointer (the Ranger's dog), calledit (Freeze a boss wind-up), overkill, pocket
// (a Back Pocket save), daily (the Daily Dungeon). A short hook caption at the start, the tagline card at the end; each clip
// logs when its beats happen (events.json) so the voice-over script lines up (docs/release/clips_script.md).
// node build.js --release, then from a scratch dir: node tools/media/clips.js [names]
//   && for each: python3 tools/media/frames_mk.py cast/clips/<name> clip_<name> 240
const L = require('./lib'); const fs = require('fs');
const want = process.argv[2] ? process.argv[2].split(',') : null;
const CSS = `
  #howto-cap{ position:fixed; left:50%; top:58px; transform:translateX(-50%); z-index:100000; width:max-content; max-width:360px; text-align:center;
    background:#fff1d6; color:#2a1608; border:3px solid #0c0705; border-radius:14px; box-shadow:0 5px 0 #0c0705, 0 10px 24px rgba(0,0,0,.55);
    font:700 23px/1.2 'Alegreya', Georgia, serif; padding:9px 16px 10px; pointer-events:none; animation:howto-pop .32s cubic-bezier(.2,1.6,.4,1) both; }
  @keyframes howto-pop{ from{ transform:translateX(-50%) scale(.6) rotate(-3deg); opacity:0; } to{ transform:translateX(-50%) scale(1) rotate(0); opacity:1; } }
  #howto-end{ position:fixed; inset:0; z-index:100001; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px;
    background:rgba(12,7,5,.97); animation:howto-fade .45s ease both; text-align:center; padding:0 18px; }
  #howto-end b{ font:400 36px/1.15 'Metamorphous', serif; color:#ffd75e; -webkit-text-stroke:1.5px #0c0705; paint-order:stroke fill; text-shadow:0 4px 0 #0c0705; }
  #howto-end span{ font:700 19px 'Alegreya', Georgia, serif; color:#fff1d6; }
  #howto-end pre{ font:15px/1.3 ui-monospace, monospace; max-width:330px; overflow-wrap:anywhere; box-sizing:border-box; color:#fff1d6; background:#2a1a10; border:3px solid #0c0705; border-radius:12px; padding:10px 14px; margin:0; text-align:left; white-space:pre-wrap; }
  @keyframes howto-fade{ from{ opacity:0; } to{ opacity:1; } }`;
// plant faces: [[trayIdx, type, value|null], ...]; returns nothing
const PLANT = (plan) => {
  const all = [...BASIC_DICE, ...ALLOY, ...GILDED, ...MAGIC, ...ORIGINS.flatMap(o => o.dice || [])].filter(d => d && d.faces);
  plan.forEach(([i, type, v, name]) => { const d = (name && all.find(d => d.name === name && d.faces.some(f => f.type === type && (v == null || f.value === v)))) || all.find(d => d.faces.some(f => f.type === type && (v == null || f.value === v)));
    if (!d) throw new Error('no die with ' + type + ' ' + v); const c = S.tray[i]; c.die = d; c.faceIdx = d.faces.findIndex(f => f.type === type && (v == null || f.value === v)); c.blank = false; c.minion = false; c.spent = false; });
  S.tray.forEach((c, i) => { if (!plan.some(x => x[0] === i) && !c.coveredDie && (c.minion || currentFace(c).type === 'blank')) { c.minion = false; c.die = BASIC_DICE[0]; c.faceIdx = 0; c.blank = false; } });
};
const CLIPS = {
  pointer: { origin: 'Dwarf', klass: 'Ranger', floorIdx: 0, hook: 'Meet Pointer: the dice beside him get +1',
    pre: () => { S.petIdx = 5; },
    plan: [[1, 'hit', 1], [2, 'hit', 1], [6, 'hit', 1], [10, 'boost', null], [9, 'hit', 1], [8, 'combo', 1], [13, 'hit', 1], [12, 'hit', 1]],
    path: [1, 2, 6, 10, 9], exactKill: true, endText: 'Draw one path.<br>Pointer fetches the rest.' }, // Dec 11: Fetch is automatic now (no Skill tap)
  // Dec 11 (social week 2): a pause-and-guess puzzle (the answer plays after a 3-2-1), and the launch clip
  puzzle: { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'Can you find the kill?',
    plan: [[12, 'hit', 2], [8, 'boost', null], [9, 'hit', 2], [5, 'boost', null], [6, 'hit', 2], [2, 'hit', 1]], path: [12, 8, 9, 5, 6, 2],
    puzzle: ['Pause and find the path 👀', '3', '2', '1'], exactKill: true, endText: 'Every turn is<br>a little puzzle.' },
  launch: { origin: 'Pixie', klass: 'Arcanist', floorIdx: 1, hook: 'Our dice roguelike is out on Android!',
    plan: [[12, 'hit', 2], [13, 'boost', null], [14, 'hit', 2], [15, 'boost', null], [11, 'hit', 2], [7, 'combo', 2]], path: [12, 13, 14, 15, 11, 7], hp: 8,
    endText: 'Out now on<br>Google Play', endSub: 'Dungeon Scramble · Floor 1 free' },
  calledit: { origin: 'Gnome', klass: 'Guard', floorIdx: 0, boss: true, hook: 'The boss warns you a turn early',
    plan: [[12, 'hit', 2], [13, 'hit', 2], [14, 'freeze', null], [15, 'block', 2]], path: [12, 13, 14, 15], waitFor: 'stamp', endText: 'Read the next move.<br>Answer it.' },
  overkill: { origin: 'Pixie', klass: 'Arcanist', floorIdx: 1, hook: 'Chain your Boosts...',
    plan: [[12, 'hit', 2], [13, 'boost', null], [14, 'hit', 2], [15, 'boost', null], [11, 'hit', 2], [7, 'combo', 2]], path: [12, 13, 14, 15, 11, 7], hp: 8, waitFor: 'loot', endText: 'Overkill pays:<br>one more loot die.' },
  pocket: { origin: 'Halfling', klass: 'Guard', floorIdx: 0, hook: '1 health left. The foe swings...',
    pre: () => { S.health = 1; S.maxHealth = 20; S.backPocket = [clone(basic('attack', 1)), clone(ALLOY[0]), clone(basic('maneuver', 1))]; },
    plan: [[12, 'hit', 1]], path: [12], hp: 30, waitFor: 'saved', endText: 'Spare dice in your<br>Back Pocket save you once.' },
  // Lessons (Dec 17, Jeremy: the Pointer clip was hard to follow, teach the basics too): one idea each, a caption on the
  // step it explains (caps: {pathStep: text}), rollCap after the roll, preGo before Go, afterCap once the turn is over.
  lesson1: { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'How to play, in 10 seconds',
    plan: [[12, 'hit', 2], [13, 'hit', 2], [9, 'hit', 1], [10, 'hit', 2], [6, 'hit', 2]], path: [12, 13, 9, 10, 6],
    rollCap: 'Each turn, roll 16 dice', caps: { 0: 'Draw ONE path through them', 1: 'Step up, down, left or right', 3: 'Every die you step on hits' },
    preGo: 'The damage adds up. Go!', exactKill: true, endText: 'Draw one path.<br>Every step counts.', endSub: 'Dungeon Scramble · Floor 1 free on Google Play' },
  lesson2: { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'Lesson 2: Boost dice', // Dec 19: re-cut for the last-Boost rule (Boosts don't stack)
    plan: [[12, 'hit', 2], [13, 'boost', null], [14, 'hit', 3], [15, 'boost', null], [11, 'hit', 2]], path: [12, 13, 14, 15, 11],
    caps: { 0: 'A Hit 2 deals 2', 1: 'Boost doubles the next die', 2: 'Hit 3 x 2 = 6', 3: 'Boosts don\u2019t stack, so put a Hit between', 4: 'Hit 2 x 2 = 4' },
    preGo: '2 + 6 + 4 = 12. Go!', exactKill: true, endText: 'One Boost per die.<br>Spread them out.', endSub: 'Dungeon Scramble · Floor 1 free on Google Play' },
  lesson3: { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'Lesson 3: every foe shows its next move',
    pre: () => { const e = S.encounter; e.dmg = 4; e.turnsActed = 0; S.health = 20; S.maxHealth = 20; S.playerBlock = 0; },
    plan: [[12, 'hit', 2], [13, 'hit', 2], [14, 'block', 2], [15, 'block', 2]], path: [12, 13, 14, 15], hp: 30,
    rollCap: 'This foe will hit you for 4', caps: { 2: 'Block soaks its hit', 3: '4 Block for a hit of 4' }, preGo: 'Go!',
    waitFor: 'nextturn', afterCap: 'Not a scratch!', endText: 'Read the next move.<br>Answer it.', endSub: 'Dungeon Scramble · Floor 1 free on Google Play' },
  // Dec 17: lessons 4-6 (Jeremy: "make the minions, swap and camp lessons too")
  lesson4: { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'Lesson 4: Minions',
    pre: () => { [4, 5, 6, 7].forEach(i => { const c = S.tray[i]; c.coveredDie = c.die; c.minion = true; }); },
    plan: [[12, 'hit', 2], [13, 'hit', 2], [14, 'hit', 2], [15, 'hit', 2]], path: [12, 13, 14, 15], hp: 30, keepMinions: true,
    rollCap: 'Minions cover your dice', caps: { 0: 'You can’t step on them...' , 2: '...but every damage you deal' },
    preGo: 'clears one Minion. Go!', waitFor: 'cleared', afterCap: 'All 4 Minions cleared!', endText: 'Hit hard.<br>Clear the Minions.', endSub: 'Dungeon Scramble · Floor 1 free on Google Play' },
  lesson5: { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'Lesson 5: Swap dice',
    plan: [[12, 'hit', 2], [13, 'swap', null], [14, 'hit', 3], [15, 'hit', 2], [0, 'boost', null]], path: [12, 13, 14, 15],
    rollCap: 'That Boost is out of reach...', acts: [[13, 'Tap a Swap die...'], [0, '...then any die. They trade places!']],
    caps: { 1: 'Now Boost doubles the Hit 3' }, preGo: '2 + 6 + 2 = 10. Go!', exactKill: true,
    endText: 'Bad roll?<br>Swap it.', endSub: 'Dungeon Scramble · Floor 1 free on Google Play' },
  lesson6: { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, camp: true, hook: 'Lesson 6: the Camp',
    endText: 'Rest or Train.<br>Your call.', endSub: 'Dungeon Scramble · Floor 1 free on Google Play' },
  daily: { daily: true, hook: 'A new dungeon every day', endText: 'Same dungeon for everyone.<br>One try a day.' },
  // Dec 27: class clips. Buffer showed viewers leave after ~1.8 s, so these open on the dice (lidOpen, the default now)
  // with the class's payoff in the hook. skillActs: tap the Skill button, then these dice in order, each with a caption.
  knuckle: { origin: 'Dwarf', klass: 'Knuckleduster', floorIdx: 0, hook: 'His last punch grows with every plain die',
    plan: [[12, 'hit', 2, 'Attack Die II'], [13, 'hit', 2, 'Attack Die II'], [14, 'hit', 2, 'Attack Die II'], [15, 'hit', 2, 'Attack Die II'], [11, 'hit', 2, 'Attack Die II'], [7, 'hit', 2, 'Attack Die II']],
    path: [12, 13, 14, 15, 11, 7], caps: { 0: 'The Knuckleduster likes plain dice', 2: 'Every plain die past the second...', 5: '...adds +1 to the last punch' },
    preGo: '6 plain dice: last hit +4. Go!', exactKill: true, endText: 'Plain dice<br>still hit hard.' },
  trickster: { origin: 'Pixie', klass: 'Trickster', floorIdx: 0, hook: 'That Boost is stuck in the corner...',
    plan: [[0, 'boost', null], [12, 'hit', 2, 'Attack Die II'], [13, 'hit', 1, 'Attack Die I'], [14, 'hit', 3, 'Attack Die III'], [15, 'hit', 2, 'Attack Die II']],
    skillActs: [[0, 'The Trickster grabs a corner die...'], [13, '...and trades it with any die!']],
    path: [12, 13, 14, 15], caps: { 2: 'Boost doubles the Hit 3' }, preGo: '2 + 6 + 2 = 10. Go!', exactKill: true, endText: 'Corner dice go<br>where you need them.' },
  engineer: { origin: 'Dwarf', klass: 'Engineer', floorIdx: 0, hook: 'The Engineer copies a die for the whole fight',
    plan: [[6, 'hit', 3, 'Attack Die III'], [12, 'hit', 1, 'Attack Die I'], [13, 'boost', null], [14, 'hit', 3, 'Attack Die III'], [15, 'hit', 2, 'Attack Die II']],
    skillActs: [[6, 'The Engineer picks a face to copy...'], [12, '...and prints it on the left column']],
    path: [12, 13, 14, 15], caps: { 0: 'Hit 1 is now a Hit 3' }, preGo: '3 + 6 + 2 = 11. Go!', exactKill: true, endText: 'The copy stays<br>until the fight ends.' },
  alchemist: { origin: 'Gnome', klass: 'Alchemist', floorIdx: 0, hook: 'The Alchemist turns a weak die into poison',
    pre: () => { S.health = 20; S.maxHealth = 20; },
    plan: [[12, 'hit', 2, 'Attack Die II'], [13, 'hit', 2, 'Attack Die II'], [9, 'hit', 1, 'Attack Die I'], [10, 'hit', 2, 'Attack Die II']], hp: 30,
    skillActs: [[9, 'The Alchemist taps a center die...']], afterSkill: '...and it turns to poison (D.O.T. 3)',
    path: [12, 13, 9, 10], preGo: 'Poison hurts it every turn. Go!', waitFor: 'nextturn', afterCap: 'Still ticking next turn',
    endText: 'Poison hurts it<br>every turn.' },
  dungeoneer: { origin: 'Dwarf', klass: 'Dungeoneer', floorIdx: 0, hook: 'His path goes off the edge and comes back',
    plan: [[9, 'hit', 2, 'Attack Die II'], [8, 'hit', 2, 'Attack Die II'], [11, 'hit', 2, 'Attack Die II'], [15, 'hit', 2, 'Attack Die II'], [12, 'hit', 2, 'Attack Die II']],
    path: [9, 8, 11, 15, 12], caps: { 2: 'Off the left edge...', 3: '...back in on the right. +1!', 4: 'Wrap again: +1 more' },
    preGo: '2 + 2 + 3 + 2 + 3 = 12. Go!', exactKill: true, endText: 'The edges<br>are a shortcut.' },
};
// Puzzle Friday (Dec 12): tools/media/puzzle_find.js writes docs/release/social/puzzles.json; each becomes puzzle1, puzzle2, ...
try { JSON.parse(fs.readFileSync(require('path').resolve(__dirname, '../../docs/release/social/puzzles.json'), 'utf8')).forEach((z, k) => {
  CLIPS['puzzle' + (k + 1)] = { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'Can you find the kill?',
    plan: z.plan.map(([i, t, v]) => [i, t, v, z.dice && z.dice[i]]), path: z.path, puzzle: ['Pause and find the path 👀', '3', '2', '1'],
    exactKill: true, endText: 'Every turn is<br>a little puzzle.', endSub: `${z.dmg} damage, ${z.path.length} dice · out now on Google Play` };
  // Dec 29 (Jeremy: near-miss puzzles, like the ads that bait you with a poor play): puzzles marked "miss" play the best
  // path that falls short (the one sharing the most dice with the answer), so the foe lives on 1-2 health; viewers comment the kill.
  // and its answer clip (puzzleNa), posted a day later: the kill path, no pause
  if (z.miss) CLIPS['puzzle' + (k + 1) + 'a'] = { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'The answer to yesterday\'s puzzle', foe: z.foe, hp: z.dmg,
    plan: z.plan.map(([i, t, v]) => [i, t, v, z.dice && z.dice[i]]), path: z.path, exactKill: true, endText: 'Did you find it?', endSub: `${z.dmg} damage, ${z.path.length} dice · out now on Google Play` };
  if (z.miss) CLIPS['puzzle' + (k + 1)] = { origin: 'Dwarf', klass: 'Armsmaster', floorIdx: 0, hook: 'Going for the kill...', foe: z.foe,
    plan: z.plan.map(([i, t, v]) => [i, t, v, z.dice && z.dice[i]]), answer: z.path, missOf: z.dmg, missBy: z.dmg - z.second, hp: z.dmg, waitFor: 'dealt:' + (z.dmg - z.second),
    afterCap: `${z.dmg - z.second} short. Which path kills it?`, endText: 'Can you find<br>the kill?', endSub: `${z.dmg} damage exactly · comment your path` }; }); } catch (e) {}
(async () => {
  const b = await L.chromium.launch();
  for (const [name, C] of Object.entries(CLIPS)) {
    if (want && !want.includes(name)) continue;
    const DIR = `cast/clips/${name}`; fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 395, height: 769 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('pageerror', e => console.log(name, 'PAGEERR', e.message));
    await p.addInitScript(() => { try { localStorage.setItem('dungeonScrambleRollTest', '1'); localStorage.setItem('dungeonScramblePC', '0'); localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); } catch (e) {}
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#symbol-intro{display:none!important}'; document.head.appendChild(s); }); });
    await p.goto('file:///home/user/dungeon-scramble/dist/release/dungeon_scramble.html'); await L.sleep(1500);
    await L.seedMeta(p); await p.evaluate(() => { window.isClassUnlocked = () => true; /* Dec 27: class clips */ META.renown = 600; META.lifetime.runsPlayed = 12; saveMeta(); PREFS.fastTurns = false; render(); });
    if (!C.daily) {
      await L.startRun(p, C.origin, C.klass);
      for (let k = 0; k < (C.foe ? 80 : 20); k++) {
        await L.midRun(p, { floorIdx: C.floorIdx, routeStep: 1, loot: [0, 0, 0], relics: 0, hp: [20, 20], upg: 0 });
        if (await p.evaluate((foe) => S.screen === 'game' && S.encounter && S.encounter.type === 'Enemy' && !S.encounter.rule && (!foe || S.encounter.name === foe), C.foe || null)) break; // Dec 29: foe pins a puzzle's foe across its clips
      }
      if (C.boss) await p.evaluate(() => { const c = FLOORS[0].bosses.find(x => x.name === 'Rogue Golemancer') || FLOORS[0].bosses[0]; const o = window.drawRoomCard; window.drawRoomCard = () => c; S.encounter = drawEncounter('boss'); window.drawRoomCard = o;
        const e = S.encounter; for (let k = 0; k < 8 && !((enemyNextTurnPreview(e) || {}).special || {}).windup; k++) e.specialIdx = (e.specialIdx || 0) + 1; render(); });
      for (let k = 0; k < 3; k++) { if (await p.locator('#room-callout').count()) { await p.click('#room-callout', { force: true }); await L.sleep(1500); } }
      if (C.camp) await p.evaluate(() => { S.screen = 'camp'; S.encounter = null; S.campUpgrades = { attack: false, maneuver: false }; S.campFireOut = false; S.campChoice = null; S.campRested = false;
        S.health = 11; S.maxHealth = 20; const h1 = () => clone(basic('attack', 1)); S.backPocket = [h1(), h1(), h1(), clone(basic('maneuver', 1))]; render(); });
      else await p.evaluate(({ plan, pre, hp, plantSrc, puzzlePath }) => { scrambleTray(true); S.tray.forEach(c => { c.minion = false; c.coveredDie = null; }); (new Function('plan', plantSrc))(plan); if (pre) (new Function(pre))(); if (hp) { S.encounter.maxHealth = Math.max(S.encounter.maxHealth, hp); S.encounter.curHealth = hp; }
        if (puzzlePath) { S.classAbilityUsed = true; S.path = puzzlePath.slice(); const d = computePathEffects(S.path).totalDamage; S.path = []; S.encounter.maxHealth = Math.max(S.encounter.maxHealth, d); S.encounter.curHealth = d; } // Dec 12: the foe shows the answer's health during the pause
        S.needRoll = true; render(); },
        { plan: C.plan, pre: C.pre ? '(' + C.pre + ')()' : '', hp: C.hp || 0, plantSrc: '(' + PLANT + ')(plan)', puzzlePath: C.puzzle ? C.path : null }).catch(async e => { throw e; });
    } else {
      await p.evaluate(() => { preGameScreen = 'title'; S = null; render(); });
    }
    if (C.missOf) C.path = await p.evaluate(({ ans, target }) => { S.classAbilityUsed = true; let pick = null, score = -1; const A = new Set(ans); let nodes = 0;
      const dfs = () => { if (++nodes > 200000) return; if (S.path.length >= 5) { const d = computePathEffects(S.path).totalDamage;
          if (d === target && !S.path.some(i => /^(dot|leech)$/.test(currentFace(S.tray[i]).type))) { /* no poison: a tick at turn end would finish the foe */ const sc = S.path.filter(i => A.has(i)).length * 10 + S.path.length; if (sc > score) { score = sc; pick = S.path.slice(); } } }
        for (let i = 0; i < 16; i++) if (canSelect(i)) { S.path.push(i); dfs(); S.path.pop(); } };
      S.path = []; dfs(); S.path = []; S.encounter.quests = []; S.encounter.questsDone = []; render(); /* a quest reward would finish the foe */ return pick; }, { ans: C.answer, target: C.missOf - C.missBy });
    if (C.missOf && !C.path) { console.log(name, 'no near-miss path'); await ctx.close(); continue; }
    await p.evaluate((css) => { document.querySelectorAll('.coach-overlay, #tip-bubble, .tip-bubble, .src-chip, .relic-hint-chip').forEach(n => n.remove());
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      window.__cap = (t) => { let c = document.getElementById('howto-cap'); if (c) c.remove(); if (!t) return; c = document.createElement('div'); c.id = 'howto-cap'; c.textContent = t; document.body.appendChild(c); };
      window.__end = (html) => { const d = document.createElement('div'); d.id = 'howto-end'; d.innerHTML = html; document.body.appendChild(d); }; }, CSS);
    await L.sleep(800);
    const lidFirst = !C.camp && !C.daily && C.lidOpen !== false; // Dec 27: viewers leave in ~1.8 s; open the lid off camera
    if (lidFirst) { const lid = await p.locator('#chest-lid').boundingBox();
      if (lid) { const x = lid.x + lid.width / 2, y = lid.y + lid.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 6; k++) { await p.mouse.move(x + k * 3, y - k * 22); await L.sleep(12); } await p.mouse.up(); }
      else await p.evaluate(() => { if (S.needRoll) scrambleRoll(0, -1); });
      await L.sleep(1900); }
    const frames = [], ev = []; const cdp = await ctx.newCDPSession(p);
    cdp.on('Page.screencastFrame', async f => { const i = frames.length; fs.writeFileSync(`${DIR}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')); frames.push(f.metadata.timestamp); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1, maxWidth: 790, maxHeight: 1538 });
    await L.sleep(300); const T0 = Date.now() / 1000; const mark = t => ev.push([t, +(Date.now() / 1000 - T0).toFixed(2)]);
    const cap = t => p.evaluate(t => window.__cap(t), t);
    await cap(C.hook); mark('hook'); await L.sleep(1100);
    if (C.camp) {
      const clk = async (sel, w) => { await p.click(sel, { force: true }); await L.sleep(w); };
      await cap('Each Camp: Rest OR Train'); mark('choice'); await L.sleep(2000);
      await cap('Rest heals you'); await L.sleep(1500);
      await cap('Train combines 3 dice into 1'); mark('train'); await L.sleep(1300);
      await clk('#train-btn', 900); await clk('#cf-confirm-go', 1400);
      await cap('3 Attack I dice...'); await L.sleep(1100);
      await clk('#upgrade-attack-1', 600); await cap('...fuse into one Attack II!'); mark('fuse'); await L.sleep(2600);
      await cap('It goes straight into your dice'); await L.sleep(1800);
      await p.evaluate(h => window.__end(`<b>${h[0]}</b><span>${h[1]}</span>`), [C.endText, C.endSub]); mark('end card'); await L.sleep(2200);
    } else if (C.daily) {
      await cap(''); await p.click('#title-daily-btn', { force: true }); mark('daily tapped'); await L.sleep(2000);
      for (let k = 0; k < 3; k++) { const btn = p.locator('.guild-note button, .modal-overlay button').filter({ hasText: /Enter|Start|Go|Yes|Set out|Begin/i }).first(); if (await btn.count()) { await btn.click({ force: true }); await L.sleep(1500); } }
      mark('camp'); await L.sleep(2200);
      const share = await p.evaluate(() => dailyShareText({ n: (dailyToday() || {}).n || 1, outcome: 'victory', turns: 41, who: 'Dwarf Armsmaster', log: 'WWSWEC|WWBWSWEC|WSWEB' }));
      mark('share card'); await p.evaluate(({ h, s }) => window.__end(`<b>${h}</b><span>Share your result:</span><pre>${s.replace(/</g, '&lt;')}</pre>`), { h: C.endText, s: share }); await L.sleep(3200);
    } else {
      if (!lidFirst) { const lid = await p.locator('#chest-lid').boundingBox();
        if (lid) { const x = lid.x + lid.width / 2, y = lid.y + lid.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let k = 1; k <= 6; k++) { await p.mouse.move(x + k * 3, y - k * 22); await L.sleep(12); } await p.mouse.up(); }
        mark('roll'); await L.sleep(1100); } else await L.sleep(500);
      await cap('');
      if (C.rollCap) { await cap(C.rollCap); mark('rollCap'); await L.sleep(1700); }
      if (C.puzzle) { await cap(C.puzzle[0]); mark('puzzle'); await L.sleep(2600); for (const n of C.puzzle.slice(1)) { await cap(n); await L.sleep(700); } await cap(''); }
      for (const [i, t] of (C.acts || [])) { await cap(t); mark('act' + i); await L.sleep(900); await L.tapDie(p, i); await L.sleep(1100); }
      if (C.skillFirst) { await p.click('#ability-btn', { force: true }).catch(() => {}); mark('skill'); await L.sleep(700); }
      if (C.skillActs) { await p.click('#ability-btn', { force: true }); mark('skill'); await L.sleep(450);
        for (const [i, t] of C.skillActs) { await cap(t); mark('skill' + i); await L.sleep(1000); await L.tapDie(p, i); await L.sleep(1100); }
        if (C.afterSkill) { await cap(C.afterSkill); await L.sleep(1500); } await cap(''); }
      for (const [k, i] of C.path.entries()) { if (C.caps && C.caps[k]) { await cap(C.caps[k]); mark('cap' + k); await L.sleep(900); } await L.tapDie(p, i); await L.sleep(C.caps ? 750 : 520); }
      mark('path drawn');
      if (C.exactKill) await p.evaluate(() => { const full = (S.fetchArmed || (S.klass && S.klass.pet)) ? S.path.concat(petFetchSteps(S.path)) : S.path; const d = computePathEffects(full).totalDamage; S.encounter.maxHealth = Math.max(S.encounter.maxHealth, d); S.encounter.curHealth = d; render(); });
      if (C.preGo) { await cap(C.preGo); await L.sleep(1400); await cap(''); }
      await L.sleep(700); await p.click('#resolve-btn', { force: true }); mark('go');
      const t1 = Date.now(); let hit = null;
      while (Date.now() - t1 < 12000) {
        hit = await p.evaluate((w) => { if (w === 'stamp' && document.querySelector('.clever-seal')) return 'stamp';
          if (w === 'saved' && document.querySelector('.ps-title')) return 'saved';
          if (w === 'cleared' && !S.tray.some(c => c.minion)) return 'cleared';
          if (w === 'nextturn' && S.needRoll && !S.transitioning) return 'nextturn';
          if (w && w.startsWith('dealt:') && S.encounter && S.encounter.curHealth <= +w.slice(6) && S.encounter.curHealth > 0) return 'dealt'; // the foe is down to what the miss leaves
          if (w === 'loot' && (S.lootChoice || document.querySelector('.loot-overlay'))) return 'loot';
          if (!w && S.encounter && S.encounter.curHealth <= 0) return 'down'; return null; }, C.waitFor || null);
        if (hit) break; await L.sleep(60);
      }
      mark(hit || 'timeout');
      if (C.waitFor === 'loot') { await L.sleep(1400); if (await p.locator('.loot-chest-btn').count()) { await p.click('.loot-chest-btn', { force: true }); mark('chest opened'); } await L.sleep(2400); }
      else await L.sleep(C.missOf ? 400 : C.afterCap ? 200 : C.waitFor ? 1800 : 1100); // Dec 29: let the hp bar settle on the near miss
      if (C.afterCap) { await cap(C.afterCap); mark('afterCap'); await L.sleep(2200); }
      await p.evaluate(h => window.__end(`<b>${h[0]}</b><span>${h[1]}</span>`), [C.endText, C.endSub || 'Dungeon Scramble · out now on Google Play']); mark('end card'); await L.sleep(2200);
    }
    await cdp.send('Page.stopScreencast'); fs.writeFileSync(`${DIR}/times.json`, JSON.stringify(frames)); fs.writeFileSync(`${DIR}/events.json`, JSON.stringify(ev));
    console.log(name, 'frames', frames.length, 'seconds', (frames[frames.length - 1] - frames[0]).toFixed(1), JSON.stringify(ev));
    await ctx.close();
  }
  await b.close();
})();
