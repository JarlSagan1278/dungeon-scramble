# The six Deep Kaiju ARG documents (Jan 1, 2027; approved text in docs/release/social/arg_documents.md): each is one
# in-world paper on a dark desk (doc_7: the archive page's extra, not in any clip), 1080x1350, with its filing mark and one marked word (THE GROUND BELOW IS STILL LISTENING).
#   node build.js && python3 tools/media/documents.py  -> docs/release/posts/arg_documents/doc_<n>.jpg (+ _clip 1080x1920)
import os, re, base64, subprocess, tempfile, shutil
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'docs/release/posts/arg_documents'); os.makedirs(OUT, exist_ok=True)
game = open(os.path.join(ROOT, 'dist/dungeon_scramble.html'), encoding='utf8').read()
html = open(os.path.join(ROOT, 'tools/media/documents.html'), encoding='utf8').read()
paper = 'data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(ROOT, 'src/art/PAPER_TILE.jpeg'), 'rb').read()).decode()
html = html.replace('/*FONTS*/', '\n'.join(re.findall(r'@font-face\s*\{[^}]*\}', game))).replace('/*PAPER*/', paper)
from PIL import ImageOps
import io
def sketch(name):
    im = Image.open(os.path.join(ROOT, 'src/art/MONSTER_ART', name)).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    g = ImageOps.autocontrast(bg.convert('L'), cutoff=1).point(lambda v: int(255 * (v / 255) ** 0.6))
    rgb = Image.merge('RGB', [g.point(lambda v, ch=ch: int(ch + (255 - ch) * v / 255)) for ch in (36, 22, 12)]); rgb.thumbnail((500, 500))
    b = io.BytesIO(); rgb.save(b, 'JPEG', quality=88); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
html = re.sub(r'/\*IMG:([^*]+)\*/', lambda m: sketch(m.group(1)), html)
tmp = tempfile.mkdtemp(prefix='docs-'); open(os.path.join(tmp, 'd.html'), 'w', encoding='utf8').write(html)
js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1});
await p.goto('file://'+process.argv[2]);await p.evaluate(async()=>{await document.fonts.ready});
for(let i=1;i<=7;i++){const o=await p.evaluate(i=>{const pp=document.querySelector('#d'+i+' .paper');const r=pp.getBoundingClientRect();let m=0;for(const e of pp.querySelectorAll('*')){const q=e.getBoundingClientRect();if(q.height)m=Math.max(m,q.bottom)}return Math.round(m-r.bottom)},i);
console.log('doc',i,'content past paper bottom:',o);await p.locator('#d'+i).screenshot({path:process.argv[3]+'/d'+i+'.png'})}await b.close();process.exit(0)})();"""
open(os.path.join(tmp, 's.js'), 'w').write(js)
subprocess.run(['node', os.path.join(tmp, 's.js'), os.path.join(tmp, 'd.html'), tmp], check=True, cwd=ROOT)
for i in range(1, 8):
    im = Image.open(os.path.join(tmp, 'd%d.png' % i)).convert('RGB'); im.save(os.path.join(OUT, 'doc_%d.jpg' % i), quality=92)
    c = Image.new('RGB', (1080, 1920), (22, 14, 8)); c.paste(im, (0, 285)); c.save(os.path.join(OUT, 'doc_%d_clip.jpg' % i), quality=92)
shutil.rmtree(tmp); print('Wrote docs/release/posts/arg_documents/doc_1..7.jpg and doc_<n>_clip.jpg')
