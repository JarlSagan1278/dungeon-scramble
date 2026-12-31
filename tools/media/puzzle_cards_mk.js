// Path puzzle cards, step 2 (Dec 31): turns puzzle_cards.js's pictures into 1080x1350 cards (puzzle + answer) with the
// game's own fonts. usage: node tools/media/puzzle_cards_mk.js  -> docs/release/media/puzzles/card_<n>_q.png / _a.png
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const DIR = path.resolve(__dirname, '../../docs/release/media/puzzles/');
const html = fs.readFileSync(path.resolve(__dirname, '../../dist/release/dungeon_scramble.html'), 'utf8');
const fontCSS = (html.match(/@font-face\s*\{[^}]*\}/g) || []).join('\n');
const KEY = { // the game's rules in short (FACE_DESC, computePathEffects)
  hit: '<b>Hit</b> deals its number.',
  combo: '<b>Combo</b> deals its number &times; (1 + each Hit, Combo, Block, H.O.T. or D.O.T. die touching it: up, down, left, right).',
  boost: '<b>Boost</b> multiplies the next Hit or Combo. Sidestep, Leap and Pivot pass it on.',
  pivot: '<b>Pivot</b>: the next step can go any way, diagonals too.',
  dodge: '<b>Sidestep</b>: the next step goes diagonally.',
  leap: '<b>Leap</b>: the next step jumps one die in a straight line.' };
const NAME = { hit: 'Hit', combo: 'Combo', boost: 'Boost', pivot: 'Pivot', dodge: 'Sidestep', leap: 'Leap', block: 'Block', heal: 'Heal', hot: 'H.O.T.' };
const why = j => { let boost = 1; return j.steps.map((s, k) => { const nm = `${k + 1}. <b>${NAME[s.type] || s.type}${s.v ? ' ' + s.v : ''}</b>`; let t;
  if (s.type === 'boost') { boost = s.v; t = `${nm}: the next attack &times;${s.v}`; }
  else if (s.type === 'hit') { t = `${nm}: ${s.dmg}${boost > 1 ? ` (${s.v} &times; ${boost})` : ''}`; boost = 1; }
  else if (s.type === 'combo') { const m = s.dmg / s.v / boost; t = `${nm}: ${s.v} &times; ${m}${boost > 1 ? ` &times; ${boost}` : ''} = ${s.dmg} (${m - 1} touching)`; boost = 1; }
  else if (s.type === 'pivot') t = `${nm}: turn any way`; else if (s.type === 'dodge') t = `${nm}: step diagonally`; else if (s.type === 'leap') t = `${nm}: jump one die`;
  else { t = `${nm}: no damage, keeps the path going`; boost = 1; }
  return `<li>${t}</li>`; }).join(''); };
const card = (j, ans) => {
  const img = 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, `p${j.n}_${ans ? 'a' : 'q'}.png`)).toString('base64');
  const key = ['Start on any die. Step up, down, left or right, each die once.', ...Object.keys(KEY).filter(k => j.faces.includes(k)).map(k => KEY[k]),
    'Other faces deal no damage this turn, but the path can pass through them.'].map(t => `<li>${t}</li>`).join('');
  const head = ans ? `<div class="kick">Answer &middot; Path Puzzle #${j.n}</div><h1>${j.sum.join(' + ')} = ${j.dmg}</h1><p>${j.dice} dice. Nothing else on this tray reaches ${j.dmg}.</p>`
    : `<div class="kick">Path Puzzle #${j.n}</div><h1>One path deals ${j.dmg}</h1><p>The ${j.foe} has ${j.dmg} health. Draw the one path that finishes it.</p>`;
  return `<!doctype html><meta charset="utf-8"><style>${fontCSS}
  *{box-sizing:border-box;margin:0} body{width:1080px;height:1350px;background:#24170e;color:#f3e3c3;font-family:'Alegreya',serif;display:flex;flex-direction:column;align-items:center;padding:34px 50px 28px;gap:16px}
  .kick{font-family:'Metamorphous',serif;color:#f2b43a;font-size:30px;letter-spacing:2px;text-transform:uppercase}
  h1{font-family:'Metamorphous',serif;font-size:64px;line-height:1.05;color:#ffd45a;-webkit-text-stroke:3px #2b1a08;paint-order:stroke fill;text-align:center}
  p{font-size:31px;text-align:center;line-height:1.2;max-width:900px}
  .shot{width:690px;height:702px;border:6px solid #120b06;border-radius:26px;background:url(${img}) -25.0px -655.7px/740.0px 1440.6px;box-shadow:0 10px 0 #120b06;flex:none}
  ul{list-style:none;font-size:24px;line-height:1.22;display:flex;flex-direction:column;gap:4px;max-width:960px;padding:0} li b{color:#ffd45a} .why{font-size:25px;display:grid;grid-template-columns:1fr 1fr;column-gap:30px;width:960px}
  .foot{margin-top:auto;font-size:28px;color:#d9c39a} .foot b{font-family:'Metamorphous',serif;color:#f2b43a;font-weight:normal}
  </style><div class="head" style="display:flex;flex-direction:column;align-items:center;gap:10px">${head}</div><div class="shot"></div>
  ${ans ? `<ul class="why">${why(j)}</ul><p style="font-size:30px">Post your path on the next one.</p>` : `<ul>${key}</ul>`}
  <div class="foot"><b>Dungeon Scramble</b> &middot; free to try in your browser on itch.io</div>`; };
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  const js = fs.readdirSync(DIR).filter(f => /^p\d+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))).sort((a, c) => a.n - c.n);
  for (const j of js) for (const ans of [false, true]) { await p.setContent(card(j, ans)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    const over = await p.evaluate(() => document.body.scrollHeight > 1350); if (over) console.log('TOO TALL', j.n, ans);
    await p.screenshot({ path: path.join(DIR, `card_${j.n}_${ans ? 'a' : 'q'}.png`) }); }
  console.log('cards', js.length); await b.close(); })();
