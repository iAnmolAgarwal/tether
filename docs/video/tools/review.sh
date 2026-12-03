#!/bin/sh
# Fresh outside review of a cut. Two reviewers, each knowing nothing about the work:
#   viewer  a first-time viewer; tests whether the film is understood (the main gate)
#   judge   a contest judge using the official Learn AR with SPECS criteria
# Usage: review.sh viewer|judge CUT.mp4 NEW_EMPTY_DIR
set -eu
mode=$1
cut=$2
out=$3
mkdir -p "$out"
if [ -n "$(ls -A "$out")" ]; then
  echo "review folder must be empty: $out" >&2
  exit 1
fi
ffmpeg -v error -i "$cut" -vf "fps=1/2,scale=960:-1,tile=2x3:padding=8:color=0x777777" "$out/frames-%02d.jpg"
cp "$cut" "$out/video.mp4"
files='Read only the files in this folder and do not run shell commands. video.mp4 is a short video: watch it with sound and say whether you could. frames-NN.jpg are full-size frames from it, one every 2 seconds, six per sheet, left to right then top to bottom.'
case $mode in
viewer)
  cat > "$out/prompt.txt" <<EOF
$files
You are an ordinary person seeing this video for the first time. You have never heard of the product and you do not work in construction or in software. Answer in plain words, from the video only. Do not guess generously: if you did not get something, say so.
1. What is this product, who is it for, and what problem does it solve?
2. How would someone use it? List the steps in order as the video showed them.
3. What did the app tell the person in each situation it showed, and why did the result change?
4. At which second did you understand what the product is?
5. What confused you, moved too fast or could not be read? Give timestamps.
6. Understandability for a first-time viewer, one line: "Understandability: N/10". Then say exactly what would make it a 9.
EOF
  ;;
judge)
  cat > "$out/prompt.txt" <<EOF
$files
You are judging an entry in the Devpost hackathon "Learn AR with SPECS". Its own headline is: learn to design for glasses, your coding agent builds the Lens, no SPECS required. Entrants are not expected to own the glasses: every entry is built and shown in the Lens Studio preview, and the video is a recording of that preview. Judges do not run the project. Never mark an entry down for lacking footage from physical hardware; judge what was built and how well the video shows it.
Official criteria, equally weighted, Design breaking ties:
- Design: does it work as a finished product rather than a bare prototype? The judges also said they do not want a website floating in front of your face: content should sit at a comfortable distance, get out of the way, and use the world and the body.
- Technical Implementation: build quality, and how fully the project uses CLAD, Lens Studio and the Lens Studio MCP.
- Innovation / Idea: how original the concept is and how it differs from existing ideas.
- Presentation: does the video show the project working end to end, does the pitch explain the problem, who it is for and why it matters, and is it easy to follow? The app should appear in the first 10 seconds.
1. Say in two sentences what the entry is.
2. Score each criterion 1 to 10, one line each: "Design: N/10", "Technical Implementation: N/10", "Innovation: N/10", "Presentation: N/10", with the reason under each, citing timestamps.
3. For every score below 8, the most valuable change that would raise it, possible within the entrant's means (no hardware).
Be honest and specific. Do not praise to be polite.
EOF
  ;;
*)
  echo "mode must be viewer or judge" >&2
  exit 1
  ;;
esac
cd "$out"
agy --new-project --model gemini-4-neon-xhigh --mode plan --print-timeout 9m -p "$(cat prompt.txt)" > review.txt 2>&1
cat review.txt
