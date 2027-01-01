// Murmuration (Jan 1, 2027; Jeremy: "another surprise, something animated"): ~2,600 dice flock like starlings over the
// dungeon at dusk and swoop into a dwarf, Feral Pet Rock, the tray (a 29-damage, 12-dice turn on current rules) and the logo,
// with a soft pad, wind and bells made in the page (OfflineAudioContext).
//   node build.js && node tools/media/murmuration.js [--still]  -> docs/release/media/clip_murmuration.mp4 (1080x1920)
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'docs', 'release', 'media'); fs.mkdirSync(OUT, { recursive: true });
const game = fs.readFileSync(path.join(ROOT, 'dist/dungeon_scramble.html'), 'utf8');
const fonts = (game.match(/@font-face\s*\{[^}]*\}/g) || []).join('\n');
const uri = (f, m) => `data:${m};base64,` + fs.readFileSync(path.join(ROOT, 'src/art', f)).toString('base64');
const art = { dwarf: uri('DWARF_PORTRAITS/0.webp', 'image/webp'), rock: uri('MONSTER_ART/Feral_Pet_Rock.webp', 'image/webp'), logo: uri('LOGO_IMG.png', 'image/png') };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'murmur-')); fs.mkdirSync(path.join(tmp, 'f'));
fs.writeFileSync(path.join(tmp, 'index.html'), fs.readFileSync(path.join(__dirname, 'murmuration.html'), 'utf8').replace('/*FONTS*/', fonts).replace('/*ART*/{}', JSON.stringify(art)));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => { console.error('page error:', e.message); process.exit(1); });
  await p.goto('file://' + path.join(tmp, 'index.html')); await p.evaluate(() => setup());
  const { TOTAL } = await p.evaluate(() => META);
  if (process.argv.includes('--still')) {
    for (const t of (process.env.AT || '1.5,5.5,7.5,13,15,20,23,24.6,31.5,33').split(',').map(Number)) {
      await p.evaluate(t => frame(t), t); await p.screenshot({ path: path.join(OUT, `murmur_${t}.jpg`), type: 'jpeg', quality: 80 }); }
    await b.close(); process.exit(0); }
  fs.writeFileSync(path.join(tmp, 'a.wav'), Buffer.from(await p.evaluate(() => renderAudio()), 'base64'));
  const FPS = 30, N = Math.ceil(TOTAL * FPS);
  for (let f = 0; f < N; f++) { await p.evaluate(t => frame(t), f / FPS); await p.screenshot({ path: path.join(tmp, 'f', `f${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 }); }
  await b.close();
  execSync(`ffmpeg -loglevel error -y -framerate ${FPS} -i "${path.join(tmp, 'f', 'f%04d.jpg')}" -i "${path.join(tmp, 'a.wav')}" -c:v libx264 -pix_fmt yuv420p -crf 25 -preset slow -c:a aac -b:a 160k -shortest -movflags +faststart "${path.join(OUT, 'clip_murmuration.mp4')}"`);
  fs.rmSync(tmp, { recursive: true, force: true }); console.log('Wrote docs/release/media/clip_murmuration.mp4 (' + TOTAL + ' s)'); process.exit(0);
})();
