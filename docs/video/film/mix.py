"""Full-film mix from timeline.json: gate 1's sound design (scenes 1-3), all nine voice clips at scene
start + 0.3 s, the composed score shaped to the storyline's sound column, and the app scenes' sounds
(select ticks on the beat, block hits, the clear chime, the rim warning, the column thud and the breath
of silence after it). Every time is read from the timeline, so lengthening a scene moves its voice and sounds.

Usage: <python with numpy> -I mix.py OUT.wav [SCORE.mp3]
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'gate1'))
import audio as G  # noqa: E402  gate 1's sound design and helpers

SR = G.SR
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
WORDS = json.load(open(os.path.join(HERE, '..', 'gate1', 'words.json')))['words']
ORIG_STARTS = {'s1': 0, 's2': 4, 's3': 17, 's4': 22, 's5': 34, 's6': 50, 's7': 61, 's8': 74, 's9': 87}


def scenes():
    a, out = 0.0, []
    for s in TL['scenes']:
        out.append(dict(s, start=a))
        a += s['dur']
    return out, a


def speech_windows(sc):
    """spoken windows in film time, from the word timings, moved with their scene"""
    ids = [s['id'] for s in sc]
    wins = []
    for s in sc:
        o0 = ORIG_STARTS[s['id']]
        nxt = [ORIG_STARTS[i] for i in ORIG_STARTS if ORIG_STARTS[i] > o0]
        o1 = min(nxt) if nxt else 1e9
        for w in WORDS:
            if o0 <= w['start'] < o1:
                wins.append((w['start'] - o0 + s['start'], w['end'] - o0 + s['start']))
    wins.sort()
    merged = []
    for a, b in wins:
        if merged and a - merged[-1][1] < 0.45:
            merged[-1] = (merged[-1][0], max(merged[-1][1], b))
        else:
            merged.append((a, b))
    return merged


def ui_tick():
    n = int(0.09 * SR)
    t = G.t_axis(n)
    x = np.sin(2 * np.pi * 2350 * t) * np.exp(-t / 0.012) + 0.6 * np.sin(2 * np.pi * 3520 * t) * np.exp(-t / 0.008)
    x[int(0.03 * SR):] += 0.5 * np.sin(2 * np.pi * 1760 * t[:n - int(0.03 * SR)]) * np.exp(-t[:n - int(0.03 * SR)] / 0.02)
    return x


def block_hit():
    n = int(0.5 * SR)
    t = G.t_axis(n)
    f = 70 + 90 * np.exp(-t / 0.03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12)
    x += G.band(G.rng.standard_normal(n), 800, 4000) * np.exp(-t / 0.006) * 0.3
    return x


def chime():
    n = int(1.6 * SR)
    t = G.t_axis(n)
    x = np.zeros(n)
    for f, g, d in ((659.3, 1.0, 0.0), (830.6, 0.8, 0.07), (987.8, 0.6, 0.14)):
        k = int(d * SR)
        tt = t[:n - k]
        x[k:] += g * (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt / 0.5) * np.minimum(1, tt / 0.004)
    return G.reverb(x, 1.5, 0.3)


def warn_tone():
    n = int(0.62 * SR)
    t = G.t_axis(n)
    f = np.where(t < 0.28, 880.0, 659.3)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))
    x = G.band(x, 300, 3000) * np.minimum(1, t / 0.01) * np.where(t < 0.28, 1, np.exp(-(t - 0.28) / 0.12))
    return x


def column_thud():
    return G.reverb(G.boom(90, 36, 2.0, 0.5, punch=1.0), 1.8, 0.3)


SFX = {'impact': (lambda: G.reverb(G.boom(78, 30, 2.0, 0.5, punch=0.8), 2.0, 0.3), 0.42), 'select': (ui_tick, 0.30), 'block': (block_hit, 0.45), 'clear': (chime, 0.16), 'warn': (warn_tone, 0.13), 'thud': (column_thud, 0.65)}


def main(out, score=None):
    sc, total = scenes()
    N = int(total * SR)
    # gate 1 layers. Scene 1 may be longer than the approved 4 s once the real take sets the contact
    # frame: scenes 2-3 then move later by the difference, and the deep impact moves onto the contact.
    s1 = sc[0]
    shift = s1['dur'] - 4.0
    contact = (s1.get('shots') or [{}])[0].get('contactAt')
    real_take = contact is not None and os.path.exists(os.path.join(HERE, '..', 'render', 'work', 'frames', 's1-fall', 'f00000.jpg'))
    if real_take:
        G.CUE['impact'] = 1e6  # keep the stand-in's impact out; it is placed on the contact frame below
    vo, bed, sfx, mus, duck = G.stems(None, total, beat=False)
    G.N = N
    if shift:
        cut = int(4.0 * SR)
        k = int(round(shift * SR))
        for arr in (vo, bed, sfx, mus, duck):
            arr[cut + k:] = arr[cut:N - k].copy()
            arr[cut:cut + k] = 1.0 if arr is duck else 0.0
    if real_take:
        G.place(sfx, G.reverb(G.boom(78, 30, 2.2, 0.55, punch=0.8), 2.4, 0.35), contact, 0.55)
        G.place(sfx, G.band(G.rng.standard_normal(int(0.25 * SR)), 80, 400) * G.env_exp(int(0.25 * SR), 0.05), contact, 0.5)
    start = {s['id']: s['start'] for s in sc}
    beat0, B = TL['beatZero'] + (start['s3'] - 17), 60.0 / TL['bpm']
    # voice for scenes 4-9
    for s in sc[3:]:
        G.place(vo, G.decode(os.path.join(G.VO, s['vo'] + '.mp3')), s['start'] + 0.3)
        for extra in s.get('vo2', []):  # a second line later in the same scene
            G.place(vo, G.decode(os.path.join(G.VO, extra['file'] + '.mp3')), s['start'] + extra['at'])
    # app scene sounds from shot events; a select tick is moved onto the nearest beat
    for s in sc[3:]:
        off = 0.0
        for sh in s.get('shots', []):
            for ev in sh.get('events', []):
                at = s['start'] + off + ev['at']
                if ev['sfx'] == 'select':
                    at = beat0 + round((at - beat0) / B) * B
                fn, g = SFX[ev['sfx']]
                G.place(sfx, fn(), at, g)
            off += sh['dur']
    # score: from the name, shaped by section and ducked under speech
    gain = np.zeros(N)
    if score:
        sc_audio = G.decode(score)
        G.place(mus, sc_audio, beat0, 1.0)
        tt = np.arange(N) / SR
        # base level per section (storyline sound column), as film-time keys
        S = start
        # the lift lands on the first green frame (scene 6's 'clear' event), not on the scene start
        green = S['s6'] + 5.0
        s6 = next(s for s in sc if s['id'] == 's6')
        off = 0.0
        for sh in s6.get('shots', []):
            for ev in sh.get('events', []):
                if ev['sfx'] == 'clear':
                    green = s6['start'] + off + ev['at']
            off += sh['dur']
        keys = [(beat0, 0.80), (S['s4'] - 0.05, 0.80), (S['s4'] + 0.3, 0.70), (S['s5'], 0.70), (S['s5'] + 0.6, 0.42),
                (green - 0.1, 0.42), (green + 0.7, 0.72), (S['s7'], 0.62), (S['s7'] + 0.5, 0.52), (S['s8'], 0.52),
                (S['s8'] + 1.0, 0.36), (S['s9'], 0.36), (S['s9'] + 1.0, 0.55), (total, 0.55)]
        gain = np.interp(tt, [k[0] for k in keys], [k[1] for k in keys])
        gain[tt < beat0] = 0
        # duck under speech (about 9 dB), following the voice signal itself (so a re-recorded line needs no new timings)
        k = int(0.05 * SR)
        env = np.sqrt(np.convolve(vo ** 2, np.ones(k) / k, mode='same'))
        sp = (env > 0.01).astype(float)
        hold = int(0.35 * SR)  # bridge the gaps between words
        sp = np.convolve(sp, np.ones(hold), mode='same') > 0
        sp = sp.astype(float)
        sp[: int((beat0 - 0.5) * SR)] = 0
        k = int(0.18 * SR)
        sp = np.convolve(sp, np.ones(k) / k, mode='same')
        gain *= 1 - 0.86 * sp
        # the breath of silence after the column
        s7 = next(s for s in sc if s['id'] == 's7')
        if 'silence' in s7:
            a, b = s7['start'] + s7['silence'][0], s7['start'] + s7['silence'][1]
            m = np.interp(tt, [a - 0.03, a, b, b + 0.6], [1, 0, 0, 1])
            gain *= m
        mus *= gain
    # the close: the score resolves into one warm note under the name (F sharp, the score's strongest
    # pitch class at its end), then silence
    s9 = next(s for s in sc if s['id'] == 's9')
    n = int(5.2 * SR)
    t = G.t_axis(n)
    env = np.minimum(1, t / 0.9) * np.clip((5.2 - t) / 2.6, 0, 1) ** 1.5
    note = sum(g * np.sin(2 * np.pi * f * t + p) for f, g, p in ((92.5, 0.55, 0), (185.0, 1.0, 0.3), (370.0, 0.22, 1.1), (277.2, 0.18, 0.7)))
    note *= 1 + 0.08 * np.sin(2 * np.pi * 0.35 * t)
    G.place(mus, G.reverb(note * env, 2.2, 0.3), s9['start'] + 2.3, 0.10)
    mix = vo + bed * duck + sfx * (0.5 + 0.5 * duck) + mus
    # silence the very end
    e0 = int((total - 0.35) * SR)
    mix[e0:] *= np.linspace(1, 0, N - e0)
    stereo = np.stack([mix, mix], axis=1)
    import subprocess
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', out],
                   input=stereo.astype('<f4').tobytes(), check=True)
    print('wrote', out, 'seconds', total, 'peak', round(float(np.max(np.abs(stereo))), 3))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
