#!/usr/bin/env node
// Run replay (Dec 28, 2026): prints a run record turn by turn, with the tray as a 4x4 grid and the path's order marked,
// so a play-data read doesn't mean reading raw JSON. Works on a Drive record ({kind:'run', rec:{...}}), a bare record,
// or an Export Play Data file (an array of records, or {runs:[...]}); for a file holding several runs, pass the run id.
// usage: node tools/playdata/replay.js FILE.json [runId] [--fights]   (--fights: one line per fight, no grids)
const fs = require('fs');
const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--') && /\.json$/i.test(a));
const want = args.find(a => /^r-/.test(a)), brief = args.includes('--fights');
if (!file) { console.log('usage: node tools/playdata/replay.js FILE.json [runId] [--fights]'); process.exit(1); }
let data = JSON.parse(fs.readFileSync(file, 'utf8'));
const runs = Array.isArray(data) ? data : data.runs ? data.runs : [data.rec || data];
const run = runs.map(r => r.rec || r).find(r => !want || r.runId === want);
if (!run) { console.log('no run', want, 'in', runs.map(r => (r.rec || r).runId).join(' ')); process.exit(1); }

// Face codes as logic.js writes them (teleLog 'turn'): die letter A attack, V maneuver, O origin, L alloy, G gilded, X magic
const FACE = { h: 'Hit', c: 'Cmb', '+': 'Heal', b: 'Blk', s: 'Shld', B: 'Bst', l: 'Leap', d: 'Side', p: 'Pvt', n: 'Null', z: 'Frz',
  w: 'Swap', r: 'Rrl', t: 'DOT', o: 'HOT', e: 'Lch', f: 'Fmbl', _: '--' };
const cell = tok => { if (!tok || tok === 'M') return 'Minion'; const [d, f] = tok.split(':'); const k = f[0], v = f.slice(1);
  return d + ' ' + (FACE[k] || k) + v; };
const W = 9, pad = (s, n) => (s + ' '.repeat(n)).slice(0, n);
function grid(tray, path) {
  const t = (tray || '').split(' '), order = {}; (path || []).forEach((i, k) => { order[i] = k + 1; });
  const rows = [];
  for (let r = 0; r < 4; r++) {
    let line = '   ';
    for (let c = 0; c < 4; c++) { const i = r * 4 + c, o = order[i]; line += (o ? pad(String(o), 3) : '   ') + pad(cell(t[i]), W) + ' '; }
    rows.push(line);
  }
  return rows.join('\n');
}
const sec = ms => (ms / 1000).toFixed(0) + 's';
console.log(`${run.runId}  ${run.version} ${run.build || ''}  ${run.origin} ${run.klass}  run #${run.runNo}  depth ${run.depth}  -> ${run.outcome}, floor ${run.floorReached}`);
const ev = run.events || [];
let fight = null, fights = [];
const flush = () => { if (fight) fights.push(fight); fight = null; };
for (let i = 0; i < ev.length; i++) {
  const e = ev[i];
  if (e.e === 'room_start') {
    flush();
    const head = `\n[${sec(e.t)}] F${e.f} room ${e.s}: ${e.type}${e.name ? ' ' + e.name : ''}${e.enemyHp != null ? ' (' + e.enemyHp + ' hp)' : ''}  you ${e.hp}/${e.maxHp}`;
    if (!brief) console.log(head);
    fight = { head, turns: 0, lens: [], taken: 0, t0: e.t, win: null };
    continue;
  }
  if (e.e === 'turn') {
    if (fight) { fight.turns++; fight.lens.push(e.len); }
    if (!brief) {
      const hit = ev.slice(i + 1).find(x => x.e === 'hit_taken' || x.e === 'turn' || x.e === 'room_win' || x.e === 'room_start');
      const after = ev.slice(i + 1).find(x => x.e === 'turn' || x.e === 'room_win');
      const foeAfter = after && after.e === 'turn' ? after.enemyHp : (after && after.e === 'room_win' ? 0 : '?');
      console.log(`  turn ${e.n + 1} [${sec(e.t)}]  path ${e.len}  foe ${e.enemyHp} -> ${foeAfter}  you ${e.hp}${e.block ? ' +' + e.block + ' block' : ''}` +
        (hit && hit.e === 'hit_taken' ? `  then took ${hit.dealt}${hit.blocked ? ' (' + hit.blocked + ' blocked)' : ''}` : '') +
        (e.lethalGo ? '  SKULL' : ''));
      console.log(grid(e.tray, e.path));
    }
    continue;
  }
  if (e.e === 'hit_taken' && fight) { fight.taken += e.dealt; continue; }
  if (e.e === 'room_win' && fight) { fight.win = e; }
  if (e.e === 'frames' || e.e === 'hit_taken') continue;
  if (!brief) {
    const skip = new Set(['t', 'f', 's', 'e']);
    const rest = Object.entries(e).filter(([k]) => !skip.has(k)).map(([k, v]) => k + '=' + (Array.isArray(v) ? v.join('/') : typeof v === 'object' && v ? JSON.stringify(v) : v)).join(' ');
    console.log(`  . ${e.e}${rest ? ' ' + rest : ''}  [${sec(e.t)}]`);
  }
}
flush();
if (brief) for (const f of fights) {
  const avg = f.lens.length ? (f.lens.reduce((a, b) => a + b, 0) / f.lens.length).toFixed(1) : '-';
  console.log(`${f.head.trim()}  | ${f.turns} turns, avg path ${avg}, took ${f.taken}${f.win ? ', won in ' + sec(f.win.ms) : ', not won'}`);
}
const last = ev[ev.length - 1];
if (last) console.log(`\nlast event: ${last.e} at ${sec(last.t)}`);
