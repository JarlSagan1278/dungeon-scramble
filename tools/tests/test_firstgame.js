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
  console.log((errors.length ? 'FAIL ' : 'ok   ') + 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
})();
