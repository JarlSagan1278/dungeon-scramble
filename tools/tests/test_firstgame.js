// First game (Dec 27, play data): a device's first game has a set Floor 1 (FIRST_GAME, data.js), no run opens on a
// healing foe, and the short-path nudge (Go on a 1-2 die path while a 4-die path is open) stops once per fight.
// usage: node tools/tests/test_firstgame.js   (prints ok/FAIL lines)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 395, height: 769 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); localStorage.setItem('dungeonScrambleTipsTest', '1'); } catch (e) {} });
  await page.goto('file://' + path.resolve(__dirname, '../../dist/dungeon_scramble.html'));
  const out = await page.evaluate(() => {
    const res = []; const ok = (c, m) => res.push((c ? 'ok   ' : 'FAIL ') + m);
    META.coachSeen = { armsmaster: 1, guard: 1, dungeoneer: 1, arcanist: 1 };
    // walk Floor 1, taking door d at each fork; returns the room names in order
    const walk = (guide, d) => {
      newGame('dwarf', 'armsmaster'); S.guide = guide;
      const seen = [];
      for (let g = 0; g < 40 && S.floorIdx === 0; g++) {
        if (S.forkChoice) { seen.push('[' + S.forkChoice.doors.map(x => x.name).join('|') + ']'); pickForkDoor(d); }
        if (S.screen === 'camp') { campLeave(); continue; }
        if (S.encounter) seen.push(S.encounter.name);
        if (S.guide) S.guide.stage = 'done';
        if (S.encounter && S.encounter.type === 'Boss') break;
        S.lootChoice = null; S.screen = 'game'; S.routeStep++; advanceRoute();
      }
      return seen;
    };
    const a = walk({ stage: 'pending' }, 1).join(' > ');
    ok(a === 'Filament Bunny > Wooden Golem > [Healthy Hearth|Unbound Automa] > Unbound Automa > Viscous Orb > [Feral Pet Rock|Amanitabomination] > Amanitabomination > Grosteque Grafter', 'first game, Elite doors: ' + a);
    const b = walk({ stage: 'pending' }, 0).join(' > ');
    ok(b === 'Filament Bunny > Wooden Golem > [Healthy Hearth|Unbound Automa] > Healthy Hearth > Viscous Orb > [Feral Pet Rock|Amanitabomination] > Feral Pet Rock > Grosteque Grafter', 'first game, Standard doors: ' + b);
    // later runs: random again, and never a healer first
    const firsts = new Set(), bosses = new Set(); let healer = 0;
    for (let k = 0; k < 120; k++) { newGame('dwarf', 'armsmaster'); S.guide = null; campLeave(); const e = S.encounter; firsts.add(e.name); if (e.heal) healer++; }
    for (let k = 0; k < 30; k++) { const w = walk(null, k % 2); bosses.add(w[w.length - 1]); }
    ok(healer === 0, `no healing foe in ${120} first fights (${[...firsts].join(', ')})`);
    ok(firsts.size >= 2 && bosses.size >= 2, `later runs stay random (${firsts.size} first foes, ${bosses.size} bosses)`);
    return res;
  });
  out.forEach(l => console.log(l));
  // the nudge, with real taps
  await page.evaluate(() => { localStorage.removeItem('dungeonScrambleLongPaths'); newGame('dwarf', 'armsmaster'); S.guide = null; campLeave(); S.needRoll = false;
    S.encounter.curHealth = S.encounter.health = 99; render(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelectorAll('#room-callout,#room-callout-scrim,#floor-card').forEach(n => n.remove()));
  const first = await page.evaluate(() => { for (let i = 0; i < 16; i++) { S.path = []; if (canSelect(i) && getFaceForIdx(i).type !== 'blank') { S.path = []; return i; } } return -1; });
  await page.click(`#tray .die[data-idx="${first}"]`);
  await page.waitForTimeout(200);
  const before = await page.evaluate(() => ({ len: S.path.length, open: longPathOpen(4) }));
  await page.click('#resolve-btn'); await page.waitForTimeout(500);
  const n1 = await page.evaluate(() => ({ bubble: !!document.getElementById('tip-bubble'), text: (document.getElementById('tip-bubble') || {}).textContent || '', moving: !!S.transitioning, turn: S.turnNumber, nudged: !!S.encounter.nudged }));
  const fire = before.len === 1 && !!before.open;
  console.log((!fire || (n1.bubble && !n1.moving && n1.turn === 0 && /Short path/.test(n1.text)) ? 'ok   ' : 'FAIL ') + `first Go on a 1-die path stops with the hint (open: ${before.open}; ${JSON.stringify(n1).slice(0, 160)})`);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await page.click('#resolve-btn'); await page.waitForTimeout(300);
  const n2 = await page.evaluate(() => ({ moving: !!S.transitioning || S.turnNumber > 0 }));
  console.log((n2.moving ? 'ok   ' : 'FAIL ') + 'second Go sends the path');
  const n3 = await page.evaluate(() => { localStorage.setItem('dungeonScrambleLongPaths', '5'); S.encounter.nudged = false; return shortPathNudge(); });
  console.log((n3 === null ? 'ok   ' : 'FAIL ') + 'no nudge after 5 long paths on the device');
  // Dec 31: the first game marks one pick as Suggested on the loot and relic windows; later runs mark none
  const sug = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), count = () => document.querySelectorAll('.first-suggest .first-suggest-ribbon').length;
    const shut = () => { document.querySelectorAll('.modal-overlay').forEach(n => n.remove()); S.lootChoice = null; S.relicChoice = null; };
    const loot = async guide => { shut(); newGame('dwarf', 'armsmaster'); S.guide = guide; campLeave(); S.lootChoice = { options: [clone(FLOORS[0].lootPool[0]), clone(FLOORS[0].lootPool[1]), clone(FLOORS[0].lootPool[2])], lootName: 'Alloy', opened: true }; render(); await wait(300); return count(); };
    const relic = async guide => { shut(); newGame('dwarf', 'armsmaster'); S.guide = guide; campLeave(); S.relicChoice = { name: 'Healthy Hearth', options: ['shrine_bell', 'barbed_buckler', 'pivot_compass'], left: 1 }; render(); await wait(300);
      const c = [...document.querySelectorAll('.relic-choice-card')]; return { n: count(), which: c.findIndex(x => x.classList.contains('first-suggest')) }; };
    const r = { lootFirst: await loot({ stage: 'done' }), lootLater: await loot(null), relicFirst: await relic({ stage: 'done' }), relicLater: (await relic(null)).n };
    shut(); return r; });
  console.log((sug.lootFirst === 1 && sug.lootLater === 0 && sug.relicFirst.n === 1 && sug.relicFirst.which === 1 && sug.relicLater === 0 ? 'ok   ' : 'FAIL ') + `first game marks one Suggested loot die and relic (Nature's Thorns here), later runs none ${JSON.stringify(sug)}`);
  // Dec 31 ("Do 1245"): fight 2's set big turn, the New die, the early medals and the door's goal line
  const five = await page.evaluate(() => {
    const big = []; const pairs = [['dwarf','armsmaster'],['dwarf','guard'],['gnome','arcanist'],['gnome','dungeoneer'],['dwarf','dungeoneer'],['gnome','guard']];
    for (const [o, k] of pairs) for (let n = 0; n < 6; n++) {
      newGame(o, k); S.guide = { stage: 'pending' }; campLeave(); S.guide.stage = 'done'; S.lootChoice = null; S.routeStep++; advanceRoute();
      const ev = S.tele.events.filter(e => e.e === 'big_turn_set'); const e = S.encounter;
      big.push(ev.length === 1 && ev[0].len >= 6 && ev[0].dmg >= e.curHealth ? 1 : 0); }
    // later runs keep their roll
    newGame('dwarf', 'armsmaster'); S.guide = null; campLeave(); S.lootChoice = null; S.routeStep++; advanceRoute(); const later = S.tele.events.filter(e => e.e === 'big_turn_set').length;
    // a die equipped in the first game: face up and marked on its first roll, unmarked after a turn
    newGame('dwarf', 'armsmaster'); S.guide = { stage: 'done' }; campLeave(); S.pendingLootDie = clone(FLOORS[0].lootPool.find(d => d.faces.some(f => f.type === 'blank')) || FLOORS[0].lootPool[0]); swapInLootDie(15);
    let up = 0; for (let k = 0; k < 20; k++) { scrambleTray(false); if (currentFace(S.tray[15]).type !== 'blank') up++; }
    S.needRoll = false; render(); const tag = !!document.querySelector('#tray .die[data-idx="15"] .fresh-die-tag');
    const i = [...Array(16).keys()].find(j => canSelect(j)); toggleSelect(i); endTurnButton(); const after = S.tray.some(c => c.freshDie);
    // medals on the spot, listed at the end
    META.achievements = {}; newGame('dwarf', 'armsmaster'); S.guide = null; medalNow('first_path5'); medalNow('first_path5'); const end = recordMetaProgress('defeat').map(a => a.id);
    // the door's goal line
    newGame('dwarf', 'armsmaster'); S.guide = { stage: 'pending' }; campLeave(); S.guide.stage = 'done'; S.lootChoice = null; S.routeStep++; advanceRoute(); showRoomCallout._runStart = S.tele.runId;
    showRoomCallout({ name: S.encounter.name, type: 'Enemy' }); const goal = (document.querySelector('#room-callout .rc-goal') || {}).textContent || '';
    document.querySelectorAll('#room-callout,#room-callout-scrim').forEach(n => n.remove());
    return { big: big.reduce((a, b) => a + b, 0) + '/' + big.length, later, up, tag, after, end, goal };
  });
  console.log((five.big === '36/36' && five.later === 0 ? 'ok   ' : 'FAIL ') + `first game's fight 2 holds a 6+ die path that kills (${five.big}); later runs keep their roll (${five.later})`);
  console.log((five.up === 20 && five.tag && !five.after ? 'ok   ' : 'FAIL ') + `a die equipped in the first game lands face up and marked New until a turn is played ${JSON.stringify([five.up, five.tag, five.after])}`);
  console.log((five.end.filter(x => x === 'first_path5').length === 1 && five.end[0] === 'first_path5' ? 'ok   ' : 'FAIL ') + `a mid-run medal unlocks once and is listed on the end screen ${JSON.stringify(five.end)}`);
  console.log((/Goal: beat the Floor 1 boss\. \d rooms left, counting this one\./.test(five.goal) ? 'ok   ' : 'FAIL ') + `the first game's door shows the goal (${five.goal})`);
  // Dec 31 (lesson per fight): the first fight after the Golem sets a Leap that joins two groups of attack dice (and the
  // Maneuver tip waits for it); the game's first Minion gets a Leap lined up to jump it
  const les = await page.evaluate(() => {
    const pairs = [['dwarf','armsmaster'],['dwarf','guard'],['gnome','arcanist'],['gnome','dungeoneer'],['gnome','guard'],['dwarf','arcanist']]; let leap = 0, minion = 0, cleared = 0, n = 0;
    for (const [o, k] of pairs) for (let r = 0; r < 4; r++) { n++;
      newGame(o, k); S.guide = { stage: 'pending' }; campLeave(); S.guide.stage = 'done'; S.lootChoice = null; S.routeStep = 5; advanceRoute();
      const ev = S.tele.events.find(e => e.e === 'lesson_set' && e.k === 'leap'), L = S.guide.lessons;
      if (ev && ev.dmg >= ev.plain + 3 && L.leap.cell >= 0 && currentFace(S.tray[L.leap.cell]).type === 'leap') leap++;
      placePendingMinions(1); firstGameMinionLesson(); const m = L.minion;
      if (m && m.cell >= 0 && S.tray[m.cell].minion && currentFace(S.tray[m.leap]).type === 'leap') { minion++;
        const land = 2 * m.cell - m.leap; S.path = []; toggleSelect(m.leap); toggleSelect(land);
        if (S.path.length === 2 && computePathSteps(S.path.slice()).some(st => st.leapClearIdx === m.cell)) cleared++; S.path = []; } }
    // later runs: no set trays
    newGame('dwarf', 'armsmaster'); S.guide = null; campLeave(); S.lootChoice = null; S.routeStep = 5; advanceRoute();
    return { n, leap, minion, cleared, later: S.tele.events.filter(e => e.e === 'lesson_set').length };
  });
  console.log((les.leap === les.n && les.minion === les.n && les.cleared === les.n && les.later === 0 ? 'ok   ' : 'FAIL ') + `first game: Leap lesson set ${les.leap}/${les.n}, Minion lesson set ${les.minion}/${les.n} and its jump clears it ${les.cleared}/${les.n}; later runs ${les.later}`);
  // Dec 31 (walkthrough): a tip covered within 1.5 s comes back; finishing the guided fight counts the Combo card as seen
  const cov = await page.evaluate(() => { localStorage.setItem('dungeonScrambleTipsTest', '1');
    newGame('dwarf', 'armsmaster'); S.guide = null; campLeave(); S.lootChoice = null; S.routeStep = 2; advanceRoute(); S.needRoll = false; render();
    document.querySelectorAll('#room-callout,#room-callout-scrim,#floor-card,#symbol-intro').forEach(n => n.remove()); TIPS_SEEN.clear(); LESSON_ROOM = null; hideTip(); updateTips();
    const k = _tip && _tip.k; const ov = document.createElement('div'); ov.className = 'modal-overlay'; document.body.appendChild(ov); updateTips();
    const back = k && !TIPS_SEEN.has(k) && !_tip; ov.remove(); localStorage.removeItem('dungeonScrambleTipsTest');
    newGame('dwarf', 'armsmaster'); S.guide = { stage: 't2' }; SYMBOLS_SEEN.delete('combo'); guideFinish('won'); const combo = SYMBOLS_SEEN.has('combo');
    return { k, back, combo }; });
  console.log((cov.k && cov.back && cov.combo ? 'ok   ' : 'FAIL ') + `a tip covered at once comes back later (${cov.k}: ${cov.back}); the guided fight counts the Combo card as seen (${cov.combo})`);
  // Dec 31: the Golem's door has the goal even when the guided fight's turn-2 lessons carry into it; the first game's
  // Equip window opens with the Suggested die picked, so Replace is one tap
  const eq = await page.evaluate(async () => {
    newGame('dwarf', 'armsmaster'); S.guide = { stage: 't2', carry: 'x' }; campLeave(); S.lootChoice = null; S.routeStep = 2; advanceRoute(); showRoomCallout._runStart = S.tele.runId;
    showRoomCallout({ name: S.encounter.name, type: 'Enemy' }); const goal = !!document.querySelector('#room-callout .rc-goal');
    document.querySelectorAll('#room-callout,#room-callout-scrim').forEach(n => n.remove());
    const one = async first => { newGame('dwarf', 'armsmaster'); S.guide = first ? { stage: 'done' } : null; campLeave(); S.lootChoice = null;
      S.pendingLootDie = clone(FLOORS[0].lootPool[0]); render(); await new Promise(r => setTimeout(r, 150));
      const t = (document.querySelector('#swap-go') || {}).textContent; document.querySelectorAll('.modal-overlay').forEach(n => n.remove()); S.pendingLootDie = null; return t; };
    return { goal, first: await one(true), later: await one(false) }; });
  console.log((eq.goal && eq.first === 'Replace' && eq.later === 'Suggest' ? 'ok   ' : 'FAIL ') + `Golem door goal with carried lessons (${eq.goal}); Equip button first game "${eq.first}", later runs "${eq.later}"`);
  console.log((errors.length ? 'FAIL ' : 'ok   ') + 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
})();
