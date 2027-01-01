// Path web (Jan 1, 2027): every path real players drew, as one glowing network on the 4x4 tray.
// Links between dice brighten with use, blue rings show where turns start. Writes a 1080x1920 still and a 20 s clip:
//   node build.js && node tools/media/path_web.js [paths.json]
// paths.json = a list of tray-index paths (default docs/release/posts/path_web/paths.json: 3,084 turns from 105 shared
// run records, Dec 2026, shuffled). Remake it from the play-data run records: every `turn` event's `path`.
// Output: docs/release/media/path_web.png, docs/release/media/clip_path_web.mp4 (git-ignored).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'docs', 'release', 'media');
const paths = fs.readFileSync(process.argv[2] || path.join(ROOT, 'docs/release/posts/path_web/paths.json'), 'utf8');
const game = fs.readFileSync(path.join(ROOT, 'dist/dungeon_scramble.html'), 'utf8');
const fonts = (game.match(/@font-face\s*\{[^}]*\}/g) || []).join('\n');
const html = fs.readFileSync(path.join(__dirname, 'path_web.html'), 'utf8').replace('/*FONTS*/', fonts).replace('/*PATHDATA*/[]', paths.trim());
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pathweb-'));
fs.writeFileSync(path.join(tmp, 'index.html'), html);
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(path.join(tmp, 'f'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.join(tmp, 'index.html'));
  await p.evaluate(async () => { for (const f of ['96px Metamorphous', '46px Alegreya', 'italic 46px Alegreya']) await document.fonts.load(f); });
  // a 9-dice path that turns corners goes first, for the slow opening
  await p.evaluate(() => { const k = PATHS.findIndex(q => q.length === 9 && new Set(q.map(i => i >> 2)).size >= 3 && new Set(q.map(i => i & 3)).size >= 3); if (k > 0) { const t = PATHS[0]; PATHS[0] = PATHS[k]; PATHS[k] = t; } });
  const N = await p.evaluate(() => N), FPS = 30, ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  let lastN = 0;
  for (let f = 0; f < 600; f++) {
    const t = f / FPS; const o = {};
    if (t < 2.6) { o.n = t < 2.35 ? 0 : 1; o.count = 1; o.comet = t < 2.35 ? { k: 0, prog: ease(t / 2.3) } : null; o.titleA = ease(t / 0.4); }
    else if (t < 12) { const u = (t - 2.6) / 9.4; const n = Math.max(lastN, 1, Math.round(Math.exp(Math.log(N) * Math.pow(u, 1.35)))); o.n = n;
      o.comet = { k: n - 1, prog: n - lastN <= 1 ? Math.min(1, ((t - 2.6) * 4) % 1 + 0.35) : 1 }; }
    else { o.n = N; o.legendA = ease((t - 12.3) / 0.6); o.capA = 1;
      o.cap = t < 13.2 ? null : (t < 14.6 ? ['Most turns start in a corner.'] : ['Most turns start in a corner.', 'The middle four dice get stepped on most.']);
      if (t >= 16.2) { o.cap = ['Free demo in your browser', 'and on Google Play.']; o.capA = ease((t - 16.2) / 0.5); }
      o.footA = ease((t - 15.6) / 0.6); }
    lastN = o.n;
    await p.evaluate(o => frame(o), o);
    await p.screenshot({ path: path.join(tmp, 'f', `f${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  await p.reload(); await p.evaluate(async () => { for (const f of ['96px Metamorphous', '46px Alegreya', 'italic 46px Alegreya']) await document.fonts.load(f); });
  await p.evaluate(() => frame({ n: N, legendA: 1, cap: ['Most turns start in a corner.', 'The middle four dice get stepped on most.'], footA: 1 }));
  await p.screenshot({ path: path.join(OUT, 'path_web.png') });
  await b.close();
  execSync(`ffmpeg -loglevel error -y -framerate 30 -i "${path.join(tmp, 'f', 'f%04d.jpg')}" -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart "${path.join(OUT, 'clip_path_web.mp4')}"`);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('Wrote docs/release/media/path_web.png and clip_path_web.mp4');
})();
