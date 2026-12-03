# Demo video storyline, draft 4 (3 Dec 2026)

Target length 1:30. 1920x1080. Voiceover: Laura (ElevenLabs `3b8fXc91YHS1i2DYAlBQ`, `eleven_v3`, as on Worth and TapeTalk), in plain spoken English (humanizer skill). Earlier drafts are in git; their reviews are in `docs/video/reviews/`.

## Script

| # | Time | What you see | Voiceover | Words on screen | Sound |
|---|---|---|---|---|---|
| 1 | 0:00-0:04 | A real recording of the app, with its see-through roof edge: a full-size figure in a harness drops past the edge and strikes the level below. No readout yet. Cut to black on the impact. | "This fall hasn't happened yet." | Clear, in a corner: "Real app footage, recorded in Lens Studio" | Silence, one deep impact |
| 2 | 0:04-0:19 | One unbroken shot in fine white lines on black, clearly a drawing. A worker in a hard hat and harness clips a rope to a shoulder-high post; a tick. A foot slips; time slows; the camera falls with them. The rope runs out to full length and the fall keeps going; a small pack on the rope pulls open to slow them. Beside them only two measures grow: what this fall needs, and what there is. The boots go past the floor line. Freeze. | "You're clipped in. But a harness can't stop you straight away. First the rope runs out, then it slows you down. You need three point eight one meters. You have three." | "Clipped in", "You need 3.81 m", "You have 3.00 m" | Wind builds; two heavy hits on the two measures; total silence at the freeze |
| 3 | 0:19-0:24 | The frozen drawing thins to a single line. Then the introduction: "Introducing", one sweep of ice-blue and amber light as a wipe, and the name, large. | "So we built a way to see that first. This is Tether." | "Introducing", "TETHER" | Silence, then the beat drops on the name: driving and high energy, tense rather than festive |
| 4 | 0:24-0:34 | The beat carries straight into the app, full frame: a rooftop, its edge, a post with a ring. The picture eases back to show the whole Lens Studio window around it, holds, then pushes back in as a pinch of the hand picks the post. | "It runs on Snap's Spectacles. You stand well back from the edge and pick what you're going to clip onto." | "Practice rooftop, in the Lens Studio preview" | Music drives; a select tick on the beat |
| 5 | 0:34-0:50 | Looking down. The buttons fade out of the way. Past the roof edge, drawn full size where it would happen with the deck cut away so it reads as below: the figure on the level underneath, and beside it a bar that builds one block at a time. | "Look down and the buttons get out of your way. There's your fall, life size, and where every meter goes: the rope, the part that slows you, the harness stretch, and a bit to spare." | In the app: "Hits the floor", the shortfall of 0.81 m, and four block labels, one at a time | Music pulls back; a hit on each block |
| 6 | 0:50-1:01 | Looking up at a steel beam over the deck, with a line already hanging from it. A pinch picks it. Looking down again, the figure turns green and hangs clear. | "Now move your clip up to that steel beam, on a line that locks like a car seatbelt. This time you stop before the floor." | In the app: "Clear" and the distance to spare | Music lifts on green |
| 7 | 1:01-1:14 | Walking sideways across a safe area drawn on the roof deck; at its rim it turns amber. Looking down, the figure swings on its line into a steel column that was visible in scene 4. | "But walk too far to one side and a fall turns into a swing. Tether marks where it's safe to work. Step outside, and it shows you hitting that column." | In the app: "Column strike" | A warning tone at the rim, a heavy thud at the column, room to breathe after it |
| 8 | 1:14-1:22 | The Lens Studio window with its scene and component lists in view, while an automated test run, labelled as one, steps through the app. Three short labels arrive one at a time. | "We built it in Lens Studio: hand and head tracking, a view past the roof edge, and automated tests that check every step." | "Hand pinch and head tracking", "See-through fall view", "Automated test run" | Music thins |
| 9 | 1:22-1:30 | Black and calm. The promise one phrase at a time, then the name alone, with one small steady line under it. | "Tether. See your fall before you take it." | "See your fall", "before you take it.", "TETHER", small: "Planning aid. Not a certified safety device." | Music resolves on one warm note, then silence |

## What changed after draft 3 (both fresh judges still said revise)

| Their finding | Change |
|---|---|
| The drop-measuring scene was confusing, out of order and broke the flow into the swing | Cut |
| The engineering scene was a wall of jargon and undersold the build | Three plain labels, the Lens Studio scene and component lists in view, the test run labelled as automated |
| A death figure with "slips and trips" overclaimed and clashed in tone | Cut from the film; it can go in the written submission with its exact wording |
| The beat drop landed on a title card, then on a desktop window | Introduction cut to five seconds; the drop lands on the name and carries into full-frame app footage; the window appears after |
| "Self-retracting lifeline", "stretch", "stand-in", acronym dots | "A line that locks like a car seatbelt", "harness stretch", "practice rooftop", "TETHER" |
| Controls fading was shown but never said | Said in the voiceover |
| Seeing "through" the roof could read as a rendering bug | The scene calls for a visible cut-away at the edge (to be built before recording) |

## Taste reference, how it is used (not copied)

The reference (70 s, 1080p): black or white stage with one gradient accent, one short idea per screen, large empty space, real interface pieces floating and magnified, a new idea every 1.5 to 3 seconds, transitions driven by an object already on screen. Scene 3 takes its opening energy; scenes 2 and 9 take its restraint; the rope line, the safe-area rim and the swing arc act as the transition objects.

## Rules this has to satisfy

| Rule | Source | How |
|---|---|---|
| Under 3 minutes | Devpost rules | 1:30 |
| Public on YouTube | Devpost rules | Owner uploads |
| No third-party trademarks, copyrighted music or material without permission | Devpost rules | Licensed or original music and sound, our own drawings and models, no other brands |
| Functions as depicted | Devpost rules | Every app shot is a real recording of the preview; anything that will not record as written is cut |
| Screen recording of the preview in Lens Studio; app within 10 seconds | Judges, build session | Scene 1 from the first second; the Lens Studio window in scenes 4 and 8 |

## Numbers

3.81, 3.00 and 0.81 m are the app's figures for its demo rooftop, sourced in `docs/domain.md`. Scene 6's spare distance is read from the final recording. Available for the written submission, not used in the film: in 2024, 389 US private construction deaths were falls, slips and trips, 95.9 percent of them falls to a lower level (<https://www.bls.gov/opub/ted/2026/national-safety-stand-down-highlights-fall-hazards-in-construction.htm>).

## Production plan (starts after your approval)

1. Voice: scene by scene, so any line can be redone alone.
2. Scene 2 in Blender (EEVEE, line art, 30 fps), rendered with Lens Studio closed because this Mac has 8 GB.
3. App shots recorded from the finished build, driven by scripted scenarios so every take repeats exactly.
4. Scenes 3, 8 and 9 as code-built motion graphics; ffmpeg edit and mix.
5. Music composed to the locked picture, then sound design.
6. Your review gates: voice and the first 24 seconds, then picture lock, then the final.
