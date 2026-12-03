#!/bin/zsh
# Rebuild docs/video/render/gate1.mp4 and gate1-sheet.jpg from these sources. No downloads.
# Needs: node 22+, ffmpeg, Google Chrome, Python with numpy (Blender's bundled Python works).
# The score file (render/work/score-el.mp3) is the one ElevenLabs Music generation made by music.py;
# without it audio.py falls back to its own synthesized beat after the name.
set -e
cd "${0:A:h}"
R=../render
PY=${PY:-/Applications/Blender.app/Contents/Resources/5.2/python/bin/python3.13}
export RENDER_TMP=${RENDER_TMP:-$TMPDIR}
mkdir -p $R/work
SCORE=$R/work/score-el.mp3
[[ -f $SCORE ]] || SCORE=""
$PY -I audio.py $R/work/gate1-mix.wav $SCORE
node render.mjs --no-audio --name gate1-video --crf 16
ffmpeg -v error -y -i $R/work/gate1-video.mp4 -i $R/work/gate1-mix.wav -map 0:v -map 1:a -c:v copy \
  -af "volume=1.6dB,alimiter=limit=0.83:attack=1:release=50:level=disabled" \
  -c:a aac -b:a 256k -ar 48000 -t 22 -movflags +faststart $R/gate1.mp4
# frame sheet: one frame per second with timecodes
T=0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5,9.5,10.5,11.5,12.5,13.5,14.5,15.5,16.5,17.5,18.5,19.5,20.5,21.5
rm -rf $R/work/sheet && mkdir -p $R/work/sheet
i=0
for t in ${(s:,:)T}; do
  ffmpeg -v error -y -ss $t -i $R/gate1.mp4 -frames:v 1 -vf scale=480:270 -q:v 3 $R/work/sheet/f$(printf %03d $i).jpg
  i=$((i+1))
done
node render.mjs --page "sheet.html?dir=../render/work/sheet&times=$T&cols=6" --stills 0 --still-scale 1
ffmpeg -v error -y -i $R/work/stills/t000.000.png -q:v 3 $R/gate1-sheet.jpg
ffmpeg -hide_banner -i $R/gate1.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -A14 Summary | grep -E "I:|Peak:"
