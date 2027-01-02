// Link-preview cards for the quiz results (Jan 2, 2027): one 1200x630 picture per origin + class, shown when someone
// pastes their result link (dungeonscramble.com/who/<origin>-<class>/). Reads the origin and class text from
// docs/release/site_pages/who.html so the card matches the page. Writes docs/release/site_pages/who_og/<o>-<c>.jpg.
// usage: node tools/media/who_cards.js
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const R = path.resolve(__dirname, '../..'), OUT = path.join(R, 'docs/release/site_pages/who_og'); fs.mkdirSync(OUT, { recursive: true });
const page = fs.readFileSync(path.join(R, 'docs/release/site_pages/who.html'), 'utf8');
const grab = name => (new Function(`const ${name} = ${page.match(new RegExp('const ' + name + ' = (\\{[\\s\\S]*?\\} \\});'))[1]}; return ${name};`))();
const ORIGINS = grab('ORIGINS'), CLASSES = grab('CLASSES'), ICON = JSON.parse(fs.readFileSync(path.join(R, 'docs/release/puzzle_site/icons.json'), 'utf8'));
const fonts = (fs.readFileSync(path.join(R, 'docs/release/presskit.html'), 'utf8').match(/@font-face\{[^}]*\}/g) || []).join('');
const b64 = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(R, 'src/art', f)).toString('base64');
const css = `${fonts} body{margin:0;width:1200px;height:630px;overflow:hidden;background:radial-gradient(ellipse 900px 520px at 40% 30%,#4a331e,#1a110b);font-family:Georgia,serif;color:#241c10}
.card{position:absolute;left:60px;top:60px;width:1080px;height:470px;background:#e6cfa1;border:6px solid #000;border-radius:34px;box-shadow:0 12px 0 #000;display:flex;gap:40px;padding:34px;box-sizing:border-box}
.por{width:400px;height:400px;object-fit:cover;border:6px solid #000;border-radius:28px;background:#3b2616;flex:0 0 400px}
.k{font-size:26px;letter-spacing:4px;text-transform:uppercase;opacity:.7} .nm{font:400 74px/1.02 Metamorphous,Georgia,serif;margin:6px 0 20px}
.row{display:flex;gap:30px;align-items:flex-start} .mini{display:grid;grid-template-columns:repeat(4,36px);gap:5px;background:#3b2616;border:5px solid #000;border-radius:12px;padding:8px}
.mini i{width:36px;height:36px;border-radius:8px;background:#7a6650;border:3px solid #000;box-sizing:border-box}
.faces{display:grid;grid-template-columns:repeat(3,62px);gap:9px} .face{width:62px;height:62px;border:3px solid #000;border-radius:13px;background:#417a51;color:#eafbea;display:flex;align-items:center;justify-content:center;position:relative;box-sizing:border-box}
.face svg{width:36px;height:36px} .face span{position:absolute;right:5px;bottom:1px;font:bold 19px Georgia,serif}
.foot{position:absolute;left:0;right:0;bottom:14px;text-align:center;font:400 30px Metamorphous,Georgia,serif;color:#e9b44c;text-shadow:0 3px 0 #000}`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); let n = 0;
  for (const [o, O] of Object.entries(ORIGINS)) for (const [c, C] of Object.entries(CLASSES)) {
    const tray = [...Array(16)].map((_, i) => `<i style="${C.z(Math.floor(i / 4), i % 4) ? 'background:' + C.c : ''}"></i>`).join('');
    await p.setContent(`<style>${css}</style><div class="card"><img class="por" src="${b64(O.por + '/0.webp')}"><div><div class="k">I'm a</div><div class="nm">${O.n}<br>${C.n}</div>
      <div class="row"><div class="mini">${tray}</div><div class="faces">${O.faces.map(([t, v]) => `<div class="face">${ICON[t] || ''}${v ? `<span>${v}</span>` : ''}</div>`).join('')}</div></div></div></div>
      <div class="foot">Which Dungeon Scramble adventurer are you?</div>`);
    await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, `${o}-${c}.jpg`), type: 'jpeg', quality: 84 }); n++; }
  await b.close(); console.log('wrote', n, 'cards to', OUT); })();
