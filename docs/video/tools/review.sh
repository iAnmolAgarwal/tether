#!/bin/sh
# Fresh outside review of a cut: full-size frames and the same prompt every round.
# Usage: review.sh CUT.mp4 NEW_EMPTY_DIR
set -eu
cut=$1
out=$2
root=$(cd "$(dirname "$0")/../../.." && pwd)
mkdir -p "$out"
if [ -n "$(ls -A "$out")" ]; then
  echo "review folder must be empty: $out" >&2
  exit 1
fi
ffmpeg -v error -i "$cut" -vf "fps=1/2,scale=960:-1,tile=2x3:padding=8:color=0x777777" "$out/frames-%02d.jpg"
cp "$cut" "$out/video.mp4"
python3 -I - "$root/docs/video/STORYLINE.md" "$out/voiceover.txt" <<'EOF'
import re, sys
table = open(sys.argv[1]).read().split("## Script")[1].split("\n## ")[0]
rows = [[c.strip() for c in r.split("|")] for r in table.splitlines() if re.match(r"\| \d+ \|", r)]
open(sys.argv[2], "w").write("\n".join("%s  %s" % (c[2], c[4]) for c in rows) + "\n")
EOF
cat > "$out/prompt.txt" <<'EOF'
Read the files in this folder and do not run shell commands. video.mp4 is a short video; watch it if you can and say whether you could. frames-NN.jpg are full-size frames from it, one every 2 seconds, six per sheet, left to right then top to bottom, sheets in number order. voiceover.txt is what the narrator says, with approximate times. You have never heard of this product and have no other information. Answer from the files only.
1. In two sentences: what is the product and what problem does it solve?
2. By which second did you understand the purpose?
3. What was confusing, unreadable, cut off or overlapping? Give timestamps.
4. What would a viewer still not understand about how the product is used?
5. Score it as a strict AR hackathon judge, 1 to 10 each, on one line each: Presentation, Design, Technical implementation, Innovation.
6. For every score below 7, what exactly would raise it to 7?
Be blunt. Do not praise to be polite.
EOF
cd "$out"
agy --new-project --model gemini-4-neon-xhigh --mode plan --print-timeout 9m -p "$(cat prompt.txt)" > review.txt 2>&1
cat review.txt
