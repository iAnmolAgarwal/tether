#!/bin/sh
# Rebuild the README pictures from the film and the app recording.
# Usage: sh docs/readme/make-media.sh [footage.mp4]
# Footage times are seconds in run3-film.mp4 (anchors: files in docs/video/film/timeline.json).
# A new recording needs these times measured again.
set -eu
cd "$(dirname "$0")/../.."
footage=${1:-docs/video/render/footage/run3-film.mp4}
film=docs/video/render/gate1.mp4
out=docs/readme
gif() { # input start length width fps output
  ffmpeg -v error -y -ss "$2" -t "$3" -i "$1" -vf "fps=$5,scale=$4:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle" -loop 0 "$6"
}
still() { # time name [crop filter, ending in a comma]
  ffmpeg -v error -y -ss "$1" -i "$footage" -frames:v 1 -vf "${3:-}scale=720:828:flags=lanczos" -q:v 3 "$out/$2.jpg"
}
gif "$film" 4.45 12.35 960 12 "$out/hero.gif"   # from 4.45 the post is fully drawn
gif "$footage" 38.13 4.6 420 15 "$out/fall.gif"   # drop 38.6, strike flash s1_contact 40.93
still 60.6  1-choose              # choose_still + 0.6
still 74.9  2-result              # card_eye + 0.6
still 94.4  3-hits-the-floor      # hits_floor + 3.1
still 122.6 4-clear               # green + 4.4
still 134.6 5-safe-area           # walk finished, before the look down
still 138.7 6-column-strike       # a first-person column contact, view settled
still 170.0 7-edge-warning "crop=iw*0.964:ih*0.964:iw*0.018:ih*0.036,"  # extra-edge take; crop drops a sliver top left
still 220.2 8-seen-from-outside   # spec_amber + 6.0, figure at the column
