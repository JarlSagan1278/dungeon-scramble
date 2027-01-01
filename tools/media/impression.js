// Impression, Scramble (Jan 1, 2027): the drawing half of tools/media/impression.py (run that, not this).
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..','..')+'/', TMP=process.argv[2], D=__dirname+'/';
const game=fs.readFileSync(ROOT+'dist/dungeon_scramble.html','utf8'); const fonts=(game.match(/@font-face\s*\{[^}]*\}/g)||[]).join('\n');
const src=fs.readFileSync(ROOT+'src/data.js','utf8'); let i=src.indexOf('{',src.indexOf('const ICON_SVG')),d=0;const s0=i;for(;i<src.length;i++){if(src[i]=='{')d++;if(src[i]=='}'&&!--d)break;}
const html=fs.readFileSync(D+'impression.html','utf8').replace('/*FONTS*/',fonts).replace('/*DATA*/{}',fs.readFileSync(TMP+'/cells.json','utf8')).replace('/*ICONS*/{}',src.slice(s0,i+1));
fs.writeFileSync(TMP+'/page.html',html);
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>{console.error(e.message);process.exit(1)});
 await p.goto('file://'+TMP+'/page.html'); await p.evaluate(()=>load()); await p.evaluate(()=>draw());
 const url=await p.evaluate(()=>document.getElementById('c').toDataURL('image/png'));
 fs.writeFileSync(TMP+'/master.png',Buffer.from(url.split(',')[1],'base64')); await b.close(); console.log('ok'); const cap=fs.readFileSync(D+'impression_cap.html','utf8').replace('/*FONTS*/',fonts); fs.writeFileSync(TMP+'/cap.html',cap);
 const b2=await chromium.launch();const q=await b2.newPage({viewport:{width:1080,height:1350}});await q.goto('file://'+TMP+'/cap.html');
 await q.evaluate(async()=>{await document.fonts.load('86px Metamorphous');await document.fonts.load('40px Alegreya')});await q.locator('#c').screenshot({path:TMP+'/cap.png',omitBackground:true});await b2.close();process.exit(0);})();
