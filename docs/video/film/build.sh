#!/bin/zsh
# Rebuild the full film: docs/video/render/tether-demo-v1.mp4 and its frame sheet.
# 1. prep.py pulls the frames each shot needs from render/footage/<take> (missing takes stay placeholders)
# 2. mix.py builds the sound from timeline.json (gate 1 design + voice + score + app sounds)
# 3. render.mjs draws every frame in headless Chrome (film/index.html), ffmpeg muxes and sets loudness
set -e
cd "${0:A:h}"
R=../render
OUTNAME=${OUTNAME:-tether-demo-v1}
PY=${PY:-/Applications/Blender.app/Contents/Resources/5.2/python/bin/python3.13}
export RENDER_TMP=${RENDER_TMP:-$TMPDIR}
mkdir -p $R/work
python3 prep.py
$PY -I mix.py $R/work/film-mix.wav $R/work/score-el.mp3
node ../gate1/render.mjs --page ../film/index.html --no-audio --name film-video --crf 17
ffmpeg -v error -y -i $R/work/film-video.mp4 -i $R/work/film-mix.wav -map 0:v -map 1:a -c:v copy \
  -af "volume=2.2dB,alimiter=limit=0.83:attack=1:release=50:level=disabled" \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest $R/$OUTNAME.mp4
# frame sheet, one frame every 2 s
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $R/$OUTNAME.mp4)
rm -rf $R/work/sheet && mkdir -p $R/work/sheet
T=""; i=0
for t in $(seq 0.5 2 $D); do
  ffmpeg -v error -y -ss $t -i $R/$OUTNAME.mp4 -frames:v 1 -vf scale=480:270 -q:v 3 $R/work/sheet/f$(printf %03d $i).jpg
  T="$T,$t"; i=$((i+1))
done
node ../gate1/render.mjs --page "sheet.html?dir=../render/work/sheet&times=${T#,}&cols=8" --stills 0 --still-scale 1
ffmpeg -v error -y -i $R/work/stills/t000.000.png -q:v 3 $R/$OUTNAME-sheet.jpg
ffmpeg -hide_banner -i $R/$OUTNAME.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -A14 Summary | grep -E "I:|Peak:"
