"""One ElevenLabs Music generation for the score from the name (film 0:20.0) to the end (1:35.0).

Usage: python3 music.py OUT.mp3   (key read from ~/tape-talk/workspace/.env.media, sent only to api.elevenlabs.io)
File time 0.0 is laid at film time 20.0 in the mix, so the first downbeat lands on the name.
Section lengths follow the storyline's sound column.
"""
import json, os, re, sys
envf = os.path.expanduser('~/tape-talk/workspace/.env.media')
for line in open(envf):
    m = re.match(r"\s*(?:export\s+)?ELEVENLABS_API_KEY\s*=\s*(.+?)\s*$", line)
    if m:
        os.environ['ELEVENLABS_API_KEY'] = m.group(1).strip().strip("\"'")
sys.path.insert(0, os.path.expanduser('~/tape-talk/workspace/video/audio/tools'))
import el

NEG = ['vocals', 'singing', 'lyrics', 'choir', 'festive', 'happy pop', 'big room EDM', 'dubstep wobble']
CHUNKS = [
    # film 20.0-34.0: the name and the app arrive
    ('[Drop] {full energy from the very first beat}', 14000,
     ['instrumental', 'driving electronic tension', '120 BPM', 'minor key', 'hard punchy four-on-the-floor kick from beat one',
      'pulsing sixteenth-note sub bass', 'tight hi-hats', 'dark cinematic tech launch', 'great production quality']),
    # 34.0-50.0: narration explains the fall, music pulls back
    ('[Breakdown] {same groove stripped back under narration}', 16000,
     ['instrumental', 'pulled back', 'muted kick', 'pulsing bass only', 'sparse percussion', 'space for voiceover', '120 BPM', 'minor key']),
    # 50.0-61.0: the fix, music lifts
    ('[Lift] {brighter, hopeful but still driving}', 11000,
     ['instrumental', 'lift', 'brighter harmony', 'full drums return', 'rising synth arpeggio', '120 BPM']),
    # 61.0-74.0: the swing hazard
    ('[Tension] {darker, warning}', 13000,
     ['instrumental', 'tense', 'darker', 'low pulsing synth', 'tom hits', 'suspense', '120 BPM', 'minor key']),
    # 74.0-87.0: engineering lines, music thins
    ('[Thin] {minimal}', 13000,
     ['instrumental', 'minimal', 'thin texture', 'soft pulse', 'light hi-hat', 'calm focus', '120 BPM']),
    # 87.0-95.0: the promise; resolve on one warm note
    ('[Outro] {resolve on one warm sustained chord, then fade to silence}', 8000,
     ['instrumental', 'resolution', 'one warm sustained major chord', 'soft pad', 'fade out to silence', 'no drums']),
]

def main(out):
    before = el.credits()
    body = {'model_id': 'music_v2_5', 'composition_plan': {'chunks': [
        {'text': t, 'duration_ms': d, 'positive_styles': p, 'negative_styles': NEG} for t, d, p in CHUNKS]}}
    hdrs = el.music(out, body)
    after = el.credits()
    print(json.dumps({'before_remaining': before[1] - before[0], 'after_remaining': after[1] - after[0],
                      'song_id': hdrs.get('song-id')}))

if __name__ == '__main__':
    main(sys.argv[1])
