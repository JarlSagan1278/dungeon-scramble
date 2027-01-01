// Path song (Jan 1, 2027): the tray played as an instrument. Each die is a note (row = pitch band, column = step of
// a D minor pentatonic scale), each die colour its own instrument (Boost slides up, Combo adds a fifth, Leap jumps an
// octave, Block drops one, blanks and Minions thud). Real turns from players play as tunes on their real trays, speed
// up into all 3,084 at once (as the path web), go quiet, then the best turn on current rules (29 damage, a 12-dice path) plays slowly into one big chord.
//   node build.js && node tools/media/path_song.js [--still]
// Data: docs/release/posts/path_song/turns.json (40 real trays + paths and that big turn, from the Dec 2026 run
// records) and docs/release/posts/path_web/paths.json (every path). Sound is synthesised offline in the page
// (OfflineAudioContext), so picture and sound line up to the sample.
// Output: docs/release/media/clip_path_song.mp4 (1080x1920, git-ignored).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'docs', 'release', 'media');
const game = fs.readFileSync(path.join(ROOT, 'dist/dungeon_scramble.html'), 'utf8');
const fonts = (game.match(/@font-face\s*\{[^}]*\}/g) || []).join('\n');
const src = fs.readFileSync(path.join(ROOT, 'src/data.js'), 'utf8');
const icons = (() => { let i = src.indexOf('{', src.indexOf('const ICON_SVG')), d = 0; const s = i; for (; i < src.length; i++) { if (src[i] === '{') d++; if (src[i] === '}' && !--d) break; } return src.slice(s, i + 1); })();
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'src/art/LOGO_IMG.png')).toString('base64');
const html = fs.readFileSync(path.join(__dirname, 'path_song.html'), 'utf8').replace('/*FONTS*/', fonts)
  .replace('/*DATA*/{}', fs.readFileSync(path.join(ROOT, 'docs/release/posts/path_song/turns.json'), 'utf8').trim())
  .replace('/*PATHS*/[]', fs.readFileSync(path.join(ROOT, 'docs/release/posts/path_web/paths.json'), 'utf8').trim())
  .replace('/*ICONS*/{}', icons).replace('/*LOGO*/', logo);
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pathsong-'));
fs.writeFileSync(path.join(tmp, 'index.html'), html); fs.mkdirSync(path.join(tmp, 'f')); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => { console.error('page error:', e.message); process.exit(1); });
  await p.goto('file://' + path.join(tmp, 'index.html'));
  await p.evaluate(() => loadArt());
  const M = await p.evaluate(() => META); console.log(JSON.stringify(M));
  if (process.argv.includes('--still')) { // a few frames to look at
    for (const t of (process.env.AT ? process.env.AT.split(",").map(Number) : [1.2, 6, M.C0 + 2, M.WEB0 + 3, M.WEB1 - 0.2, M.BIG0 + 2.5, M.SLAM + 1, M.END0 + 2.5])) {
      await p.evaluate(t => frame(t), t); await p.screenshot({ path: path.join(OUT, `path_song_${t.toFixed(1)}.jpg`), type: 'jpeg', quality: 85 }); }
    await b.close(); process.exit(0); }
  const { wav, peak } = await p.evaluate(() => renderAudio()); fs.writeFileSync(path.join(tmp, 'song.wav'), Buffer.from(wav, 'base64'));
  console.log('audio peak', peak.toFixed(2));
  const FPS = 30, N = Math.ceil(M.TOTAL * FPS);
  for (let f = 0; f < N; f++) { await p.evaluate(t => frame(t), f / FPS);
    await p.screenshot({ path: path.join(tmp, 'f', `f${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 }); }
  await b.close();
  execSync(`ffmpeg -loglevel error -y -framerate ${FPS} -i "${path.join(tmp, 'f', 'f%04d.jpg')}" -i "${path.join(tmp, 'song.wav')}" -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -b:a 192k -shortest -movflags +faststart "${path.join(OUT, 'clip_path_song.mp4')}"`);
  fs.copyFileSync(path.join(tmp, 'song.wav'), path.join(OUT, 'path_song.wav'));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('Wrote docs/release/media/clip_path_song.mp4 (' + M.TOTAL.toFixed(1) + ' s)');
})();
