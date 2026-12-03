#!/bin/sh
# Rebuild the README pictures from the film and the app recording.
# Usage: sh docs/readme/make-media.sh [footage.mp4]   (times below are for run2-film.mp4)
set -eu
cd "$(dirname "$0")/../.."
footage=${1:-docs/video/render/footage/run2-film.mp4}
film=docs/video/render/gate1.mp4
out=docs/readme
gif() { # input start length width fps output
  ffmpeg -v error -y -ss "$2" -t "$3" -i "$1" -vf "fps=$5,scale=$4:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle" -loop 0 "$6"
}
still() { # time name
  ffmpeg -v error -y -ss "$1" -i "$footage" -frames:v 1 -vf scale=720:-1:flags=lanczos -q:v 3 "$out/$2.jpg"
}
gif "$film" 4.2 12.6 960 12 "$out/hero.gif"
gif "$footage" 28.0 4.6 420 15 "$out/fall.gif"
still 53.0 1-choose
still 71.0 2-result
still 85.0 3-hits-the-floor
still 106.5 4-clear
still 119.8 5-safe-area
still 124.5 6-column-strike
still 153.5 7-edge-warning
still 188.0 8-seen-from-outside
