// "Boss of the week" (Jan 2, 2027; Jeremy: "Yes" to a weekly series so people have a reason to follow).
// Recuts the nine boss_clips.js clips (lid already cut off with trim_lid.py) with a gold "Boss of the week N" pill over
// the top label and, over the last 1.6 s, a card naming next Sunday's boss (the last one points to the free floors).
// node build.js --release && python3 tools/media/trim_lid.py TRIM docs/release/media/bosses/clips/*.mp4
// node tools/media/boss_week.js TRIM   -> docs/release/media/boss_week/<n>_<rule>.mp4
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); const TRIM = process.argv[2];
const OUT = path.join(ROOT, 'docs/release/media/boss_week'); fs.mkdirSync(OUT, { recursive: true });
const B = [['1_loadbearing','Rogue Golemancer'],['2_exothermic','Heating Elemental'],['3_grafted','Grosteque Grafter'],
  ['4_herd','The Necrorancher'],['5_mutation','Bellicose Biomancer'],['6_brittle','Ceramic Golem'],['7_layers','Extruzeon'],
  ['8_blink','Toadtaur Wizard'],['9_bloom','Myceleus']];
const game = fs.readFileSync(path.join(ROOT, 'dist/release/dungeon_scramble.html'), 'utf8');
const FONTS = (game.match(/@font-face\s*\{[^}]*\}/g) || []).join('\n');
const dur = f => parseFloat(execFileSync('ffprobe', ['-v','error','-show_entries','format=duration','-of','csv=p=0', f]).toString());
(async()=>{
  const br = await chromium.launch(); const p = await br.newPage({ viewport:{ width:1080, height:1920 } });
  const tmp = fs.mkdtempSync('/tmp/claude-0/s/064629981187/scratchpad/bw-');
  for(let i=0;i<B.length;i++){
    const [file, name] = B[i]; const src = path.join(TRIM, file+'.mp4'); const d = dur(src);
    const next = B[i+1]; let bg = '';
    if(next){ const fr = path.join(tmp, 'next.png');
      execFileSync('ffmpeg', ['-v','error','-y','-ss','0.3','-i', path.join(TRIM, next[0]+'.mp4'),'-frames:v','1', fr]);
      bg = 'data:image/png;base64,' + fs.readFileSync(fr).toString('base64'); }
    const css = `${FONTS} body{margin:0;background:transparent;width:1080px;height:1920px;position:relative;overflow:hidden}
      .pill{position:absolute;top:14px;left:50%;transform:translateX(-50%);white-space:nowrap;font:700 40px Metamorphous,serif;color:#3a2410;
        background:linear-gradient(#ffe48a,#e8b13a);border:5px solid #3a2410;border-radius:40px;padding:6px 34px;box-shadow:0 6px 0 #3a2410}
      .card{position:absolute;inset:0;background:#1d120a}
      .shot{position:absolute;left:0;right:0;top:160px;height:560px;background:url(${bg}) center -330px/1080px auto no-repeat;opacity:.95;border-block:5px solid #e8b13a}
      .t{position:absolute;left:60px;right:60px;text-align:center;color:#fff3d6;font-family:Metamorphous,serif}
      .a{top:820px;font-size:64px;color:#ffd76a}.b{top:920px;font-size:104px;line-height:1.05}
      .c{top:1180px;font:500 52px Alegreya,serif;color:#f1dcb0;line-height:1.3}`;
    await p.setContent(`<style>${css}</style><div class="pill">Boss of the week ${i+1}</div>`); await p.evaluate(()=>document.fonts.ready);
    const pill = path.join(tmp, 'pill.png'); await p.screenshot({ path:pill, omitBackground:true });
    const end = next
      ? `<div class="card"><div class="shot"></div><div class="t a">Next Sunday</div><div class="t b">${next[1]}</div><div class="t c">A new boss every Sunday.<br>First two floors free on Google Play.</div></div>`
      : `<div class="card"><div class="t a" style="top:700px">That's all nine bosses</div><div class="t b" style="top:820px">Which one got you?</div><div class="t c" style="top:1120px">First two floors free on Google Play.<br>Link in bio.</div></div>`;
    await p.setContent(`<style>${css}</style>${end}`); await p.evaluate(()=>document.fonts.ready);
    const card = path.join(tmp, 'card.png'); await p.screenshot({ path:card });
    const t0 = Math.max(0, d-1.6).toFixed(2);
    execFileSync('ffmpeg', ['-v','error','-y','-i',src,'-loop','1','-i',pill,'-loop','1','-i',card,'-filter_complex',
      `[0:v]drawbox=x=0:y=0:w=1080:h=78:color=0x1d120a:t=fill[b];[b][1:v]overlay=0:0:shortest=1[p];[2:v]format=rgba,fade=in:st=${t0}:d=0.25:alpha=1[c];[p][c]overlay=0:0:shortest=1:enable='gte(t,${t0})'[v]`,
      '-map','[v]','-map','0:a?','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-c:a','copy','-t',d.toFixed(2), path.join(OUT, file+'.mp4')]);
    console.log(file, d.toFixed(2)+'s');
  }
  await br.close(); fs.rmSync(tmp, { recursive:true });
})();
