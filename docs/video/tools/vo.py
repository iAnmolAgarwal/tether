"""Voice the storyline's voiceover column with ElevenLabs and lay it on the scene timings.

Usage: python3 vo.py STORYLINE.md ENV_FILE OUT_DIR
The key is read from ENV_FILE (ELEVENLABS_API_KEY) and sent only to api.elevenlabs.io.
A scene is generated again only when its words change, so reruns cost nothing.
"""
import json
import os
import re
import ssl
import subprocess
import sys
import urllib.request

VOICE = "3b8fXc91YHS1i2DYAlBQ"  # Laura - Natural & Grounded, as on Worth and TapeTalk
MODEL = "eleven_v3"
SETTINGS = {"stability": 0.5, "similarity_boost": 0.75}
TEMPO = 1.1  # eleven_v3 ignores the speed setting, so tempo is applied afterwards
LEAD_S = 0.3
API = "https://api.elevenlabs.io"


def key_from(path):
    with open(path) as handle:
        for line in handle:
            match = re.match(r"\s*(?:export\s+)?ELEVENLABS_API_KEY\s*=\s*(.+?)\s*$", line)
            if match:
                return match.group(1).strip().strip("\"'")
    sys.exit("no ELEVENLABS_API_KEY in " + path)


def scenes(markdown):
    with open(markdown) as handle:
        table = handle.read().split("## Script")[1].split("\n## ")[0]
    for row in table.splitlines():
        if re.match(r"\| \d+ \|", row):
            cells = [cell.strip() for cell in row.split("|")]
            start, end = (int(t.split(":")[0]) * 60 + int(t.split(":")[1]) for t in cells[2].split("-"))
            yield int(cells[1]), start, end, cells[4].strip('"')


def tls():
    try:
        import certifi

        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


def call(key, method, path, body=None):
    request = urllib.request.Request(
        API + path,
        data=json.dumps(body).encode() if body else None,
        method=method,
        headers={"xi-api-key": key, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, context=tls(), timeout=180) as response:
        return response.read()


def used(key):
    data = json.loads(call(key, "GET", "/v1/user/subscription"))
    return data["character_count"], data["character_limit"]


def seconds(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        check=True, capture_output=True, text=True,
    )
    return float(out.stdout)


def main(markdown, env_file, out_dir):
    key = key_from(env_file)
    os.makedirs(out_dir, exist_ok=True)
    before, limit = used(key)
    clips, total_end = [], 0
    for number, start, end, text in scenes(markdown):
        stem = os.path.join(out_dir, "s%02d" % number)
        previous = open(stem + ".txt").read() if os.path.exists(stem + ".txt") else None
        if previous != text or not os.path.exists(stem + ".mp3"):
            audio = call(key, "POST", "/v1/text-to-speech/%s?output_format=mp3_44100_192" % VOICE,
                         {"text": text, "model_id": MODEL, "voice_settings": SETTINGS})
            with open(stem + "-raw.mp3", "wb") as handle:
                handle.write(audio)
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", stem + "-raw.mp3", "-af",
                 "silenceremove=start_periods=1:start_threshold=-50dB,atempo=%s" % TEMPO,
                 "-b:a", "192k", stem + ".mp3"], check=True)
            with open(stem + ".txt", "w") as handle:
                handle.write(text)
        length, slot = seconds(stem + ".mp3"), end - start
        spare = slot - LEAD_S - length
        print("scene %d: slot %2ds, voice %5.2fs, spare %5.2fs%s" % (number, slot, length, spare, "  TOO LONG" if spare < 0 else ""))
        clips.append((stem + ".mp3", start + LEAD_S))
        total_end = max(total_end, end)
    inputs, filters = [], []
    for index, (path, at) in enumerate(clips):
        inputs += ["-i", path]
        filters.append("[%d:a]adelay=%d:all=1[a%d]" % (index, int(at * 1000), index))
    mix = "".join("[a%d]" % i for i in range(len(clips)))
    filters.append("%samix=inputs=%d:normalize=0,apad=whole_dur=%d[out]" % (mix, len(clips), total_end))
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filters),
                    "-map", "[out]", "-b:a", "192k", os.path.join(out_dir, "voice-draft.mp3")], check=True)
    after, _ = used(key)
    print("characters used now: %d (account total %d of %d)" % (after - before, after, limit))


if __name__ == "__main__":
    main(*sys.argv[1:4])
