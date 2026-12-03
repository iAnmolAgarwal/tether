# Full film (0:00 to 1:35)

Written 3 Dec 2026, from 15:36 IST.

Output (git-ignored): `docs/video/render/tether-demo-v1.mp4` (1920x1080, 30 fps, H.264 + AAC 48 kHz stereo, 95.0 s) and `tether-demo-v1-sheet.jpg` (one frame every 2 s with timecodes). Scenes 1 to 3 are the approved gate 1 look (`../gate1/`), unchanged except scene 1, which is now the real take.

## How to rebuild

`./build.sh` here (set `OUTNAME` for another file name). Steps: `prep.py` pulls the frames each shot needs from `render/footage/run2-film.mp4` and builds the two scene 8 replays; `mix.py` builds the sound; `../gate1/render.mjs --page ../film/index.html` renders every frame in headless Chrome; ffmpeg muxes and sets loudness; the sheet is composed by `../gate1/sheet.html`. About 6 minutes in all.

## The timeline (`timeline.json`) is the only place times live

- Scene starts are the running sum of `dur`. Lengthen a scene or insert one and everything after it moves, picture, voice (scene start + 0.3 s), sound effects, speech ducking and the score's start.
- A shot is `file` + `fileIn` (seconds in the recording) + `dur` + `views` (keyed zoom and pan: zoom 1 shows the portrait frame at full height, about 2.05 fills the width). `events` put sounds on measured frames. A shot whose file is missing shows a marked placeholder.
- In-points were measured from the frames (`events.py` plus colour counts), not taken from TAKES.md: the file runs about 3% faster than the Lens clock, so take times drift up to 2 s by scene 7. The measured frames are listed under `files` in the timeline.
- The score is one fixed 75 s piece with sections at the planned scene starts; if scenes 4 to 9 change length, its sections will no longer line up and need a new generation or an edit.

## Edit decisions

1. Scene 1 (4.6 s, was 4.0): spectator side view; 0.9 s on the edge, the drop, the contact flash frame (30.800 s in the file) lands at 3.20 s with the deep impact, a 7% push-in and a shake of the whole picture, hold, black. Scene 9 gave back 0.6 s so the film stays 1:35.
2. Scene 4: first person from well back (beam, post, column, the three anchors; "On a practice rooftop"), then the spectator take while the post is picked (select tick on the beat; no hand is on screen and nothing claims one), then first person large as the wearer walks up and the rope is picked. Cut before the spectator take's rope pick so the fall is first seen in scene 5.
3. Scene 5: one take; the card at eye level large, pull back for the life-size figure on "there's your fall, life size", push in to the measure. The four blocks land within 0.6 s of "the rope", "slows you", "stretch", "margin", each with a hit; "Hits the floor / Needs 0.81 m more room" right after the line.
4. Scene 6: the beam targeted and picked, then a cut past the "Anchor out of reach" card straight to "Checking the change", the look down, and the green figure (chime on its first frame) with "Clear / 0.20 m beyond the safety margin". Caption on the right so it never sits on the app's bottom text.
5. Scene 7: first person walking the safe area, the spectator take as the area turns amber (warning tone), first person looking down as the figure swings into the column; the thud is on the first contact frame (121.267 s), then 0.9 s with no music.
6. Scene 8: first-person replay (2.3x) beside the spectator replay (1.4x), "Spectator view" over the right panel, the three lines one at a time.
7. Scene 9: the promise phrase by phrase on the words, the name with one steady line, the disclaimer; the score fades and one warm F sharp under the name, then silence.

Footage check: every frame used is the Lens Studio preview render only; no other windows, notifications or names appear.

## Sound and loudness

Voice clips s01 to s09 at scene start + 0.3 s. Score: the ElevenLabs piece from the name, shaped per section (drives in scene 4, pulls back in 5, lifts in 6, tense in 7, thins in 8), ducked about 9 dB under speech. Effects synthesized in `mix.py` and `../gate1/audio.py`. Measured on `tether-demo-v1.mp4`: integrated -14.2 LUFS, true peak -1.4 dBFS, LRA 4.8 LU. Music under speech is about 8 dB below the voice (mean level per spoken window); the column thud is followed by 0.9 s with no music. I cannot hear the result; all of this is by measurement.

## Still weak

- "Lens Studio test scenarios: passing" has no count: TAKES.md gives 7 scenarios but the pass count was not filled in.
- The app text in the two full-height first-person moments (scene 4 opening) is too small to read at film size; everything that carries a number is shown large.
- Scene 5's look-down is a fast head turn in the recording; for about 1.5 s the picture is mid-motion.
- The score was generated, not composed to the cut; only its first downbeat is locked to the name. I cannot hear it; levels are measured.

## v3 (15:50 IST): `docs/video/render/tether-demo-v3.mp4`

95.0 s, 1080p30, -14.3 LUFS, true peak -1.4 dBFS. v1 and v2 are kept. Eight fixes, each checked on a rendered still: (1) 0:33 "Shoulder-height post" whole, roof-edge box cropped cleanly (`clipX`); (2) no caption over app text anywhere, captions sized to the black side space (scene 5's starts at 6.3 s); (3) "Column strike" whole with black below it; (4) app pictures larger (zoom up to 1.4 with captions, more without); (A) 0:30 rope buttons whole; (B) 0:50 push onto the beam, the "Clearance short" card fully out of frame; (C) column contact held 3.6 s (freeze 1.8 s then half speed via `timemap`; scene 7 13.5 s, scene 8 12.5 s, total unchanged); (D) scene 8 lines "Spectacles Interaction Kit, see-through drawing" and "Lens Studio test scenarios: 7 of 7 passing" (confirmed by the main session at 15:43), timed to the regenerated s08.mp3. The music duck now follows the voice signal, so re-recorded lines need no new timings. Scene 1's corner label is on two lines so it stays in the black beside the take.

Credits: 37,861 remaining at 15:38 (1,089 used in this work: two speech-to-text passes, one 75 s music generation).

Not done (round two, not started): red, green and swing falls full size in both views; shorter motionless spectator moments; larger high-contrast captions; replacing the split-screen recap with real test output and a line saying the rooftop is a simulated practice site; a larger closing disclaimer. Rebuild everything with `./build.sh` (OUTNAME=... for a new file).

## v4 (20:16 IST): `docs/video/render/tether-demo-v4.mp4`

99.0 s, -14.0 LUFS, true peak -1.5 dBFS, no one-frame blips (frame-difference scan). Changes from v3:
- Scene 4: early payoff (a full-height first-person fall, 4.3 s, with impact) under "For people working near a roof edge" and "The view through the glasses, practice rooftop". The choosing is cut to the new s04 (post pick on "pinch what you'll clip onto", rope step on "then your rope").
- Numbered step captions 1 to 5 (top left, side space). "Seen from outside" replaces "Spectator view".
- Scenes 5 and 6 are re-timed to the new s05 and s06. Result cards are held about 3.5 s; the window in the roof is on screen as it is named; the "Try:" card is readable over "Then it suggests a fix". The flashing states ("Checking the change", "Anchor out of reach", "Look down to choose") are cut out.
- Scene 8 is a typeset proof card: the tools used (CLAD, the Lens Studio MCP, LEAF, SIK), what the Lens computes (inputs to outputs), the verbatim tail of `npm test` (94 of 94, run 3 Dec 20:00), and the 7 scenarios in plain words (7 of 7 passed, 3 Dec 15:37 to 15:43).
- Captions are larger, never on app text, and OSHA is explained. "Clipped in" is brighter.

## Swapping in a new recording (v5)

1. Put the file in `render/footage/` and set `"recording"` in `timeline.json` to its name.
2. Add `files.<name>.anchors` with the same names, each measured in the new file. Use `events.py FILE START END` plus a 2 fps strip (`ffmpeg ... fps=2,tile`).
   - s1_contact: the flash frame where the side-view figure hits the floor.
   - fp_drop: the start of the first-person drop, after the legs close-up.
   - fp_contact: the first-person floor flash.
   - choose_still: still "Step 1 of 2" view.
   - post_pick: the panel changes to step 2.
   - rope_pick: the rope button lights.
   - spec_post_pick: the post picked, seen from outside, about 1.7 s before the spectator rope pick.
   - card_eye: the "Clearance short" card at eye level, still.
   - lookdown_done: the window in the roof is first in view, before the first block label.
   - block1: the first block label appears.
   - hits_floor: "Hits the floor" appears.
   - try_card: the beam above the "Clearance short" card, still.
   - beam_pick: the card changes after the beam pick.
   - clear_card: "Clear 0.20 m spare" is steady.
   - green: the first green frame of the figure.
   - walk: the first-person sideways walk starts.
   - spec_amber: the area turns amber, seen from outside.
   - col_contact: the figure first turns red against the column.
3. Run `./build.sh` (OUTNAME=tether-demo-v5). Check stills at each shot. If the new app places its cards differently, adjust that shot's `views` or `clip`.

## v5 (3 Dec, evening): `docs/video/render/tether-demo-v5.mp4`

All app footage from `run3-film.mp4` (anchors in `timeline.json`, `rope_pick` 72.2 confirmed by frame difference: the 1.8 m rope button lights at 72.200, the result card replaces the menu at 73.633). Changes from v4:
- Scene 1 label starts "Simulated practice rooftop."; scene 4's long caption is "Simulated practice rooftop, seen through the glasses".
- Scene 4 small caption: "Pinch to pick. This preview draws no hands, so the picks are triggered by script." (no hand is drawn or faked).
- Scene 5 card view re-framed so the chip row (Anchor, Rope, Drop below) is whole.
- Scene 6: captions explain "Within 1.00 m", "Swing drop" and "Stopping" (same part as "Absorber"); the extra-drop take (3.00 to 2.70 m, "0.10 m short") is held 3.4 s with the caption "Drop below: set it by hand, or look at the floor and pinch Measure".
- Scene 7 (11.2 s) follows the new line (s07.mp3): wearer safe to the side on "you're fine", the swing seen from outside held 3.4 s on "pendulum", first-person safe area on "marks where it's safe", first-person "Column strike" with the thud on "that column". The whole recording frame is shown (zoom 1.0) so the app's own "Column strike" label is never cropped. The "Seen from outside" tag moved to the top left so no caption meets it.
- Scene 8 is one large plain-English screen (`plainScene` in `film.js`). **The "7 of 7 passing" line is `scenes[id=s8].results.leaf` in `timeline.json` (`line` and `sub`); set `"leaf": null` there to remove it, or edit the two strings after a LEAF rerun.** The 3 Dec 15:37 to 15:43 date in `sub` belongs to the old build.
- Not changed: "Absorber" (first fall) against "Stopping" (second fall) is an app label difference; v5 only adds a caption saying they are the same part. A new recording is needed to make the app say one word.
