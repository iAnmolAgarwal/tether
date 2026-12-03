# Gate 1: 0:00 to 0:22 (scenes 1 to 3)

Written 3 Dec 2026, 15:16 IST.

Outputs (git-ignored, in `docs/video/render/`): `gate1.mp4` (1920x1080, 30 fps, H.264 High + AAC 48 kHz stereo, 22.0 s), `gate1-sheet.jpg` (one frame per second with timecodes). `gate1-preview.mp4` is the version the owner approved; it is kept untouched as the reference.

## How to rebuild

`./build.sh` in this folder. It synthesizes the mix (`audio.py`), renders every frame in headless Chrome (`render.mjs` drives `index.html` + `film.js` over the DevTools protocol with a temporary profile folder, set `RENDER_TMP` to choose where), muxes with ffmpeg and builds the sheet (`sheet.html`). A full 22 s render takes about 25 s.

- `film.js`: the whole picture. Every frame is a pure function of `t`. All event times are in `CUE` at the top, anchored to spoken words.
- `audio.py`: voice at scene start + 0.3 s, all sound design synthesized with numpy, and the score after the name.
- `music.py`: the one ElevenLabs Music generation (75 s, film 0:20.0 to 1:35.0, 120 BPM, six sections following the storyline's sound column). Its output lives in `render/work/score-el.mp3`.
- `words.json`: film-time word timings for all nine voice clips.

## What is on screen

1. 0:00 to 0:04, stand-in: the v13 capture "Hits the floor" (`docs/progress/v13/12-c2-clearance-short-looking-down.jpg`), framed on the roof edge, tilted down to the figure, a deep impact at 2.30 s with a shake of the whole picture, hold, black. Corner label "Recorded in the Lens Studio preview" and an amber "STAND-IN: app recording to come" tag. To be replaced by the real take (owner: side spectator view, impact on the contact frame).
2. 0:04 to 0:17, one unbroken line drawing (section view): worker in hard hat and ice harness clips the lanyard to a shoulder-high post's ring on "in" (tick), steps to the edge, slips on "but", the camera rides the fall with air streaks rushing past, the rope goes taut on "out" (the frame jolts), the folded pack tears open into zigzag webbing on "slows you down". From one mark at the deck edge, the amber 3.81 m measure lands on "3.81" and the ice 3.00 m measure lands on "3", ending at the floor. The boots then go 0.20 m past the floor line, the figure turns amber, freeze, digital silence.
3. 0:17 to 0:22: the drawing thins away except the rope, which swings into a horizontal line; "Introducing"; one light sweep along the line with a riser; TETHER (ice to white to amber) on the drop at 20.0 s.

Physics follows `docs/domain.md` criterion 2: anchor at D-ring height, 1.83 m free fall, 1.07 m deceleration, 0.30 m stretch, so the boots end 3.20 m below the deck, 0.20 m past the 3.00 m floor; 3.81 m adds the 0.61 m margin. The drop is shown in slow motion; the stretch is held back until after the measures so the boots cross the floor last, as the storyline orders it.

## Sound

Silence and one deep impact (scene 1); snap hook click and tick; boots scraping; wind that builds through the free fall and dies at the freeze; a snap when the rope runs out; stitches tearing as the pack opens; two heavy low hits on the two measures, placed 40 to 80 ms before the numbers so they never cover the words; a dull thud as the boots cross the floor; digital silence from 16.30 s to the riser at 19.22 s (voice only); the drop hit plus the composed score from 20.0 s. Bed and effects are ducked about 5 dB under speech.

Measured on `gate1.mp4`: integrated -14.1 LUFS, true peak -1.4 dBFS, LRA 4.6 LU. Voice vs. everything else, mean level per spoken window: the mix is 0.9 to 1.3 dB above the voice alone during the fall and the first measure (bed about 6 dB under the voice), 3.8 dB above it on "You have three" (the second hit, almost all below 90 Hz). The freeze measures -91 dB (silence). I cannot hear the result; all of this is by measurement.

## Credits

ElevenLabs, from `GET /v1/user/subscription`: 38,950 remaining at the start; speech-to-text for word timing ran twice (the first input was built wrong by a shell indexing bug of mine and gave a useless transcript), 38,921 after; one music generation (75 s), counter read 38,892 just before it and 38,892 straight after (the music charge may post later; read it again before the next spend).

## Still weak

- Scene 1 is a still, not the fall. The real take replaces it.
- The worker is a simple profile figure; the harness reads as ice straps on the body, not in detail. Face is only a nose hint.
- The folded pack is small; it is clearest from 10 to 12 s as zigzag webbing above the head.
- The figure is drawn as a rig of rounded parts; joints show as overlapping outlines in a few poses (5 to 7 s).
- The score is generated, not composed to frame; only its first downbeat is locked (at 20.0 s; tempo measured at exactly 120 BPM). I have not heard it.
- The drawing is a 2D canvas render, not Blender (approved by the main session at 15:13).
