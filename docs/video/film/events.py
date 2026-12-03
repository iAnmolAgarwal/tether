"""Find event frames in a recording by frame difference (picks, flashes, cuts, looks).

Usage: <python with numpy> -I events.py FILE START END [THRESHOLD]
Prints the times (file seconds) where the picture changes, with the change size and mean brightness,
plus a 0.5 s summary, so shot in-points and sound events can be set from measured frames.
"""
import subprocess
import sys

import numpy as np

f, a, b = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
thr = float(sys.argv[4]) if len(sys.argv) > 4 else 1.5
w, h = 80, 92
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-i', f, '-t', str(b - a), '-vf',
                      f'fps=30,scale={w}:{h},format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
F = np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, w).astype(float)
d = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2))
m = F.mean(axis=(1, 2))
print('spikes:')
for i in range(len(d)):
    if d[i] >= thr and (i == 0 or d[i] >= d[i - 1]) and (i + 1 >= len(d) or d[i] >= d[i + 1]):
        print(f'  {a + (i + 1) / 30:7.3f}  change {d[i]:5.2f}  mean {m[i + 1]:5.1f}')
print('activity per 0.5 s:')
for k in range(0, len(d), 15):
    seg = d[k:k + 15]
    print(f'  {a + k / 30:7.2f}  {seg.mean():5.2f}  ' + '#' * int(min(60, seg.mean() * 6)))
