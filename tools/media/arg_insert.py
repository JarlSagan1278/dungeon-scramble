# Deep Kaiju ARG clip inserts (Jan 1, 2027; plan docs/release/social/arg.md). Each hunt clip hides one document
# (docs/release/posts/arg_documents/doc_<n>*.jpg, tools/media/documents.py) for 8 frames, late in the clip, so pausing
# shows it. The sound is left alone. The pairing follows the filing marks: each document goes in the piece that carries
# its mark. The three stills (blueprint, Gazette, menu) become 15 s slow pans down the page first.
#   python3 tools/media/arg_insert.py all                    -> docs/release/media/arg/hunt_<n>_<piece>.mp4 (+ inserts.txt)
#   python3 tools/media/arg_insert.py insert IN.mp4 N SEC OUT  (any clip, document N, flash at SEC seconds)
#   python3 tools/media/arg_insert.py pan STILL_big.jpg OUT    (a 1080x1920 pan down a tall still)
import os, sys, subprocess, json
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); MEDIA = os.path.join(ROOT, 'docs/release/media')
DOCS = os.path.join(ROOT, 'docs/release/posts/arg_documents'); OUT = os.path.join(MEDIA, 'arg'); FRAMES = 8
def probe(p):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', p], capture_output=True, text=True, check=True).stdout)
    v = [s for s in j['streams'] if s['codec_type'] == 'video'][0]; n, d = v['r_frame_rate'].split('/')
    return v['width'], v['height'], float(n) / float(d), float(j['format']['duration']), any(s['codec_type'] == 'audio' for s in j['streams'])
def pan(still, out, secs=15.0, fps=30):
    im = Image.open(still).convert('RGB'); W, H = 1080, 1920; k = W / (im.width * 0.62); im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    x0 = (im.width - W) // 2; travel = im.height - H; n = int(secs * fps)
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
                          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for i in range(n):
        u = i / (n - 1); e = u * u * (3 - 2 * u); y = int(travel * e); fr = im.crop((x0, y, x0 + W, y + H))
        a = min(1, i / 12, (n - 1 - i) / 18)
        if a < 1: fr = Image.blend(Image.new('RGB', (W, H)), fr, max(0, a))
        p.stdin.write(fr.tobytes())
    p.stdin.close(); p.wait()
def insert(src, n, at, out):
    w, h, fps, dur, audio = probe(src); assert at + FRAMES / fps < dur - 1, 'flash too close to the end'
    doc = os.path.join(DOCS, 'doc_%d_clip.jpg' % n if h * 9 > w * 15 else 'doc_%d.jpg' % n)
    f0 = round(at * fps); t0, t1 = f0 / fps, (f0 + FRAMES) / fps - 0.001
    vf = f"[1:v]scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x160e08,setsar=1[d];[0:v][d]overlay=0:0:enable='between(t,{(f0 - 0.5) / fps:.5f},{(f0 + FRAMES - 0.5) / fps:.5f})'[v]"
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-loop', '1', '-framerate', f'{fps:g}', '-i', doc, '-filter_complex', vf, '-map', '[v]'] + (['-map', '0:a', '-c:a', 'copy'] if audio else []) + \
          ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', '-t', f'{dur:.3f}', out]
    subprocess.run(cmd, check=True)
    return t0, FRAMES
HUNT = [(1, 'blueprint', 'pan:docs/release/posts/blueprint/blueprint_big.jpg', 9.2),
        (2, 'path_song', 'clip_path_song.mp4', 24.0),
        (3, 'gazette', 'pan:docs/release/posts/gazette/gazette_big.jpg', 9.2),
        (4, 'tavern_menu', 'pan:docs/release/posts/tavern_menu/menu_big.jpg', 9.2),
        (5, 'murmuration', 'clip_murmuration.mp4', 29.3),
        (6, 'impression', 'clip_impression.mp4', 8.6)]
if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd == 'pan': pan(sys.argv[2], sys.argv[3])
    elif cmd == 'insert': print(insert(sys.argv[2], int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]))
    else:
        os.makedirs(OUT, exist_ok=True); rows = []
        for n, name, src, at in HUNT:
            if src.startswith('pan:'):
                base = os.path.join(OUT, f'pan_{name}.mp4'); pan(os.path.join(ROOT, src[4:]), base); src = base
            else: src = os.path.join(MEDIA, src)
            out = os.path.join(OUT, f'hunt_{n}_{name}.mp4'); t0, k = insert(src, n, at, out)
            rows.append(f'hunt_{n}_{name}.mp4: document {n} for {k} frames at {t0:.2f} s ({int(t0) // 60}:{int(t0) % 60:02d})'); print(rows[-1])
        open(os.path.join(OUT, 'inserts.txt'), 'w').write('\n'.join(rows) + '\n')
