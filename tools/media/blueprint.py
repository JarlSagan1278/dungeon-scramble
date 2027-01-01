# Dwarven patent blueprint (Jan 1, 2027; Jeremy: "another in-universe surprise"): the Dwarven Doohickie, the dwarves'
# origin die, drawn as a Guild patent. The faces (Fig. 2, a cube net) are read from src/data.js; the notes are the game's
# own rules text; 66 = dwarf parties in the 2026 Wrapped records. The art becomes a white line drawing.
#   node build.js && python3 tools/media/blueprint.py -> docs/release/posts/blueprint/blueprint.jpg (+ _big, _close)
import os, re, base64, io, subprocess, tempfile, shutil
from PIL import Image, ImageFilter, ImageOps, ImageChops
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'docs/release/posts/blueprint'); os.makedirs(OUT, exist_ok=True)
data = open(os.path.join(ROOT, 'src/data.js'), encoding='utf8').read()
assert "faces(['Hit2','Boost1','Boost1','Pivot','Block2','Block2'])" in data, 'Doohickie faces changed: update F in blueprint.html and the notes'
i = data.index('const ICON_SVG = {'); j = data.index('{', i); depth = 0
for k in range(j, len(data)):
    depth += {'{': 1, '}': -1}.get(data[k], 0)
    if depth == 0: break
icons = data[i:k + 1] + ';'
def lineart(path, width):
    im = Image.open(path).convert('RGBA'); k = width * 2 / im.width; im = im.resize((int(im.width * k), int(im.height * k)), Image.BICUBIC)
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    g = bg.convert('L').filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(3))
    ink = g.point(lambda v: 255 if v < 85 else 0).filter(ImageFilter.MedianFilter(7))   # the art's black ink shapes
    shade = g.point(lambda v: 255 if 85 <= v < 150 else 0).filter(ImageFilter.MedianFilter(9))  # darker gold = shading
    edge = ImageChops.subtract(ink.filter(ImageFilter.MaxFilter(3)), ink.filter(ImageFilter.MinFilter(7)))
    W, H = im.size; hatch = Image.new('L', im.size, 0); hp = hatch.load(); sp = shade.load()
    for y in range(H):
        for x in range(W):
            if sp[x, y] and (x + y) % 12 < 2: hp[x, y] = 150
    alpha = ImageChops.lighter(edge, hatch)
    out = Image.new('RGBA', im.size, (234, 243, 255, 0)); out.putalpha(alpha)
    b = io.BytesIO(); out.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
game = open(os.path.join(ROOT, 'dist/dungeon_scramble.html'), encoding='utf8').read()
html = open(os.path.join(ROOT, 'tools/media/blueprint.html'), encoding='utf8').read()
html = html.replace('/*FONTS*/', '\n'.join(re.findall(r'@font-face\s*\{[^}]*\}', game))).replace('/*ICONS*/', icons)
html = html.replace('/*ART*/', lineart(os.path.join(ROOT, 'src/art/LOOT_ART/Dwarven_Doohickie.webp'), 480))
tmp = tempfile.mkdtemp(prefix='blueprint-'); open(os.path.join(tmp, 'b.html'), 'w', encoding='utf8').write(html)
js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:2});
p.on('pageerror',e=>{console.error(e.message);process.exit(1)});await p.goto('file://'+process.argv[2]);await p.evaluate(async()=>{await document.fonts.ready;drawDims()});
console.log('art bottom',await p.evaluate(()=>document.getElementById('art').getBoundingClientRect().bottom));
await p.locator('#b').screenshot({path:process.argv[3]});await b.close();process.exit(0)})();"""
open(os.path.join(tmp, 's.js'), 'w').write(js)
subprocess.run(['node', os.path.join(tmp, 's.js'), os.path.join(tmp, 'b.html'), os.path.join(tmp, 'big.png')], check=True, cwd=ROOT)
big = Image.open(os.path.join(tmp, 'big.png')).convert('RGB')
big.save(os.path.join(OUT, 'blueprint_big.jpg'), quality=90); big.resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'blueprint.jpg'), quality=92)
big.crop((100, 300, 100 + 1240, 300 + 1550)).resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'blueprint_close.jpg'), quality=92)
shutil.rmtree(tmp); print('Wrote docs/release/posts/blueprint/blueprint.jpg, blueprint_big.jpg, blueprint_close.jpg')
