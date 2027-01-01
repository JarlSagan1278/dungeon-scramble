# The Second Breakfast (Jan 1, 2027; Jeremy: "another in-universe surprise"): the halfling tavern's menu. Each dish is
# a real loot die, shrine or monster; the chips under it are its real faces from src/data.js, the lines in quotes are
# the monsters' own flavor text, and the house rules are game rules.
#   node build.js && python3 tools/media/tavern_menu.py -> docs/release/posts/tavern_menu/menu.jpg (+ _big, _close)
import os, re, base64, subprocess, tempfile, shutil
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'docs/release/posts/tavern_menu'); os.makedirs(OUT, exist_ok=True)
data = open(os.path.join(ROOT, 'src/data.js'), encoding='utf8').read()
def faces(name):
    m = re.search(r"""\[["']""" + re.escape(name) + r"""["'],\s*\[([^\]]*)\]""", data) or re.search(r"die:'" + re.escape(name) + r"'.*?faces\(\[([^\]]*)\]", data)
    return re.findall(r"'([^']*)'", m.group(1))
COL = {'Hit': '#e4a3a3', 'Combo': '#e4a3a3', 'Leech': '#e4a3a3', 'Heal': '#a9d1a9', 'HOT': '#a9d1a9', 'Block': '#c4c9cf', 'Boost': '#f0d27a',
       'Nullify': '#c7aee0', 'Freeze': '#b9d9ee', 'DOT': '#c7aee0', 'Fumble': '#d9c0a0', 'Swap': '#f5e7b8', 'Dodge': '#f5e7b8', 'blank': '#efe6cf'}
LBL = {'HOT': 'H.O.T. ', 'DOT': 'D.O.T. '}
def chips(fs):
    out = []
    for f in fs:
        k, n = re.match(r'([A-Za-z]+?)(\d*)$', f).groups()
        out.append(f'<span style="background:{COL.get(k, "#eee")}">{LBL.get(k, k + " ") if k != "blank" else "blank"}{n}</span>'.replace(' </span>', '</span>'))
    return '<div class="f">' + ''.join(out) + '</div>'
def art(path):
    p = os.path.join(ROOT, 'src/art', path); ext = 'webp' if p.endswith('webp') else 'png'
    return f'data:image/{ext};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def item(name, price, img, fs, desc):
    return f'<div class="it"><img src="{art(img)}"><div><div class="n">{name}<i></i><b>{price}</b></div>{chips(fs) if fs else ""}<div class="d">{desc}</div></div></div>'
I1 = [item('Bonus Breakfast', 'house die', 'LOOT_ART/Bonus_Breakfast.webp', faces('Bonus Breakfast'), 'Two Heals, a Boost, a Combo, a H.O.T., and a Nullify for the bad news. Every halfling starts the day with one.'),
      item('Morel Dilemma Stew', 'ask', 'MONSTER_ART/Morel_Dilemma.webp', [], 'A fungus that has stumped, and then eaten, philosophers for generations. Tonight, it is the one in the pot.'),
      item('Mushroom Cap', 'gnome price', 'LOOT_ART/Gnomish_Mushroom_Cap.webp', faces('Gnomish Mushroom Cap'), 'Not food. It is a hat. Please stop ordering it.')]
I2 = [item('Cool Whip', '2 Combos', 'LOOT_ART/Cool_Whip.webp', faces('Cool Whip'), 'Light, fluffy, and also a whip.'),
      item('Viscous Orb Pudding', 'seasonal', 'MONSTER_ART/Viscous_Orb.webp', [], '"Thankfully it isn\u2019t a gelatinous cube!"'),
      item('Blood-Drive Treats', '3 max HP', 'MONSTER_ART/Blood_Drive_Treats.webp', [], 'Pay 3 max health, pick one of four relics. Cookies included.')]
I3 = [item('Healing Draught', 'tap', 'LOOT_ART/Healing_Draught.webp', faces('Healing Draught'), 'Our house pour. Two blanks in every six, like any honest tap.'),
      item('Ironskin Draught', 'stout', 'LOOT_ART/Ironskin_Draught.webp', faces('Ironskin Draught'), 'Goes down like a Block 2.'),
      item('Drafter\u2019s Draught', 'dwarf brew', 'LOOT_ART/Drafters_Draught.webp', faces("Drafter's Draught"), 'Three Boosts of 2. Dwarves drink it before a long path.'),
      item('Unlabelled Mixture', '?', 'LOOT_ART/Unlabelled_Mixture.webp', faces('Unlabelled Mixture'), 'Ask your server. Your server does not know.')]
I4 = [item('Straw of the Last Lamia', 'no', 'LOOT_ART/Straw_of_the_Last_Lamia.webp', faces('Straw of the Last Lamia'), 'Bring your own drink. Leave with ours.'),
      item('Pleasant Parasite?', 'free', 'LOOT_ART/Pleasant_Parasite.webp', faces('Pleasant Parasite?'), 'Comes with every salad. Nobody orders it, yet 26 guests left with one last season.')]
game = open(os.path.join(ROOT, 'dist/dungeon_scramble.html'), encoding='utf8').read()
html = open(os.path.join(ROOT, 'tools/media/tavern_menu.html'), encoding='utf8').read()
paper = 'data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(ROOT, 'src/art/PAPER_TILE.jpeg'), 'rb').read()).decode()
html = html.replace('/*FONTS*/', '\n'.join(re.findall(r'@font-face\s*\{[^}]*\}', game))).replace('/*PAPER*/', paper).replace('/*CHEF*/', art('HALFLING_PORTRAITS/0.webp'))
for k, v in (('/*ITEMS1*/', I1), ('/*ITEMS2*/', I2), ('/*ITEMS3*/', I3), ('/*ITEMS4*/', I4)): html = html.replace(k, '\n'.join(v))
tmp = tempfile.mkdtemp(prefix='menu-'); open(os.path.join(tmp, 'm.html'), 'w', encoding='utf8').write(html)
js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:2});
await p.goto('file://'+process.argv[2]);await p.evaluate(async()=>{await document.fonts.ready});
console.log('content ends',await p.evaluate(()=>Math.max(...[...document.querySelectorAll('.cols,.board,.rules')].map(e=>e.getBoundingClientRect().bottom))),'footer at',await p.evaluate(()=>document.querySelector('.foot').getBoundingClientRect().top));
await p.locator('#m').screenshot({path:process.argv[3]});await b.close();process.exit(0)})();"""
open(os.path.join(tmp, 's.js'), 'w').write(js)
subprocess.run(['node', os.path.join(tmp, 's.js'), os.path.join(tmp, 'm.html'), os.path.join(tmp, 'big.png')], check=True, cwd=ROOT)
big = Image.open(os.path.join(tmp, 'big.png')).convert('RGB')
big.save(os.path.join(OUT, 'menu_big.jpg'), quality=90); big.resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'menu.jpg'), quality=92)
big.crop((60, 60, 60 + 1240, 60 + 1550)).resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'menu_close.jpg'), quality=92)
shutil.rmtree(tmp); print('Wrote docs/release/posts/tavern_menu/menu.jpg, menu_big.jpg, menu_close.jpg')
