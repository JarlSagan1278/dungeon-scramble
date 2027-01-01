# The Dungeon Gazette (Jan 1, 2027; Jeremy: "less about the dice and more in-universe"): the dungeon's own newspaper
# reporting the first 8 weeks from the monsters' side. Every number is from the 2026 Wrapped run records
# (docs/release/posts/wrapped_2026/README.md); the "photos" are the monster art as newspaper halftone.
#   node build.js && python3 tools/media/gazette.py  -> docs/release/posts/gazette/gazette.jpg (+ _big, _close)
import os, re, base64, io, subprocess, tempfile, shutil
from PIL import Image, ImageDraw, ImageOps
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'docs/release/posts/gazette'); os.makedirs(OUT, exist_ok=True)
INK = (36, 22, 12)
def halftone(name, width, cell=7):
    im = Image.open(os.path.join(ROOT, 'src/art/MONSTER_ART', name)).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    k = width * 2 / im.width; g = ImageOps.autocontrast(bg.convert('L').resize((int(im.width * k), int(im.height * k)), Image.LANCZOS), cutoff=1).point(lambda v: int(255 * (v / 255) ** 0.5))
    big = g.rotate(45, expand=True, fillcolor=255); W, H = big.size; out = Image.new('L', (W, H), 255); d = ImageDraw.Draw(out); c = cell * 2
    for y in range(0, H, c):
        for x in range(0, W, c):
            v = 1 - sum(big.getpixel((min(W - 1, x + c // 2), min(H - 1, y + c // 2))) for _ in [0]) / 255
            r = c * 0.6 * v ** 0.75
            if r > 0.6: d.ellipse((x + c / 2 - r, y + c / 2 - r, x + c / 2 + r, y + c / 2 + r), fill=0)
    out = out.rotate(-45, fillcolor=255); ow, oh = g.size; L = (out.width - ow) // 2; T = (out.height - oh) // 2; out = out.crop((L, T, L + ow, T + oh))
    rgb = Image.merge('RGB', [out.point(lambda v, ch=ch: int(ch + (255 - ch) * v / 255)) for ch in INK])
    b = io.BytesIO(); rgb.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
game = open(os.path.join(ROOT, 'dist/dungeon_scramble.html'), encoding='utf8').read()
html = open(os.path.join(ROOT, 'tools/media/gazette.html'), encoding='utf8').read()
paper = 'data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(ROOT, 'src/art/PAPER_TILE.jpeg'), 'rb').read()).decode()
html = html.replace('/*FONTS*/', '\n'.join(re.findall(r'@font-face\s*\{[^}]*\}', game))).replace('/*PAPER*/', paper)
html = html.replace('/*EXTRU*/', halftone('Extruzeon_Co_consul_of_Waste.webp', 370, 5)).replace('/*NECRO*/', halftone('The_Necrorancher.webp', 260, 4)).replace('/*ROCK*/', halftone('Feral_Pet_Rock.webp', 72, 3))
tmp = tempfile.mkdtemp(prefix='gazette-'); open(os.path.join(tmp, 'g.html'), 'w', encoding='utf8').write(html)
js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:2});
await p.goto('file://'+process.argv[2]);await p.evaluate(async()=>{await document.fonts.ready});const h=await p.evaluate(()=>{const f=document.querySelector('.foot').getBoundingClientRect(),c=[...document.querySelectorAll('.cls')].pop().getBoundingClientRect();return [c.bottom,f.top]});
console.log('classifieds end',h[0],'footer at',h[1]);await p.locator('#p').screenshot({path:process.argv[3]});await b.close();process.exit(0)})();"""
open(os.path.join(tmp, 's.js'), 'w').write(js)
subprocess.run(['node', os.path.join(tmp, 's.js'), os.path.join(tmp, 'g.html'), os.path.join(tmp, 'big.png')], check=True, cwd=ROOT)
big = Image.open(os.path.join(tmp, 'big.png')).convert('RGB')
big.save(os.path.join(OUT, 'gazette_big.jpg'), quality=90); big.resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'gazette.jpg'), quality=92)
big.crop((80, 380, 80 + 1240, 380 + 1550)).resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'gazette_close.jpg'), quality=92)
shutil.rmtree(tmp); print('Wrote docs/release/posts/gazette/gazette.jpg, gazette_big.jpg, gazette_close.jpg')
