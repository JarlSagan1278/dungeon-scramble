# Tapestry (Jan 1, 2027): every tray players rolled, woven. One row per turn (the 16 tray slots are the warp threads),
# path dice bright, the rest dark, blanks as holes, a white knot where each path started, a coloured line after each
# run (gold won, red lost, blue demo done, brown unfinished). v2 (Jeremy: "incorporate the art and aesthetic of the
# game"): 12 hanging banners in the game's toy look (chunky dark outlines, wooden rods with gold knobs, gold bands),
# each topped with a crest woven from the game's own art in the dice colours, a pointed tail with a tassel, on a
# dungeon stone wall.
# usage: python3 tools/media/tapestry.py -> docs/release/media/tapestry_banners.png (transparent), tapestry_wall_bg.png,
# tapestry_detail.jpg; then photograph docs/release/posts/tapestry/wall.html at 1080x1350 (tapestry_wall.jpg).
import json, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); ART = os.path.join(ROOT, 'src', 'art')
OUT = os.path.join(ROOT, 'docs', 'release', 'media'); os.makedirs(OUT, exist_ok=True)
random.seed(3)
COL = {'A': (210, 48, 56), 'V': (255, 233, 168), 'O': (65, 122, 81), 'L': (154, 163, 171), 'G': (212, 175, 82), 'X': (138, 95, 176)}
CLOTH = (30, 20, 12); INK = (12, 7, 5); GOLD = (212, 175, 82)
OUTC = {'victory': (255, 200, 58), 'defeat': (200, 40, 40), 'demo': (120, 170, 220), 'in_progress': (140, 120, 100), 'abandoned': (90, 80, 70)}
PAL = np.array([(210, 48, 56), (255, 233, 168), (65, 122, 81), (154, 163, 171), (212, 175, 82), (138, 95, 176), (26, 15, 6), (242, 234, 217),
                (138, 90, 43), (232, 185, 138), (70, 110, 170), (96, 60, 30), (110, 110, 105), (200, 200, 190)], float)
CRESTS = ['DWARF_PORTRAITS/0.webp', 'MONSTER_ART/Feral_Pet_Rock.webp', 'GNOME_PORTRAITS/0.webp', 'MONSTER_ART/Ceramic_Golem.webp',
          'HALFLING_PORTRAITS/0.webp', 'MONSTER_ART/Cryotherapist.webp', 'PIXIE_PORTRAITS/0.webp', 'MONSTER_ART/Myceleus_Co_consul_of_Rot.webp',
          'MONSTER_ART/Toadtaur_Warrior.webp', 'MONSTER_ART/Gnome_Chomper.webp', 'MONSTER_ART/The_Warcart.webp', 'MONSTER_ART/Prickly_Porcupanther.webp']

def crest_cells(path, cols=32, rows=48):
    im = Image.open(os.path.join(ART, path)).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    w, h = im.size; box = int(max(w, h) * 1.1)
    sq = Image.new('RGBA', (box, box), (0, 0, 0, 0)); sq.paste(im, ((box - w) // 2, (box - h) // 2), im)
    al = np.array(sq.getchannel('A').resize((cols, rows), Image.BOX)).astype(float)
    pm = np.array(sq).astype(float); pm[..., :3] *= pm[..., 3:4] / 255   # shrink premultiplied, so see-through pixels don't darken the edges
    sm = np.array(Image.fromarray(pm.astype('uint8')).resize((cols, rows), Image.BOX)).astype(float)
    rgb = sm[..., :3] / np.maximum(al[..., None], 1) * 255
    idx = ((rgb[:, :, None, :] - PAL[None, None, :, :]) ** 2).sum(-1).argmin(-1)
    return [[None if al[r, c] < 100 else tuple(int(v) for v in PAL[idx[r, c]]) for c in range(cols)] for r in range(rows)]

items = []
for r in json.load(open(os.path.join(ROOT, 'docs/release/posts/tapestry/runs.json'))):
    for tray, path in r['turns']: items.append(('turn', tray.split(' '), path))
    items.append(('sep', OUTC.get(r['outcome'], (140, 120, 100))))
CW, CH, SEPH, NP = 12, 8, 5, 12
h = lambda it: CH if it[0] == 'turn' else SEPH
per = sum(h(i) for i in items) / NP; panels = [[]]; acc = 0
for it in items:
    if acc + h(it) > per * len(panels) and len(panels) < NP: panels.append([])
    panels[-1].append(it); acc += h(it)
PW = 16 * CW; GAP = 70; M = 90; ROD = 70; CREST_H = 48 * 4 + 24; TAIL = 150
PH = max(sum(h(i) for i in p) for p in panels)
W = M * 2 + NP * PW + (NP - 1) * GAP; H = M + ROD + 20 + CREST_H + 14 + PH + TAIL + 120
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
glow = Image.new('RGB', (W, H), (0, 0, 0)); gd = ImageDraw.Draw(glow)
mix = lambda c, k, t: tuple(int(c[j] * (1 - k) + t[j] * k) for j in range(3))

def stitch(x, y, w, hh, c, vert):  # over-under weave: alternate cells show their thread running the other way
    c = c if vert else mix(c, 0.16, (0, 0, 0))
    d.rectangle([x, y, x + w - 1, y + hh - 1], fill=c)
    lo = mix(c, 0.38, (0, 0, 0)); hi = tuple(min(255, int(v * 1.12 + 14)) for v in c)
    if vert:
        for xx in range(x + 1, x + w - 1, 3): d.line([xx, y, xx, y + hh - 1], fill=lo)
        d.line([x + w // 2, y, x + w // 2, y + hh - 1], fill=hi)
    else:
        for yy in range(y + 1, y + hh - 1, 3): d.line([x, yy, x + w - 1, yy], fill=lo)
        d.line([x, y + hh // 2, x + w - 1, y + hh // 2], fill=hi)

def band(x0, y, rows=2):  # a woven gold band
    for r in range(rows):
        for k in range(16): stitch(x0 + k * CW, y + r * CH, CW, CH, GOLD if (k + r) % 4 else (150, 110, 40), (k + r) % 2 == 0)
    return y + rows * CH

shapes = []
for pi, p in enumerate(panels):
    x0 = M + pi * (PW + GAP); y = M + ROD
    top = y
    # cloth ground for the whole banner (crest, weave, tail)
    y = band(x0, y)
    d.rectangle([x0, y, x0 + PW - 1, y + CREST_H - 1], fill=CLOTH)
    for r, row in enumerate(crest_cells(CRESTS[pi])):
        for c, col in enumerate(row):
            cx, cy = x0 + c * 6, y + 12 + r * 4
            if col: d.rectangle([cx, cy, cx + 5, cy + 3], fill=col); d.line([cx, cy + 3, cx + 5, cy + 3], fill=mix(col, 0.35, (0, 0, 0)))
            else: d.rectangle([cx, cy, cx + 5, cy + 3], fill=CLOTH if (c + r) % 2 else mix(CLOTH, 0.12, (0, 0, 0)))
    y += CREST_H
    y = band(x0, y)
    row = 0
    for it in p:
        if it[0] == 'sep':
            d.rectangle([x0, y, x0 + PW - 1, y + SEPH - 1], fill=CLOTH); d.rectangle([x0, y + 1, x0 + PW - 1, y + SEPH - 2], fill=mix(it[1], 0.2, CLOTH)); y += SEPH; continue
        tray, path = it[1], it[2]; ps = set(path)
        for k, tok in enumerate(tray):
            x = x0 + k * CW; vert = (row + k) % 2 == 0
            if tok == 'M': stitch(x, y, CW, CH, (44, 36, 32), vert); continue
            c, f = tok.split(':'); base = COL.get(c, (120, 110, 100))
            if f.startswith('_'): d.rectangle([x, y, x + CW - 1, y + CH - 1], fill=mix(CLOTH, 0.4, (0, 0, 0))); continue
            if k in ps: stitch(x, y, CW, CH, base, vert); gd.rectangle([x, y, x + CW, y + CH], fill=base)
            else: stitch(x, y, CW, CH, mix(base, 0.68, CLOTH), vert)
        if path: s = path[0]; cx, cy = x0 + s * CW + CW // 2, y + CH // 2; d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(255, 248, 220))
        y += CH; row += 1
    y = band(x0, y)
    # pointed tail: a woven point in the banner's crest ground with a gold edge
    tip = (x0 + PW // 2, y + TAIL)
    d.polygon([(x0, y), (x0 + PW - 1, y), tip], fill=CLOTH)
    for yy in range(y, tip[1], CH):
        u = (yy - y) / TAIL; half = int(PW / 2 * (1 - u))
        for k in range(16):
            x = x0 + k * CW
            if x >= x0 + PW // 2 - half and x + CW <= x0 + PW // 2 + half: stitch(x, yy, CW, CH, mix(GOLD, 0.55, CLOTH) if k % 4 in (1, 2) else mix((138, 95, 176), 0.5, CLOTH), (k + yy // CH) % 2 == 0)
    shapes.append((x0, top, y, tip))
# chunky outlines (the game's toy look) around each banner's silhouette, rods with gold knobs, tassels
sil = Image.new('L', (W, H), 0); sd = ImageDraw.Draw(sil)
for x0, top, yb, tip in shapes:
    sd.polygon([(x0, top), (x0 + PW - 1, top), (x0 + PW - 1, yb), tip, (x0, yb)], fill=255)
cloth = im; im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
outline = sil.filter(ImageFilter.MaxFilter(13)); im.paste((*INK, 255), (0, 0), outline)
cloth.putalpha(ImageChops.multiply(cloth.getchannel('A'), sil)); im.alpha_composite(cloth)
glow = glow.filter(ImageFilter.GaussianBlur(8)); g = Image.eval(glow, lambda v: int(v * 0.2)).convert('RGBA'); g.putalpha(sil)
rgb = ImageChops.add(im.convert('RGB'), g.convert('RGB')); rgb.putalpha(im.getchannel('A')); im = rgb
d = ImageDraw.Draw(im)
for x0, top, yb, tip in shapes:
    ry = M + 18
    for k in range(4): d.line([x0 + 20 + k * 50, ry + 26, x0 + 20 + k * 50, top], fill=INK, width=6)
    d.rounded_rectangle([x0 - 34, ry, x0 + PW + 34, ry + 30], radius=15, fill=(120, 78, 38), outline=INK, width=6)
    d.rounded_rectangle([x0 - 24, ry + 6, x0 + PW + 24, ry + 12], radius=3, fill=(160, 110, 58))
    for kx in (x0 - 46, x0 + PW + 46):
        d.ellipse([kx - 20, ry - 5, kx + 20, ry + 35], fill=GOLD, outline=INK, width=6); d.ellipse([kx - 10, ry + 2, kx - 2, ry + 10], fill=(255, 236, 170))
    tx, ty = tip
    d.line([tx, ty, tx, ty + 30], fill=INK, width=8)
    d.ellipse([tx - 14, ty + 22, tx + 14, ty + 46], fill=GOLD, outline=INK, width=5)
    d.polygon([(tx - 16, ty + 44), (tx + 16, ty + 44), (tx + 22, ty + 110), (tx - 22, ty + 110)], fill=(200, 40, 40), outline=INK)
    for k in range(-16, 18, 6): d.line([tx + k * 0.6, ty + 50, tx + k * 1.2, ty + 106], fill=(140, 24, 24), width=2)
    d.line([tx - 22, ty + 110, tx + 22, ty + 110], fill=INK, width=5)
im = im.crop(im.getchannel('A').getbbox())
im.save(os.path.join(OUT, 'tapestry_banners.png'))
# the close-up: two banners' crests and the first turns under them, 2x
dx = im.width // 2 - PW - GAP // 2 - 40
im.convert('RGB').crop((dx, 0, dx + 540, 675)).resize((1080, 1350), Image.NEAREST).save(os.path.join(OUT, 'tapestry_detail.jpg'), quality=92)

# dungeon wall: stone blocks with chunky outlines, the game's paper texture over them
WW, WH = 1080, 1350; wall = Image.new('RGB', (WW, WH), (44, 30, 18)); wd = ImageDraw.Draw(wall)
rnd = random.Random(11); bh = 92
for r in range(-1, WH // bh + 2):
    off = (r % 2) * 80; x = -off
    while x < WW:
        bw = rnd.choice([150, 170, 190, 210]); shade = rnd.randint(-10, 10)
        base = (68 + shade, 48 + shade, 30 + shade)
        wd.rounded_rectangle([x + 4, r * bh + 4, x + bw - 4, r * bh + bh - 4], radius=14, fill=base, outline=(20, 12, 7), width=6)
        wd.line([x + 16, r * bh + 14, x + bw - 18, r * bh + 14], fill=(86 + shade, 62 + shade, 40 + shade), width=5)
        x += bw
paper = Image.open(os.path.join(ART, 'PAPER_TILE.jpeg')).convert('L').resize((WW, WH))
wall = ImageChops.multiply(wall, Image.merge('RGB', [paper.point(lambda v: int(150 + v * 0.42))] * 3))
vig = Image.new('L', (WW, WH), 0); ImageDraw.Draw(vig).ellipse([-250, -150, WW + 250, WH + 200], fill=255); vig = vig.filter(ImageFilter.GaussianBlur(180))
wall = Image.composite(wall, Image.new('RGB', (WW, WH), (12, 8, 5)), vig)
wall.save(os.path.join(OUT, 'tapestry_wall_bg.png'))
print('banners', im.size, 'panels', [sum(1 for i in p if i[0] == 'turn') for p in panels])

# the 12 woven crests, big (a carousel card): 3 x 4 on cloth, each in a gold woven frame
cs = Image.new('RGB', (1080, 1350), CLOTH); cd = ImageDraw.Draw(cs); cwp, chp = 8, 5   # one crest cell = 8 x 5 px (32 x 48 cells = 256 x 240)
for k, p in enumerate(CRESTS):
    gx, gy = 82 + (k % 3) * 330, 82 + (k // 3) * 315
    cd.rounded_rectangle([gx - 14, gy - 14, gx + 256 + 14, gy + 240 + 14], radius=14, fill=GOLD, outline=INK, width=6)
    cd.rectangle([gx, gy, gx + 255, gy + 239], fill=CLOTH, outline=INK, width=4)
    for r, row in enumerate(crest_cells(p)):
        for c, col in enumerate(row):
            x, y = gx + c * cwp, gy + r * chp
            if col:
                cd.rectangle([x, y, x + cwp - 1, y + chp - 1], fill=col)
                for yy in range(y + 1, y + chp - 1, 2): cd.line([x, yy, x + cwp - 1, yy], fill=mix(col, 0.25, (0, 0, 0)))
cs.save(os.path.join(OUT, 'tapestry_crests.jpg'), quality=92)
