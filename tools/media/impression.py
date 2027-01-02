# Impression, Scramble (Jan 1, 2027; Jeremy: "another surprising piece of Dungeon Scramble art, impressionistic"): the
# title cover as a pointillist painting where every dot is a die. The cover is shrunk to 84 x 105 cells and dithered
# (Floyd-Steinberg) into the six die colours at three shades (lit, in shadow, deep shadow) plus white; each cell is drawn
# as a real die with a face its colour can roll, tilted and nudged as if thrown on a wooden table. Then a clip that
# starts on a few dice in the title and pulls back to the whole picture.
#   node build.js && python3 tools/media/impression.py
# -> docs/release/media/impression_master.png (4704 x 5880), impression_full.jpg, impression_close.jpg, clip_impression.mp4
import os, json, math, subprocess, tempfile, shutil
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'docs', 'release', 'media'); os.makedirs(OUT, exist_ok=True)
TMP = tempfile.mkdtemp(prefix='impression-')
im = Image.open(os.path.join(ROOT, 'tools/art/source/COVER_ART.jpeg')).convert('RGB'); w, h = im.size
ch = int(w * 5 / 4); top = max(0, (h - ch) // 2); im = im.crop((0, top, w, top + min(ch, h)))
COLS, ROWS = 84, 105
a = np.array(im.resize((COLS, ROWS), Image.LANCZOS)).astype(float)
base = {'A': (210, 48, 56), 'V': (255, 233, 168), 'O': (65, 122, 81), 'L': (154, 163, 171), 'G': (212, 175, 82), 'X': (138, 95, 176)}
pal, keys = [], []
for k, c in base.items():
    for s, m in enumerate((1, 0.5, 0.25)): pal.append(tuple(int(v * m) for v in c)); keys.append((k, s))
pal.append((250, 248, 240)); keys.append(('W', 0)); pal = np.array(pal, float)
cells = []
for r in range(ROWS):
    for c in range(COLS):
        old = a[r, c]; i = int(((pal - old) ** 2).sum(1).argmin()); e = (old - pal[i]) * 0.8; cells.append([c, r, *keys[i]])
        if c + 1 < COLS: a[r, c + 1] += e * 7 / 16
        if r + 1 < ROWS:
            if c > 0: a[r + 1, c - 1] += e * 3 / 16
            a[r + 1, c] += e * 5 / 16
            if c + 1 < COLS: a[r + 1, c + 1] += e / 16
json.dump({'cols': COLS, 'rows': ROWS, 'cells': cells}, open(os.path.join(TMP, 'cells.json'), 'w'))
subprocess.run(['node', os.path.join(ROOT, 'tools/media/impression.js'), TMP], check=True)
m = Image.open(os.path.join(TMP, 'master.png')).convert('RGB'); W, H = m.size; m.save(os.path.join(OUT, 'impression_master.png'))
m.resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'impression_full.jpg'), quality=92)
m.crop((2000, 2900, 2000 + 864, 2900 + 1080)).resize((1080, 1350), Image.LANCZOS).save(os.path.join(OUT, 'impression_close.jpg'), quality=92)
cap = Image.open(os.path.join(TMP, 'cap.png')).convert('RGBA'); os.makedirs(os.path.join(TMP, 'f'))
FPS, ZOOM, HOLD = 30, 8.5, 3.0; N = int((ZOOM + HOLD + 0.6) * FPS)
sx, sy, w0 = 0.285 * W, 0.205 * H, W / 13; ease = lambda u: u * u * (3 - 2 * u)
for f in range(N):
    t = f / FPS; e = ease(0 if t < 0.6 else min(1, (t - 0.6) / ZOOM))
    ww = w0 * math.exp(math.log(W / w0) * e); hh = ww * H / W; k = min(1, (ww - w0) / (W - w0))
    cx, cy = sx + (W / 2 - sx) * k, sy + (H / 2 - sy) * k
    x0, y0 = min(max(0, cx - ww / 2), W - ww), min(max(0, cy - hh / 2), H - hh)
    fr = m.resize((1080, 1350), Image.BILINEAR, box=(x0, y0, x0 + ww, y0 + hh), reducing_gap=2.0 if ww > 2000 else None).convert('RGBA')
    ta = t - (0.6 + ZOOM + 0.2)
    if ta > 0: c = cap.copy(); c.putalpha(c.getchannel('A').point(lambda v: int(v * min(1, ta / 0.6)))); fr.alpha_composite(c)
    fr.convert('RGB').save(os.path.join(TMP, 'f', f'f{f:04d}.jpg'), quality=90)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(TMP, 'f', 'f%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                '-crf', '19', '-movflags', '+faststart', os.path.join(OUT, 'clip_impression.mp4')], check=True)
shutil.rmtree(TMP); print('Wrote docs/release/media/impression_*.jpg and clip_impression.mp4')
