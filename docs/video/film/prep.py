"""Pull the frames each shot needs from the app recordings named in timeline.json.

Usage: python3 prep.py            (any Python 3; needs ffmpeg)
A shot names 'file' (in render/footage/, or 'work:<name>' for a clip built here), 'clip' (a take; its start time in
that file comes from the timeline's 'files' table) and 'rel' (seconds into the take). Scene 1 instead gives
'contactRel' (the contact frame, seconds into the take) and 'contactAt' (where it lands in the scene).
Missing files leave the shot as a marked placeholder. Output: render/work/frames/<shot id>[-b]/f00000.jpg ...
and manifest.json. Also builds the two quick replays for scene 8 (replay-first.mp4, replay-spectator.mp4).
"""
import json
import os
import shutil
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
RENDER = os.path.join(HERE, '..', 'render')
FOOT = os.path.join(RENDER, 'footage')
WORK = os.path.join(RENDER, 'work')
OUT = os.path.join(WORK, 'frames')
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
SIZE = '1594:1834'

# scene 8 replays: (clip, from, to) seconds into each take, played fast
# scene 8 replays: (from, to) seconds in run2-film.mp4, played fast
REPLAY_FIRST = [(56.0, 58.2), (60.4, 63.4), (72.0, 82.6), (94.0, 96.1), (99.25, 104.0), (115.5, 118.6), (119.8, 124.0)]
REPLAY_SPECT = [(160.0, 169.0), (177.0, 186.2)]


def path_of(name):
    if not name:
        return None
    if name == '@recording':
        name = TL['recording']
    if name.startswith('work:'):
        return os.path.join(WORK, name[5:])
    return os.path.join(FOOT, name)


def clip_start(file, clip):
    if not clip:
        return 0.0
    v = TL['files'].get(file, {}).get(clip)
    return v if isinstance(v, (int, float)) else None


def resolve(file, v):
    """a file time, or [anchor, offset] using the recording's measured anchors"""
    file = TL['recording'] if file == '@recording' else file
    if isinstance(v, list):
        return TL['files'][file]['anchors'][v[0]] + v[1]
    return v


def extract(src, t_in, seconds, dest):
    if not src or not os.path.exists(src):
        return 0
    shutil.rmtree(dest, ignore_errors=True)
    os.makedirs(dest)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{max(0.0, t_in):.3f}', '-i', src, '-t', f'{seconds:.3f}',
                    '-vf', f'fps=30,scale={SIZE}:flags=lanczos', '-q:v', '3', '-start_number', '0',
                    os.path.join(dest, 'f%05d.jpg')], check=True)
    return len(os.listdir(dest))


def build_replay(file, segs, speed, out):
    src = path_of(file)
    if not src or not os.path.exists(src):
        return False
    parts, labels = [], []
    for i, (a, b) in enumerate(segs):
        parts.append(f'[0:v]trim=start={a:.3f}:end={b:.3f},setpts=PTS-STARTPTS[v{i}]')
        labels.append(f'[v{i}]')
    fc = ';'.join(parts) + ';' + ''.join(labels) + f'concat=n={len(segs)}:v=1:a=0,setpts=PTS/{speed},fps=30,scale={SIZE}[out]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', fc, '-map', '[out]', '-an',
                    '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', out], check=True)
    return True


def main():
    os.makedirs(OUT, exist_ok=True)
    # scene 8 replays come from the newest recording that has the takes
    # (scene 8 is now the typeset results card; the replays are no longer built)
    man = {}
    for s in TL['scenes']:
        for sh in s.get('shots', []):
            for suffix, fkey, rkey, ckey in (('', 'file', 'rel', 'clip'), ('-b', 'file2', 'rel2', 'clip2')):
                if fkey not in sh:
                    continue
                if suffix == '' and sh.get('contactFile') is not None:
                    t_in = resolve(sh[fkey], sh['contactFile']) - sh['contactAt']
                elif suffix == '' and 'fileIn' in sh:
                    t_in = resolve(sh[fkey], sh['fileIn'])
                else:
                    c0 = clip_start(sh[fkey], sh.get(ckey))
                    if c0 is None:
                        continue
                    t_in = c0 + sh.get(rkey, 0)
                need = sh['dur'] * sh.get('speed', 1) + 0.2
                if sh.get('timemap'):
                    need = max(p[1] for p in sh['timemap']) + 0.3
                n = extract(path_of(sh[fkey]), t_in, need, os.path.join(OUT, sh['id'] + suffix))
                if n:
                    man[sh['id'] + suffix] = {'count': n, 'file': sh[fkey], 'in': round(t_in, 3)}
            print(sh['id'], 'frames' if sh['id'] in man else 'PLACEHOLDER', man.get(sh['id'], {}).get('in', ''))
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
