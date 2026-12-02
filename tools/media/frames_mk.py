# Frames -> MP4 + GIF (Dec 2): joins a CDP screencast (f0000.jpg... + times.json, as howto.js / clips.js record) at its real timing.
# usage (from the dir holding cast/): python3 tools/media/frames_mk.py cast/<dir> <name> [gif_width=300]
#   -> docs/release/media/<name>.mp4 (790 wide, 30 fps) and <name>.gif (10 fps, <name> under ~3 MB at 240-300 px)
import json, os, subprocess, sys
d, name = sys.argv[1].rstrip('/'), sys.argv[2]; gw = int(sys.argv[3]) if len(sys.argv) > 3 else 300
M = '/home/user/dungeon-scramble/docs/release/media/'; os.makedirs(M, exist_ok=True)
t = json.load(open(d + '/times.json')); lines = []
for i in range(len(t)):
    nxt = t[i + 1] if i + 1 < len(t) else t[i] + 0.8  # hold the last frame
    lines.append(f"file '{os.path.abspath(d)}/f{i:04d}.jpg'\nduration {nxt - t[i]:.4f}\n")
open(d + '/list.txt', 'w').write(''.join(lines) + lines[-1].split('\n')[0] + '\n')
L = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', d + '/list.txt']
subprocess.run(L + ['-vf', 'fps=30,scale=790:-2:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', M + name + '.mp4'], check=True)
subprocess.run(L + ['-vf', f'fps=10,scale={gw}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle', '-loop', '0', M + name + '.gif'], check=True)
print(name, round(t[-1] - t[0], 1), 's;', ', '.join(f"{e} {os.path.getsize(M + name + e) // 1024} KB" for e in ('.mp4', '.gif')))
