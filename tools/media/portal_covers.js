// CrazyGames cover pictures (Dec 23): landscape 1920x1080, portrait 800x1200, square 800x800. Dec 27: tall 1080x1920 for
// Playgama / YouTube Playables (the whole painting across the width, Floor 1-2 foes on the wall above and below it). Their rule: no store logos and
// no text except the game's title, so they use only the cover painting (its own lettering) and heroes.
// usage: node tools/media/portal_covers.js   -> docs/release/media/portal/*.png (git-ignored)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'docs/release/media/portal'); fs.mkdirSync(OUT, { recursive: true });
const COVER = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ROOT, 'tools/art/source/COVER_ART.jpeg')).toString('base64');
const mon = n => 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'src/art/MONSTER_ART', n + '.webp')).toString('base64');
// landscape: the whole painting in the middle, foes from Floors 1-2 (the ones this demo has) on a dark brick wall at its sides
const SIDES = [['Heating_Elemental', 25, 470, 20], ['Ceramic_Golem', 20, 440, 540], ['The_Necrorancher', 1435, 470, 20], ['Rogue_Golemancer', 1450, 440, 540]];
const TALL = [['Heating_Elemental', 60, 300, 15], ['Ceramic_Golem', 700, 300, 15], ['The_Necrorancher', 60, 300, 1605], ['Rogue_Golemancer', 700, 300, 1605]];
const page = (w, h, art, side) => `<style>*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background:#2a1a10;
  background-image:radial-gradient(ellipse at 50% 60%,rgba(255,150,60,.30),rgba(0,0,0,.55) 75%),repeating-linear-gradient(0deg,#0c0705 0 6px,transparent 6px 90px),repeating-linear-gradient(90deg,#0c0705 0 6px,transparent 6px 190px)}
  .art{position:absolute;background:url(${COVER}) no-repeat;${art}} img{position:absolute;object-fit:contain;filter:drop-shadow(0 10px 0 rgba(0,0,0,.45))}</style>
  ${side ? (side === 'tall' ? TALL : SIDES).map(([n, x, s, y]) => `<img src="${mon(n)}" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px">`).join('') : ''}<div class="art"></div>`;
const SHAPES = {
  landscape: [1920, 1080, 'left:505px;top:0;width:910px;height:1080px;background-size:910px auto;box-shadow:0 0 0 8px #0c0705,0 0 70px 20px rgba(0,0,0,.7)'],
  portrait: [800, 1200, 'inset:0;background-size:auto 1200px;background-position:68% 0'],
  tall: [1080, 1920, 'left:0;top:319px;width:1080px;height:1282px;background-size:1080px auto;box-shadow:0 0 0 8px #0c0705,0 0 70px 20px rgba(0,0,0,.7)'],
  square: [800, 800, 'inset:0;background-size:800px auto;background-position:50% 12%'],
};
(async () => { const b = await chromium.launch();
  for (const [k, [w, h, art]] of Object.entries(SHAPES)) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(page(w, h, art, k === 'landscape' || (k === 'tall' && 'tall'))); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, `cover_${k}_${w}x${h}.png`) }); await p.close(); }
  await b.close(); console.log('covers in ' + OUT); })();
