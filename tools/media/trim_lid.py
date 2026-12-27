#!/usr/bin/env python3
"""Cut the closed-lid opening off a social clip (Dec 27).

Buffer's numbers (Dec 12-27): TikTok viewers watch our clips for 1.5-2 s on average, whatever the clip, and every
clip recorded by boss_clips.js / clip.js spends its first 1.0-1.7 s on the closed chest lid, which covers the
bottom half of the screen. So the dice showed up just as people swiped away. This finds the moment the lid
has fully opened (the tray stops changing after the lid starts moving) and re-encodes the clip from there,
so the first frame already shows the dice and the foe.

usage: python3 tools/media/trim_lid.py OUT_DIR clip.mp4 [clip.mp4 ...]
Writes OUT_DIR/<same name>.mp4 and prints where each one was cut. Look at the first frame of each output:
a clip with no lid (camp, menus) is left uncut when no lid movement is found.
"""
import os, subprocess, sys
import numpy as np

W, H, FPS = 108, 192, 20


def open_time(f):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-vf', f'fps={FPS},scale={W}:{H}',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    n = len(raw) // (W * H * 3)
    a = np.frombuffer(raw, np.uint8)[:n * W * H * 3].reshape(n, H, W, 3).astype(float)
    tray = a[:, int(H * .55):int(H * .85), int(W * .1):int(W * .7)]   # where the lid sits on the phone card
    moved = np.abs(tray - tray[0]).mean((1, 2, 3))
    start = next((i for i in range(n) if moved[i] > 30), None)
    if start is None or start > 4 * FPS:
        return None                                                       # no lid near the start
    # The lid takes ~0.6 s to clear; stop at the first still frame after that.
    i = start + int(0.6 * FPS)
    while i < n - 2 and np.abs(tray[i] - tray[i + 2]).mean() >= 4:
        i += 1
    return i / FPS + 0.05


def main():
    out, clips = sys.argv[1], sys.argv[2:]
    os.makedirs(out, exist_ok=True)
    for f in clips:
        t = open_time(f)
        dst = os.path.join(out, os.path.basename(f))
        if t is None:
            print(f'{os.path.basename(f)}: no lid found, not cut')
            continue
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{t:.2f}', '-i', f, '-c:v', 'libx264', '-crf', '18',
                        '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', dst],
                       check=True)
        print(f'{os.path.basename(f)}: cut at {t:.2f} s')


if __name__ == '__main__':
    main()
