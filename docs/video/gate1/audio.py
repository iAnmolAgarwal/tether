"""Gate 1 soundtrack (0:00-0:22): voice on the scene timings plus code-synthesized sound design and the drop.

Run with any Python that has numpy (Blender's bundled one works):
  /Applications/Blender.app/Contents/Resources/5.2/python/bin/python3.13 -I audio.py OUT.wav
Times match CUE in film.js. Nothing is downloaded; every sound is made here.
"""
import os
import subprocess
import sys

import numpy as np

SR = 48000
DUR = 22.0
N = int(SR * DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
VO = os.path.join(HERE, '..', 'vo-draft')
rng = np.random.default_rng(7)

CUE = dict(impact=2.30, clip=4.84, slip=5.86, free=6.40, taut=9.40, slowEnd=11.0, needHit=12.80,
           haveHit=15.50, floorCross=16.00, freeze=16.30, sweep=19.22, drop=20.00, beat=0.5, end=22.0)
# spoken phrases (film time, from the speech-to-text pass): duck the bed under these
SPEECH = [(0.36, 1.92), (4.30, 4.94), (5.82, 7.60), (8.46, 9.52), (10.06, 11.00), (12.20, 14.62),
          (15.22, 15.90), (17.38, 19.92)]


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def t_axis(n):
    return np.arange(n) / SR


def place(buf, x, at, gain=1.0):
    i = int(round(at * SR))
    if i >= len(buf):
        return
    j = min(len(buf), i + len(x))
    buf[i:j] += x[:j - i] * gain


def band(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo:
        m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x))


def sweep_lp(x, fc_of_t, block=1024):
    """time-varying low-pass by overlapping FFT blocks"""
    out = np.zeros(len(x) + block)
    win = np.hanning(block * 2)
    f = np.fft.rfftfreq(block * 2, 1 / SR)
    for s in range(0, len(x), block):
        seg = np.zeros(block * 2)
        chunk = x[s:s + block * 2]
        seg[:len(chunk)] = chunk
        fc = fc_of_t((s + block) / SR)
        Y = np.fft.rfft(seg * win) / (1 + (f / fc) ** 4)
        y = np.fft.irfft(Y, block * 2)
        out[s:s + block * 2] += y[:min(block * 2, len(out) - s)]
    return out[:len(x)]


def env_exp(n, decay):
    return np.exp(-t_axis(n) / decay)


def reverb(x, secs=1.6, mix=0.25):
    n = int(secs * SR)
    ir = rng.standard_normal(n) * np.exp(-t_axis(n) / (secs / 5))
    ir = band(ir, 200, 6000)
    ir /= np.sqrt(np.sum(ir ** 2))
    L = len(x) + n
    y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[:len(x)]
    return x + mix * y


def boom(f0, f1, length, decay, punch=0.5):
    n = int(length * SR)
    tt = t_axis(n)
    f = f1 + (f0 - f1) * np.exp(-tt / 0.06)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-tt / decay)
    s *= np.minimum(1, tt / 0.002)
    nz = band(rng.standard_normal(n), 60, 900) * np.exp(-tt / 0.05) * punch
    return s + nz


def click(freq, decay=0.012, n=0.05):
    m = int(n * SR)
    tt = t_axis(m)
    return np.sin(2 * np.pi * freq * tt) * np.exp(-tt / decay)


def kick(t0, buf, gain=1.0):
    n = int(0.45 * SR)
    tt = t_axis(n)
    f = 46 + 110 * np.exp(-tt / 0.035)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.22)
    s += band(rng.standard_normal(n), 2000, 8000) * np.exp(-tt / 0.004) * 0.25
    place(buf, s, t0, gain)


SCORE_GAIN = 0.8


def stems(score=None, total=DUR, beat=True):
    """Gate 1 layers on a timeline of `total` seconds. beat=False leaves out the music after the name
    (the full-film mix lays and shapes the score itself) but keeps the riser and the drop hit."""
    global N
    N = int(SR * total)
    mus = np.zeros(N)   # beat and drop
    sfx = np.zeros(N)   # sound design
    bed = np.zeros(N)   # wind and room tone

    # --- scene 1: near silence, one deep impact ---
    place(sfx, reverb(boom(78, 30, 2.2, 0.55, punch=0.8), 2.4, 0.35), CUE['impact'], 0.55)
    place(sfx, band(rng.standard_normal(int(0.25 * SR)), 80, 400) * env_exp(int(0.25 * SR), 0.05), CUE['impact'], 0.5)

    # --- scene 2 ---
    # the snap hook closing, and the tick
    place(sfx, click(3300, 0.008) + 0.6 * click(5200, 0.006), CUE['clip'], 0.28)
    place(sfx, click(2600, 0.010), CUE['clip'] + 0.045, 0.18)
    place(sfx, click(1760, 0.03, 0.12) * 0.6 + click(2637, 0.025, 0.12) * 0.4, CUE['clip'] + 0.06, 0.16)
    # boots scraping off the edge
    n = int(0.5 * SR)
    place(sfx, band(rng.standard_normal(n), 300, 3000) * np.sin(np.linspace(0, np.pi, n)) ** 2, CUE['slip'] - 0.05, 0.10)
    # wind: builds through the free fall, eases once the rope holds, dies at the freeze
    tt = t_axis(N)
    wind_amp = np.interp(tt, [0, CUE['slip'], 7.2, CUE['taut'], 10.2, 12.0, CUE['freeze'] - 0.02, CUE['freeze']],
                         [0, 0, 0.35, 1.0, 0.45, 0.22, 0.20, 0])
    w = rng.standard_normal(N)
    w = sweep_lp(w, lambda x: float(np.interp(x, [CUE['slip'], CUE['taut'], 11.0, 16.3], [350, 2600, 700, 500])))
    w = band(w, 90, None)
    w /= np.max(np.abs(w[int(5 * SR):int(16 * SR)])) + 1e-9
    gust = 0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * tt) * np.sin(2 * np.pi * 0.23 * tt + 1)
    bed += w * wind_amp * gust * 0.30
    # room tone under the drawing (not in scene 1's silence, not after the freeze)
    room = band(rng.standard_normal(N), 60, 900)
    room /= np.max(np.abs(room))
    bed += room * np.interp(tt, [3.9, 4.2, CUE['freeze'] - 0.02, CUE['freeze']], [0, 0.012, 0.012, 0])
    # rope runs out: a hard snap
    place(sfx, band(rng.standard_normal(int(0.12 * SR)), 500, 3500) * env_exp(int(0.12 * SR), 0.018), CUE['taut'], 0.55)
    place(sfx, boom(120, 55, 0.4, 0.09, punch=0.3), CUE['taut'], 0.45)
    # the pack tearing open: stitches breaking, slowing down
    tear = np.zeros(int(1.7 * SR))
    pos = 0.0
    while pos < 1.6:
        rate = 0.006 + 0.03 * (pos / 1.6) ** 1.5
        amp = (1 - pos / 1.7) ** 1.2
        g = band(rng.standard_normal(int(0.006 * SR)), 900, 5000) * np.hanning(int(0.006 * SR)) * amp
        i = int(pos * SR)
        tear[i:i + len(g)] += g[:len(tear) - i]
        pos += rate * (0.5 + rng.random())
    place(sfx, tear, CUE['taut'] + 0.05, 0.65)
    # two heavy hits on the two measures
    place(sfx, reverb(boom(95, 44, 2.0, 0.45, punch=0.7), 2.0, 0.3), CUE['needHit'], 0.42)
    place(sfx, reverb(boom(85, 38, 2.2, 0.55, punch=0.9), 2.2, 0.32), CUE['haveHit'], 0.40)
    # boots through the floor line: a short dull thud
    place(sfx, boom(70, 40, 0.3, 0.07, punch=0.4), CUE['floorCross'], 0.45)
    # total silence at the freeze
    k = int(CUE['freeze'] * SR)
    fade = int(0.012 * SR)
    for b in (sfx, bed):
        b[k:k + fade] *= np.linspace(1, 0, fade)
        b[k + fade:int(19.0 * SR)] = 0

    # --- scene 3: silence, the sweep, then the drop on the name ---
    n = int((CUE['drop'] - CUE['sweep']) * SR)
    u = np.linspace(0, 1, n)
    riser = sweep_lp(rng.standard_normal(n), lambda x: 300 + 9000 * (x / ((CUE['drop'] - CUE['sweep']))) ** 2)
    riser = band(riser, 250, None) * (u ** 2.2)
    f = 110 * 2 ** (u * 1.0)
    riser += 0.25 * np.sin(2 * np.pi * np.cumsum(f) / SR) * u ** 2
    riser[-int(0.025 * SR):] *= np.linspace(1, 0, int(0.025 * SR))
    place(mus, riser, CUE['sweep'], 0.30)

    d0, B = CUE['drop'], CUE['beat']
    beats = [d0 + i * B for i in range(int((CUE['end'] - d0) / B) + 1) if d0 + i * B < CUE['end']]
    # drop impact
    place(mus, reverb(boom(110, 36, 2.0, 0.5, punch=1.0), 2.0, 0.35), d0, 0.38)
    crash = band(rng.standard_normal(int(1.8 * SR)), 3000, 14000) * env_exp(int(1.8 * SR), 0.45)
    place(mus, crash, d0, 0.16)
    if not beat:
        pass
    elif score:
        # the composed score (ElevenLabs Music, one generation, see music.py): its first kick sits 0.02 s into
        # the file, so the file starts at 19.98 and every downbeat lands on the 120 BPM grid from the name
        sc = decode(score)
        place(mus, sc[:max(0, N - int(19.98 * SR))], 19.98, SCORE_GAIN)
    else:
        for b in beats:
            kick(b, mus, 0.55)
        # sidechain envelope (duck everything tonal after each kick)
        side = np.ones(N)
        for b in beats:
            i = int(b * SR)
            m = int(0.3 * SR)
            seg = 1 - 0.75 * np.exp(-t_axis(m) / 0.07)
            side[i:i + m] = np.minimum(side[i:i + m], seg[:max(0, min(m, N - i))])
        # bass: driving sixteenths on E with a tense half-step to F
        bass = np.zeros(N)
        step = B / 4
        notes = [41.2, 41.2, 82.4, 41.2, 41.2, 82.4, 41.2, 43.65]
        i_ = 0
        s = d0
        while s < CUE['end'] - 1e-6:
            fq = notes[i_ % len(notes)]
            n = int(step * SR * 0.92)
            tt2 = t_axis(n)
            saw = 2 * ((fq * tt2) % 1) - 1
            tone = np.sin(2 * np.pi * fq * tt2) * 0.7 + band(saw, None, 900) * 0.5
            tone *= np.minimum(1, tt2 / 0.003) * np.exp(-tt2 / 0.09)
            place(bass, tone, s)
            s += step
            i_ += 1
        mus += bass * side * 0.55
        # stab chord on the downbeats: E, B, F (a tense minor ninth)
        for b in beats[::2]:
            n = int(0.42 * SR)
            tt2 = t_axis(n)
            ch = sum(2 * ((fq * (1 + det) * tt2) % 1) - 1 for fq in (164.8, 246.9, 349.2, 329.6) for det in (-0.004, 0.004))
            ch = band(ch, 120, 2600) * np.exp(-tt2 / 0.16) * np.minimum(1, tt2 / 0.004)
            place(mus, ch, b, 0.05)
        # hats: off-beat eighths, quieter sixteenths; claps on 2 and 4
        hat = lambda L, d: band(rng.standard_normal(int(L * SR)), 6500, None) * env_exp(int(L * SR), d)
        for b in beats:
            place(mus, hat(0.08, 0.018), b + B / 2, 0.22)
            place(mus, hat(0.04, 0.008), b + B / 4, 0.09)
            place(mus, hat(0.04, 0.008), b + 3 * B / 4, 0.09)
        for j, b in enumerate(beats):
            if j % 2 == 1:
                n = int(0.25 * SR)
                cl = band(rng.standard_normal(n), 900, 4000) * env_exp(n, 0.05) + 0.4 * np.sin(2 * np.pi * 190 * t_axis(n)) * env_exp(n, 0.04)
                place(mus, reverb(cl, 0.8, 0.2), b, 0.32)
    if total <= CUE['end'] + 1e-6:  # gate 1 on its own: fade the last 0.2 s
        e = int(CUE['end'] * SR)
        f0 = int((CUE['end'] - 0.2) * SR)
        mus[f0:e] *= np.linspace(1, 0, e - f0)

    # --- voice at scene start + 0.3 s ---
    vo = np.zeros(N)
    for name, start in (('s01', 0.3), ('s02', 4.3), ('s03', 17.3)):
        place(vo, decode(os.path.join(VO, name + '.mp3')), start)

    # duck the bed and the sound design a little under speech (never the hits on the words)
    duck = np.ones(N)
    for a, b in SPEECH:
        duck[int((a - 0.05) * SR):int((b + 0.1) * SR)] = 0.55
    k_ = int(0.08 * SR)
    duck = np.convolve(duck, np.ones(k_) / k_, mode='same')
    return vo, bed, sfx, mus, duck


def main(out, score=None):
    vo, bed, sfx, mus, duck = stems(score)
    mix = vo * 1.0 + bed * duck + sfx * (0.5 + 0.5 * duck) + mus
    stereo = np.stack([mix, mix], axis=1)
    # small width on the bed and the drop: decorrelated hats/room
    widen = band(rng.standard_normal(N), 4000, None) * 0.0
    stereo[:, 0] += widen
    stereo[:, 1] -= widen
    peak = np.max(np.abs(stereo))
    # float WAV, unscaled: loudness and peaks are set in the final ffmpeg pass (see build.sh)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', out],
                   input=stereo.astype('<f4').tobytes(), check=True)
    print('wrote', out, 'peak', round(float(peak), 3))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
