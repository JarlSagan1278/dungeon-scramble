// Slow-phone profile (Dec 27, play data: 3 of 4 new players got the slow-device flag, mostly from freezes, not a low
// frame rate). Plays real fights with real taps on a phone-sized page with the CPU slowed (CDP), and reports every long
// frame by moment (tap, playback, roll, room change) and by the code Chrome blames for it (Long Animation Frames).
// usage: node tools/perf/slowphone.js [cpu=6] [fights=6] [file=dist/dungeon_scramble.html] [slow=0|1]
//   slow=1 starts with the game's lighter effects on (SLOW_DEVICE), as a phone that was flagged plays.
// Output: summary on stdout, full entries in tools/perf/out_slowphone.json (git-ignored).
const path = require('path'), fs = require('fs'), http = require('http'); // http: on a file:// page Chrome names no scripts in long-frame reports
const { chromium } = require('playwright');
const A = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')));
const BUDGET = +(A.budget || 420) * 1000, T0 = Date.now(), LOG = m => process.stderr.write(`[${Math.round((Date.now() - T0) / 1000)}s] ${m}\n`);
const CPU = +(A.cpu || 6), FIGHTS = +(A.fights || 6), FILE = path.resolve(A.file || 'dist/dungeon_scramble.html');

(async () => {
  const server = http.createServer((q, r) => { const f = path.join(path.dirname(FILE), decodeURIComponent(q.url.split('?')[0]) === '/' ? path.basename(FILE) : decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'text/javascript' : 'application/octet-stream' }); r.end(b); }); });
  await new Promise(ok => server.listen(0, ok));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 722 }, deviceScaleFactor: 3, hasTouch: false });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(({ slow, seed, stub }) => {
    try { localStorage.setItem('dungeonScrambleTutorialSeen_v1', '1'); localStorage.setItem('dungeonScrambleRollTest', '1'); } catch (e) {}
    window.__ph = 'boot'; window.__marks = []; window.__frames = []; window.__loaf = [];
    window.__mark = p => { window.__ph = p; window.__marks.push({ p, t: performance.now() }); };
    let last = 0; const loop = t => { if (last) window.__frames.push({ t, dt: t - last, p: window.__ph }); last = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 50) window.__loaf.push({
      t: e.startTime, dur: Math.round(e.duration), p: window.__ph, block: Math.round(e.blockingDuration || 0),
      render: Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0),
      layout: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0),
      scripts: (e.scripts || []).map(s => ({ fn: s.sourceFunctionName || '', inv: s.invoker || '', dur: Math.round(s.duration), layout: Math.round(s.forcedStyleAndLayoutDuration || 0), pos: s.sourceCharPosition })) });
    }).observe({ type: 'long-animation-frame', buffered: true });
    if (slow) window.__forceSlow = 1;
    if (seed) { let a = seed >>> 0; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    // stub=a,b: turn named game functions into no-ops (an upper bound on what they cost)
    if (stub) window.addEventListener('DOMContentLoaded', () => stub.split(',').forEach(n => { try { window.eval(`${n} = function(){}`); } catch (e) {} }));
  }, { slow: A.slow === '1', seed: +(A.seed || 0), stub: A.stub || '' });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForTimeout(1500);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  // prof=1: Chrome's sampling CPU profile (real call stacks; forced layout counts in the script that forced it)
  if (A.prof === '1') { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  // trace=1: a Chrome trace of the whole run (layout with the script line that forced it, every timer/click call)
  if (A.trace === '1') await cdp.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { includedCategories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'v8.execute', 'blink.user_timing'] } });
  await page.evaluate(() => { if (window.__forceSlow) SLOW_DEVICE = true; META.coachSeen = { armsmaster: 1 };
    newGame('dwarf', 'armsmaster'); S.guide = null; render(); });
  const clearOverlays = () => page.evaluate(() => document.querySelectorAll('#room-callout,#room-callout-scrim,#floor-card,#tip-bubble,#tip-ring').forEach(n => n.remove()));
  const settle = async (ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const busy = await page.evaluate(() => !!(S && S.transitioning)); if (!busy) return; await page.waitForTimeout(150); } };
  let fights = 0, turns = 0;
  for (let g = 0; g < 400 && fights < FIGHTS && Date.now() - T0 < BUDGET; g++) {
    const st = await page.evaluate(() => ({ foe: S.encounter ? S.encounter.name + " " + S.encounter.curHealth + " t" + S.turnNumber + " p" + S.path.length : "", screen: S.screen, fork: !!S.forkChoice, loot: !!S.lootChoice, final: !!(S.lootChoice && S.lootChoice.final), pend: !!S.pendingLootDie, need: !!S.needRoll, shrine: !!(S.shrineResult || S.relicChoice || S.shrineChoice), busy: !!S.transitioning }));
    LOG(`${st.foe} ${st.screen}${st.fork ? ' fork' : ''}${st.loot ? ' loot' : ''}${st.pend ? ' equip' : ''}${st.need ? ' roll' : ''}${st.busy ? ' busy' : ''} fights ${fights} turns ${turns}`);
    if (st.busy) { await settle(); continue; }
    if (/victory|gameover|demoEnd|unlock/.test(st.screen)) break;
    if (st.fork) { await page.evaluate(() => { __mark('room'); pickForkDoor(1); }); await page.waitForTimeout(2500); continue; }
    if (st.final) { await page.evaluate(() => openFinalChest()); await page.waitForTimeout(1500); continue; }
    if (st.loot) { await page.evaluate(() => { __mark('loot'); chooseLoot(S.lootChoice.options[0]); render(); }); await page.waitForTimeout(1500); continue; }
    if (st.pend) { await page.evaluate(() => { __mark('equip'); swapInLootDie(0); document.querySelectorAll('.modal-overlay').forEach(n => n.remove()); render(); }); await page.waitForTimeout(1500); continue; }
    if (st.screen === 'camp') { await page.evaluate(() => { __mark('room'); campLeave(); }); await page.waitForTimeout(2500); continue; }
    if (st.screen === 'shrine') { await page.evaluate(() => { __mark('room'); if (S.shrineResult) continueFromShrine(); else if (S.relicChoice) chooseRelic(S.relicChoice.options[0]); else if (S.shrineChoice) chooseShrineOption(S.shrineChoice.options[0]); else applyShrineBoon(S.encounter); }); await page.waitForTimeout(2000); continue; }
    if (st.screen !== 'game') { await page.waitForTimeout(500); continue; }
    await clearOverlays();
    if (st.need) { await page.evaluate(() => { __mark('roll'); scrambleRoll(0, 1); }); await page.waitForTimeout(2500); continue; }
    // a long path, tapped die by die
    const p = await page.evaluate(() => { const keep = S.path; let best = [];
      const grow = q => { if (q.length > best.length) best = q.slice(); if (best.length >= 7) return; for (let j = 0; j < 16; j++) { S.path = q; if (canSelect(j) && getFaceForIdx(j).type !== 'blank') grow(q.concat(j)); if (best.length >= 7) return; } };
      for (let i = 0; i < 16 && best.length < 7; i++) { S.path = []; if (canSelect(i)) grow([i]); } S.path = keep; return best; });
    await page.evaluate(() => __mark('tap'));
    for (const i of p) { await page.click(`#tray .die[data-idx="${i}"]`, { force: true, timeout: 8000 }).catch(() => LOG('tap missed ' + i)); await page.waitForTimeout(250); }
    if (turns > 0 && (await page.evaluate(() => S.turnNumber)) > 6) await page.evaluate(() => { S.encounter.curHealth = 1; });
    const top = await page.evaluate(() => { const at = q => { const e = document.querySelector(q); if (!e) return 'none'; const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h ? (h.id || h.className || h.tagName).toString().slice(0, 40) : 'null'; };
      return { path: S.path.length, go: at('#resolve-btn'), die: at('#tray .die') }; });
    if (!top.path) LOG('no path after taps: ' + JSON.stringify(top));
    await page.evaluate(() => __mark('go'));
    await page.click('#resolve-btn', { force: true, timeout: 8000 }).catch(() => LOG('go missed')); turns++;
    await page.waitForTimeout(300); await settle();
    const won = await page.evaluate(() => !S.encounter || S.encounter.curHealth <= 0 || S.screen !== 'game' || !!S.lootChoice);
    if (won) { fights++; await page.evaluate(() => __mark('after')); await page.waitForTimeout(1500); }
    else await page.evaluate(() => __mark('idle'));
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  let prof = null; if (A.prof === '1') prof = (await cdp.send('Profiler.stop')).profile;
  let trace = null;
  if (A.trace === '1') {
    const done = new Promise(ok => cdp.once('Tracing.tracingComplete', ok)); await cdp.send('Tracing.end'); const { stream } = await done;
    let buf = ''; for (;;) { const r = await cdp.send('IO.read', { handle: stream, size: 4 << 20 }); buf += r.base64Encoded ? Buffer.from(r.data, 'base64').toString() : r.data; if (r.eof) break; }
    trace = JSON.parse(buf); trace = trace.traceEvents || trace;
  }
  const html = fs.readFileSync(FILE, 'utf8').split('\n');
  const met = {}; (await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics.forEach(m => met[m.name] = m.value);
  const data = await page.evaluate(() => ({ frames: window.__frames, loaf: window.__loaf, slow: SLOW_DEVICE, version: GAME_VERSION }));
  await browser.close(); server.close();
  // summary
  const by = {}; for (const f of data.frames) { if (f.p === 'boot') continue; const b = by[f.p] || (by[f.p] = { n: 0, o50: 0, o100: 0, worst: 0, sum: 0 }); b.n++; b.sum += f.dt; if (f.dt > 50) b.o50++; if (f.dt > 100) b.o100++; b.worst = Math.max(b.worst, f.dt); }
  console.log(`v${data.version} cpu x${CPU}, ${fights} fights, ${turns} turns, slow mode ${data.slow ? 'on' : 'off'}, errors ${errors.length}`);
  console.log(`main thread busy ${(met.TaskDuration || 0).toFixed(1)} s (script ${(met.ScriptDuration || 0).toFixed(1)}, style ${(met.RecalcStyleDuration || 0).toFixed(1)}, layout ${(met.LayoutDuration || 0).toFixed(1)})`);
  console.log('moment     frames  >50ms  >100ms  worst  avg');
  for (const [k, b] of Object.entries(by)) console.log(`${k.padEnd(10)} ${String(b.n).padStart(6)} ${String(b.o50).padStart(6)} ${String(b.o100).padStart(7)} ${String(Math.round(b.worst)).padStart(6)} ${(b.sum / b.n).toFixed(1).padStart(5)}`);
  const fn = {}; for (const e of data.loaf) for (const s of e.scripts) { const k = `${e.p}: ${s.fn || '(anon)'} <${s.inv.slice(0, 40)}>`; const o = fn[k] || (fn[k] = { n: 0, dur: 0, layout: 0 }); o.n++; o.dur += s.dur; o.layout += s.layout; }
  console.log('\ncode behind long frames (total ms, forced layout ms, count):');
  Object.entries(fn).sort((a, b) => b[1].dur - a[1].dur).slice(0, 25).forEach(([k, o]) => console.log(`${String(o.dur).padStart(6)} ${String(o.layout).padStart(6)} ${String(o.n).padStart(4)}  ${k}`));
  const rl = {}; for (const e of data.loaf) { const o = rl[e.p] || (rl[e.p] = { n: 0, dur: 0, render: 0, script: 0 }); o.n++; o.dur += e.dur; o.render += e.render; o.script += e.scripts.reduce((a, s) => a + s.dur, 0); }
  console.log('\nlong frames by moment: total ms = script + render(style/layout/paint)');
  for (const [k, o] of Object.entries(rl)) console.log(`${k.padEnd(8)} ${o.n} frames, ${o.dur} ms: script ${o.script}, render ${o.render}`);
  if (prof) {
    const html0 = fs.readFileSync(FILE, 'utf8').split('\n');
    const byId = new Map(prof.nodes.map(n => [n.id, n])), parent = new Map(); prof.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
    const dt = new Map(); prof.samples.forEach((id, i) => dt.set(id, (dt.get(id) || 0) + (prof.timeDeltas[i + 1] || 0) / 1000));
    const key = n => { const f = n.callFrame; if (!f.url || !/127\.0\.0\.1|dungeon/.test(f.url)) return f.functionName || null; const ln = html0[f.lineNumber] || ''; return `${f.functionName || 'anon'} L${f.lineNumber + 1}: ${ln.slice(Math.max(0, f.columnNumber - 10), f.columnNumber + 50).trim()}`; };
    const incl = {}, self = {};
    for (const [id, ms] of dt) { const n = byId.get(id); const sk = key(n) || n.callFrame.functionName; self[sk] = (self[sk] || 0) + ms;
      const seen = new Set(); for (let c = id; c != null; c = parent.get(c)) { const k = key(byId.get(c)); if (k && !seen.has(k)) { seen.add(k); incl[k] = (incl[k] || 0) + ms; } } }
    console.log('\nCPU profile, inclusive ms by function (forced layout counts in its caller):');
    Object.entries(incl).filter(([k]) => / L\d+:/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 40).forEach(([k, v]) => console.log(`${v.toFixed(0).padStart(7)}  ${k.slice(0, 120)}`));
    console.log('\nself ms (top 20):'); Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 20).forEach(([k, v]) => console.log(`${v.toFixed(0).padStart(7)}  ${String(k).slice(0, 120)}`));
  }
  if (trace) {
    // the source line a trace stack frame points at (the build is one html file; lines are 0-based in traces)
    const where = f => { if (!f) return '?'; const ln = html[f.lineNumber] || ''; const c = f.columnNumber || 0; return `${f.functionName || 'anon'} L${f.lineNumber + 1}: ${ln.slice(Math.max(0, c - 30), c + 50).trim()}`; };
    const agg = (name, keyOf) => { const m = {}; for (const e of trace) { if (e.ph !== 'X' || !name.test(e.name)) continue; const k = keyOf(e); if (!k) continue; const o = m[k] || (m[k] = { n: 0, ms: 0 }); o.n++; o.ms += (e.dur || 0) / 1000; } return Object.entries(m).sort((a, b) => b[1].ms - a[1].ms); };
    console.log('\nforced style/layout, by the script line that asked for it (ms, count):');
    agg(/^(Layout|UpdateLayoutTree)$/, e => { const st = (e.args && e.args.beginData && e.args.beginData.stackTrace) || (e.args && e.args.data && e.args.data.stackTrace); return st && st.length ? where(st[0]) : null; })
      .slice(0, 20).forEach(([k, o]) => console.log(`${o.ms.toFixed(0).padStart(6)} ${String(o.n).padStart(5)}  ${k}`));
    console.log('\nscript calls over 8 ms, by function (ms, count):');
    agg(/^FunctionCall$/, e => { const d = e.args && e.args.data; return d && e.dur > 8000 ? where({ functionName: d.functionName, lineNumber: d.lineNumber - 1, columnNumber: d.columnNumber - 1 }) : null; })
      .slice(0, 20).forEach(([k, o]) => console.log(`${o.ms.toFixed(0).padStart(6)} ${String(o.n).padStart(5)}  ${k}`));
    // the longest tasks, and what filled them
    const tasks = trace.filter(e => e.ph === 'X' && e.name === 'RunTask' && e.dur > 100000).sort((a, b) => b.dur - a.dur).slice(0, 14);
    console.log('\nlongest tasks (ms): what filled them');
    for (const t of tasks) { const inside = trace.filter(e => e.ph === 'X' && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && e !== t);
      const sum = {}; for (const e of inside) if (/^(Layout|UpdateLayoutTree|Paint|PrePaint|Layerize|ParseHTML|MajorGC|MinorGC|HitTest|Decode Image|ImageDecodeTask)$/.test(e.name)) sum[e.name] = (sum[e.name] || 0) + e.dur / 1000;
      const fc = inside.filter(e => e.name === 'FunctionCall').sort((a, b) => b.dur - a.dur)[0], d = fc && fc.args && fc.args.data;
      console.log(`${(t.dur / 1000).toFixed(0).padStart(5)}  ${d ? where({ functionName: d.functionName, lineNumber: d.lineNumber - 1, columnNumber: d.columnNumber - 1 }).slice(0, 90) : '(no script)'}\n       ${Object.entries(sum).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ')}`); }
    fs.writeFileSync(path.join(__dirname, 'out_trace.json'), JSON.stringify(trace));
    const tot = {}; for (const e of trace) if (e.ph === 'X' && /^(Layout|UpdateLayoutTree|Paint|PrePaint|Layerize|FunctionCall|EvaluateScript|MajorGC|MinorGC|V8.GC_SCAVENGER|ParseHTML|Commit|HitTest|RasterTask)$/.test(e.name)) tot[e.name] = (tot[e.name] || 0) + (e.dur || 0) / 1000;
    console.log('\nmain-thread totals (ms): ' + Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '));
  }
  fs.writeFileSync(path.join(__dirname, 'out_slowphone.json'), JSON.stringify(data));
  if (errors.length) console.log('errors:', errors.slice(0, 3));
})();
