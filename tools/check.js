// One command for every automated check (Oct 17, Jeremy: "cut testing redundancies").
// Opens ONE browser and runs each test script through it (each gets its own fresh tab context),
// instead of every script launching Chromium and loading the 3.5 MB game separately.
// usage: node tools/check.js            (all checks; build first with `node build.js`)
//        node tools/check.js quick      (sim + the fast UI checks, for small changes)
//        node tools/check.js only a,b   (just these; lets the full list run as parallel parts, Dec 22)
// Prints one line per check and exits 1 if any failed. tools/bugsearch.js (long) stays separate.
const path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node22/lib/node_modules/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const ALL = [
  ['sim',        'tools/sim.js'],                   // random-legal bot, 5 origin/class combos: JS errors only
  ['classes',    'tools/tests/test_classes.js'],    // class passives, wraps, relic interactions, Boost tokens, save/load
  ['wrap',       'tools/tests/test_wrap.js'],       // Dungeoneer seam moves
  ['ui',         'tools/tests/test_ui.js'],         // camp flow, shrine screen, quest paper, music, portrait, uploads
  ['pathrender', 'tools/tests/test_pathrender.js'], // fast path redraw == full redraw
  ['pathpaint', 'tools/tests/test_pathpaint.js'], // a path tap rebuilds nothing outside the tray (Dec 19, Kat's flashing)
  ['trail', 'tools/tests/test_trail.js'], // the path line stays on the dice although their centres are kept (Dec 27, slow phones)
  ['trayfast',   'tools/tests/test_trayfast.js'],   // fast tray redraw == full redraw
  ['playback',   'tools/tests/test_playback.js'],   // turn playback fast path == full redraw, every step (Nov 4)
  ['fuzzredraw', 'tools/tests/test_fuzzredraw.js'], // random fight actions: in-place redraw == full rebuild, every screen (Dec 16)
  ['trayact',    'tools/tests/test_trayact.js'],    // Swap / Reroll
  ['shrines',    'tools/tests/test_shrines.js'],    // every shrine option
  ['scramble',   'tools/tests/test_scramble.js'],   // Scramble flick gate + Depth presets
  ['unlock',     'tools/tests/test_unlock.js'],     // store app: Floor 1 unlock gate (needs node build.js --app)
  ['demo',       'tools/tests/test_demo.js'],       // free demo ending counts as a run, fits, opens the Daily (needs node build.js --demo; Dec 1)
  ['portal',     'tools/tests/test_portal.js'],     // CrazyGames demo: no store links, fits small frames, runs in a frame (needs node build.js --portal; Dec 23)
  ['loading',    'tools/tests/test_loading.js'],  // the cover shows while a web build loads and leaves once the title is up (needs --demo and --portal builds; Jan 2)
  ['playables',  'tools/tests/test_playables.js'],  // YouTube Playables: Bridge start, YouTube save both ways, quiet on pause/mute, no outside calls or links (needs node build.js --playables; Dec 26)
  ['menu',       'tools/tests/test_menu.js'],       // Menu, Main Menu, Abandon, Play Again and Daily go back without a reload; the page matches a fresh load (Dec 26)
  ['quickstart', 'tools/tests/test_quickstart.js'], // first run: straight into the guided fight
  ['firstgame', 'tools/tests/test_firstgame.js'], // Dec 27: set first-game Floor 1, no healer first fight, short-path nudge
  ['forks',      'tools/tests/test_forks.js'],      // forks in the road: two doors, loot per door, save/resume
  ['routegoals', 'tools/tests/test_routegoals.js'], // route-goal Wanted posters: shape checks, sign fit, a real turn (Nov 8)
  ['shareask',   'tools/tests/test_shareask.js'],   // mid-run play-data ask + live in_progress copies (Nov 9)
  ['bothdown',   'tools/tests/test_bothdown.js'],   // you and the monster both at 0 in one hit (Nov 11)
  ['resume',     'tools/tests/test_resume.js'],     // closing the app on the loot chest / equip sheet resumes there (Nov 12)
  ['preview',    'tools/tests/test_preview.js'],    // next-turn damage = what lands, relics included (Nov 12)
  ['screens',    'tools/tests/test_screens.js'],    // 16 screens x 2 phones: never taller than the phone, same as the approved pictures (Nov 12)
  ['shortfit',   'tools/tests/test_shortfit.js'],   // short phones (375x553, 436x653, 360x640): the card zooms to fit, tray on screen (Dec 2)
  ['crescendo',  'tools/tests/test_crescendo.js'],  // big turns stamp their total and hold a beat; small/Skip/kill don't (Nov 12)
  ['savefields', 'tools/tests/test_savefields.js'], // every S field is RUN (saved) or SCREEN (not); saves round-trip (Nov 12)
  ['morph',      'tools/tests/test_morph.js'],      // camp redraws in place (morphHTML) and always equals a fresh draw (Nov 12)
  ['egg',        'tools/tests/test_egg.js'],        // Additive Inverse Easter egg, echo, loot, save; Skill not on path dice; quest poster; path feats (Nov 25)
  ['counter',    'tools/tests/test_counter.js'],   // the path counter tells the truth: preview = what the dice did = what the foe lost, every class, random relics (Dec 11)
  ['lethal',     'tools/tests/test_lethal.js'],    // the skull warning = whether the turn really kills you, 3,000 random turns (Dec 22)
  ['undo',       'tools/tests/test_undo.js'],      // Clear/Reroll/Print/Freeze token/Daily do what they say (Dec 22)
  ['expect',     'tools/tests/test_expect.js'],    // player expectations: Train lands in the Tray, Depth suggestion, Menu on end screens, Thaw, achievement text in view (Dec 7)
  ['reveal',     'tools/tests/test_reveal.js'],    // every tap on records, Codex, settings, camp, fight: what it shows is in view (Dec 7)
  ['pc',         'tools/tests/test_pc.js'],         // PC layout (?pc=1): split fight, hover panel, key letters, off on phones (Nov 13)
];
const ONLY = new Set((process.argv[3] || '').split(',').filter(Boolean));
const QUICK = new Set(['sim', 'pathrender', 'pathpaint', 'trayfast', 'playback', 'ui', 'scramble']);

(async () => {
  const which = process.argv[2] === 'quick' ? ALL.filter(([k]) => QUICK.has(k)) : process.argv[2] === 'only' ? ALL.filter(([k]) => ONLY.has(k)) : ALL;
  process.argv.length = 2; // some tests read their own arguments (reveal): they must not see these
  const real = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  // Every script calls chromium.launch() and browser.close(); hand each its own wrapper around the shared browser.
  // A test is finished when IT closes its browser (sim.js also calls process.exit, which is made a no-op here).
  let current = null; // {resolve} of the running test, captured when that test launches
  const launch = async () => {
    const mine = current; const ctxs = [];
    return {
      newPage: async (opts) => { const ctx = await real.newContext(opts || {}); ctxs.push(ctx); return ctx.newPage(); },
      newContext: async (opts) => { const ctx = await real.newContext(opts || {}); ctxs.push(ctx); return ctx; },
      close: async () => { for (const c of ctxs) { try { await c.close(); } catch (e) {} } if (mine) mine.resolve(); },
    };
  };
  pw.chromium.launch = launch;
  try { const alt = require('/opt/node22/lib/node_modules/playwright'); if (alt !== pw) alt.chromium.launch = launch; } catch (e) {}
  const realExit = process.exit; process.exit = () => {};
  process.on('unhandledRejection', e => console.log('CRASH ' + String(e && e.message || e).split('\n')[0]));

  // Dec 12: first make sure each built game loads at all. A script error once made every check wait forever on a page
  // that never started; now it fails here in a few seconds, naming the error.
  {
    const fs = require('fs'); const builds = ['dist/dungeon_scramble.html', 'dist/app/dungeon_scramble.html', 'dist/demo/dungeon_scramble_demo.html', 'dist/portal/dungeon_scramble_demo.html'];
    let broken = 0;
    for (const b of builds) {
      const f = path.join(ROOT, b); if (!fs.existsSync(f)) continue;
      const ctx = await real.newContext(); const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', e => errs.push(e.message));
      try { await page.goto('file://' + f, { timeout: 30000 }); await page.waitForFunction(() => typeof S !== 'undefined' && typeof GAME_VERSION !== 'undefined', null, { timeout: 15000 }); }
      catch (e) { errs.push('the game never started (' + String(e.message).split('\n')[0] + ')'); }
      await ctx.close();
      if (errs.length) { broken++; console.log(`FAIL  load        ${b}: ${errs.slice(0, 3).join(' | ')}`); }
    }
    if (broken) { console.log('\nThe game does not load; no other checks were run.'); await real.close(); realExit(1); return; }
    console.log('ok    load        every built game starts');
  }
  const results = []; const t0 = Date.now();
  for (const [key, file] of which) {
    const lines = []; const log = console.log;
    console.log = (...a) => lines.push(a.join(' '));
    const done = new Promise(res => { current = { resolve: res }; });
    const t = Date.now();
    try { delete require.cache[require.resolve(path.join(ROOT, file))]; require(path.join(ROOT, file)); await done; }
    catch (e) { lines.push('CRASH ' + e.message); }
    await new Promise(r => setTimeout(r, 200)); // let the script's last lines print
    console.log = log;
    const text = lines.join('\n');
    const failed = /\bFAIL\b|CRASH|PAGE ERRORS|threw errors/.test(text);
    const oks = (text.match(/^ok\b/gm) || []).length + (text.match(/^PASS\b/gm) || []).length;
    results.push({ key, failed, secs: ((Date.now() - t) / 1000).toFixed(1) });
    log(`${failed ? 'FAIL' : 'ok  '}  ${key.padEnd(11)} ${String(oks).padStart(3)} passed  ${results[results.length - 1].secs}s`);
    if (failed) log(text.split('\n').filter(l => /FAIL|CRASH|error|ERRORS/i.test(l)).slice(0, 12).map(l => '      ' + l).join('\n'));
  }
  await real.close();
  const bad = results.filter(r => r.failed).length;
  console.log(`\n${bad ? bad + ' check(s) failed' : 'All checks passed'} in ${((Date.now() - t0) / 1000).toFixed(0)}s.`);
  realExit(bad ? 1 : 0);
})();
